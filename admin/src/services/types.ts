export type Role = 'SUPER_ADMIN' | 'ADMIN';
export type Admin = { id: string; firstName: string; lastName: string; email: string; role: Role; mustChangePassword: boolean; lastLoginAt: string | null; isActive?: boolean; createdAt?: string };

export type Paged<T> = { items: T[]; total: number; page: number; pages: number };

export type PublishStatus = 'BROUILLON' | 'PUBLIE';
export type EpisodeAccess = 'LIBRE' | 'MEMBRES';

export type Series = {
  id: string; slug: string; title: string; author: string; synopsis: string | null;
  coverUrl: string; coverPublicId: string | null; genres: string[]; tag: string | null;
  isFeatured: boolean; isNew: boolean; status: PublishStatus; position: number; views: number;
  createdAt: string; updatedAt: string;
  episodeCount?: number; publishedEpisodes?: number; likesCount?: number;
};

export type EpisodePage = { url: string; publicId: string | null };

export type EpisodeSummary = {
  id: string; seriesId: string; number: number; title: string; thumbnailUrl: string | null; status: PublishStatus; access: EpisodeAccess;
  publishedAt: string | null; updatedAt: string; pageCount: number; firstPage: string | null; likesCount: number;
};

export type Episode = Omit<EpisodeSummary, 'pageCount' | 'firstPage'> & {
  thumbnailPublicId: string | null; pages: EpisodePage[]; series: { id: string; title: string; slug: string };
};

export type SeriesDetail = Series & { episodes: EpisodeSummary[] };

export type PostKind = 'A_LA_UNE' | 'A_SAVOIR';
export type Post = {
  id: string; kind: PostKind; title: string; description: string | null; imageUrl: string; imagePublicId: string | null;
  buttonText: string | null; linkUrl: string | null; status: PublishStatus; position: number; createdAt: string;
  slug: string | null; body: string | null; category: string | null;
  eventDate: string | null; eventEndDate: string | null; eventTime: string | null; location: string | null;
  sourceName: string | null; sourceUrl: string | null; publishedAt: string;
};

export type Product = {
  id: string; slug: string; name: string; description: string; price: number; category: string; brand: string | null; tag: string | null;
  imageUrl: string; imagePublicId: string | null; highlights: string[]; specs: [string, string][]; warranty: string | null;
  sellerName: string | null; sellerWhatsapp: string | null; unit: string | null;
  inStock: boolean; isPublished: boolean; inTrending: boolean; inSelection: boolean; position: number; createdAt: string;
};

export type CollectionTheme = 'SOMBRE' | 'ORANGE' | 'VERT' | 'CLAIR';

/** Univers de la boutique (grandes cartes sous le carrousel) */
export type ShopCollection = {
  id: string; slug: string; title: string; description: string | null; buttonText: string; theme: CollectionTheme;
  imageUrl: string; imagePublicId: string | null; productBgUrl: string | null; productBgPublicId: string | null;
  status: PublishStatus; position: number; productIds: string[]; createdAt: string;
};

export type OrderStatus = 'PAYEE' | 'A_PAYER_LIVRAISON' | 'ATTENTE_VIREMENT' | 'EN_PREPARATION' | 'EXPEDIEE' | 'LIVREE' | 'ANNULEE';
export type PaymentMethod = 'MOBILE_MONEY' | 'LIVRAISON' | 'VIREMENT';
export type OrderItem = { productId: string; slug: string; name: string; price: number; quantity: number; imageUrl: string };
export type Order = {
  id: string; reference: string; userId: string | null; customerName: string; phone: string; email: string | null;
  city: string; district: string | null; street: string | null; landmark: string | null; addressLabel: string | null;
  latitude: number | null; longitude: number | null; items: OrderItem[]; subtotal: number; delivery: number; total: number;
  paymentMethod: PaymentMethod; paymentDetail: string; status: OrderStatus; adminNote: string | null; createdAt: string;
  user?: { id: string; name: string; email: string } | null;
};

export type Reader = {
  id: string; name: string; email: string; phone: string | null; isActive: boolean; lastLoginAt: string | null; createdAt: string;
  _count: { orders: number };
};

export type Options = { genres: string[]; productCategories: string[]; cloudinary: boolean; siteUrl: string };

export type Stats = {
  series: number; publishedSeries: number; episodes: number; draftEpisodes: number; users: number;
  newOrders: number; monthRevenue: number; monthOrders: number;
  recentOrders: Pick<Order, 'id' | 'reference' | 'customerName' | 'city' | 'total' | 'status' | 'createdAt'>[];
  recentEpisodes: { id: string; number: number; title: string; status: PublishStatus; updatedAt: string; series: { id: string; title: string; coverUrl: string } }[];
};

export type AuditEntry = { id: string; action: string; targetType: string | null; targetLabel: string | null; metadata: Record<string, unknown> | null; ip: string | null; createdAt: string; admin: { firstName: string; lastName: string } | null };
