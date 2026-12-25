import { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';

import { prisma } from '../../config/prisma';
import { hashPassword, USER_DUMMY_HASH, verifyPassword } from '../../lib/password';
import { signUserToken, USER_SESSION_MAX_AGE_MS, verifyUserToken } from '../../lib/tokens';
import { authLimiter, likeLimiter, loginAccountLimiter, writeLimiter } from '../../middlewares/rate-limit';
import { readPages } from '../content';
import { AppError } from '../../utils/app-error';
import { asyncHandler as h } from '../../utils/async-handler';
import { clearSessionCookie, readCookie, setSessionCookie } from '../../utils/cookies';

/* =================================================================
   Comptes des lecteurs (site public)
   Le site appelle l'API via son propre domaine (/backend/... relayé vers l'API) :
   le cookie de session est donc « du site », HttpOnly et SameSite=Strict.
   ================================================================= */

export const USER_COOKIE = 'toon_session';
const USER_COOKIE_PATH = '/';
/** En-tête exigé sur les requêtes qui modifient (protection CSRF) */
export const CLIENT_HEADER = 'x-toon-client';

const publicUser = { id: true, name: true, email: true, phone: true, createdAt: true } as const;

/** Lit la session du lecteur si elle existe (ne bloque jamais) */
export async function optionalUser(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = readCookie(req, USER_COOKIE);
    const session = token ? verifyUserToken(token) : null;
    if (session) {
      const user = await prisma.user.findUnique({ where: { id: session.userId }, select: { id: true, name: true, email: true, isActive: true, sessionVersion: true } });
      if (user && user.isActive && user.sessionVersion === session.v) req.user = { id: user.id, name: user.name, email: user.email };
    }
    next();
  } catch (error) {
    next(error);
  }
}

export function requireUser(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) return next(new AppError(401, 'Connectez-vous pour continuer', 'USER_SESSION_REQUIRED'));
  next();
}

/** Les modifications doivent venir du site (en-tête personnalisé : un autre site ne peut pas l'ajouter) */
export function requireClientHeader(req: Request, _res: Response, next: NextFunction) {
  if (!['GET', 'HEAD'].includes(req.method) && req.get(CLIENT_HEADER) !== '1') return next(new AppError(403, 'Requête refusée', 'CSRF_REJECTED'));
  next();
}

const passwordRule = z.string().min(6, 'Le mot de passe doit contenir au moins 6 caractères').max(128);
const emailRule = z.email('Adresse email invalide').trim().toLowerCase().max(120);

async function register(req: Request, res: Response) {
  const d = z
    .object({
      name: z.string().trim().min(2, 'Entrez votre nom complet').max(80),
      email: emailRule,
      phone: z.string().trim().max(30).optional().transform((v) => v || null),
      password: passwordRule,
    })
    .parse(req.body);
  if (await prisma.user.findUnique({ where: { email: d.email } })) {
    throw new AppError(409, 'Un compte existe déjà avec cet email. Connectez-vous.', 'EMAIL_TAKEN', { email: 'Un compte existe déjà avec cet email' });
  }
  const user = await prisma.user.create({
    data: { name: d.name, email: d.email, phone: d.phone, passwordHash: await hashPassword(d.password, 'user'), lastLoginAt: new Date() },
    select: { ...publicUser, sessionVersion: true },
  });
  setSessionCookie(res, USER_COOKIE, signUserToken(user.id, user.sessionVersion), USER_SESSION_MAX_AGE_MS, USER_COOKIE_PATH);
  const { sessionVersion: _v, ...data } = user;
  res.status(201).json({ success: true, data });
}

async function login(req: Request, res: Response) {
  const { email, password } = z.object({ email: z.string().trim().toLowerCase().max(120), password: z.string().max(128) }).parse(req.body);
  const user = await prisma.user.findUnique({ where: { email } });
  // On vérifie toujours un hash (même factice) : le temps de réponse ne révèle pas si l'email existe
  const ok = await verifyPassword(password, user?.passwordHash ?? USER_DUMMY_HASH);
  if (!user || !ok) throw new AppError(401, 'Email ou mot de passe incorrect', 'INVALID_CREDENTIALS');
  if (!user.isActive) throw new AppError(403, 'Ce compte est suspendu. Contactez-nous.', 'ACCOUNT_SUSPENDED');
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  setSessionCookie(res, USER_COOKIE, signUserToken(user.id, user.sessionVersion), USER_SESSION_MAX_AGE_MS, USER_COOKIE_PATH);
  res.json({ success: true, data: { id: user.id, name: user.name, email: user.email, phone: user.phone, createdAt: user.createdAt } });
}

