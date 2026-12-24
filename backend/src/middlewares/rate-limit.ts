import type { Request } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';

const msg = (message: string) => ({ success: false, code: 'TOO_MANY_REQUESTS', message });
const base = { standardHeaders: true, legacyHeaders: false } as const;

/**
 * Adresse IP du visiteur.
 * Le site (Vercel) relaie les appels des lecteurs vers l'API : sans cela, tous les lecteurs
 * auraient l'IP de Vercel. On prend donc la 1re adresse de « x-forwarded-for » (le vrai visiteur).
 */
function visitorKey(req: Request): string {
  const forwarded = String(req.headers['x-forwarded-for'] ?? '').split(',')[0]?.trim();
  return ipKeyGenerator(forwarded || req.ip || 'inconnu');
}

/** Commandes du site public : 15 par heure et par visiteur (anti-spam) */
export const formLimiter = rateLimit({ ...base, windowMs: 60 * 60 * 1000, limit: 15, keyGenerator: visitorKey, message: msg('Trop de commandes envoyées. Réessayez plus tard.') });

/** Lecture du contenu public */
export const publicReadLimiter = rateLimit({ ...base, windowMs: 60 * 1000, limit: 600, keyGenerator: visitorKey, message: msg('Trop de requêtes.') });

/** Connexion / inscription : 10 essais / 15 min par visiteur */
export const authLimiter = rateLimit({ ...base, windowMs: 15 * 60 * 1000, limit: 10, keyGenerator: visitorKey, message: msg('Trop de tentatives. Réessayez dans quelques minutes.') });

/** Connexion : 5 échecs / 15 min par EMAIL, même si l'attaquant change d'IP */
export const loginAccountLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `login:${req.baseUrl}:${String(req.body?.email ?? '').trim().toLowerCase()}`,
  message: { success: false, code: 'TOO_MANY_ATTEMPTS', message: 'Trop de tentatives sur ce compte. Réessayez dans 15 minutes.' },
});

/** Modifications */
/** « J'aime » : 60 clics par minute et par visiteur */
export const likeLimiter = rateLimit({ ...base, windowMs: 60 * 1000, limit: 60, keyGenerator: visitorKey, message: msg('Trop de clics. Réessayez dans un instant.') });

export const writeLimiter = rateLimit({ ...base, windowMs: 15 * 60 * 1000, limit: 300, keyGenerator: visitorKey, message: msg('Trop de requêtes. Réessayez plus tard.') });
