import type { Request, Response } from 'express';
import { z } from 'zod';

import { prisma } from '../../config/prisma';
import { deleteImage } from '../../lib/cloudinary';
import { refreshPublicSite } from '../../lib/revalidate';
import { AppError } from '../../utils/app-error';
import { imageUrl, publicId, slugify, slugRule } from '../content';
import { audit, paged, paging, str, sentOnly } from './admin.middleware';

/* =================================================================
   Boutique : annonces, produits, commandes — et lecteurs inscrits
   ================================================================= */

// ---------------- Annonces (« À la une », « À savoir ») ----------------

const linkRule = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === '' || v.startsWith('/') || /^https:\/\//.test(v), 'Lien invalide : commencez par / (page du site) ou https://')
  .nullable()
  .optional();

const dateRule = z
  .string()
  .trim()
  .refine((v) => v === '' || /^\d{4}-\d{2}-\d{2}$/.test(v), 'Date invalide (AAAA-MM-JJ)')
  .nullable()
  .optional();
const sourceRule = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === '' || /^https:\/\//.test(v), 'Lien de la source invalide : commencez par https://')
  .nullable()
  .optional();
const optText = (max: number) => z.string().trim().max(max).nullable().optional();

const postSchema = z.object({
  kind: z.enum(['A_LA_UNE', 'A_SAVOIR']),
  title: z.string().trim().min(2, 'Titre requis').max(140),
  description: optText(400),
  body: optText(20000),
  category: optText(40),
  slug: slugRule.optional().or(z.literal('')),
  imageUrl,
  imagePublicId: publicId,
  buttonText: optText(40),
  linkUrl: linkRule,
  eventDate: dateRule,
  eventEndDate: dateRule,
  eventTime: optText(60),
  location: optText(120),
  sourceName: optText(80),
  sourceUrl: sourceRule,
  publishedAt: dateRule,
  status: z.enum(['BROUILLON', 'PUBLIE']).optional(),
});
type PostInput = Partial<z.infer<typeof postSchema>>;

/** Convertit le formulaire en données de base : textes vides → null, dates « AAAA-MM-JJ » → Date */
function postData(d: PostInput) {
  const { slug: _slug, eventDate, eventEndDate, publishedAt, ...rest } = d;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rest)) if (v !== undefined) out[k] = typeof v === 'string' && v === '' && k !== 'title' && k !== 'imageUrl' ? null : v;
  const day = (v: string | null | undefined) => (v ? new Date(`${v}T00:00:00Z`) : null);
  if (eventDate !== undefined) out.eventDate = day(eventDate);
  if (eventEndDate !== undefined) out.eventEndDate = day(eventEndDate);
  if (publishedAt !== undefined && publishedAt) out.publishedAt = day(publishedAt);
  return out;
}

async function uniquePostSlug(base: string, ignoreId?: string) {
  const root = slugify(base) || 'article';
  let slug = root;
  for (let i = 2; await prisma.post.findFirst({ where: { slug, ...(ignoreId && { id: { not: ignoreId } }) }, select: { id: true } }); i++) slug = `${root}-${i}`;
  return slug;
}

function checkDates(eventDate?: string | null, eventEndDate?: string | null) {
  if (eventDate && eventEndDate && eventEndDate < eventDate) {
    throw new AppError(400, 'La date de fin doit venir après la date de début', 'VALIDATION', { eventEndDate: 'Avant la date de début' });
  }
}

export async function listPosts(_req: Request, res: Response) {
  const items = await prisma.post.findMany({ orderBy: [{ kind: 'asc' }, { position: 'asc' }, { createdAt: 'desc' }] });
  res.json({ success: true, data: items });
}

