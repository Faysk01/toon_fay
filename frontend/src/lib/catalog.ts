import { POPULAR_SERIES, NEW_RELEASES, DATA_BY_CATEGORY, type Series } from "@/data/Webtoons";
import { EPISODES_DATA } from "@/data/episodes";
import { PRODUCTS_DATA, type Product } from "@/data/productsData";
import { isRecent } from "@/lib/format";
import { LOCAL_POSTS } from "@/data/actualitesData";
import { toBadge, type SeriesBadge } from "@/lib/badges";

// ==============================================================================
// DONNÉES DU SITE (côté serveur)
// Tout vient du backend Talen (géré depuis l'admin). Les réponses sont mises en cache
// et rafraîchies dès qu'on modifie quelque chose dans l'admin (/api/revalidate).
//
// Sans backend (NEXT_PUBLIC_API_URL vide) ou pendant la construction du site si l'API
// ne répond pas, on utilise les données locales de src/data : le site marche toujours.
// ==============================================================================

/** Adresse du backend (ex : https://toon-backend.onrender.com) */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");

/** Rafraîchissement automatique en secours (en plus de la mise à jour immédiate depuis l'admin) */
const REVALIDATE_SECONDS = 300;

// ------------------------------------------------------------------ Types

/** Une série telle que l'affichent les cartes du site */
export interface SeriesCard extends Omit<Series, "rating" | "tag" | "tagColor"> {
  /** Badge de couverture choisi dans l'admin */
  tag?: SeriesBadge;
  genres: string[];
  /** Total des « J'aime » de ses épisodes */
  likes: number;
  /** « J'aime » reçus ces 7 derniers jours (Top de la semaine) */
  weeklyLikes: number;
  /** Date du dernier épisode publié */
  lastEpisodeAt: string | null;
  /** Un épisode est sorti cette semaine : badge « Nouvel épisode » */
  hasNewEpisode: boolean;
  synopsis?: string | null;
  isFeatured: boolean;
  isNew: boolean;
  episodeCount: number;
}

export interface LatestEpisode {
  seriesId: string;
  seriesTitle: string;
  number: number;
  title: string;
  thumbnail: string;
  publishedAt: string | null;
  likes: number;
}

/** Une ligne de « Toutes les mises à jour » */
export interface UpdateEpisode {
  seriesId: string;
  seriesTitle: string;
  genre: string | null;
  number: number;
  title: string;
  thumbnail: string;
  publishedAt: string | null;
  likes: number;
  members: boolean;
}

export interface UpdatesPage {
  items: UpdateEpisode[];
  page: number;
  pages: number;
  total: number;
}

/** Univers de la boutique (grandes cartes sous le carrousel) */
export type CollectionTheme = "SOMBRE" | "ORANGE" | "VERT" | "CLAIR";

export interface ShopCollection {
  slug: string;
  title: string;
  description: string | null;
  buttonText: string;
  theme: CollectionTheme;
  imageUrl: string;
  /** Fond derrière les produits de cet univers (null : fond habituel) */
  productBgUrl: string | null;
  productCount: number;
}

export interface ShopCollectionPage extends ShopCollection {
  products: Product[];
}

export interface Catalog {
  series: SeriesCard[];
  latestEpisodes: LatestEpisode[];
  genres: string[];
}

export interface EpisodeSummary {
  number: number;
  title: string;
  access: "LIBRE" | "MEMBRES";
  publishedAt: string | null;
  thumbnailUrl: string | null;
  likesCount: number;
}

export interface SeriesPageData {
  series: SeriesCard;
  episodes: EpisodeSummary[];
}

export interface EpisodePageData {
  series: { id: string; title: string; image: string };
  episode: { number: number; title: string; access: "LIBRE" | "MEMBRES"; likesCount: number };
  pages: string[];
  locked: boolean;
  prev: number | null;
  next: number | null;
}