async function logout(_req: Request, res: Response) {
  clearSessionCookie(res, USER_COOKIE, USER_COOKIE_PATH);
  res.json({ success: true, data: { ok: true } });
}

async function me(req: Request, res: Response) {
  if (!req.user) return res.json({ success: true, data: null });
  const user = await prisma.user.findUnique({ where: { id: req.user.id }, select: publicUser });
  res.json({ success: true, data: user });
}

async function updateMe(req: Request, res: Response) {
  const d = z
    .object({
      name: z.string().trim().min(2, 'Entrez votre nom complet').max(80).optional(),
      phone: z.string().trim().max(30).nullable().optional(),
    })
    .parse(req.body);
  const user = await prisma.user.update({ where: { id: req.user!.id }, data: d, select: publicUser });
  res.json({ success: true, data: user });
}

async function changePassword(req: Request, res: Response) {
  const { currentPassword, newPassword } = z.object({ currentPassword: z.string().max(128), newPassword: passwordRule }).parse(req.body);
  const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
  if (!(await verifyPassword(currentPassword, user.passwordHash))) {
    throw new AppError(400, 'Mot de passe actuel incorrect', 'INVALID_PASSWORD', { currentPassword: 'Mot de passe actuel incorrect' });
  }
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(newPassword, 'user'), sessionVersion: { increment: 1 } },
    select: { sessionVersion: true },
  });
  setSessionCookie(res, USER_COOKIE, signUserToken(user.id, updated.sessionVersion), USER_SESSION_MAX_AGE_MS, USER_COOKIE_PATH);
  res.json({ success: true, data: { ok: true } });
}

async function myOrders(req: Request, res: Response) {
  const orders = await prisma.order.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
    select: {
      reference: true,
      createdAt: true,
      items: true,
      subtotal: true,
      delivery: true,
      total: true,
      paymentMethod: true,
      paymentDetail: true,
      status: true,
      customerName: true,
      city: true,
      district: true,
      street: true,
    },
  });
  res.json({ success: true, data: orders });
}

// ---------------- Ma bibliothèque ----------------

const PUBLISHED = 'PUBLIE' as const;

/** Ce qu'il faut pour afficher une série dans la bibliothèque, avec son dernier épisode publié */
const librarySeriesSelect = {
  id: true,
  slug: true,
  title: true,
  coverUrl: true,
  genres: true,
  author: true,
  episodes: { where: { status: PUBLISHED }, orderBy: { number: 'desc' }, take: 1, select: { number: true, publishedAt: true } },
} as const;

type LibrarySeries = { id: string; slug: string; title: string; coverUrl: string; genres: string[]; author: string; episodes: { number: number; publishedAt: Date | null }[] };
const toLibrarySeries = ({ episodes, id: _id, ...s }: LibrarySeries) => ({
  ...s,
  latestEpisode: episodes[0]?.number ?? null,
  lastEpisodeAt: episodes[0]?.publishedAt ?? null,
});

async function findPublishedSeries(slug: string) {
  const series = await prisma.series.findFirst({ where: { slug, status: PUBLISHED }, select: { id: true } });
  if (!series) throw new AppError(404, 'Série introuvable', 'NOT_FOUND');
  return series;
}

