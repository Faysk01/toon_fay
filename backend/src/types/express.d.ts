import 'express';

declare global {
  namespace Express {
    interface Request {
      admin?: { id: string; role: 'SUPER_ADMIN' | 'ADMIN'; mustChangePassword: boolean; label: string };
      /** Lecteur connecté sur le site public (facultatif) */
      user?: { id: string; name: string; email: string };
    }
  }
}

export {};