export async function createPost(req: Request, res: Response) {
  const d = postSchema.parse(req.body);
  checkDates(d.eventDate, d.eventEndDate);
  if (d.slug && (await prisma.post.findUnique({ where: { slug: d.slug } }))) throw new AppError(409, 'Cette adresse est déjà utilisée', 'SLUG_TAKEN', { slug: 'Déjà utilisée' });
  const slug = d.slug || (await uniquePostSlug(d.title));
  const min = await prisma.post.aggregate({ where: { kind: d.kind }, _min: { position: true } });
  const post = await prisma.post.create({
    data: { status: 'PUBLIE', ...(postData(d) as { kind: 'A_LA_UNE' | 'A_SAVOIR'; title: string; imageUrl: string }), slug, position: (min._min.position ?? 1) - 1 },
  });
  await audit(req, 'POST_CREATED', { type: 'POST', id: post.id, label: post.title });
  refreshPublicSite();
  res.status(201).json({ success: true, data: post });
}

export async function updatePost(req: Request, res: Response) {
  const id = String(req.params.id);
  const before = await prisma.post.findUnique({ where: { id } });
  if (!before) throw new AppError(404, 'Annonce introuvable', 'NOT_FOUND');
  const d = sentOnly(postSchema.partial().parse(req.body), req.body);
  const toDay = (x: Date | null) => (x ? x.toISOString().slice(0, 10) : null);
  checkDates(d.eventDate !== undefined ? d.eventDate : toDay(before.eventDate), d.eventEndDate !== undefined ? d.eventEndDate : toDay(before.eventEndDate));
  let slug: string | undefined;
  if (d.slug && d.slug !== before.slug) {
    if (await prisma.post.findUnique({ where: { slug: d.slug } })) throw new AppError(409, 'Cette adresse est déjà utilisée', 'SLUG_TAKEN', { slug: 'Déjà utilisée' });
    slug = d.slug;
  } else if (!before.slug) slug = await uniquePostSlug(d.title ?? before.title, id);
  const post = await prisma.post.update({ where: { id }, data: { ...postData(d), ...(slug && { slug }) } });
  if (d.imageUrl && before.imagePublicId && before.imagePublicId !== d.imagePublicId) await deleteImage(before.imagePublicId);
  await audit(req, 'POST_UPDATED', { type: 'POST', id, label: post.title });
  refreshPublicSite();
  res.json({ success: true, data: post });
}

export async function deletePost(req: Request, res: Response) {
  const post = await prisma.post.delete({ where: { id: String(req.params.id) } });
  await deleteImage(post.imagePublicId);
  await audit(req, 'POST_DELETED', { type: 'POST', id: post.id, label: post.title });
  refreshPublicSite();
  res.json({ success: true, data: { ok: true } });
}

export async function reorderPosts(req: Request, res: Response) {
  const { ids } = z.object({ ids: z.array(z.string().uuid()).max(500) }).parse(req.body);
  await prisma.$transaction(ids.map((id, position) => prisma.post.update({ where: { id }, data: { position } })));
  refreshPublicSite();
  res.json({ success: true, data: { ok: true } });
}

// ---------------- Produits ----------------

const productSchema = z.object({
  name: z.string().trim().min(2, 'Nom requis').max(120),
  slug: slugRule.optional(),
  description: z.string().trim().min(5, 'Description requise').max(3000),
  price: z.number().int('Prix en FCFA, sans virgule').min(0).max(100_000_000),
  category: z.string().trim().min(2, 'Catégorie requise').max(40),
  brand: z.string().trim().max(60).nullable().optional(),
  tag: z.string().trim().max(20).nullable().optional(),
  imageUrl,
  imagePublicId: publicId,
  highlights: z.array(z.string().trim().min(1).max(120)).max(8).default([]),
  specs: z.array(z.tuple([z.string().trim().min(1).max(60), z.string().trim().min(1).max(120)])).max(20).default([]),
  warranty: z.string().trim().max(60).nullable().optional(),
  // Vente par WhatsApp (snacks, fait maison) : numéro avec indicatif, chiffres seulement
  sellerName: z.string().trim().max(60).nullable().optional(),
  sellerWhatsapp: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s+()-]/g, ''))
    .refine((v) => v === '' || /^\d{8,15}$/.test(v), 'Numéro WhatsApp : indicatif + numéro, ex. 22670000000')
    .transform((v) => v || null)
    .nullable()
    .optional(),
  unit: z.string().trim().max(40).nullable().optional(),
  inStock: z.boolean().default(true),
  isPublished: z.boolean().default(true),
  inTrending: z.boolean().default(false),
  inSelection: z.boolean().default(false),
});