export interface ShopPost {
  id: string;
  kind: "A_LA_UNE" | "A_SAVOIR";
  title: string;
  description: string | null;
  imageUrl: string;
  buttonText: string | null;
  linkUrl: string | null;
  slug: string | null;
  category: string | null;
  /** Événements : dates (AAAA-MM-JJ…), horaire et lieu */
  eventDate: string | null;
  eventEndDate: string | null;
  eventTime: string | null;
  location: string | null;
  sourceName: string | null;
  sourceUrl: string | null;
  /** Date de publication (absente sur un backend pas encore mis à jour) */
  publishedAt: string | null;
}

/** Un article complet (page de lecture) */
export interface ShopPostDetail extends ShopPost {
  body: string | null;
}

// ------------------------------------------------------------------ Appel du backend

const building = () => process.env.NEXT_PHASE === "phase-production-build";

class NotFound extends Error {}

/**
 * GET sur l'API publique, mis en cache par Next.js.
 * - 404 → null
 * - backend absent → null (données locales)
 * - backend en panne : pendant la construction → données locales ; en ligne → erreur,
 *   et Next.js continue de servir la dernière version en cache.
 */
async function apiGet<T>(path: string, tags: string[]): Promise<T | null | undefined> {
  if (!API_URL) return undefined;
  try {
    const res = await fetch(`${API_URL}/api/public${path}`, {
      next: { revalidate: REVALIDATE_SECONDS, tags },
      // Le Render gratuit met ~1 min à se réveiller : on patiente en ligne, pas pendant la construction
      signal: AbortSignal.timeout(building() ? 8000 : 70000),
    });
    if (res.status === 404) throw new NotFound();
    if (!res.ok) throw new Error(`API ${res.status}`);
    return ((await res.json()) as { data: T }).data;
  } catch (error) {
    if (error instanceof NotFound) return null;
    if (building()) return undefined;
    throw error;
  }
}

// ------------------------------------------------------------------ Conversions

type ApiSeries = {
  slug: string;
  title: string;
  author: string;
  synopsis: string | null;
  coverUrl: string;
  genres: string[];
  tag: string | null;
  isFeatured: boolean;
  isNew: boolean;
  episodeCount?: number;
  likesCount?: number;
  weeklyLikes?: number;
  lastEpisodeAt?: string | null;
};

const toCard = (s: ApiSeries): SeriesCard => ({
  id: s.slug,
  title: s.title,
  author: s.author,
  image: s.coverUrl,
  tag: toBadge(s.tag),
  genres: s.genres,
  synopsis: s.synopsis,
  isFeatured: s.isFeatured,
  isNew: s.isNew,
  episodeCount: s.episodeCount ?? 0,
  likes: s.likesCount ?? 0,
  weeklyLikes: s.weeklyLikes ?? 0,
  lastEpisodeAt: s.lastEpisodeAt ?? null,
  hasNewEpisode: isRecent(s.lastEpisodeAt),
});

type ApiProduct = {
  slug: string;
  name: string;
  description: string;
  price: number;
  category: string;
  brand: string | null;
  tag: string | null;
  imageUrl: string;
  highlights: string[];
  specs: [string, string][];
  warranty: string | null;
  inStock: boolean;
  inTrending: boolean;
  inSelection: boolean;
  sellerName?: string | null;
  sellerWhatsapp?: string | null;
  unit?: string | null;
};

const formatNumber = (n: number) => new Intl.NumberFormat("fr-FR").format(n).replace(/\u202f|\u00a0/g, " ");

const toProduct = (p: ApiProduct): Product => ({
  id: p.slug,
  type: "product",
  name: p.name,
  description: p.description,
  price: p.price,
  formattedPrice: formatNumber(p.price),
  category: p.category,
  brand: p.brand ?? undefined,
  tag: p.tag ?? undefined,
  image: p.imageUrl,
  highlights: p.highlights,
  specs: p.specs,
  warranty: p.warranty ?? undefined,
  inStock: p.inStock,
  inTrending: p.inTrending,
  inSelection: p.inSelection,
  sellerName: p.sellerName ?? undefined,
  sellerWhatsapp: p.sellerWhatsapp ?? undefined,
  unit: p.unit ?? undefined,
});

/** « Sony PlayStation 5 » → « sony-playstation-5 » (même règle que le backend) */
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "-")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

