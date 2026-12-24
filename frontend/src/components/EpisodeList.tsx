import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, Lock } from "lucide-react";

import { formatLikes } from "@/lib/format";

// =======================================================================
// LISTE DE MISES À JOUR (accueil + page « Toutes les mises à jour »)
// Style Webtoon : vignette · série · épisode (+ UP) · date · ♡ j'aime
// =======================================================================

export interface UpdateRow {
  key: string;
  href: string;
  seriesTitle: string;
  genre?: string | null;
  number: number;
  title: string;
  thumbnail: string;
  /** Déjà formatée côté serveur (« 23 déc. 2026 » ou « Aujourd'hui ») */
  date: string;
  /** Sorti cette semaine : « UP » vert */
  isUp: boolean;
  likes: number;
  members?: boolean;
}

export default function EpisodeList({ episodes }: { episodes: UpdateRow[] }) {
  return (
    <ul className="border-t border-slate-200">
      {episodes.map((ep) => (
        <li key={ep.key} className="relative border-b border-slate-100">
          <Link href={ep.href} className="group flex items-center gap-4 py-3 pr-1 hover:bg-slate-50 transition-colors">
            {/* Vignette */}
            <div className="relative w-[72px] h-[72px] md:w-[84px] md:h-[84px] shrink-0 overflow-hidden bg-slate-100">
              <Image src={ep.thumbnail} alt="" fill className="object-cover object-top" sizes="84px" />
            </div>

            {/* Série + épisode */}
            <div className="flex-1 min-w-0">
              {ep.genre && <p className="text-[13px] text-slate-500 truncate">{ep.genre}</p>}
              <p className="text-[15px] md:text-[17px] font-semibold text-black truncate">{ep.seriesTitle}</p>
              <p className="mt-0.5 flex items-center gap-2 text-[14px] md:text-[15px] text-slate-600">
                <span className="truncate group-hover:underline underline-offset-2">{ep.title}</span>
                {ep.isUp && <span className="shrink-0 text-[11px] md:text-xs font-medium text-webtoon-green-dark">UP</span>}
                {ep.members && <Lock className="w-3.5 h-3.5 shrink-0 text-slate-400" aria-label="Réservé aux membres" />}
              </p>
            </div>

            {/* Date + j'aime */}
            <div className="flex flex-col items-end gap-1 shrink-0 text-[13px] md:text-[14px] text-slate-500">
              {ep.date && <span>{ep.date}</span>}
              <span className="inline-flex items-center gap-1">
                <Heart className="w-3.5 h-3.5" /> {formatLikes(ep.likes)}
              </span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
