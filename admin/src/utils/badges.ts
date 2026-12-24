// Badges de couverture d'une série (même liste et mêmes couleurs que sur le site)
export const SERIES_BADGES = [
  { value: 'NOUVEAU', label: 'NOUVEAU', help: 'Série qui vient d’arriver', bg: '#000000', fg: '#00dc64' },
  { value: 'POPULAIRE', label: 'POPULAIRE', help: 'Très lue en ce moment', bg: '#ff3b30', fg: '#ffffff' },
  { value: 'EXCLUSIF', label: 'EXCLUSIF', help: 'Seulement sur Talen', bg: '#6d28d9', fg: '#ffffff' },
  { value: 'COUP_DE_COEUR', label: 'COUP DE CŒUR', help: 'Recommandée par l’équipe', bg: '#ff2d78', fg: '#ffffff' },
  { value: 'TERMINE', label: 'TERMINÉ', help: 'Tous les épisodes sont sortis', bg: '#ffffff', fg: '#000000' },
  { value: 'EN_PAUSE', label: 'EN PAUSE', help: 'Pause entre deux saisons', bg: '#475569', fg: '#ffffff' },
] as const;

export type SeriesBadge = (typeof SERIES_BADGES)[number]['value'];

export const badgeOf = (value: string | null | undefined) => SERIES_BADGES.find((b) => b.value === value) ?? null;
