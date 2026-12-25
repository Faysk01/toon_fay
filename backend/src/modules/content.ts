import { z } from 'zod';

import { isAllowedImageUrl } from '../lib/cloudinary';

/* =================================================================
   Règles communes : genres, livraison, formats renvoyés au site public
   ================================================================= */

/** Genres proposés dans l'admin (on peut en ajouter ici) */
export const GENRES = ['Romance', 'Action', 'Fantaisie', 'Drame', 'Comédie', 'Historique', 'Aventure', 'Mystère'];

/** Catégories de produits proposées dans l'admin */
/** Catégories de Talen Shop, pensées pour un public jeune (l'ordre est celui du catalogue) */
export const PRODUCT_CATEGORIES = [
  'Électronique',
  'Snacks & Boissons',
  'Jeux & Fun',
  'Manga & BD',
  'Goodies Talen',
  'Mode & Streetwear',
  'Beauté & Soins',
  'Déco & Chambre',
  'Accessoires',
];

/** Livraison (même règle que sur le site) */
/**
 * Badges de couverture d'une série (choisis dans l'admin), comme sur les sites de webtoons.
 * « Nouvel épisode / UP » n'en fait pas partie : il s'affiche tout seul quand un épisode sort.
 */
export const SERIES_BADGES = ['NOUVEAU', 'POPULAIRE', 'EXCLUSIF', 'COUP_DE_COEUR', 'TERMINE', 'EN_PAUSE'] as const;

export const DELIVERY_FEE = 1500;
export const FREE_DELIVERY_FROM = 50000;
export const deliveryFor = (subtotal: number) => (subtotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE);

/** « Une belle rencontre ! » → « une-belle-rencontre » */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '-')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export const imageUrl = z
  .string()
  .trim()
  .max(1000)
  .refine(isAllowedImageUrl, 'Adresse refusée : utilisez une image Cloudinary, Pexels ou Unsplash (https://…)');
export const publicId = z.string().trim().max(300).nullable().optional();
export const slugRule = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, 'Identifiant trop court')
  .max(80)
  .regex(/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/, 'Lettres minuscules, chiffres et tirets uniquement');

/** Une page d'épisode */
export type EpisodePage = { url: string; publicId: string | null };
export const pagesSchema = z.array(z.object({ url: imageUrl, publicId })).max(300, '300 pages maximum par épisode');

export function readPages(value: unknown): EpisodePage[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((p): p is { url: string; publicId?: string | null } => typeof p === 'object' && p !== null && typeof (p as { url?: unknown }).url === 'string')
    .map((p) => ({ url: p.url, publicId: p.publicId ?? null }));
}

/** Champs d'une série envoyés au site public */
export const publicSeriesSelect = {
  slug: true,
  title: true,
  author: true,
  synopsis: true,
  coverUrl: true,
  genres: true,
  tag: true,
  isFeatured: true,
  isNew: true,
  position: true,
  createdAt: true,
} as const;

/** Champs d'un produit envoyés au site public */
export const publicProductSelect = {
  slug: true,
  sellerName: true,
  sellerWhatsapp: true,
  unit: true,
  name: true,
  description: true,
  price: true,
  category: true,
  brand: true,
  tag: true,
  imageUrl: true,
  highlights: true,
  specs: true,
  warranty: true,
  inStock: true,
  inTrending: true,
  inSelection: true,
  position: true,
} as const;

export const publicPostSelect = {
  id: true,
  kind: true,
  title: true,
  description: true,
  imageUrl: true,
  buttonText: true,
  linkUrl: true,
  position: true,
  slug: true,
  category: true,
  eventDate: true,
  eventEndDate: true,
  eventTime: true,
  location: true,
  sourceName: true,
  sourceUrl: true,
  publishedAt: true,
} as const;

/** Un article complet (page de lecture) */
export const publicPostDetailSelect = { ...publicPostSelect, body: true } as const;
