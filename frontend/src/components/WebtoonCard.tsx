import React from "react";
import { Heart } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { formatLikes } from "@/lib/format";
import { BADGES, type SeriesBadge } from "@/lib/badges";

// =======================================================================
// CARTE D'UNE SÉRIE — style Webtoon
// Affiche · genre (gris) · titre · cœur vert + nombre de « J'aime »
// Badge choisi dans l'admin (NOUVEAU, POPULAIRE…) en haut à gauche,
// et « UP » en haut à droite quand un épisode est sorti cette semaine
// =======================================================================

export interface WebtoonCardProps {
  id: string;
  title: string;
  image: string;
  genres?: string[];
  likes?: number;
  hasNewEpisode?: boolean;
  tag?: SeriesBadge;
  /** Image prioritaire (cartes visibles dès l'ouverture) */
  priority?: boolean;
}

export default function WebtoonCard({ id, title, image, genres = [], likes = 0, hasNewEpisode = false, tag, priority = false }: WebtoonCardProps) {
  const badge = tag ? BADGES[tag] : null;

  return (
    <Link href={`/series/${id}`} className="group flex flex-col w-full">
      {/* --- AFFICHE --- */}
      <div className="relative w-full aspect-[10/13] rounded-[4px] overflow-hidden bg-slate-100 ring-1 ring-black/5">
        <Image
          src={image}
          alt={title}
          fill
          priority={priority}
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          sizes="(max-width: 640px) 45vw, (max-width: 1024px) 25vw, 220px"
        />
        {badge && (
          <span className={`absolute top-2 left-2 z-10 px-1.5 py-[3px] rounded-[3px] text-[10px] md:text-[11px] font-extrabold leading-none tracking-wide ${badge.className}`}>
            {badge.label}
          </span>
        )}
        {hasNewEpisode && (
          <span
            className="absolute top-2 right-2 z-10 w-7 h-7 md:w-8 md:h-8 rounded-full bg-webtoon-green text-[10px] md:text-[11px] font-extrabold text-white flex items-center justify-center shadow-md"
            title="Nouvel épisode cette semaine"
          >
            UP
          </span>
        )}
      </div>

      {/* --- TEXTE --- */}
      <div className="pt-2.5 min-w-0">
        {/* Ligne du genre toujours présente : les titres restent alignés d'une carte à l'autre */}
        <p className="text-[13px] md:text-[14px] text-slate-500 leading-tight truncate min-h-[1.25em]">{genres[0] ?? ""}</p>
        <h3 className="mt-0.5 text-[15px] md:text-[17px] font-semibold text-black leading-snug truncate group-hover:underline underline-offset-2">
          {title}
        </h3>
        <p className="mt-1 flex items-center gap-1 text-[14px] md:text-[15px] text-webtoon-green-dark">
          <Heart className="w-4 h-4 fill-current" strokeWidth={0} />
          {formatLikes(likes)}
        </p>
      </div>
    </Link>
  );
}
