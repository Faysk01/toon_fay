// ==============================================================================
// CATÉGORIES DE TALEN SHOP (public jeune)
// Les mêmes noms que dans l'admin (backend/src/modules/content.ts → PRODUCT_CATEGORIES).
// Ici : l'ordre d'affichage, une phrase d'accroche, une icône et des couleurs.
// ==============================================================================

import {
  BookOpen,
  Dumbbell,
  Flower2,
  Gamepad2,
  Headphones,
  Lamp,
  type LucideIcon,
  Shirt,
  Smartphone,
  Sparkles,
  Watch,
} from "lucide-react";

export interface ShopCategory {
  name: string;
  tagline: string;
  icon: LucideIcon;
  /** Dégradé de la tuile (classes Tailwind complètes) */
  gradient: string;
  /** Couleur de l'icône sur la puce */
  accent: string;
}

export const SHOP_CATEGORIES: ShopCategory[] = [
  { name: "Électronique", tagline: "Téléphones, ordis, tablettes", icon: Smartphone, gradient: "from-sky-500 to-indigo-600", accent: "text-sky-400" },
  { name: "Son & Musique", tagline: "Casques, écouteurs, enceintes", icon: Headphones, gradient: "from-fuchsia-500 to-purple-600", accent: "text-fuchsia-400" },
  { name: "Jeux & Fun", tagline: "Consoles, jeux et gadgets", icon: Gamepad2, gradient: "from-lime-400 to-emerald-600", accent: "text-lime-400" },
  { name: "Manga & BD", tagline: "Tes séries en vrai papier", icon: BookOpen, gradient: "from-amber-400 to-orange-600", accent: "text-amber-400" },
  { name: "Goodies Talen", tagline: "Figurines, posters, stickers", icon: Sparkles, gradient: "from-emerald-400 to-teal-600", accent: "text-emerald-400" },
  { name: "Mode & Streetwear", tagline: "T-shirts, hoodies, casquettes", icon: Shirt, gradient: "from-rose-500 to-red-600", accent: "text-rose-400" },
  { name: "Beauté & Soins", tagline: "Prends soin de toi", icon: Flower2, gradient: "from-pink-400 to-rose-500", accent: "text-pink-400" },
  { name: "Déco & Chambre", tagline: "LED, posters, ambiance", icon: Lamp, gradient: "from-violet-500 to-blue-600", accent: "text-violet-400" },
  { name: "Accessoires", tagline: "Montres, sacs, coques", icon: Watch, gradient: "from-slate-500 to-slate-800", accent: "text-slate-300" },
  { name: "Sport & Bien-être", tagline: "Bouge, respire, kiffe", icon: Dumbbell, gradient: "from-orange-400 to-amber-600", accent: "text-orange-400" },
];

/** Anciens noms (avant la mise à jour) → nouveaux, pour les vieux liens /shop/catalogue?type=Audio */
const LEGACY: Record<string, string> = {
  Ordinateurs: "Électronique",
  Smartphones: "Électronique",
  Audio: "Son & Musique",
  Gaming: "Jeux & Fun",
  Wearables: "Accessoires",
  Mode: "Mode & Streetwear",
  Maison: "Déco & Chambre",
};

export const normalizeCategory = (name: string) => LEGACY[name] ?? name;

export const categoryMeta = (name: string): ShopCategory =>
  SHOP_CATEGORIES.find((c) => c.name === normalizeCategory(name)) ?? {
    name,
    tagline: "",
    icon: Sparkles,
    gradient: "from-slate-500 to-slate-700",
    accent: "text-slate-300",
  };

export const categoryHref = (name: string) => `/shop/catalogue?type=${encodeURIComponent(normalizeCategory(name))}`;
