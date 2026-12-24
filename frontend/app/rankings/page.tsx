import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Heart } from "lucide-react";

import { getCatalog, type SeriesCard } from "@/lib/catalog";
import { formatLikes } from "@/lib/format";

// =======================================================================
// TOP 15 (style Webtoon) : grand numéro · vignette · série · ♥ j'aime
// ?periode=semaine : « J'aime » reçus ces 7 derniers jours ; sinon depuis toujours
// =======================================================================

export const metadata: Metadata = { title: "Top 15" };
// La page lit ?periode= : rendue à chaque visite (les données restent en cache 5 min)
export const dynamic = "force-dynamic";

type Period = "semaine" | "tout";

async function getRankedSeries(period: Period): Promise<SeriesCard[]> {
  const series = [...(await getCatalog()).series];
  // Cette semaine : à égalité, les plus aimées depuis toujours passent devant
  if (period === "semaine") return series.sort((a, b) => b.weeklyLikes - a.weeklyLikes || b.likes - a.likes).slice(0, 15);
  return series.sort((a, b) => b.likes - a.likes).slice(0, 15);
}

export default async function RankingPage({ searchParams }: { searchParams: Promise<{ periode?: string }> }) {
  const { periode } = await searchParams;
  const period: Period = periode === "semaine" ? "semaine" : "tout";
  const ranked = await getRankedSeries(period);
  const countOf = (s: SeriesCard) => (period === "semaine" ? s.weeklyLikes : s.likes);

  const chip = (active: boolean) =>
    `inline-flex items-center h-10 px-4 md:px-5 rounded-full whitespace-nowrap text-[15px] font-medium transition-colors shrink-0 ${
      active ? "bg-black text-white" : "bg-[#f2f2f2] text-slate-900 hover:bg-[#e6e6e6]"
    }`;

  return (
    <main className="min-h-screen bg-white pb-24">
      {/* --- EN-TÊTE --- */}
      <header className="max-w-4xl mx-auto px-4 md:px-6 pt-7 md:pt-10">
        <h1 className="text-[26px] md:text-[34px] font-semibold text-black leading-tight">Top 15</h1>
        <p className="mt-1.5 text-[14px] md:text-[15px] text-slate-500">
          {period === "semaine"
            ? "Les séries qui ont reçu le plus de « J’aime » ces 7 derniers jours."
            : "Les séries les plus aimées depuis leur sortie."}
        </p>
      </header>

      {/* --- PÉRIODE --- */}
      <nav aria-label="Période du classement" className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-100 mt-5">
        <div className="max-w-4xl mx-auto flex gap-2 px-4 md:px-6 py-3">
          <Link href="/rankings?periode=semaine" className={chip(period === "semaine")} aria-current={period === "semaine" ? "page" : undefined}>
            Cette semaine
          </Link>
          <Link href="/rankings" className={chip(period === "tout")} aria-current={period === "tout" ? "page" : undefined}>
            Depuis toujours
          </Link>
        </div>
      </nav>

      {/* --- CLASSEMENT --- */}
      <section className="max-w-4xl mx-auto px-4 md:px-6 pt-2">
        {ranked.length === 0 ? (
          <p className="py-16 text-center text-slate-500">Aucune série pour le moment.</p>
        ) : (
          <ol>
            {ranked.map((s, i) => {
              const rank = i + 1;
              return (
                <li key={s.id} className="border-b border-slate-100">
                  <Link href={`/series/${s.id}`} className="group flex items-center gap-3 md:gap-5 py-3 hover:bg-slate-50 transition-colors">
                    {/* Grand numéro (vert pour le podium) */}
                    <span
                      className={`w-8 md:w-10 shrink-0 text-center text-[22px] md:text-[28px] font-bold tabular-nums ${
                        rank <= 3 ? "text-webtoon-green-dark" : "text-black"
                      }`}
                    >
                      {rank}
                    </span>

                    {/* Vignette */}
                    <div className="relative w-[72px] h-[72px] md:w-[84px] md:h-[84px] shrink-0 overflow-hidden bg-slate-100">
                      <Image src={s.image} alt="" fill className="object-cover object-top" sizes="84px" priority={rank <= 4} />
                    </div>

                    {/* Série */}
                    <div className="flex-1 min-w-0">
                      {s.genres[0] && <p className="text-[13px] text-slate-500 truncate">{s.genres[0]}</p>}
                      <p className="text-[15px] md:text-[17px] font-semibold text-black truncate group-hover:underline underline-offset-2">{s.title}</p>
                      <p className="mt-0.5 text-[13px] md:text-[14px] text-slate-500 truncate">{s.author}</p>
                    </div>

                    {/* J'aime */}
                    <div className="flex flex-col items-end shrink-0 text-webtoon-green-dark">
                      <span className="inline-flex items-center gap-1 text-[14px] md:text-[15px]">
                        <Heart className="w-4 h-4 fill-current" strokeWidth={0} />
                        {formatLikes(countOf(s))}
                      </span>
                      {period === "semaine" && <span className="text-[11px] text-slate-400">cette semaine</span>}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}

        <div className="mt-10 flex justify-center">
          <Link
            href="/originals"
            className="group flex items-center gap-2 px-6 h-12 rounded-full bg-[#f2f2f2] text-[15px] font-semibold text-black hover:bg-[#e6e6e6] transition-colors"
          >
            Voir toutes les séries
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </section>
    </main>
  );
}
