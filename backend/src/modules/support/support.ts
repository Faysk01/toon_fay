import { Router, type Request, type Response } from 'express';
import { z } from 'zod';

import { prisma } from '../../config/prisma';
import type { Prisma } from '../../generated/prisma/client';
import { refreshPublicSite } from '../../lib/revalidate';
import { rateLimit } from 'express-rate-limit';

import { writeLimiter } from '../../middlewares/rate-limit';
import { AppError } from '../../utils/app-error';
import { asyncHandler as h } from '../../utils/async-handler';
import { audit } from '../admin/admin.middleware';
import { optionalUser, requireClientHeader, requireUser } from '../users/users';

/* =================================================================
   SUPPORT (inspiré du chat de SaheloPay, adapté à Talen)
   - Un assistant accueille le lecteur et répond tout seul aux questions fréquentes
   - « Parler à l'équipe » : une conversation (ticket) que l'équipe prend en charge
     dans l'admin, avec le nom affiché au lecteur, puis clôture
   - Bouton WhatsApp : numéro réglé dans l'admin
   Pas de temps réel par socket : le site et l'admin interrogent le serveur toutes
   les quelques secondes pendant que la conversation est ouverte (simple et fiable
   sur l'hébergement gratuit).
   ================================================================= */

export const SUPPORT_LIMITS = {
  TEXT_MAX: 2000,
  CLIENT_ID: /^[A-Za-z0-9_-]{8,64}$/,
  AGENT_NAME: /^[\p{L}][\p{L}' .-]{1,29}$/u,
  QUESTIONS_MAX: 20,
  /** Après clôture, le lecteur voit encore la conversation pendant 24 h */
  RESOLVED_VISIBLE_MS: 24 * 60 * 60 * 1000,
  MESSAGES_PAGE: 200,
} as const;

const ACTIVE = ['OUVERT', 'EN_COURS'] as const;

// ---------------------------------------------------------------- Réglages

async function getConfig() {
  const config = await prisma.supportConfig.upsert({
    where: { id: 'default' },
    create: { id: 'default', welcomeMessage: "Bonjour ! Comment pouvons-nous vous aider ?" },
    update: {},
  });
  return config;
}

/** Ce que voit le site : assistant, WhatsApp, email et questions actives */
async function publicConfig() {
  const [config, questions] = await Promise.all([
    getConfig(),
    prisma.supportQuestion.findMany({ where: { isActive: true }, orderBy: [{ position: 'asc' }, { createdAt: 'asc' }], select: { id: true, question: true, answer: true } }),
  ]);
  return {
    botName: config.botName,
    welcomeMessage: config.welcomeMessage,
    whatsappNumber: config.whatsappNumber,
    whatsappMessage: config.whatsappMessage,
    contactEmail: config.contactEmail,
    chatEnabled: config.chatEnabled,
    questions,
  };
}

// ---------------------------------------------------------------- Formats renvoyés

type MessageRow = { id: string; sender: string; agentName: string | null; text: string; clientMessageId: string | null; createdAt: Date };
const messageSelect = { id: true, sender: true, agentName: true, text: true, clientMessageId: true, createdAt: true } as const;
const toMessage = (m: MessageRow) => ({ ...m, createdAt: m.createdAt.toISOString() });

type TicketRow = { id: string; status: string; agentName: string | null; unreadForUser: number; createdAt: Date; resolvedAt: Date | null };
const toClientTicket = (t: TicketRow) => ({
  id: t.id,
  status: t.status,
  agentName: t.agentName,
  unread: t.unreadForUser,
  createdAt: t.createdAt.toISOString(),
  resolvedAt: t.resolvedAt?.toISOString() ?? null,
});

/** Conversation affichée au lecteur : celle en cours, ou la dernière clôturée depuis moins de 24 h */
async function currentTicket(userId: string) {
  const active = await prisma.supportTicket.findFirst({ where: { userId, status: { in: [...ACTIVE] } }, orderBy: { createdAt: 'desc' } });
  if (active) return active;
  return prisma.supportTicket.findFirst({
    where: { userId, status: 'RESOLU', resolvedAt: { gte: new Date(Date.now() - SUPPORT_LIMITS.RESOLVED_VISIBLE_MS) } },
    orderBy: { resolvedAt: 'desc' },
  });
}

const sendSchema = z.object({
  clientMessageId: z.string().regex(SUPPORT_LIMITS.CLIENT_ID, 'Identifiant de message invalide'),
  text: z.string().trim().min(1, 'Message vide').max(SUPPORT_LIMITS.TEXT_MAX, `${SUPPORT_LIMITS.TEXT_MAX} caractères maximum`),
});

// ---------------------------------------------------------------- Lecteur

async function myConversation(req: Request, res: Response) {
  const ticket = await currentTicket(req.user!.id);
  const messages = ticket
    ? await prisma.supportMessage.findMany({ where: { ticketId: ticket.id }, orderBy: { createdAt: 'asc' }, take: SUPPORT_LIMITS.MESSAGES_PAGE, select: messageSelect })
    : [];
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, data: { ticket: ticket ? toClientTicket(ticket) : null, messages: messages.map(toMessage) } });
}

