import React from "react";
import Link from "next/link";
import Image from "next/image";
import { getCatalog, type SeriesCard } from "@/lib/catalog";
import { formatLikes } from "@/lib/format";

import { Trophy, Heart, ChevronRight, TrendingUp, ArrowRight } from "lucide-react";

// La page lit ?periode= (semaine ou tout) : rendue à chaque visite, données en cache 5 min
export const dynamic = "force-dynamic";

type Period = "semaine" | "tout";

// --- LOGIQUE DE DONNÉES : les 15 premières séries selon la période ---
async function getRankedSeries(period: Period): Promise<SeriesCard[]> {
  const series = [...(await getCatalog()).series];
  // Cette semaine : « J'aime » reçus ces 7 derniers jours (à égalité : les plus aimées depuis toujours)
  if (period === "semaine") return series.sort((a, b) => b.weeklyLikes - a.weeklyLikes || b.likes - a.likes).slice(0, 15);
  // Depuis toujours : total des « J'aime »
  return series.sort((a, b) => b.likes - a.likes).slice(0, 15);
}

export default async function RankingPage({ searchParams }: { searchParams: Promise<{ periode?: string }> }) {
  const { periode } = await searchParams;
  const period: Period = periode === "semaine" ? "semaine" : "tout";
  const rankedSeries = await getRankedSeries(period);
  const countOf = (s: SeriesCard) => (period === "semaine" ? s.weeklyLikes : s.likes);

  return (
    <main className="min-h-screen bg-slate-50 font-sans pb-24">
      
      {/* --- EN-TÊTE DE LA PAGE --- */}
      <header className="bg-white border-b border-slate-200 pt-10 pb-8 px-6">
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row md:items-end justify-between gap-6">
          
          <div className="flex flex-col max-w-2xl">
            <div className="flex items-center gap-2 mb-3">
              <Trophy className="w-4 h-4 text-emerald-500" />
              <span className="text-xs font-bold tracking-widest uppercase text-emerald-500">Leaderboard</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mb-3">
              Le Top 15
            </h1>
            <p className="text-slate-500 text-sm md:text-base leading-relaxed">
              {period === "semaine"
                ? "Les séries qui ont reçu le plus de « J’aime » ces 7 derniers jours."
                : "Les séries les plus aimées depuis leur sortie : le total des « J’aime » laissés sur leurs épisodes."}
            </p>
          </div>

          <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-700 font-semibold text-xs rounded-full w-fit border border-emerald-100">
            <TrendingUp className="w-4 h-4" />
            Mis à jour en continu
          </div>
          
        </div>
      </header>

      {/* --- LISTE DU CLASSEMENT --- */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 pt-8">
        {/* Onglets de période (style Webtoon) */}
        <div className="flex gap-2 mb-6">
          {([["semaine", "Cette semaine"], ["tout", "Depuis toujours"]] as const).map(([key, label]) => (
            <Link
              key={key}
              href={key === "semaine" ? "/rankings?periode=semaine" : "/rankings"}
              aria-current={period === key ? "page" : undefined}
              className={`inline-flex items-center h-10 md:h-11 px-5 md:px-6 rounded-full text-[15px] md:text-base font-medium transition-colors ${
                period === key ? "bg-black text-white" : "bg-[#f2f2f2] text-slate-900 hover:bg-[#e6e6e6]"
              }`}
            >
              {label}
            </Link>
          ))}
        </div>

        <div className="flex flex-col gap-3">
          {rankedSeries.map((series, index) => {
            const rank = index + 1;
            
            // Design spécifique pour le Top 3
            let rankStyle = "text-slate-400 bg-slate-100"; 
            if (rank === 1) rankStyle = "text-yellow-700 bg-yellow-100 border border-yellow-200 shadow-sm shadow-yellow-100";
            if (rank === 2) rankStyle = "text-slate-700 bg-slate-200 border border-slate-300 shadow-sm";
            if (rank === 3) rankStyle = "text-amber-800 bg-amber-100 border border-amber-200 shadow-sm shadow-amber-100";

            return (
              <Link 
                key={series.id} 
                href={`/series/${series.id}`}
                className="group flex items-center bg-white border border-slate-200 hover:border-indigo-300 rounded-2xl p-3 md:p-4 transition-all duration-200 hover:shadow-md"
              >
                {/* 1. Numéro */}
                <div className="flex items-center justify-center w-10 md:w-14 shrink-0">
                  <span className={`flex items-center justify-center w-8 h-8 md:w-10 md:h-10 rounded-full font-bold text-sm md:text-base ${rankStyle}`}>
                    {rank}
                  </span>
                </div>

                {/* 2. Image */}
                <div className="relative w-12 h-16 md:w-14 md:h-20 rounded-lg overflow-hidden shrink-0 ml-2 md:ml-0 bg-slate-100">
                  <Image 
                    src={series.image}
                    alt={series.title}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                    sizes="60px"
                  />
                </div>

                {/* 3. Infos */}
                <div className="flex flex-col flex-1 ml-4 md:ml-6 min-w-0">
                  <h2 className="text-sm md:text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors truncate">
                    {series.title}
                  </h2>
                  <span className="text-xs md:text-sm text-slate-500 truncate mt-0.5">
                    {series.author}
                  </span>
                  
                  {/* Tag Mobile */}
                  {series.tag && (
                    <span className={`md:hidden mt-1.5 w-fit px-2 py-0.5 text-[9px] font-bold uppercase text-white rounded-sm ${series.tagColor || "bg-indigo-600"}`}>
                      {series.tag}
                    </span>
                  )}
                </div>

                {/* 4. Bureau : Tag et Note */}
                <div className="hidden md:flex items-center gap-6 mr-6 shrink-0">
                  {series.tag ? (
                    <span className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-white rounded-md ${series.tagColor || "bg-indigo-600"}`}>
                      {series.tag}
                    </span>
                  ) : (
                    <div className="w-16"></div>
                  )}
                  
                  <div className="flex items-center gap-1.5 w-24 justify-end text-webtoon-green-dark">
                    <Heart className="w-4 h-4 fill-current" strokeWidth={0} />
                    <span className="font-semibold text-sm">{formatLikes(countOf(series))}</span>
                  </div>
                </div>

                {/* Mobile : Note */}
                <div className="flex md:hidden items-center gap-1 ml-3 shrink-0 text-webtoon-green-dark">
                  <Heart className="w-3.5 h-3.5 fill-current" strokeWidth={0} />
                  <span className="font-semibold text-xs">{formatLikes(countOf(series))}</span>
                </div>

                {/* 5. Flèche */}
                <div className="ml-3 md:ml-6 shrink-0 text-slate-300 group-hover:text-indigo-600 transition-colors">
                  <ChevronRight className="w-5 h-5" />
                </div>
              </Link>
            );
          })}
        </div>

        {/* --- BOUTON VOIR TOUT --- */}
        <div className="mt-12 flex justify-center">
          <Link 
            href="/originals" 
            className="group flex items-center gap-3 px-8 py-4 bg-white border-2 border-slate-200 hover:border-indigo-600 text-slate-700 hover:text-indigo-600 font-bold rounded-full transition-all duration-200 shadow-sm hover:shadow-md"
          >
            Voir toutes les séries
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

      </section>

    </main>
  );
}