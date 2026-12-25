import type { Request, Response } from 'express';
import { z } from 'zod';

import { env } from '../../config/env';
import { prisma } from '../../config/prisma';
import { createUploadSignature, deleteImage, FOLDERS } from '../../lib/cloudinary';
import { refreshPublicSite } from '../../lib/revalidate';
import { AppError } from '../../utils/app-error';
import { GENRES, imageUrl, pagesSchema, PRODUCT_CATEGORIES, publicId, readPages, SERIES_BADGES, slugify, slugRule } from '../content';
import { audit, str, sentOnly } from './admin.middleware';

/* =================================================================
   Séries et épisodes (les toons)
   ================================================================= */

/** Autorisation signée pour envoyer une image directement à Cloudinary */
export async function uploadSignature(req: Request, res: Response) {
  const { folder } = z.object({ folder: z.enum(Object.keys(FOLDERS) as [keyof typeof FOLDERS, ...(keyof typeof FOLDERS)[]]) }).parse(req.body);
  res.json({ success: true, data: createUploadSignature(folder) });
}

/** Réglages utiles à l'admin (listes, Cloudinary, adresse du site) */
export async function options(_req: Request, res: Response) {
  res.json({ success: true, data: { genres: GENRES, productCategories: PRODUCT_CATEGORIES, cloudinary: env.CLOUDINARY.enabled, siteUrl: env.SITE_URL } });
}

// ---------------- Séries ----------------

const seriesSchema = z.object({
  title: z.string().trim().min(2, 'Titre requis').max(120),
  slug: slugRule.optional(),
  author: z.string().trim().min(2, 'Auteur requis').max(80),
  synopsis: z.string().trim().max(3000).nullable().optional(),
  coverUrl: imageUrl,
  coverPublicId: publicId,
  genres: z.array(z.string().trim().min(2).max(30)).max(6).default([]),
  /** Badge de couverture : une valeur de la liste, ou null */
  tag: z.enum(SERIES_BADGES).nullable().optional(),
  isFeatured: z.boolean().default(false),
  isNew: z.boolean().default(false),
  status: z.enum(['BROUILLON', 'PUBLIE']).default('BROUILLON'),
});

export async function listSeries(req: Request, res: Response) {
  const q = str(req.query.q);
  const items = await prisma.series.findMany({
    where: q ? { OR: [{ title: { contains: q, mode: 'insensitive' } }, { author: { contains: q, mode: 'insensitive' } }] } : undefined,
    orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
    include: { _count: { select: { episodes: true } } },
  });
  const published = await prisma.episode.groupBy({ by: ['seriesId'], where: { status: 'PUBLIE' }, _count: true, _sum: { likesCount: true } });
  res.json({
    success: true,
    data: items.map(({ _count, ...s }) => {
      const p = published.find((row) => row.seriesId === s.id);
      return { ...s, episodeCount: _count.episodes, publishedEpisodes: p?._count ?? 0, likesCount: p?._sum.likesCount ?? 0 };
    }),
  });
}

export async function getSeries(req: Request, res: Response) {
  const series = await prisma.series.findUnique({
    where: { id: String(req.params.id) },
    include: { episodes: { orderBy: { number: 'desc' } } },
  });
  if (!series) throw new AppError(404, 'Série introuvable', 'NOT_FOUND');
  res.json({
    success: true,
    data: { ...series, episodes: series.episodes.map(({ pages, ...e }) => ({ ...e, pageCount: readPages(pages).length, firstPage: readPages(pages)[0]?.url ?? null })) },
  });
}

async function uniqueSlug(base: string, ignoreId?: string) {
  const root = slugify(base) || 'serie';
  let slug = root;
  for (let i = 2; await prisma.series.findFirst({ where: { slug, ...(ignoreId && { id: { not: ignoreId } }) }, select: { id: true } }); i++) slug = `${root}-${i}`;
  return slug;
}