async function sendUserMessage(req: Request, res: Response) {
  const config = await getConfig();
  if (!config.chatEnabled) throw new AppError(403, 'Le chat est fermé pour le moment. Utilisez WhatsApp ou la page Aide.', 'CHAT_CLOSED');
  const { clientMessageId, text } = sendSchema.parse(req.body);
  const userId = req.user!.id;

  // Même message renvoyé (coupure réseau) : on renvoie celui déjà enregistré, sans doublon
  const replay = await prisma.supportMessage.findUnique({ where: { clientMessageId }, select: { ...messageSelect, ticket: { select: { userId: true } } } });
  if (replay) {
    if (replay.ticket.userId !== userId) throw new AppError(409, 'Identifiant de message déjà utilisé', 'DUPLICATE_ID');
    const { ticket: _t, ...m } = replay;
    void _t;
    return void res.json({ success: true, data: { message: toMessage(m) } });
  }

  const message = await prisma.$transaction(async (tx) => {
    let ticket = await tx.supportTicket.findFirst({ where: { userId, status: { in: [...ACTIVE] } }, orderBy: { createdAt: 'desc' } });
    const now = new Date();
    if (!ticket) {
      ticket = await tx.supportTicket.create({ data: { userId, status: 'OUVERT', lastMessageAt: now } });
      await tx.supportMessage.create({
        data: { ticketId: ticket.id, sender: 'SYSTEME', text: 'Votre message a bien été transmis à l’équipe Talen. Un conseiller va vous répondre ici.' },
      });
    }
    const created = await tx.supportMessage.create({ data: { ticketId: ticket.id, sender: 'LECTEUR', text, clientMessageId }, select: messageSelect });
    await tx.supportTicket.update({ where: { id: ticket.id }, data: { lastMessageAt: now, unreadForAgent: { increment: 1 } } });
    return created;
  });
  res.status(201).json({ success: true, data: { message: toMessage(message) } });
}

async function markReadByUser(req: Request, res: Response) {
  await prisma.supportTicket.updateMany({ where: { userId: req.user!.id, unreadForUser: { gt: 0 } }, data: { unreadForUser: 0 } });
  res.json({ success: true, data: { ok: true } });
}

/** Petit compteur pour la pastille « nouveau message » du site */
async function myUnread(req: Request, res: Response) {
  const agg = await prisma.supportTicket.aggregate({ where: { userId: req.user!.id }, _sum: { unreadForUser: true } });
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, data: { unread: agg._sum.unreadForUser ?? 0 } });
}

const byUser = (req: Request) => `u:${req.user?.id ?? 'anon'}`;
const sendLimiter = rateLimit({
  windowMs: 60_000,
  limit: 20,
  keyGenerator: byUser,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { success: false, code: 'TOO_MANY', message: 'Vous envoyez beaucoup de messages. Patientez une minute.' },
});

/** /api/support : config publique + conversation du lecteur connecté */
export const supportRouter = Router();
export async function getPublicSupportConfig(_req: Request, res: Response) {
  res.json({ success: true, data: await publicConfig() });
}
supportRouter.get('/config', h(getPublicSupportConfig));
supportRouter.use(requireClientHeader, optionalUser);
supportRouter.get('/conversation', requireUser, h(myConversation));
supportRouter.get('/unread', requireUser, h(myUnread));
supportRouter.post('/messages', requireUser, sendLimiter, h(sendUserMessage));
supportRouter.post('/read', requireUser, h(markReadByUser));

// ---------------------------------------------------------------- Équipe (admin)

const FILTERS = ['A_TRAITER', 'EN_COURS', 'MIENNES', 'RESOLUES', 'TOUTES'] as const;
type Filter = (typeof FILTERS)[number];

function whereFor(filter: Filter, adminId: string): Prisma.SupportTicketWhereInput {
  switch (filter) {
    case 'A_TRAITER':
      return { status: 'OUVERT' };
    case 'EN_COURS':
      return { status: 'EN_COURS' };
    case 'MIENNES':
      return { status: { in: [...ACTIVE] }, assignedAdminId: adminId };
    case 'RESOLUES':
      return { status: 'RESOLU' };
    default:
      return {};
  }
}

