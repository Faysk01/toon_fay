import { Router, type Request, type Response } from 'express';
import { z } from 'zod';

import { prisma } from '../../config/prisma';
import { formLimiter, likeLimiter, publicReadLimiter } from '../../middlewares/rate-limit';
import { AppError } from '../../utils/app-error';
import { asyncHandler as h } from '../../utils/async-handler';
import { makeReference } from '../../utils/reference';
import { deliveryFor, publicPostDetailSelect, publicPostSelect, publicProductSelect, publicSeriesSelect, readPages } from '../content';
import { getPublicSupportConfig } from '../support/support';
import { optionalUser, requireClientHeader, requireUser } from '../users/users';

/* =================================================================
   API publique : ce que le site affiche (séries, épisodes, boutique)
   et ce qu'il envoie (commandes)
   ================================================================= */

const router = Router();
router.use(publicReadLimiter);

const PUBLISHED = 'PUBLIE' as const;

/** Épisodes publiés visibles d'une série (sans les pages) */
const episodeSummarySelect = { number: true, title: true, thumbnailUrl: true, access: true, publishedAt: true, likesCount: true, pages: true } as const;

/** Sans vignette choisie dans l'admin, la 1re page de l'épisode sert de vignette (les pages ne sont pas envoyées) */
const toSummary = <T extends { thumbnailUrl: string | null; pages: unknown }>({ pages, ...e }: T) => ({
  ...e,
  thumbnailUrl: e.thumbnailUrl ?? readPages(pages)[0]?.url ?? null,
});

/** « J'aime » reçus ces 7 derniers jours, par série (classement « Top de la semaine ») */
async function weeklyLikesBySeries() {
  const since = new Date(Date.now() - 7 * 86_400_000);
  const byEpisode = await prisma.episodeLike.groupBy({ by: ['episodeId'], where: { createdAt: { gte: since } }, _count: true });
  if (!byEpisode.length) return new Map<string, number>();
  const episodes = await prisma.episode.findMany({
    where: { id: { in: byEpisode.map((r) => r.episodeId) }, status: PUBLISHED },
    select: { id: true, seriesId: true },
  });
  const seriesOf = new Map(episodes.map((e) => [e.id, e.seriesId]));
  const totals = new Map<string, number>();
  for (const r of byEpisode) {
    const seriesId = seriesOf.get(r.episodeId);
    if (seriesId) totals.set(seriesId, (totals.get(seriesId) ?? 0) + r._count);
  }
  return totals;
}

/** Total des « J'aime » des épisodes publiés, par série */
async function likesBySeries(seriesIds?: string[]) {
  const rows = await prisma.episode.groupBy({
    by: ['seriesId'],
    where: { status: PUBLISHED, ...(seriesIds && { seriesId: { in: seriesIds } }) },
    _sum: { likesCount: true },
  });
  return new Map(rows.map((r) => [r.seriesId, r._sum.likesCount ?? 0]));
}

/**
 * Tout le catalogue en une fois : séries publiées + derniers épisodes.
 * Le site le met en cache et le reçoit à nouveau après chaque modification dans l'admin.
 */
// Support : assistant, questions fréquentes, WhatsApp (réglés dans l'admin)
router.get('/support', h(getPublicSupportConfig));

router.get(
  '/catalog',
  h(async (_req: Request, res: Response) => {
    const [series, latest] = await Promise.all([
      prisma.series.findMany({
        where: { status: PUBLISHED },
        orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
        select: {
          ...publicSeriesSelect,
          id: true,
          _count: { select: { episodes: { where: { status: PUBLISHED } } } },
          // Dernier épisode publié : badge « Nouvel épisode » sur les cartes
          episodes: { where: { status: PUBLISHED }, orderBy: { publishedAt: 'desc' }, take: 1, select: { publishedAt: true } },
        },
      }),
      prisma.episode.findMany({
        where: { status: PUBLISHED, series: { status: PUBLISHED } },
        orderBy: { publishedAt: 'desc' },
        take: 8,
        select: { ...episodeSummarySelect, series: { select: { slug: true, title: true, coverUrl: true } } },
      }),
    ]);
    const [likes, weekly] = await Promise.all([likesBySeries(), weeklyLikesBySeries()]);
    res.json({
      success: true,
      data: {
        series: series.map(({ _count, episodes, id, ...s }) => ({
          ...s,
          episodeCount: _count.episodes,
          likesCount: likes.get(id) ?? 0,
          weeklyLikes: weekly.get(id) ?? 0,
          lastEpisodeAt: episodes[0]?.publishedAt ?? null,
        })),
        latestEpisodes: latest.map(toSummary),
      },
    });
  }),
);

