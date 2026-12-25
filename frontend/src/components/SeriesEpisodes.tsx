"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, Lock } from "lucide-react";

import { formatLikes } from "@/lib/format";
import { useSeriesLikes } from "@/lib/series-likes";

// =======================================================================
// LISTE DES ÉPISODES D'UNE SÉRIE — style Webtoon
// vignette · titre (+ UP si sorti cette semaine) · date · ♡ j'aime · #numéro
// Les « J'aime » sont relus au serveur (la page est en cache) ; cœur vert = déjà aimé
// Tri : « Plus récents » ou « Depuis l'ép. 1 »
// =======================================================================

export interface SeriesEpisodeRow {
  number: number;
  title: string;
  href: string;
  thumbnail: string;
  /** Date déjà formatée côté serveur (« 23 déc. 2026 ») */
  date: string;
  /** Sorti cette semaine : petit « UP » vert */
  isUp: boolean;
  likes: number;
  members: boolean;
}

export default function SeriesEpisodes({ seriesId, episodes: initial }: { seriesId: string; episodes: SeriesEpisodeRow[] }) {
  const [order, setOrder] = useState<"newest" | "first">("newest");
  const live = useSeriesLikes(seriesId);
  const likedSet = new Set(live?.liked ?? []);
  const episodes = live ? initial.map((ep) => ({ ...ep, likes: live.counts[ep.number] ?? ep.likes })) : initial;
  // Les épisodes arrivent du plus récent au plus ancien
  const list = order === "newest" ? episodes : [...episodes].reverse();

  return (
    <section className="w-full">
      {/* --- EN-TÊTE : nombre d'épisodes + tri --- */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-200">
        <span className="text-[15px] md:text-lg text-slate-500">
          {episodes.length} épisode{episodes.length > 1 ? "s" : ""}
        </span>
        {episodes.length > 1 && (
          <div className="flex items-center text-[14px] md:text-[17px]">
            <button
              onClick={() => setOrder("newest")}
              className={`px-2.5 ${order === "newest" ? "font-semibold text-slate-900" : "text-slate-400 hover:text-slate-600"}`}
            >
              Plus récents
            </button>
            <span className="h-4 w-px bg-slate-200" aria-hidden />
            <button
              onClick={() => setOrder("first")}
              className={`pl-2.5 ${order === "first" ? "font-semibold text-slate-900" : "text-slate-400 hover:text-slate-600"}`}
            >
              Depuis l&rsquo;ép. 1
            </button>
          </div>
        )}
      </div>

      {episodes.length === 0 && (
        <p className="py-14 text-center text-slate-500">Aucun épisode publié pour le moment. Revenez bientôt !</p>
      )}

      {/* --- LIGNES --- */}
      <ul>
        {list.map((ep) => (
          <li key={ep.number} className="border-b border-slate-100">
            <Link href={ep.href} className="group flex items-center gap-4 md:gap-8 py-0 hover:bg-slate-50 transition-colors">
              {/* Vignette */}
              <div className="relative w-[78px] h-[74px] md:w-[116px] md:h-[110px] shrink-0 overflow-hidden bg-slate-100">
                <Image
                  src={ep.thumbnail}
                  alt=""
                  fill
                  className="object-cover object-top"
                  sizes="(max-width: 768px) 78px, 116px"
                />
              </div>

              {/* Titre (+ date et j'aime sur mobile) */}
              <div className="flex-1 min-w-0 py-2">
                <p className="flex items-center gap-2 text-[15px] md:text-xl text-slate-800 group-hover:text-slate-950">
                  <span className="truncate">{ep.title}</span>
                  {ep.isUp && <span className="shrink-0 text-[11px] md:text-sm font-medium text-webtoon-green-dark">UP</span>}
                  {ep.members && (
                    <span className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 text-[10px] md:text-xs font-semibold text-slate-600">
                      <Lock className="w-3 h-3" /> Membres
                    </span>
                  )}
                </p>
                <p className="md:hidden mt-1 flex items-center gap-2 text-[13px] text-slate-500">
                  {ep.date && <span>{ep.date}</span>}
                  <span className={`inline-flex items-center gap-1 ${likedSet.has(ep.number) ? "text-webtoon-green-dark font-semibold" : ""}`}>
                    <Heart className={`w-3.5 h-3.5 ${likedSet.has(ep.number) ? "fill-current" : ""}`} /> {formatLikes(ep.likes)}
                  </span>
                </p>
              </div>

              {/* Colonnes ordinateur */}
              <span className="hidden md:block w-36 text-right text-lg text-slate-500 shrink-0">{ep.date}</span>
              <span
                className={`hidden md:inline-flex w-28 items-center justify-end gap-1.5 text-lg shrink-0 ${likedSet.has(ep.number) ? "text-webtoon-green-dark font-semibold" : "text-slate-500"}`}
                title={likedSet.has(ep.number) ? "Vous aimez cet épisode" : undefined}
              >
                <Heart className={`w-5 h-5 ${likedSet.has(ep.number) ? "fill-current" : ""}`} /> {formatLikes(ep.likes)}
              </span>
              <span className="w-12 md:w-16 pr-1 text-right text-[15px] md:text-lg text-slate-800 shrink-0">#{ep.number}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
