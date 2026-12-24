import { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';

import { prisma } from '../../config/prisma';
import { hashPassword, USER_DUMMY_HASH, verifyPassword } from '../../lib/password';
import { signUserToken, USER_SESSION_MAX_AGE_MS, verifyUserToken } from '../../lib/tokens';
import { authLimiter, loginAccountLimiter, writeLimiter } from '../../middlewares/rate-limit';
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

const router = Router();
router.use(optionalUser, requireClientHeader);
router.post('/register', authLimiter, h(register));
router.post('/login', authLimiter, loginAccountLimiter, h(login));
router.post('/logout', h(logout));
router.get('/me', h(me));
router.put('/me', requireUser, writeLimiter, h(updateMe));
router.post('/me/password', requireUser, authLimiter, h(changePassword));
router.get('/me/orders', requireUser, h(myOrders));

export default router;
