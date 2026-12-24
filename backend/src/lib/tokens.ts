import jwt from 'jsonwebtoken';

import { env } from '../config/env';

const ISSUER = 'toon-api';
const ADMIN_AUDIENCE = 'toon-admin';
const USER_AUDIENCE = 'toon-reader';

/** Session admin : une journée de travail */
export const ADMIN_SESSION_TTL = '8h';
export const ADMIN_SESSION_MAX_AGE_MS = 8 * 60 * 60 * 1000;

/** Session lecteur : 30 jours (on reste connecté sur son téléphone) */
export const USER_SESSION_TTL = '30d';
export const USER_SESSION_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

/** La « version de session » permet de fermer toutes les sessions d'un compte (mot de passe changé, compte suspendu) */
export type AdminTokenPayload = { adminId: string; v: number };
export type UserTokenPayload = { userId: string; v: number };

export function signAdminToken(adminId: string, sessionVersion: number): string {
  return jwt.sign({ adminId, v: sessionVersion }, env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: ADMIN_SESSION_TTL,
    issuer: ISSUER,
    audience: ADMIN_AUDIENCE,
  });
}

export function verifyAdminToken(token: string): AdminTokenPayload | null {
  try {
    const d = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'], issuer: ISSUER, audience: ADMIN_AUDIENCE });
    if (typeof d === 'object' && typeof d.adminId === 'string' && typeof d.v === 'number') return { adminId: d.adminId, v: d.v };
    return null;
  } catch {
    return null;
  }
}

export function signUserToken(userId: string, sessionVersion: number): string {
  return jwt.sign({ userId, v: sessionVersion }, env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: USER_SESSION_TTL,
    issuer: ISSUER,
    audience: USER_AUDIENCE,
  });
}

export function verifyUserToken(token: string): UserTokenPayload | null {
  try {
    const d = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'], issuer: ISSUER, audience: USER_AUDIENCE });
    if (typeof d === 'object' && typeof d.userId === 'string' && typeof d.v === 'number') return { userId: d.userId, v: d.v };
    return null;
  } catch {
    return null;
  }
}