async function uniqueProductSlug(base: string, ignoreId?: string) {
  const root = slugify(base) || 'produit';
  let slug = root;
  for (let i = 2; await prisma.product.findFirst({ where: { slug, ...(ignoreId && { id: { not: ignoreId } }) }, select: { id: true } }); i++) slug = `${root}-${i}`;
  return slug;
}

export async function listProducts(req: Request, res: Response) {
  const q = str(req.query.q);
  const items = await prisma.product.findMany({
    where: q ? { OR: [{ name: { contains: q, mode: 'insensitive' } }, { brand: { contains: q, mode: 'insensitive' } }, { category: { contains: q, mode: 'insensitive' } }] } : undefined,
    orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
  });
  res.json({ success: true, data: items });
}

export async function createProduct(req: Request, res: Response) {
  const d = productSchema.parse(req.body);
  if (d.slug && (await prisma.product.findUnique({ where: { slug: d.slug } }))) throw new AppError(409, 'Cet identifiant est déjà utilisé', 'SLUG_TAKEN', { slug: 'Déjà utilisé' });
  const slug = d.slug ?? (await uniqueProductSlug(d.name));
  const min = await prisma.product.aggregate({ _min: { position: true } });
  const product = await prisma.product.create({ data: { ...d, slug, position: (min._min.position ?? 1) - 1 } });
  await audit(req, 'PRODUCT_CREATED', { type: 'PRODUCT', id: product.id, label: product.name }, { price: product.price });
  refreshPublicSite();
  res.status(201).json({ success: true, data: product });
}

export async function updateProduct(req: Request, res: Response) {
  const id = String(req.params.id);
  const before = await prisma.product.findUnique({ where: { id } });
  if (!before) throw new AppError(404, 'Produit introuvable', 'NOT_FOUND');
  const d = sentOnly(productSchema.partial().parse(req.body), req.body);
  if (d.slug && d.slug !== before.slug && (await prisma.product.findUnique({ where: { slug: d.slug } }))) {
    throw new AppError(409, 'Cet identifiant est déjà utilisé', 'SLUG_TAKEN', { slug: 'Déjà utilisé' });
  }
  const product = await prisma.product.update({ where: { id }, data: d });
  if (d.imageUrl && before.imagePublicId && before.imagePublicId !== d.imagePublicId) await deleteImage(before.imagePublicId);
  await audit(req, 'PRODUCT_UPDATED', { type: 'PRODUCT', id, label: product.name }, before.price !== product.price ? { ancienPrix: before.price, nouveauPrix: product.price } : undefined);
  refreshPublicSite();
  res.json({ success: true, data: product });
}

export async function deleteProduct(req: Request, res: Response) {
  const product = await prisma.product.delete({ where: { id: String(req.params.id) } });
  await deleteImage(product.imagePublicId);
  await audit(req, 'PRODUCT_DELETED', { type: 'PRODUCT', id: product.id, label: product.name });
  refreshPublicSite();
  res.json({ success: true, data: { ok: true } });
}

export async function reorderProducts(req: Request, res: Response) {
  const { ids } = z.object({ ids: z.array(z.string().uuid()).max(1000) }).parse(req.body);
  await prisma.$transaction(ids.map((id, position) => prisma.product.update({ where: { id }, data: { position } })));
  refreshPublicSite();
  res.json({ success: true, data: { ok: true } });
}

// ---------------- Univers de la boutique (cartes sous le carrousel) ----------------

const COLLECTION_THEMES = ['SOMBRE', 'ORANGE', 'VERT', 'CLAIR'] as const;