const ticketListSelect = {
  id: true,
  status: true,
  agentName: true,
  assignedAdminId: true,
  unreadForAgent: true,
  lastMessageAt: true,
  createdAt: true,
  resolvedAt: true,
  user: { select: { id: true, name: true, email: true, phone: true } },
  messages: { orderBy: { createdAt: 'desc' }, take: 1, select: { sender: true, text: true } },
} as const;

export async function listTickets(req: Request, res: Response) {
  const filter: Filter = FILTERS.includes(req.query.filter as Filter) ? (req.query.filter as Filter) : 'A_TRAITER';
  const q = String(req.query.q ?? '').trim().slice(0, 80);
  const adminId = req.admin!.id;
  const search: Prisma.SupportTicketWhereInput = q
    ? { user: { OR: [{ name: { contains: q, mode: 'insensitive' } }, { email: { contains: q, mode: 'insensitive' } }, { phone: { contains: q } }] } }
    : {};
  const [items, aTraiter, enCours, miennes] = await Promise.all([
    prisma.supportTicket.findMany({ where: { ...whereFor(filter, adminId), ...search }, orderBy: { lastMessageAt: 'desc' }, take: 100, select: ticketListSelect }),
    prisma.supportTicket.count({ where: whereFor('A_TRAITER', adminId) }),
    prisma.supportTicket.count({ where: whereFor('EN_COURS', adminId) }),
    prisma.supportTicket.count({ where: whereFor('MIENNES', adminId) }),
  ]);
  res.json({
    success: true,
    data: {
      items: items.map(({ messages, ...t }) => ({ ...t, lastMessage: messages[0] ? { sender: messages[0].sender, preview: messages[0].text.slice(0, 120) } : null })),
      counts: { aTraiter, enCours, miennes },
    },
  });
}

/** Compteur du menu de l'admin : conversations à traiter + messages non lus */
export async function supportCounts(_req: Request, res: Response) {
  const [aTraiter, unread] = await Promise.all([
    prisma.supportTicket.count({ where: { status: 'OUVERT' } }),
    prisma.supportTicket.aggregate({ where: { status: { in: [...ACTIVE] } }, _sum: { unreadForAgent: true } }),
  ]);
  res.json({ success: true, data: { aTraiter, unread: unread._sum.unreadForAgent ?? 0 } });
}

export async function getTicket(req: Request, res: Response) {
  const ticket = await prisma.supportTicket.findUnique({
    where: { id: String(req.params.id) },
    select: { ...ticketListSelect, messages: { orderBy: { createdAt: 'asc' }, take: 500, select: messageSelect } },
  });
  if (!ticket) throw new AppError(404, 'Conversation introuvable', 'NOT_FOUND');
  const ordersCount = await prisma.order.count({ where: { userId: ticket.user.id } });
  res.json({ success: true, data: { ...ticket, messages: ticket.messages.map(toMessage), user: { ...ticket.user, ordersCount } } });
}

async function requireTicket(id: string) {
  const ticket = await prisma.supportTicket.findUnique({ where: { id } });
  if (!ticket) throw new AppError(404, 'Conversation introuvable', 'NOT_FOUND');
  return ticket;
}

/** Prise en charge : l'agent choisit le nom affiché au lecteur */
export async function assignTicket(req: Request, res: Response) {
  const { agentName } = z
    .object({ agentName: z.string().trim().regex(SUPPORT_LIMITS.AGENT_NAME, 'Nom affiché : 2 à 30 lettres') })
    .parse(req.body);
  const ticket = await requireTicket(String(req.params.id));
  if (ticket.status === 'RESOLU') throw new AppError(409, 'Cette conversation est clôturée', 'TICKET_RESOLVED');
  await prisma.$transaction([
    prisma.supportTicket.update({
      where: { id: ticket.id },
      data: { status: 'EN_COURS', assignedAdminId: req.admin!.id, agentName, unreadForUser: { increment: 1 }, lastMessageAt: new Date() },
    }),
    prisma.supportMessage.create({ data: { ticketId: ticket.id, sender: 'SYSTEME', text: `${agentName} a pris en charge votre demande.` } }),
  ]);
  await audit(req, 'SUPPORT_ASSIGNED', { type: 'SUPPORT', id: ticket.id, label: agentName });
  res.json({ success: true, data: { ok: true } });
}