// ------------------------------------------------------------------ Données locales (secours)

function localCatalog(): Catalog {
  const map = new Map<string, SeriesCard>();
  const add = (s: Series, genre?: string, flags: { featured?: boolean; isNew?: boolean } = {}) => {
    const e = map.get(s.id);
    if (e) {
      if (genre && !e.genres.includes(genre)) e.genres.push(genre);
      if (flags.featured) e.isFeatured = true;
      if (flags.isNew) e.isNew = true;
      return;
    }
    const eps = EPISODES_DATA[s.id];
    const { rating: _rating, tagColor: _color, tag, ...rest } = s;
    void _rating;
    void _color;
    const card = { ...rest, tag: toBadge(tag) };
    map.set(s.id, { ...card, genres: genre ? [genre] : [], isFeatured: !!flags.featured, isNew: !!flags.isNew, episodeCount: eps ? Object.keys(eps).length : 0, likes: 0, weeklyLikes: 0, lastEpisodeAt: null, hasNewEpisode: false });
  };
  POPULAR_SERIES.forEach((s) => add(s, undefined, { featured: true }));
  NEW_RELEASES.forEach((s) => add(s, undefined, { isNew: true }));
  Object.entries(DATA_BY_CATEGORY).forEach(([g, list]) => list.forEach((s) => add(s, g)));
  const series = [...map.values()];

  const latestEpisodes: LatestEpisode[] = [];
  for (const [slug, eps] of Object.entries(EPISODES_DATA)) {
    const s = map.get(slug);
    if (!s) continue;
    for (const [key, ep] of Object.entries(eps)) {
      latestEpisodes.push({ seriesId: slug, seriesTitle: s.title, number: Number(key.replace("ep-", "")), title: ep.title, thumbnail: ep.images[0] ?? s.image, publishedAt: null, likes: 0 });
    }
  }
  latestEpisodes.sort((a, b) => b.number - a.number);
  return { series, latestEpisodes, genres: Object.keys(DATA_BY_CATEGORY) };
}

const LOCAL_PRODUCTS: Product[] = PRODUCTS_DATA.map((p, i) => ({
  ...p,
  id: slugify(p.name),
  type: "product",
  inTrending: i < 6,
  inSelection: i >= 6 && i < 9,
}));

// ------------------------------------------------------------------ Fonctions utilisées par les pages

export async function getCatalog(): Promise<Catalog> {
  const data = await apiGet<{ series: ApiSeries[]; latestEpisodes: { number: number; title: string; thumbnailUrl: string | null; publishedAt: string | null; likesCount: number; series: { slug: string; title: string; coverUrl: string } }[] }>(
    "/catalog",
    ["catalog"]
  );
  if (!data) return localCatalog();
  const series = data.series.map(toCard);
  const genres = [...new Set(series.flatMap((s) => s.genres))];
  return {
    series,
    genres,
    latestEpisodes: data.latestEpisodes.map((e) => ({
      seriesId: e.series.slug,
      seriesTitle: e.series.title,
      number: e.number,
      title: e.title,
      thumbnail: e.thumbnailUrl ?? e.series.coverUrl,
      publishedAt: e.publishedAt,
      likes: e.likesCount ?? 0,
    })),
  };
}

const UPDATES_PER_PAGE = 24;