export async function createSeries(req: Request, res: Response) {
  const d = seriesSchema.parse(req.body);
  const slug = d.slug ? d.slug : await uniqueSlug(d.title);
  if (d.slug && (await prisma.series.findUnique({ where: { slug } }))) throw new AppError(409, 'Cet identifiant est déjà utilisé', 'SLUG_TAKEN', { slug: 'Déjà utilisé' });
  const min = await prisma.series.aggregate({ _min: { position: true } });
  const series = await prisma.series.create({ data: { ...d, slug, position: (min._min.position ?? 1) - 1 } });
  await audit(req, 'SERIES_CREATED', { type: 'SERIES', id: series.id, label: series.title });
  refreshPublicSite();
  res.status(201).json({ success: true, data: series });
}

export async function updateSeries(req: Request, res: Response) {
  const id = String(req.params.id);
  const d = sentOnly(seriesSchema.partial().parse(req.body), req.body);
  const before = await prisma.series.findUnique({ where: { id } });
  if (!before) throw new AppError(404, 'Série introuvable', 'NOT_FOUND');
  if (d.slug && d.slug !== before.slug && (await prisma.series.findUnique({ where: { slug: d.slug } }))) {
    throw new AppError(409, 'Cet identifiant est déjà utilisé', 'SLUG_TAKEN', { slug: 'Déjà utilisé' });
  }
  const series = await prisma.series.update({ where: { id }, data: d });
  if (d.coverUrl && before.coverPublicId && before.coverPublicId !== d.coverPublicId) await deleteImage(before.coverPublicId);
  await audit(req, before.status !== series.status ? (series.status === 'PUBLIE' ? 'SERIES_PUBLISHED' : 'SERIES_UNPUBLISHED') : 'SERIES_UPDATED', {
    type: 'SERIES',
    id: series.id,
    label: series.title,
  });
  refreshPublicSite();
  res.json({ success: true, data: series });
}

export async function deleteSeries(req: Request, res: Response) {
  const series = await prisma.series.findUnique({ where: { id: String(req.params.id) }, include: { episodes: true } });
  if (!series) throw new AppError(404, 'Série introuvable', 'NOT_FOUND');
  await prisma.series.delete({ where: { id: series.id } });
  // Nettoyage des images sur Cloudinary (ne bloque pas)
  const ids = [series.coverPublicId, ...series.episodes.flatMap((e) => [e.thumbnailPublicId, ...readPages(e.pages).map((p) => p.publicId)])];
  void Promise.all(ids.filter(Boolean).map((pid) => deleteImage(pid)));
  await audit(req, 'SERIES_DELETED', { type: 'SERIES', id: series.id, label: series.title }, { episodes: series.episodes.length });
  refreshPublicSite();
  res.json({ success: true, data: { ok: true } });
}

/** Nouvel ordre d'affichage des séries */
export async function reorderSeries(req: Request, res: Response) {
  const { ids } = z.object({ ids: z.array(z.string().uuid()).max(1000) }).parse(req.body);
  await prisma.$transaction(ids.map((id, position) => prisma.series.update({ where: { id }, data: { position } })));
  refreshPublicSite();
  res.json({ success: true, data: { ok: true } });
}

// ---------------- Épisodes ----------------

const episodeSchema = z.object({
  number: z.number().int().min(1).max(100000),
  title: z.string().trim().min(1, 'Titre requis').max(120),
  thumbnailUrl: imageUrl.nullable().optional(),
  thumbnailPublicId: publicId,
  pages: pagesSchema.default([]),
  access: z.enum(['LIBRE', 'MEMBRES']).default('LIBRE'),
  status: z.enum(['BROUILLON', 'PUBLIE']).default('BROUILLON'),
});

export async function getEpisode(req: Request, res: Response) {
  const episode = await prisma.episode.findUnique({ where: { id: String(req.params.id) }, include: { series: { select: { id: true, title: true, slug: true } } } });
  if (!episode) throw new AppError(404, 'Épisode introuvable', 'NOT_FOUND');
  res.json({ success: true, data: { ...episode, pages: readPages(episode.pages) } });
}

