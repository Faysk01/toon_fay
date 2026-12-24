// Petits formats d'affichage partagés (utilisables côté serveur et navigateur)

/** Nombre de « J'aime » façon Webtoon : 842 · 355 842 · 3,8 M · 45,2 M */
export function formatLikes(n: number): string {
  if (n >= 1_000_000) return `${(Math.floor(n / 100_000) / 10).toLocaleString("fr-FR")} M`;
  return new Intl.NumberFormat("fr-FR").format(n).replace(/\u202f|\u00a0/g, " ");
}

/** Un épisode sorti il y a moins de 7 jours est « nouveau » (badge Nouvel épisode / UP) */
export const NEW_EPISODE_DAYS = 7;

export function isRecent(iso: string | null | undefined, now = Date.now()): boolean {
  if (!iso) return false;
  return now - new Date(iso).getTime() < NEW_EPISODE_DAYS * 86_400_000;
}

/** Date courte : « 23 déc. 2026 » */
export function shortDate(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}

/** Date d'une mise à jour : « Aujourd'hui », « Hier », « Il y a 3 jours », puis « 23 déc. 2026 » */
export function updateDate(iso: string | null | undefined, now = Date.now()): string {
  if (!iso) return "";
  const days = Math.floor((now - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return "Aujourd'hui";
  if (days === 1) return "Hier";
  if (days < 7) return `Il y a ${days} jours`;
  return shortDate(iso);
}
