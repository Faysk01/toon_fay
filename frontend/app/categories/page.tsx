import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import WebtoonCard from "@/components/WebtoonCard";
import WebtoonCarousel from "@/components/WebtoonCarousel";
import { byGenre, getCatalog } from "@/lib/catalog";

// =======================================================================
// CATÉGORIES
// - Par défaut : une ligne par genre, qu'on fait défiler sur le côté
//   (même s'il y a beaucoup de séries, la page reste courte)
// - ?genre=Romance : toutes les séries du genre, en grille
// =======================================================================

export const metadata: Metadata = { title: "Catégories" };
// La page lit ?genre= : rendue à chaque visite (les données restent en cache 5 min)
export const dynamic = "force-dynamic";

export default async function CategoriesPage({ searchParams }: { searchParams: Promise<{ genre?: string }> }) {
  const { genre } = await searchParams;
  const catalog = await getCatalog();
  const data = byGenre(catalog);
  const genres = catalog.genres.filter((g) => (data[g] ?? []).length > 0);
  const selected = genre && genres.includes(genre) ? genre : null;
  const total = catalog.series.length;

  const chip = (active: boolean) =>
    `inline-flex items-center gap-1.5 h-10 px-4 md:px-5 rounded-full whitespace-nowrap text-[15px] font-medium transition-colors shrink-0 ${
      active ? "bg-black text-white" : "bg-[#f2f2f2] text-slate-900 hover:bg-[#e6e6e6]"
    }`;

  return (
    <main className="min-h-screen bg-white pb-20">
      {/* --- EN-TÊTE --- */}
      <header className="max-w-7xl mx-auto px-4 md:px-6 pt-7 md:pt-10">
        <h1 className="text-[26px] md:text-[34px] font-semibold text-black leading-tight">Catégories</h1>
        <p className="mt-1.5 text-[14px] md:text-[15px] text-slate-500">
          {total} série{total > 1 ? "s" : ""} · choisissez un genre ou faites défiler chaque ligne.
        </p>
      </header>

      {/* --- FILTRES DE GENRE (défilent sur téléphone) --- */}
      <nav
        aria-label="Genres"
        className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-100 mt-5"
      >
        <div className="max-w-7xl mx-auto flex gap-2 overflow-x-auto px-4 md:px-6 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Link href="/categories" className={chip(!selected)} aria-current={!selected ? "page" : undefined}>
            Tous
          </Link>
          {genres.map((g) => (
            <Link
              key={g}
              href={`/categories?genre=${encodeURIComponent(g)}`}
              className={chip(selected === g)}
              aria-current={selected === g ? "page" : undefined}
            >
              {g}
              <span className={`text-[12px] ${selected === g ? "text-white/70" : "text-slate-500"}`}>{data[g].length}</span>
            </Link>
          ))}
        </div>
      </nav>

      {selected ? (
        /* --- UN GENRE : toutes ses séries --- */
        <section className="max-w-7xl mx-auto px-4 md:px-6 pt-6">
          <div className="flex items-baseline justify-between mb-5">
            <h2 className="text-[22px] md:text-[28px] font-semibold text-black">{selected}</h2>
            <span className="text-[14px] text-slate-500">
              {data[selected].length} série{data[selected].length > 1 ? "s" : ""}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-3 gap-y-7 md:gap-x-5 md:gap-y-10">
            {data[selected].map((series) => (
              <WebtoonCard key={series.id} {...series} />
            ))}
          </div>
        </section>
      ) : (
        /* --- TOUS LES GENRES : une ligne défilante par genre --- */
        <div className="max-w-7xl mx-auto px-4 md:px-6 pt-6 flex flex-col gap-10 md:gap-14">
          {genres.map((g) => (
            <section key={g}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[20px] md:text-[26px] font-semibold text-black">
                  {g} <span className="text-[14px] md:text-[15px] font-normal text-slate-500">{data[g].length}</span>
                </h2>
                <Link
                  href={`/categories?genre=${encodeURIComponent(g)}`}
                  className="flex items-center gap-1 text-[15px] text-slate-500 hover:text-black"
                >
                  Voir tout <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              <WebtoonCarousel items={data[g]} />
            </section>
          ))}
          {genres.length === 0 && <p className="text-slate-500">Aucune série pour le moment.</p>}
        </div>
      )}
    </main>
  );
}