const collectionSchema = z.object({
  title: z.string().trim().min(2, 'Titre requis').max(60),
  slug: slugRule.optional(),
  description: z.string().trim().max(300).nullable().optional(),
  buttonText: z.string().trim().min(1, 'Texte du bouton requis').max(30).default('Découvrir'),
  theme: z.enum(COLLECTION_THEMES).default('SOMBRE'),
  imageUrl,
  imagePublicId: publicId,
  productBgUrl: imageUrl.nullable().optional(),
  productBgPublicId: publicId,
  status: z.enum(['BROUILLON', 'PUBLIE']).default('PUBLIE'),
  /** Produits rangés dans cet univers, dans l'ordre choisi */
  productIds: z.array(z.string().uuid()).max(300).default([]),
});

async function uniqueCollectionSlug(base: string, ignoreId?: string) {
  const root = slugify(base) || 'univers';
  let slug = root;
  for (let i = 2; await prisma.shopCollection.findFirst({ where: { slug, ...(ignoreId && { id: { not: ignoreId } }) }, select: { id: true } }); i++) slug = `${root}-${i}`;
  return slug;
}

const collectionInclude = { products: { select: { id: true } } } as const;
const withProductIds = <T extends { products: { id: string }[] }>({ products, ...c }: T) => ({ ...c, productIds: products.map((p) => p.id) });

export async function listCollections(_req: Request, res: Response) {
  const items = await prisma.shopCollection.findMany({ orderBy: [{ position: 'asc' }, { createdAt: 'desc' }], include: collectionInclude });
  res.json({ success: true, data: items.map(withProductIds) });
}

export async function createCollection(req: Request, res: Response) {
  const { productIds, ...d } = collectionSchema.parse(req.body);
  if (d.slug && (await prisma.shopCollection.findUnique({ where: { slug: d.slug } }))) throw new AppError(409, 'Cet identifiant est déjà utilisé', 'SLUG_TAKEN', { slug: 'Déjà utilisé' });
  const slug = d.slug ?? (await uniqueCollectionSlug(d.title));
  const max = await prisma.shopCollection.aggregate({ _max: { position: true } });
  const collection = await prisma.shopCollection.create({
    data: { ...d, slug, position: (max._max.position ?? -1) + 1, products: { connect: productIds.map((id) => ({ id })) } },
    include: collectionInclude,
  });
  await audit(req, 'COLLECTION_CREATED', { type: 'COLLECTION', id: collection.id, label: collection.title }, { produits: productIds.length });
  refreshPublicSite();
  res.status(201).json({ success: true, data: withProductIds(collection) });
}

export async function updateCollection(req: Request, res: Response) {
  const id = String(req.params.id);
  const before = await prisma.shopCollection.findUnique({ where: { id } });
  if (!before) throw new AppError(404, 'Univers introuvable', 'NOT_FOUND');
  const { productIds, ...d } = sentOnly(collectionSchema.partial().parse(req.body), req.body);
  if (d.slug && d.slug !== before.slug && (await prisma.shopCollection.findUnique({ where: { slug: d.slug } }))) {
    throw new AppError(409, 'Cet identifiant est déjà utilisé', 'SLUG_TAKEN', { slug: 'Déjà utilisé' });
  }
  const collection = await prisma.shopCollection.update({
    where: { id },
    data: { ...d, ...(productIds && { products: { set: productIds.map((pid) => ({ id: pid })) } }) },
    include: collectionInclude,
  });
  if (d.imageUrl && before.imagePublicId && before.imagePublicId !== d.imagePublicId) await deleteImage(before.imagePublicId);
  if (d.productBgUrl !== undefined && before.productBgPublicId && before.productBgPublicId !== d.productBgPublicId) await deleteImage(before.productBgPublicId);
  await audit(req, 'COLLECTION_UPDATED', { type: 'COLLECTION', id, label: collection.title });
  refreshPublicSite();
  res.json({ success: true, data: withProductIds(collection) });
}

export async function deleteCollection(req: Request, res: Response) {
  const collection = await prisma.shopCollection.delete({ where: { id: String(req.params.id) } });
  await Promise.all([deleteImage(collection.imagePublicId), deleteImage(collection.productBgPublicId)]);
  await audit(req, 'COLLECTION_DELETED', { type: 'COLLECTION', id: collection.id, label: collection.title });
  refreshPublicSite();
  res.json({ success: true, data: { ok: true } });
}

