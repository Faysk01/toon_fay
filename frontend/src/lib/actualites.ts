import type { ShopPost } from "@/lib/catalog";

// ==============================================================================
// Petits outils pour « Événements à la une » et « À savoir »
// ==============================================================================

/** Adresse de la page de lecture d'un article */
export const postHref = (p: Pick<ShopPost, "slug" | "linkUrl">) =>
  p.slug ? `/shop/actualites/${p.slug}` : p.linkUrl || "/shop/actualites";

// Les dates sont enregistrées « à minuit UTC » : on les lit en UTC pour ne jamais décaler d'un jour
const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", ...opts });
const d = (v: string) => new Date(String(v).length === 10 ? `${v}T00:00:00Z` : v);
/** « 1 janvier » → « 1er janvier » */
const first = (s: string) => s.replace(/(^|\s)1 (?=[a-zéû])/g, "$11er ");

/** Typographie française : espaces insécables avant « : ; ? ! » et dans les guillemets */
export const fr = (text: string) =>
  text.replace(/« /g, "«\u00a0").replace(/ »/g, "\u00a0»").replace(/ ([:;?!])/g, "\u00a0$1");

/** « 26 déc. 2026 » */
export const shortDate = (v: string | null | undefined) => (!v ? "" : fmt({ day: "numeric", month: "short", year: "numeric" }).format(d(v)));

/** « samedi 26 décembre 2026 » */
export const longDate = (v: string | null | undefined) => (!v ? "" : first(fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d(v))));

/** Pastille du calendrier : jour et mois courts (« 26 », « DÉC. ») */
export function dateBadge(v: string) {
  const date = d(v);
  return { day: fmt({ day: "numeric" }).format(date), month: fmt({ month: "short" }).format(date).replace(".", "").toUpperCase() };
}

/** Période d'un événement : « 26 décembre 2026 », « Du 20 au 27 mars 2027 », « Du 1er janv. au 30 juin 2027 » */
export function eventPeriod(start: string, end?: string | null) {
  const a = d(start);
  if (!end) return first(fmt({ day: "numeric", month: "long", year: "numeric" }).format(a));
  const b = d(end);
  const sameYear = a.getUTCFullYear() === b.getUTCFullYear();
  const sameMonth = sameYear && a.getUTCMonth() === b.getUTCMonth();
  const from = sameMonth ? fmt({ day: "numeric" }).format(a) : fmt({ day: "numeric", month: "long", ...(sameYear ? {} : { year: "numeric" }) }).format(a);
  return first(`Du ${from} au ${fmt({ day: "numeric", month: "long", year: "numeric" }).format(b)}`);
}

/** État d'un événement par rapport à aujourd'hui */
export function eventStatus(start: string | null, end?: string | null): { label: string; tone: "live" | "soon" | "past" } | null {
  if (!start) return null;
  const today = new Date();
  const t = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const a = d(start).getTime();
  const b = d(end || start).getTime();
  if (t > b) return { label: "Terminé", tone: "past" };
  if (t >= a) return { label: end ? "En cours" : "Aujourd'hui", tone: "live" };
  const days = Math.round((a - t) / 86_400_000);
  if (days === 1) return { label: "Demain", tone: "soon" };
  if (days <= 30) return { label: `Dans ${days} jours`, tone: "soon" };
  return { label: "À venir", tone: "soon" };
}

/** Le texte de l'article découpé en blocs : paragraphes et intertitres (« ## ») */
export type BodyBlock = { type: "h"; text: string } | { type: "p"; text: string };

export function parseBody(body: string | null | undefined): BodyBlock[] {
  if (!body) return [];
  const blocks: BodyBlock[] = [];
  for (const chunk of body.replace(/\r\n/g, "\n").split(/\n\s*\n/)) {
    const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
    let para: string[] = [];
    const flush = () => {
      if (para.length) blocks.push({ type: "p", text: para.join(" ") });
      para = [];
    };
    for (const line of lines) {
      if (line.startsWith("## ")) {
        flush();
        blocks.push({ type: "h", text: line.slice(3).trim() });
      } else para.push(line);
    }
    flush();
  }
  return blocks;
}

/** Temps de lecture approximatif */
export function readingMinutes(body: string | null | undefined) {
  const words = body?.trim() ? body.trim().split(/\s+/).length : 0;
  return Math.max(1, Math.round(words / 200));
}