/** Récents, abonnements et épisodes aimés du lecteur connecté */
async function myLibrary(req: Request, res: Response) {
  const userId = req.user!.id;
  const [history, subscriptions, likes] = await Promise.all([
    prisma.readingHistory.findMany({
      where: { userId, series: { status: PUBLISHED } },
      orderBy: { readAt: 'desc' },
      take: 60,
      select: { episodeNumber: true, readAt: true, series: { select: librarySeriesSelect } },
    }),
    prisma.seriesSubscription.findMany({
      where: { userId, series: { status: PUBLISHED } },
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: { createdAt: true, series: { select: librarySeriesSelect } },
    }),
    prisma.episodeLike.findMany({
      where: { userId, episode: { status: PUBLISHED, series: { status: PUBLISHED } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        createdAt: true,
        episode: { select: { number: true, title: true, thumbnailUrl: true, pages: true, likesCount: true, series: { select: { slug: true, title: true, coverUrl: true } } } },
      },
    }),
  ]);
  res.json({
    success: true,
    data: {
      recent: history.map((h) => ({ ...toLibrarySeries(h.series), episodeNumber: h.episodeNumber, readAt: h.readAt })),
      subscriptions: subscriptions.map((s) => ({ ...toLibrarySeries(s.series), subscribedAt: s.createdAt })),
      likes: likes.map(({ createdAt, episode: { pages, thumbnailUrl, series, ...e } }) => ({
        ...e,
        seriesSlug: series.slug,
        seriesTitle: series.title,
        thumbnailUrl: thumbnailUrl ?? readPages(pages)[0]?.url ?? series.coverUrl,
        likedAt: createdAt,
      })),
    },
  });
}

const historyItem = z.object({ series: z.string().trim().min(1).max(120), number: z.coerce.number().int().min(1).max(100000), readAt: z.coerce.date().optional() });

/** Enregistre l'épisode qu'on est en train de lire (un seul « dernier épisode lu » par série) */
async function saveHistory(req: Request, res: Response) {
  const { series: slug, number } = historyItem.parse(req.body);
  const series = await findPublishedSeries(slug);
  await prisma.readingHistory.upsert({
    where: { userId_seriesId: { userId: req.user!.id, seriesId: series.id } },
    create: { userId: req.user!.id, seriesId: series.id, episodeNumber: number },
    update: { episodeNumber: number, readAt: new Date() },
  });
  res.json({ success: true, data: { ok: true } });
}

/** À la connexion : on reprend l'historique lu sans compte sur cet appareil (le plus récent l'emporte) */
async function importHistory(req: Request, res: Response) {
  const { items } = z.object({ items: z.array(historyItem).max(60) }).parse(req.body);
  const userId = req.user!.id;
  const seriesList = await prisma.series.findMany({ where: { slug: { in: items.map((i) => i.series) }, status: PUBLISHED }, select: { id: true, slug: true } });
  const idOf = new Map(seriesList.map((s) => [s.slug, s.id]));
  let imported = 0;
  for (const item of items) {
    const seriesId = idOf.get(item.series);
    if (!seriesId) continue;
    const readAt = item.readAt && item.readAt.getTime() <= Date.now() ? item.readAt : new Date();
    const current = await prisma.readingHistory.findUnique({ where: { userId_seriesId: { userId, seriesId } }, select: { readAt: true } });
    if (current && current.readAt >= readAt) continue;
    await prisma.readingHistory.upsert({
      where: { userId_seriesId: { userId, seriesId } },
      create: { userId, seriesId, episodeNumber: item.number, readAt },
      update: { episodeNumber: item.number, readAt },
    });
    imported++;
  }
  res.json({ success: true, data: { imported } });
}

async function clearHistory(req: Request, res: Response) {
  await prisma.readingHistory.deleteMany({ where: { userId: req.user!.id } });
  res.json({ success: true, data: { ok: true } });
}

/** Le lecteur est-il abonné à cette série ? (false sans compte) */
async function subscriptionStatus(req: Request, res: Response) {
  if (!req.user) return void res.json({ success: true, data: { subscribed: false } });
  const series = await findPublishedSeries(String(req.params.slug));
  const sub = await prisma.seriesSubscription.findUnique({ where: { userId_seriesId: { userId: req.user.id, seriesId: series.id } }, select: { userId: true } });
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, data: { subscribed: !!sub } });
}

const setSubscription = (on: boolean) =>
  async function (req: Request, res: Response) {
    const series = await findPublishedSeries(String(req.params.slug));
    const userId = req.user!.id;
    if (on) await prisma.seriesSubscription.createMany({ data: [{ userId, seriesId: series.id }], skipDuplicates: true });
    else await prisma.seriesSubscription.deleteMany({ where: { userId, seriesId: series.id } });
    res.json({ success: true, data: { subscribed: on } });
  };

// ---------------- Vos droits sur vos données (loi burkinabè n°037-2026/ALP, RGPD) ----------------