/** Toutes les mises à jour : les épisodes publiés, du plus récent au plus ancien, par pages de 24 */
router.get(
  '/episodes',
  h(async (req: Request, res: Response) => {
    const limit = 24;
    const page = Math.max(1, Math.min(500, Number(req.query.page) || 1));
    const where = { status: PUBLISHED, series: { status: PUBLISHED } };
    const [total, items] = await Promise.all([
      prisma.episode.count({ where }),
      prisma.episode.findMany({
        where,
        orderBy: [{ publishedAt: 'desc' }, { number: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
        select: { ...episodeSummarySelect, series: { select: { slug: true, title: true, coverUrl: true, genres: true } } },
      }),
    ]);
    res.json({ success: true, data: { items: items.map(toSummary), page, pages: Math.max(1, Math.ceil(total / limit)), total } });
  }),
);

/** Une série et la liste de ses épisodes publiés */
router.get(
  '/series/:slug',
  h(async (req: Request, res: Response) => {
    const series = await prisma.series.findFirst({
      where: { slug: String(req.params.slug), status: PUBLISHED },
      select: { ...publicSeriesSelect, episodes: { where: { status: PUBLISHED }, orderBy: { number: 'desc' }, select: episodeSummarySelect } },
    });
    if (!series) throw new AppError(404, 'Série introuvable', 'NOT_FOUND');
    const episodes = series.episodes.map(toSummary);
    const likesCount = episodes.reduce((sum, e) => sum + e.likesCount, 0);
    const lastEpisodeAt = episodes.reduce<Date | null>((d, e) => (e.publishedAt && (!d || e.publishedAt > d) ? e.publishedAt : d), null);
    res.json({ success: true, data: { ...series, episodes, likesCount, lastEpisodeAt } });
  }),
);

/**
 * Un épisode à lire. Les épisodes « Membres » demandent un compte lecteur :
 * sans session, on renvoie les infos de l'épisode mais pas ses pages.
 */
router.get(
  '/series/:slug/episodes/:number',
  optionalUser,
  h(async (req: Request, res: Response) => {
    const number = Number(req.params.number);
    if (!Number.isInteger(number) || number < 1) throw new AppError(404, 'Épisode introuvable', 'NOT_FOUND');
    const series = await prisma.series.findFirst({ where: { slug: String(req.params.slug), status: PUBLISHED }, select: { id: true, slug: true, title: true, coverUrl: true } });
    if (!series) throw new AppError(404, 'Série introuvable', 'NOT_FOUND');
    const episode = await prisma.episode.findFirst({ where: { seriesId: series.id, number, status: PUBLISHED } });
    if (!episode) throw new AppError(404, 'Épisode introuvable', 'NOT_FOUND');

    const [prev, next] = await Promise.all([
      prisma.episode.findFirst({ where: { seriesId: series.id, status: PUBLISHED, number: { lt: number } }, orderBy: { number: 'desc' }, select: { number: true } }),
      prisma.episode.findFirst({ where: { seriesId: series.id, status: PUBLISHED, number: { gt: number } }, orderBy: { number: 'asc' }, select: { number: true } }),
    ]);

    const locked = episode.access === 'MEMBRES' && !req.user;
    res.json({
      success: true,
      data: {
        series: { slug: series.slug, title: series.title, coverUrl: series.coverUrl },
        episode: { number: episode.number, title: episode.title, access: episode.access, publishedAt: episode.publishedAt, likesCount: episode.likesCount },
        pages: locked ? [] : readPages(episode.pages).map((p) => p.url),
        locked,
        prev: prev?.number ?? null,
        next: next?.number ?? null,
      },
    });
  }),
);

// ---------------- « J'aime » ----------------

/** L'épisode publié visé par l'adresse /series/:slug/episodes/:number */
async function findPublishedEpisode(req: Request) {
  const number = Number(req.params.number);
  if (!Number.isInteger(number) || number < 1) throw new AppError(404, 'Épisode introuvable', 'NOT_FOUND');
  const episode = await prisma.episode.findFirst({
    where: { number, status: PUBLISHED, series: { slug: String(req.params.slug), status: PUBLISHED } },
    select: { id: true, likesCount: true },
  });
  if (!episode) throw new AppError(404, 'Épisode introuvable', 'NOT_FOUND');
  return episode;
}

/**
 * « J'aime » à jour de toute une série : total, compteur par épisode, et épisodes déjà aimés
 * par le lecteur connecté. Non mis en cache : la page de la série, elle, l'est (ISR).
 */
router.get(
  '/series/:slug/likes',
  optionalUser,
  h(async (req: Request, res: Response) => {
    const episodes = await prisma.episode.findMany({
      where: { status: PUBLISHED, series: { slug: String(req.params.slug), status: PUBLISHED } },
      select: { id: true, number: true, likesCount: true },
    });
    const likedRows = req.user && episodes.length
      ? await prisma.episodeLike.findMany({ where: { userId: req.user.id, episodeId: { in: episodes.map((e) => e.id) } }, select: { episodeId: true } })
      : [];
    const likedIds = new Set(likedRows.map((l) => l.episodeId));
    res.set('Cache-Control', 'no-store');
    res.json({
      success: true,
      data: {
        total: episodes.reduce((sum, e) => sum + e.likesCount, 0),
        counts: Object.fromEntries(episodes.map((e) => [e.number, e.likesCount])),
        liked: episodes.filter((e) => likedIds.has(e.id)).map((e) => e.number),
      },
    });
  }),
);

/** Nombre de « J'aime » à jour + si le lecteur connecté a déjà aimé (non mis en cache) */
router.get(
  '/series/:slug/episodes/:number/like',
  optionalUser,
  h(async (req: Request, res: Response) => {
    const episode = await findPublishedEpisode(req);
    const liked = req.user
      ? !!(await prisma.episodeLike.findUnique({ where: { userId_episodeId: { userId: req.user.id, episodeId: episode.id } }, select: { userId: true } }))
      : false;
    res.set('Cache-Control', 'no-store');
    res.json({ success: true, data: { liked, likesCount: episode.likesCount } });
  }),
);

/**
 * Aimer (PUT) ou ne plus aimer (DELETE) un épisode. Compte lecteur obligatoire.
 * Un lecteur ne compte qu'une fois par épisode ; le compteur est mis à jour dans la même transaction.
 */
const setLike = (like: boolean) =>
  h(async (req: Request, res: Response) => {
    const episode = await findPublishedEpisode(req);
    const userId = req.user!.id;
    const likesCount = await prisma.$transaction(async (tx) => {
      if (like) {
        const { count } = await tx.episodeLike.createMany({ data: [{ userId, episodeId: episode.id }], skipDuplicates: true });
        if (count) return (await tx.episode.update({ where: { id: episode.id }, data: { likesCount: { increment: 1 } }, select: { likesCount: true } })).likesCount;
      } else {
        const { count } = await tx.episodeLike.deleteMany({ where: { userId, episodeId: episode.id } });
        if (count) return (await tx.episode.update({ where: { id: episode.id }, data: { likesCount: { decrement: 1 } }, select: { likesCount: true } })).likesCount;
      }
      return episode.likesCount;
    });
    res.json({ success: true, data: { liked: like, likesCount } });
  });

router.put('/series/:slug/episodes/:number/like', likeLimiter, optionalUser, requireClientHeader, requireUser, setLike(true));
router.delete('/series/:slug/episodes/:number/like', likeLimiter, optionalUser, requireClientHeader, requireUser, setLike(false));

/** Annonces « À la une » et « À savoir » */
router.get(
  '/posts',
  h(async (_req: Request, res: Response) => {
    const posts = await prisma.post.findMany({ where: { status: PUBLISHED }, orderBy: [{ position: 'asc' }, { createdAt: 'desc' }], select: publicPostSelect });
    res.json({ success: true, data: posts });
  }),
);

/** Un article « À la une » / « À savoir » (page de lecture) */
router.get(
  '/posts/:slug',
  h(async (req: Request, res: Response) => {
    const slug = String(req.params.slug).slice(0, 120);
    const post = await prisma.post.findFirst({ where: { slug, status: PUBLISHED }, select: publicPostDetailSelect });
    if (!post) throw new AppError(404, 'Article introuvable', 'NOT_FOUND');
    res.json({ success: true, data: post });
  }),
);

/** Univers de la boutique (cartes sous le carrousel), avec le nombre de produits */
const publicCollectionSelect = {
  slug: true, title: true, description: true, buttonText: true, theme: true, imageUrl: true, productBgUrl: true,
} as const;

router.get(
  '/collections',
  h(async (_req: Request, res: Response) => {
    const items = await prisma.shopCollection.findMany({
      where: { status: PUBLISHED },
      orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
      select: { ...publicCollectionSelect, _count: { select: { products: { where: { isPublished: true } } } } },
    });
    res.json({ success: true, data: items.map(({ _count, ...c }) => ({ ...c, productCount: _count.products })) });
  }),
);

/** Un univers et ses produits publiés (affichés avec le fond propre à l'univers) */
router.get(
  '/collections/:slug',
  h(async (req: Request, res: Response) => {
    const collection = await prisma.shopCollection.findFirst({
      where: { slug: String(req.params.slug), status: PUBLISHED },
      select: { ...publicCollectionSelect, products: { where: { isPublished: true }, orderBy: [{ position: 'asc' }, { createdAt: 'desc' }], select: publicProductSelect } },
    });
    if (!collection) throw new AppError(404, 'Univers introuvable', 'NOT_FOUND');
    res.json({ success: true, data: collection });
  }),
);

/** Produits de la boutique */
router.get(
  '/products',
  h(async (_req: Request, res: Response) => {
    const products = await prisma.product.findMany({ where: { isPublished: true }, orderBy: [{ position: 'asc' }, { createdAt: 'desc' }], select: publicProductSelect });
    res.json({ success: true, data: products });
  }),
);

router.get(
  '/products/:slug',
  h(async (req: Request, res: Response) => {
    const product = await prisma.product.findFirst({ where: { slug: String(req.params.slug), isPublished: true }, select: publicProductSelect });
    if (!product) throw new AppError(404, 'Produit introuvable', 'NOT_FOUND');
    res.json({ success: true, data: product });
  }),
);

// ---------------- Commandes ----------------

const OPERATORS = ['Orange Money', 'Moov Money', 'Wave', 'Telecel Money'] as const;

const orderSchema = z.object({
  items: z
    .array(z.object({ slug: z.string().trim().max(120), quantity: z.number().int().min(1).max(99) }))
    .min(1, 'Votre panier est vide')
    .max(50),
  customer: z.object({
    name: z.string().trim().min(2, 'Indiquez le nom du destinataire').max(80),
    phone: z.string().trim().min(8, 'Numéro de téléphone invalide').max(30),
    email: z.union([z.email('Email invalide').trim().toLowerCase().max(120), z.literal('')]).optional(),
    city: z.string().trim().min(2, 'Indiquez la ville').max(60),
    district: z.string().trim().max(80).optional(),
    street: z.string().trim().max(160).optional(),
    landmark: z.string().trim().max(300).optional(),
    label: z.string().trim().max(30).optional(),
    latitude: z.number().min(-90).max(90).nullable().optional(),
    longitude: z.number().min(-180).max(180).nullable().optional(),
  }),
  payment: z.object({
    method: z.enum(['MOBILE_MONEY', 'LIVRAISON', 'VIREMENT']),
    operator: z.enum(OPERATORS).optional(),
    phone: z.string().trim().max(30).optional(),
  }),
});

/**
 * Nouvelle commande. Les prix sont TOUJOURS recalculés ici à partir de la base :
 * le navigateur n'envoie que les produits et les quantités.
 * Paiement Mobile Money : SIMULATION pour l'instant (le statut passe directement à « payée »).
 */
router.post(
  '/orders',
  formLimiter,
  optionalUser,
  requireClientHeader,
  h(async (req: Request, res: Response) => {
    const d = orderSchema.parse(req.body);
    const c = d.customer;
    if ((c.latitude == null || c.longitude == null) && !c.street?.trim()) {
      throw new AppError(400, 'Indiquez votre position sur la carte ou une adresse', 'ADDRESS_REQUIRED', { street: 'Indiquez votre position sur la carte ou une adresse' });
    }
    if (d.payment.method === 'MOBILE_MONEY' && (!d.payment.operator || (d.payment.phone ?? '').replace(/\D/g, '').length < 8)) {
      throw new AppError(400, 'Choisissez votre opérateur et le numéro Mobile Money', 'PAYMENT_REQUIRED');
    }

    // Regroupe les quantités d'un même produit
    const wanted = new Map<string, number>();
    for (const it of d.items) wanted.set(it.slug, Math.min(99, (wanted.get(it.slug) ?? 0) + it.quantity));
    const products = await prisma.product.findMany({ where: { slug: { in: [...wanted.keys()] }, isPublished: true } });
    // Les produits vendus par WhatsApp (snacks, fait maison) ne passent jamais par le panier
    const missing = [...wanted.keys()].filter((slug) => !products.find((p) => p.slug === slug && p.inStock && !p.sellerWhatsapp));
    if (missing.length) {
      throw new AppError(409, 'Un produit de votre panier n’est plus disponible. Retirez-le puis réessayez.', 'PRODUCT_UNAVAILABLE', { items: missing.join(',') });
    }

    const items = products.map((p) => ({ productId: p.id, slug: p.slug, name: p.name, price: p.price, quantity: wanted.get(p.slug)!, imageUrl: p.imageUrl }));
    const subtotal = items.reduce((n, i) => n + i.price * i.quantity, 0);
    const delivery = deliveryFor(subtotal);
    const method = d.payment.method;
    const paymentDetail =
      method === 'MOBILE_MONEY' ? `${d.payment.operator} · ${d.payment.phone}` : method === 'LIVRAISON' ? 'Paiement à la livraison' : 'Virement bancaire';
    const status = method === 'MOBILE_MONEY' ? 'PAYEE' : method === 'LIVRAISON' ? 'A_PAYER_LIVRAISON' : 'ATTENTE_VIREMENT';

    // Référence unique (on réessaie en cas de collision, très rare)
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const order = await prisma.order.create({
          data: {
            reference: makeReference('CMD'),
            userId: req.user?.id ?? null,
            customerName: c.name,
            phone: c.phone,
            email: c.email || null,
            city: c.city,
            district: c.district || null,
            street: c.street || null,
            landmark: c.landmark || null,
            addressLabel: c.label || null,
            latitude: c.latitude ?? null,
            longitude: c.longitude ?? null,
            items,
            subtotal,
            delivery,
            total: subtotal + delivery,
            paymentMethod: method,
            paymentDetail,
            status,
          },
          select: { reference: true, createdAt: true, items: true, subtotal: true, delivery: true, total: true, paymentMethod: true, paymentDetail: true, status: true },
        });
        return res.status(201).json({ success: true, data: order });
      } catch (e) {
        if ((e as { code?: string }).code === 'P2002' && attempt < 4) continue;
        throw e;
      }
    }
  }),
);

export default router;