export async function createEpisode(req: Request, res: Response) {
  const seriesId = String(req.params.id);
  const series = await prisma.series.findUnique({ where: { id: seriesId }, select: { id: true, title: true } });
  if (!series) throw new AppError(404, 'Série introuvable', 'NOT_FOUND');
  const last = await prisma.episode.aggregate({ where: { seriesId }, _max: { number: true } });
  const d = episodeSchema.extend({ number: episodeSchema.shape.number.optional() }).parse(req.body);
  const number = d.number ?? (last._max.number ?? 0) + 1;
  if (await prisma.episode.findUnique({ where: { seriesId_number: { seriesId, number } } })) {
    throw new AppError(409, `L’épisode ${number} existe déjà dans cette série`, 'NUMBER_TAKEN', { number: 'Numéro déjà utilisé' });
  }
  if (d.status === 'PUBLIE' && d.pages.length === 0) throw new AppError(400, 'Ajoutez au moins une page avant de publier', 'NO_PAGES');
  const episode = await prisma.episode.create({
    data: { ...d, number, seriesId, publishedAt: d.status === 'PUBLIE' ? new Date() : null },
  });
  await audit(req, d.status === 'PUBLIE' ? 'EPISODE_PUBLISHED' : 'EPISODE_CREATED', { type: 'EPISODE', id: episode.id, label: `${series.title} — Ép. ${number}` });
  refreshPublicSite();
  res.status(201).json({ success: true, data: { ...episode, pages: readPages(episode.pages) } });
}

export async function updateEpisode(req: Request, res: Response) {
  const id = String(req.params.id);
  const before = await prisma.episode.findUnique({ where: { id }, include: { series: { select: { title: true } } } });
  if (!before) throw new AppError(404, 'Épisode introuvable', 'NOT_FOUND');
  const d = sentOnly(episodeSchema.partial().parse(req.body), req.body);
  if (d.number && d.number !== before.number && (await prisma.episode.findUnique({ where: { seriesId_number: { seriesId: before.seriesId, number: d.number } } }))) {
    throw new AppError(409, `L’épisode ${d.number} existe déjà dans cette série`, 'NUMBER_TAKEN', { number: 'Numéro déjà utilisé' });
  }
  const pages = d.pages ?? readPages(before.pages);
  const status = d.status ?? before.status;
  if (status === 'PUBLIE' && pages.length === 0) throw new AppError(400, 'Ajoutez au moins une page avant de publier', 'NO_PAGES');

  const episode = await prisma.episode.update({
    where: { id },
    data: { ...d, publishedAt: status === 'PUBLIE' ? (before.publishedAt ?? new Date()) : before.publishedAt },
  });

  // Pages retirées : on les supprime aussi de Cloudinary
  if (d.pages) {
    const kept = new Set(d.pages.map((p) => p.publicId).filter(Boolean));
    void Promise.all(readPages(before.pages).filter((p) => p.publicId && !kept.has(p.publicId)).map((p) => deleteImage(p.publicId)));
  }
  if (d.thumbnailUrl !== undefined && before.thumbnailPublicId && before.thumbnailPublicId !== d.thumbnailPublicId) await deleteImage(before.thumbnailPublicId);

  const action = before.status !== status ? (status === 'PUBLIE' ? 'EPISODE_PUBLISHED' : 'EPISODE_UNPUBLISHED') : 'EPISODE_UPDATED';
  await audit(req, action, { type: 'EPISODE', id, label: `${before.series.title} — Ép. ${episode.number}` });
  refreshPublicSite();
  res.json({ success: true, data: { ...episode, pages: readPages(episode.pages) } });
}

export async function deleteEpisode(req: Request, res: Response) {
  const episode = await prisma.episode.findUnique({ where: { id: String(req.params.id) }, include: { series: { select: { title: true } } } });
  if (!episode) throw new AppError(404, 'Épisode introuvable', 'NOT_FOUND');
  await prisma.episode.delete({ where: { id: episode.id } });
  void Promise.all([episode.thumbnailPublicId, ...readPages(episode.pages).map((p) => p.publicId)].filter(Boolean).map((pid) => deleteImage(pid)));
  await audit(req, 'EPISODE_DELETED', { type: 'EPISODE', id: episode.id, label: `${episode.series.title} — Ép. ${episode.number}` });
  refreshPublicSite();
  res.json({ success: true, data: { ok: true } });
}