/** Toutes les mises à jour (épisodes publiés, du plus récent au plus ancien), page par page */
export async function getUpdates(page: number): Promise<UpdatesPage> {
  type ApiItem = { number: number; title: string; thumbnailUrl: string | null; access: "LIBRE" | "MEMBRES"; publishedAt: string | null; likesCount: number; series: { slug: string; title: string; coverUrl: string; genres: string[] } };
  const data = await apiGet<{ items: ApiItem[]; page: number; pages: number; total: number }>(`/episodes?page=${page}`, ["catalog"]);
  if (data) {
    return {
      ...data,
      items: data.items.map((e) => ({
        seriesId: e.series.slug,
        seriesTitle: e.series.title,
        genre: e.series.genres[0] ?? null,
        number: e.number,
        title: e.title,
        thumbnail: e.thumbnailUrl ?? e.series.coverUrl,
        publishedAt: e.publishedAt,
        likes: e.likesCount ?? 0,
        members: e.access === "MEMBRES",
      })),
    };
  }
  // Sans backend : les épisodes des données locales
  const catalog = localCatalog();
  const all = catalog.latestEpisodes.map((e) => ({
    seriesId: e.seriesId,
    seriesTitle: e.seriesTitle,
    genre: catalog.series.find((s) => s.id === e.seriesId)?.genres[0] ?? null,
    number: e.number,
    title: e.title,
    thumbnail: e.thumbnail,
    publishedAt: e.publishedAt,
    likes: e.likes,
    members: false,
  }));
  const pages = Math.max(1, Math.ceil(all.length / UPDATES_PER_PAGE));
  const p = Math.min(page, pages);
  return { items: all.slice((p - 1) * UPDATES_PER_PAGE, p * UPDATES_PER_PAGE), page: p, pages, total: all.length };
}

/** Séries d'un genre, dans l'ordre du catalogue */
export const byGenre = (catalog: Catalog) =>
  Object.fromEntries(catalog.genres.map((g) => [g, catalog.series.filter((s) => s.genres.includes(g))])) as Record<string, SeriesCard[]>;

export async function getSeriesPage(slug: string): Promise<SeriesPageData | null> {
  const data = await apiGet<ApiSeries & { episodes: EpisodeSummary[] }>(`/series/${encodeURIComponent(slug)}`, ["catalog", `series:${slug}`]);
  if (data === null) return null;
  if (data) return { series: toCard(data), episodes: data.episodes };

  const local = localCatalog().series.find((s) => s.id === slug);
  if (!local) return null;
  const eps = EPISODES_DATA[slug] ?? {};
  return {
    series: local,
    episodes: Object.entries(eps)
      .map(([key, ep]) => ({ number: Number(key.replace("ep-", "")), title: ep.title, access: "LIBRE" as const, publishedAt: null, thumbnailUrl: ep.images[0] ?? null, likesCount: 0 }))
      .sort((a, b) => b.number - a.number),
  };
}

/** Épisode à lire (sans session : pour les épisodes « Membres », les pages sont chargées dans le navigateur) */
export async function getEpisodePage(slug: string, number: number): Promise<EpisodePageData | null> {
  type ApiEpisode = { series: { slug: string; title: string; coverUrl: string }; episode: { number: number; title: string; access: "LIBRE" | "MEMBRES"; likesCount?: number }; pages: string[]; locked: boolean; prev: number | null; next: number | null };
  const data = await apiGet<ApiEpisode>(`/series/${encodeURIComponent(slug)}/episodes/${number}`, ["catalog", `series:${slug}`]);
  if (data === null) return null;
  if (data) {
    return { series: { id: data.series.slug, title: data.series.title, image: data.series.coverUrl }, episode: { ...data.episode, likesCount: data.episode.likesCount ?? 0 }, pages: data.pages, locked: data.locked, prev: data.prev, next: data.next };
  }
  const s = localCatalog().series.find((x) => x.id === slug);
  const ep = EPISODES_DATA[slug]?.[`ep-${number}`];
  if (!s || !ep) return null;
  const num = (key: string | null) => (key ? Number(key.replace("ep-", "")) : null);
  return { series: { id: s.id, title: s.title, image: s.image }, episode: { number, title: ep.title, access: "LIBRE", likesCount: 0 }, pages: ep.images, locked: false, prev: num(ep.prevEpisode), next: num(ep.nextEpisode) };
}

export async function getProducts(): Promise<Product[]> {
  const data = await apiGet<ApiProduct[]>("/products", ["shop"]);
  return data ? data.map(toProduct) : LOCAL_PRODUCTS;
}

export async function getProduct(slug: string): Promise<Product | null> {
  const data = await apiGet<ApiProduct>(`/products/${encodeURIComponent(slug)}`, ["shop"]);
  if (data === null) return null;
  if (data) return toProduct(data);
  return LOCAL_PRODUCTS.find((p) => p.id === slug) ?? null;
}


