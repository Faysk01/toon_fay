import { Router, type NextFunction, type Request, type RequestHandler, type Response } from 'express';

import { authLimiter, loginAccountLimiter, writeLimiter } from '../../middlewares/rate-limit';
import { asyncHandler as h } from '../../utils/async-handler';
import * as acc from './accounts';
import { requireAdmin, requirePasswordChanged, requireSuperAdmin } from './admin.middleware';
import * as auth from './auth';
import * as cat from './catalog';
import * as shop from './shop';
import * as support from '../support/support';

const router = Router();
const w: RequestHandler = writeLimiter;

// Déconnexion : on note dans l'audit qui se déconnecte si la session est encore valide
const optionalAdmin = (req: Request, res: Response, next: NextFunction) => requireAdmin(req, res, () => next());

// ---------- Session ----------
router.post('/auth/login', authLimiter, loginAccountLimiter, h(auth.login));
router.post('/auth/logout', optionalAdmin, h(auth.logout));
router.get('/auth/me', requireAdmin, h(auth.me));
router.post('/auth/password', requireAdmin, authLimiter, h(auth.changePassword));

// ---------- Tout ce qui suit : admin connecté avec son propre mot de passe ----------
router.use(requireAdmin, requirePasswordChanged);

router.get('/stats', h(acc.stats));
router.get('/options', h(cat.options));
router.post('/uploads/signature', w, h(cat.uploadSignature));

// Séries et épisodes
router.get('/series', h(cat.listSeries));
router.post('/series', w, h(cat.createSeries));
router.post('/series/reorder', w, h(cat.reorderSeries));
router.get('/series/:id', h(cat.getSeries));
router.put('/series/:id', w, h(cat.updateSeries));
router.delete('/series/:id', w, h(cat.deleteSeries));
router.post('/series/:id/episodes', w, h(cat.createEpisode));
router.get('/episodes/:id', h(cat.getEpisode));
router.put('/episodes/:id', w, h(cat.updateEpisode));
router.delete('/episodes/:id', w, h(cat.deleteEpisode));

// Annonces
router.get('/posts', h(shop.listPosts));
router.post('/posts', w, h(shop.createPost));
router.post('/posts/reorder', w, h(shop.reorderPosts));
router.put('/posts/:id', w, h(shop.updatePost));
router.delete('/posts/:id', w, h(shop.deletePost));

// Produits
router.get('/products', h(shop.listProducts));
router.post('/products', w, h(shop.createProduct));
router.post('/products/reorder', w, h(shop.reorderProducts));
router.put('/products/:id', w, h(shop.updateProduct));
router.delete('/products/:id', w, h(shop.deleteProduct));

// Commandes
router.get('/collections', h(shop.listCollections));
router.post('/collections', w, h(shop.createCollection));
router.post('/collections/reorder', w, h(shop.reorderCollections));
router.put('/collections/:id', w, h(shop.updateCollection));
router.delete('/collections/:id', w, h(shop.deleteCollection));

router.get('/orders', h(shop.listOrders));
router.get('/orders/:id', h(shop.getOrder));
router.patch('/orders/:id', w, h(shop.updateOrder));

// Lecteurs
router.get('/users', h(shop.listUsers));
router.patch('/users/:id/status', w, h(shop.setUserStatus));

// ---------- Super admin ----------
// Support : conversations avec les lecteurs + réglages (assistant, WhatsApp, questions)
router.get('/support/counts', h(support.supportCounts));
router.get('/support/tickets', h(support.listTickets));
router.get('/support/tickets/:id', h(support.getTicket));
router.post('/support/tickets/:id/assign', w, h(support.assignTicket));
router.post('/support/tickets/:id/messages', w, h(support.sendAgentMessage));
router.post('/support/tickets/:id/resolve', w, h(support.resolveTicket));
router.post('/support/tickets/:id/read', h(support.markReadByAgent));
router.get('/support/config', h(support.adminGetConfig));
router.put('/support/config', w, h(support.adminUpdateConfig));

router.get('/admins', requireSuperAdmin, h(acc.listAdmins));
router.post('/admins', requireSuperAdmin, w, h(acc.createAdmin));
router.post('/admins/:id/reset-password', requireSuperAdmin, w, h(acc.resetAdminPassword));
router.patch('/admins/:id/status', requireSuperAdmin, w, h(acc.setAdminStatus));
router.get('/audit', requireSuperAdmin, h(acc.auditLog));

export default router;