export async function sendAgentMessage(req: Request, res: Response) {
  const { clientMessageId, text } = sendSchema.parse(req.body);
  const ticket = await requireTicket(String(req.params.id));
  if (ticket.status === 'RESOLU') throw new AppError(409, 'Cette conversation est clôturée', 'TICKET_RESOLVED');
  if (!ticket.agentName || ticket.status !== 'EN_COURS') throw new AppError(409, 'Prenez d’abord la conversation en charge', 'NOT_ASSIGNED');
  const replay = await prisma.supportMessage.findUnique({ where: { clientMessageId }, select: messageSelect });
  if (replay) return void res.json({ success: true, data: { message: toMessage(replay) } });
  const [message] = await prisma.$transaction([
    prisma.supportMessage.create({
      data: { ticketId: ticket.id, sender: 'EQUIPE', agentName: ticket.agentName, adminId: req.admin!.id, text, clientMessageId },
      select: messageSelect,
    }),
    prisma.supportTicket.update({ where: { id: ticket.id }, data: { lastMessageAt: new Date(), unreadForUser: { increment: 1 }, unreadForAgent: 0 } }),
  ]);
  res.status(201).json({ success: true, data: { message: toMessage(message) } });
}

export async function resolveTicket(req: Request, res: Response) {
  const ticket = await requireTicket(String(req.params.id));
  if (ticket.status === 'RESOLU') return void res.json({ success: true, data: { ok: true } });
  await prisma.$transaction([
    prisma.supportTicket.update({ where: { id: ticket.id }, data: { status: 'RESOLU', resolvedAt: new Date(), unreadForAgent: 0, unreadForUser: { increment: 1 } } }),
    prisma.supportMessage.create({
      data: { ticketId: ticket.id, sender: 'SYSTEME', text: 'La conversation a été clôturée. Merci d’avoir contacté Talen ! Écrivez-nous à nouveau si besoin.' },
    }),
  ]);
  await audit(req, 'SUPPORT_RESOLVED', { type: 'SUPPORT', id: ticket.id });
  res.json({ success: true, data: { ok: true } });
}

export async function markReadByAgent(req: Request, res: Response) {
  await prisma.supportTicket.updateMany({ where: { id: String(req.params.id) }, data: { unreadForAgent: 0 } });
  res.json({ success: true, data: { ok: true } });
}

// Réglages + questions (remplacés d'un bloc, dans l'ordre envoyé)
const configSchema = z.object({
  botName: z.string().trim().min(2, 'Nom de l’assistant requis').max(40),
  welcomeMessage: z.string().trim().min(5, 'Message d’accueil requis').max(1000),
  whatsappNumber: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s+()-]/g, ''))
    .refine((v) => v === '' || /^\d{8,15}$/.test(v), 'Numéro WhatsApp : indicatif + numéro, ex. 22670000000'),
  whatsappMessage: z.string().trim().max(300).default(''),
  contactEmail: z.union([z.literal(''), z.email('Email invalide').trim().toLowerCase().max(120)]).default(''),
  chatEnabled: z.boolean(),
  questions: z
    .array(z.object({ question: z.string().trim().min(3, 'Question trop courte').max(120), answer: z.string().trim().min(3, 'Réponse trop courte').max(1500), isActive: z.boolean().default(true) }))
    .max(SUPPORT_LIMITS.QUESTIONS_MAX, `${SUPPORT_LIMITS.QUESTIONS_MAX} questions maximum`),
});

export async function adminGetConfig(_req: Request, res: Response) {
  const [config, questions] = await Promise.all([
    getConfig(),
    prisma.supportQuestion.findMany({ orderBy: [{ position: 'asc' }, { createdAt: 'asc' }], select: { id: true, question: true, answer: true, isActive: true } }),
  ]);
  res.json({ success: true, data: { ...config, questions } });
}

export async function adminUpdateConfig(req: Request, res: Response) {
  const { questions, ...d } = configSchema.parse(req.body);
  await prisma.$transaction([
    prisma.supportConfig.upsert({ where: { id: 'default' }, create: { id: 'default', ...d }, update: d }),
    prisma.supportQuestion.deleteMany({}),
    prisma.supportQuestion.createMany({ data: questions.map((q, position) => ({ ...q, position })) }),
  ]);
  await audit(req, 'SUPPORT_CONFIG_UPDATED', { type: 'SUPPORT' }, { questions: questions.length, whatsapp: d.whatsappNumber ? 'oui' : 'non' });
  refreshPublicSite();
  res.json({ success: true, data: { ok: true } });
}

export const supportAdminWrite = writeLimiter;
