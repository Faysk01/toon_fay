import React from "react";
import type { Metadata } from "next";
import Link from "next/link";

import WebtoonCard from "@/components/WebtoonCard";
import { getCatalog, type SeriesCard } from "@/lib/catalog";

// =======================================================================
// TALEN ORIGINALS : toutes les séries, triables (style Webtoon)
// ?tri=populaires (défaut) · nouveautes · mises-a-jour · a-z
// =======================================================================

export const metadata: Metadata = { title: "Talen Originals" };
// La page lit ?tri= : rendue à chaque visite (les données restent en cache 5 min)
export const dynamic = "force-dynamic";

const SORTS = [
  { key: "populaires", label: "Populaires" },
  { key: "mises-a-jour", label: "Mises à jour" },
  { key: "nouveautes", label: "Nouveautés" },
  { key: "a-z", label: "A à Z" },
] as const;
type SortKey = (typeof SORTS)[number]["key"];

const SORT_HELP: Record<SortKey, string> = {
  populaires: "Les plus aimées en premier.",
  "mises-a-jour": "Celles qui ont reçu un épisode le plus récemment.",
  nouveautes: "Les séries marquées « Nouveauté » d’abord.",
  "a-z": "Par ordre alphabétique.",
};

function sortSeries(list: SeriesCard[], sort: SortKey): SeriesCard[] {
  const s = [...list];
  if (sort === "a-z") return s.sort((a, b) => a.title.localeCompare(b.title, "fr"));
  if (sort === "mises-a-jour") return s.sort((a, b) => (b.lastEpisodeAt ?? "").localeCompare(a.lastEpisodeAt ?? "") || b.likes - a.likes);
  if (sort === "nouveautes") return s.sort((a, b) => Number(b.isNew) - Number(a.isNew) || (b.lastEpisodeAt ?? "").localeCompare(a.lastEpisodeAt ?? ""));
  return s.sort((a, b) => b.likes - a.likes);
}

export default async function OriginalsPage({ searchParams }: { searchParams: Promise<{ tri?: string }> }) {
  const { tri } = await searchParams;
  const sort: SortKey = SORTS.some((x) => x.key === tri) ? (tri as SortKey) : "populaires";
  const series = sortSeries((await getCatalog()).series, sort);

  const chip = (active: boolean) =>
    `inline-flex items-center h-10 px-4 md:px-5 rounded-full whitespace-nowrap text-[15px] font-medium transition-colors shrink-0 ${
      active ? "bg-black text-white" : "bg-[#f2f2f2] text-slate-900 hover:bg-[#e6e6e6]"
    }`;

  return (
    <main className="min-h-screen bg-white pb-20">
      {/* --- EN-TÊTE --- */}
      <header className="max-w-7xl mx-auto px-4 md:px-6 pt-7 md:pt-10">
        <h1 className="text-[26px] md:text-[34px] font-semibold text-black leading-tight">Talen Originals</h1>
        <p className="mt-1.5 text-[14px] md:text-[15px] text-slate-500">
          {series.length} série{series.length > 1 ? "s" : ""} exclusive{series.length > 1 ? "s" : ""} · {SORT_HELP[sort]}
        </p>
      </header>

      {/* --- TRI (défile sur téléphone, reste visible en descendant) --- */}
      <nav aria-label="Trier les séries" className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-100 mt-5">
        <div className="max-w-7xl mx-auto flex gap-2 overflow-x-auto px-4 md:px-6 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {SORTS.map((s) => (
            <Link
              key={s.key}
              href={s.key === "populaires" ? "/originals" : `/originals?tri=${s.key}`}
              className={chip(sort === s.key)}
              aria-current={sort === s.key ? "page" : undefined}
            >
              {s.label}
            </Link>
          ))}
        </div>
      </nav>

      {/* --- GRILLE --- */}
      <section className="max-w-7xl mx-auto px-4 md:px-6 pt-6">
        {series.length === 0 ? (
          <p className="py-16 text-center text-slate-500">Aucune série pour le moment.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-3 gap-y-7 md:gap-x-5 md:gap-y-10">
            {series.map((s, i) => (
              <WebtoonCard key={s.id} {...s} priority={i < 4} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
