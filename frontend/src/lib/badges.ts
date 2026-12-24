// ==============================================================================
// BADGES DE COUVERTURE (choisis dans l'admin, même liste que le backend)
// « UP » (nouvel épisode cette semaine) s'affiche tout seul, à part.
// ==============================================================================

export type SeriesBadge = "NOUVEAU" | "POPULAIRE" | "EXCLUSIF" | "COUP_DE_COEUR" | "TERMINE" | "EN_PAUSE";

export const BADGES: Record<SeriesBadge, { label: string; className: string }> = {
  NOUVEAU: { label: "NOUVEAU", className: "bg-black text-webtoon-green" },
  POPULAIRE: { label: "POPULAIRE", className: "bg-[#ff3b30] text-white" },
  EXCLUSIF: { label: "EXCLUSIF", className: "bg-[#6d28d9] text-white" },
  COUP_DE_COEUR: { label: "COUP DE CŒUR", className: "bg-[#ff2d78] text-white" },
  TERMINE: { label: "TERMINÉ", className: "bg-white text-black ring-1 ring-black/10" },
  EN_PAUSE: { label: "EN PAUSE", className: "bg-slate-700 text-white" },
};

/** Anciennes étiquettes libres (données locales) → badge de la liste */
const LEGACY: Record<string, SeriesBadge> = {
  NEW: "NOUVEAU",
  "TOP 1": "POPULAIRE",
  TOP: "POPULAIRE",
  HOT: "POPULAIRE",
  BEST: "POPULAIRE",
  "CŒUR": "COUP_DE_COEUR",
  COEUR: "COUP_DE_COEUR",
  ORIGINAL: "EXCLUSIF",
};

export function toBadge(tag: string | null | undefined): SeriesBadge | undefined {
  if (!tag) return undefined;
  const t = tag.trim().toUpperCase();
  if (t in BADGES) return t as SeriesBadge;
  return LEGACY[t];
}