export async function reorderCollections(req: Request, res: Response) {
  const { ids } = z.object({ ids: z.array(z.string().uuid()).max(200) }).parse(req.body);
  await prisma.$transaction(ids.map((id, position) => prisma.shopCollection.update({ where: { id }, data: { position } })));
  refreshPublicSite();
  res.json({ success: true, data: { ok: true } });
}

// ---------------- Commandes ----------------

const ORDER_STATUSES = ['PAYEE', 'A_PAYER_LIVRAISON', 'ATTENTE_VIREMENT', 'EN_PREPARATION', 'EXPEDIEE', 'LIVREE', 'ANNULEE'] as const;

export async function listOrders(req: Request, res: Response) {
  const { page, limit, skip } = paging(req.query, 20);
  const status = str(req.query.status);
  const q = str(req.query.q);
  const where = {
    ...((ORDER_STATUSES as readonly string[]).includes(status) && { status: status as (typeof ORDER_STATUSES)[number] }),
    // « À traiter » : commandes pas encore préparées
    ...(status === 'todo' && { status: { in: ['PAYEE', 'A_PAYER_LIVRAISON', 'ATTENTE_VIREMENT'] as (typeof ORDER_STATUSES)[number][] } }),
    ...(q && {
      OR: [
        { reference: { contains: q, mode: 'insensitive' as const } },
        { customerName: { contains: q, mode: 'insensitive' as const } },
        { phone: { contains: q } },
      ],
    }),
  };
  const [items, total] = await Promise.all([
    prisma.order.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take: limit }),
    prisma.order.count({ where }),
  ]);
  res.json({ success: true, data: paged(items, total, page, limit) });
}

export async function getOrder(req: Request, res: Response) {
  const order = await prisma.order.findUnique({ where: { id: String(req.params.id) }, include: { user: { select: { id: true, name: true, email: true } } } });
  if (!order) throw new AppError(404, 'Commande introuvable', 'NOT_FOUND');
  res.json({ success: true, data: order });
}

export async function updateOrder(req: Request, res: Response) {
  const id = String(req.params.id);
  const d = z.object({ status: z.enum(ORDER_STATUSES).optional(), adminNote: z.string().trim().max(2000).nullable().optional() }).parse(req.body);
  const before = await prisma.order.findUnique({ where: { id } });
  if (!before) throw new AppError(404, 'Commande introuvable', 'NOT_FOUND');
  const order = await prisma.order.update({ where: { id }, data: d });
  if (d.status && d.status !== before.status) {
    await audit(req, 'ORDER_STATUS_CHANGED', { type: 'ORDER', id, label: order.reference }, { avant: before.status, apres: order.status });
  }
  res.json({ success: true, data: order });
}

// ---------------- Lecteurs ----------------

export async function listUsers(req: Request, res: Response) {
  const { page, limit, skip } = paging(req.query, 30);
  const q = str(req.query.q);
  const where = q ? { OR: [{ name: { contains: q, mode: 'insensitive' as const } }, { email: { contains: q, mode: 'insensitive' as const } }] } : undefined;
  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      select: { id: true, name: true, email: true, phone: true, isActive: true, lastLoginAt: true, createdAt: true, _count: { select: { orders: true } } },
    }),
    prisma.user.count({ where }),
  ]);
  res.json({ success: true, data: paged(items, total, page, limit) });
}

export async function setUserStatus(req: Request, res: Response) {
  const { isActive } = z.object({ isActive: z.boolean() }).parse(req.body);
  const user = await prisma.user.update({
    where: { id: String(req.params.id) },
    data: { isActive, sessionVersion: { increment: 1 } },
    select: { id: true, name: true, email: true, isActive: true },
  });
  await audit(req, isActive ? 'USER_REACTIVATED' : 'USER_SUSPENDED', { type: 'USER', id: user.id, label: `${user.name} (${user.email})` });
  res.json({ success: true, data: user });
}