/** Univers de secours (site sans backend) : les 4 cartes d'origine */
const LOCAL_COLLECTIONS: (Omit<ShopCollection, "productCount"> & { productSlugs: string[] })[] = [
  { slug: "beaute-soins", title: "Beauté & Soins", description: "Voir nos produits de qualité, pour une très belle peau.", buttonText: "Découvrir", theme: "SOMBRE", imageUrl: "/assets/shopService/beauty.png", productBgUrl: null, productSlugs: [] },
  { slug: "decoration", title: "Décoration", description: "Consultez notre service de décoration d'événement.", buttonText: "Découvrir", theme: "ORANGE", imageUrl: "/assets/shopService/decoration.png", productBgUrl: null, productSlugs: [] },
  { slug: "cadeaux", title: "Cadeaux", description: "Voir les produits sélectionnés spécialement pour vous.", buttonText: "Voir plus", theme: "VERT", imageUrl: "/assets/shopService/cadeau.png", productBgUrl: null, productSlugs: ["apple-airpods-pro-2", "sony-wf-1000xm5", "jbl-charge-5", "garmin-venu-3"] },
  { slug: "personnalisation", title: "Personnalisation", description: "Personnalisez vos objets avec nos services dédiés.", buttonText: "Découvrir", theme: "CLAIR", imageUrl: "/assets/shopService/personnalisation.png", productBgUrl: null, productSlugs: [] },
];

export async function getCollections(): Promise<ShopCollection[]> {
  const data = await apiGet<ShopCollection[]>("/collections", ["shop"]);
  if (data) return data;
  return LOCAL_COLLECTIONS.map(({ productSlugs, ...c }) => ({ ...c, productCount: productSlugs.length }));
}

export async function getCollection(slug: string): Promise<ShopCollectionPage | null> {
  const data = await apiGet<Omit<ShopCollectionPage, "products" | "productCount"> & { products: ApiProduct[] }>(`/collections/${encodeURIComponent(slug)}`, ["shop"]);
  if (data === null) return null;
  if (data) {
    const products = data.products.map(toProduct);
    return { ...data, products, productCount: products.length };
  }
  const local = LOCAL_COLLECTIONS.find((c) => c.slug === slug);
  if (!local) return null;
  const { productSlugs, ...c } = local;
  const products = productSlugs.map((s) => LOCAL_PRODUCTS.find((p) => p.id === s)).filter((p): p is Product => !!p);
  return { ...c, products, productCount: products.length };
}

/**
 * Complète une annonce reçue du backend : un backend pas encore mis à jour (ancienne version
 * sans les champs « actualités ») ne doit jamais faire planter le site.
 */
function normalizePost<T extends Partial<ShopPostDetail>>(p: T): T & ShopPost {
  return {
    ...p,
    description: p.description ?? null,
    buttonText: p.buttonText ?? null,
    linkUrl: p.linkUrl ?? null,
    slug: p.slug ?? null,
    category: p.category ?? null,
    eventDate: p.eventDate ?? null,
    eventEndDate: p.eventEndDate ?? null,
    eventTime: p.eventTime ?? null,
    location: p.location ?? null,
    sourceName: p.sourceName ?? null,
    sourceUrl: p.sourceUrl ?? null,
    publishedAt: p.publishedAt ?? null,
  } as T & ShopPost;
}

export async function getPosts(): Promise<ShopPost[]> {
  const data = await apiGet<Partial<ShopPost>[]>("/posts", ["shop"]);
  if (!Array.isArray(data)) return LOCAL_POSTS.map(({ body: _body, ...p }) => p);
  return data.filter((p) => p && p.id && p.title && p.imageUrl).map(normalizePost);
}

/** Un article « À la une » / « À savoir » par son adresse (null s'il n'existe pas) */
export async function getPost(slug: string): Promise<ShopPostDetail | null> {
  const data = await apiGet<Partial<ShopPostDetail>>(`/posts/${encodeURIComponent(slug)}`, ["shop"]);
  if (data === null) return null;
  if (data) return { ...normalizePost(data), body: data.body ?? null };
  return LOCAL_POSTS.find((p) => p.slug === slug) ?? null;
}