/** Droit d'accès : une copie de toutes les données liées au compte, en fichier JSON */
async function exportMyData(req: Request, res: Response) {
  const userId = req.user!.id;
  const [user, orders, likes, subscriptions, history, support] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { name: true, email: true, phone: true, createdAt: true, lastLoginAt: true } }),
    prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: {
        reference: true, createdAt: true, status: true, customerName: true, phone: true, email: true, city: true, district: true,
        street: true, landmark: true, addressLabel: true, latitude: true, longitude: true, items: true, subtotal: true, delivery: true,
        total: true, paymentMethod: true, paymentDetail: true,
      },
    }),
    prisma.episodeLike.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, select: { createdAt: true, episode: { select: { number: true, title: true, series: { select: { title: true } } } } } }),
    prisma.seriesSubscription.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, select: { createdAt: true, series: { select: { title: true } } } }),
    prisma.readingHistory.findMany({ where: { userId }, orderBy: { readAt: 'desc' }, select: { episodeNumber: true, readAt: true, series: { select: { title: true } } } }),
    prisma.supportTicket.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true, status: true, messages: { orderBy: { createdAt: 'asc' }, select: { sender: true, agentName: true, text: true, createdAt: true } } },
    }),
  ]);
  const data = {
    exporteLe: new Date().toISOString(),
    compte: user,
    commandes: orders,
    jaime: likes.map((l) => ({ serie: l.episode.series.title, episode: l.episode.number, titre: l.episode.title, le: l.createdAt })),
    abonnements: subscriptions.map((s) => ({ serie: s.series.title, depuis: s.createdAt })),
    historiqueDeLecture: history.map((h) => ({ serie: h.series.title, dernierEpisodeLu: h.episodeNumber, le: h.readAt })),
    conversationsSupport: support,
    noteMotDePasse: 'Votre mot de passe n’est jamais stocké en clair : seule une empreinte chiffrée (scrypt) est conservée, elle n’est donc pas incluse.',
  };
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, data });
}

/**
 * Droit à l'effacement : suppression définitive du compte (mot de passe requis).
 * Supprimés : compte, « J'aime » (compteurs mis à jour), abonnements, historique, conversations du support.
 * Commandes : détachées du compte ; pour celles terminées (livrées ou annulées), les coordonnées
 * sont effacées. Une commande en cours garde les coordonnées nécessaires à la livraison.
 */
async function deleteMyAccount(req: Request, res: Response) {
  const { password } = z.object({ password: z.string().min(1, 'Mot de passe requis').max(128) }).parse(req.body);
  const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
  if (!(await verifyPassword(password, user.passwordHash))) {
    throw new AppError(400, 'Mot de passe incorrect', 'INVALID_PASSWORD', { password: 'Mot de passe incorrect' });
  }
  await prisma.$transaction(async (tx) => {
    const likes = await tx.episodeLike.findMany({ where: { userId: user.id }, select: { episodeId: true } });
    for (const { episodeId } of likes) {
      await tx.episode.updateMany({ where: { id: episodeId, likesCount: { gt: 0 } }, data: { likesCount: { decrement: 1 } } });
    }
    await tx.order.updateMany({
      where: { userId: user.id, status: { in: ['LIVREE', 'ANNULEE'] } },
      data: { customerName: 'Compte supprimé', phone: '—', email: null, district: null, street: null, landmark: null, addressLabel: null, latitude: null, longitude: null },
    });
    // Abonnements, historique et « J'aime » partent avec le compte (suppression en cascade)
    await tx.user.delete({ where: { id: user.id } });
  });
  clearSessionCookie(res, USER_COOKIE, USER_COOKIE_PATH);
  res.json({ success: true, data: { deleted: true } });
}

const router = Router();
router.use(optionalUser, requireClientHeader);
router.post('/register', authLimiter, h(register));
router.post('/login', authLimiter, loginAccountLimiter, h(login));
router.post('/logout', h(logout));
router.get('/me', h(me));
router.put('/me', requireUser, writeLimiter, h(updateMe));
router.post('/me/password', requireUser, authLimiter, h(changePassword));
router.get('/me/orders', requireUser, h(myOrders));
router.get('/me/export', requireUser, writeLimiter, h(exportMyData));
router.delete('/me', requireUser, authLimiter, h(deleteMyAccount));
router.get('/me/library', requireUser, h(myLibrary));
router.put('/me/history', requireUser, likeLimiter, h(saveHistory));
router.post('/me/history/import', requireUser, writeLimiter, h(importHistory));
router.delete('/me/history', requireUser, writeLimiter, h(clearHistory));
router.get('/me/subscriptions/:slug', h(subscriptionStatus));
router.put('/me/subscriptions/:slug', requireUser, likeLimiter, h(setSubscription(true)));
router.delete('/me/subscriptions/:slug', requireUser, likeLimiter, h(setSubscription(false)));

export default router;
