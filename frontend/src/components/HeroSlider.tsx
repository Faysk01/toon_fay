"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { BookOpen, ChevronLeft, ChevronRight } from "lucide-react";

import { BADGES, type SeriesBadge } from "@/lib/badges";

// =======================================================================
// CARROUSEL « À ne pas manquer »
// Cartes qu'on fait glisser (la suivante dépasse sur le bord, comme dans les
// applis de webtoons). Défilement automatique toutes les 3,5 s, mis en pause
// quand on touche ou survole, quand l'onglet est caché ou si « Réduire les
// animations » est activé.
// variant="mobile" : téléphone seulement · variant="desktop" : ordinateur seulement
// (grandes cartes, flèches), placé tout en haut de l'accueil.
// =======================================================================

export interface HeroItem {
  id: string;
  title: string;
  image: string;
  genres?: string[];
  synopsis?: string | null;
  author?: string;
  hasNewEpisode?: boolean;
  tag?: SeriesBadge;
}

const AUTOPLAY_MS = 3500;
/** Après un geste du lecteur, on attend un peu avant de reprendre le défilement */
const RESUME_AFTER_MS = 6000;

export default function HeroSlider({
  items,
  title = "À ne pas manquer",
  variant = "mobile",
}: {
  items: HeroItem[];
  title?: string;
  variant?: "mobile" | "desktop";
}) {
  const desktop = variant === "desktop";
  /** Marge intérieure gauche de la bande (où s'aligne la carte active) */
  const pad = desktop ? 0 : 16;
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActiveState] = useState(0);
  const activeRef = useRef(0);
  const setActive = (i: number) => {
    activeRef.current = i;
    setActiveState(i);
  };
  const pausedUntil = useRef(0);
  const touching = useRef(false);

  const goTo = useCallback((index: number) => {
    const track = trackRef.current;
    const card = track?.children[index] as HTMLElement | undefined;
    if (!track || !card) return;
    track.scrollTo({ left: card.offsetLeft - pad, behavior: "smooth" });
  }, [pad]);

  // Carte visible = la plus proche du bord gauche
  const onScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    const cards = Array.from(track.children) as HTMLElement[];
    let best = 0;
    let bestDist = Infinity;
    cards.forEach((c, i) => {
      const d = Math.abs(c.offsetLeft - pad - track.scrollLeft);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    setActive(best);
  };

  // Défilement automatique
  useEffect(() => {
    if (items.length < 2) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timer = setInterval(() => {
      if (reduce.matches || document.hidden || touching.current || Date.now() < pausedUntil.current) return;
      const track = trackRef.current;
      if (!track || track.offsetParent === null) return; // caché (ordinateur)
      goTo((activeRef.current + 1) % items.length); // la carte active se met à jour au défilement
    }, AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [items.length, goTo]);

  if (items.length === 0) return null;

  const pause = () => {
    pausedUntil.current = Date.now() + RESUME_AFTER_MS;
  };
  /** Flèches (ordinateur) : carte précédente / suivante, en boucle */
  const step = (dir: -1 | 1) => {
    pause();
    goTo((activeRef.current + dir + items.length) % items.length);
  };

  return (
    <section
      className={desktop ? "hidden md:block max-w-7xl mx-auto px-6" : "md:hidden"}
      aria-roledescription="carrousel"
      aria-label={title}
      onMouseEnter={desktop ? () => (touching.current = true) : undefined}
      onMouseLeave={desktop ? () => ((touching.current = false), pause()) : undefined}
    >
      <div className={`flex items-center justify-between mb-3 md:mb-5 ${desktop ? "" : "px-4"}`}>
        <h2 className="text-[22px] md:text-[28px] font-semibold text-black leading-tight">{title}</h2>
        <div className="flex items-center gap-3">
          <span className="text-[13px] md:text-[15px] text-slate-500 tabular-nums" aria-live="polite">
            {active + 1} / {items.length}
          </span>
          {desktop && items.length > 1 && (
            <div className="flex gap-2">
              <button
                onClick={() => step(-1)}
                aria-label="Série précédente"
                className="w-10 h-10 rounded-full bg-[#f2f2f2] hover:bg-[#e6e6e6] flex items-center justify-center text-black transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={() => step(1)}
                aria-label="Série suivante"
                className="w-10 h-10 rounded-full bg-[#f2f2f2] hover:bg-[#e6e6e6] flex items-center justify-center text-black transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* --- CARTES À FAIRE GLISSER --- */}
      <div
        ref={trackRef}
        onScroll={onScroll}
        onTouchStart={() => {
          touching.current = true;
        }}
        onTouchEnd={() => {
          touching.current = false;
          pause();
        }}
        className={`relative flex overflow-x-auto snap-x snap-mandatory pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${desktop ? "gap-4" : "gap-3 scroll-px-4 px-4"}`}
      >
        {items.map((s, i) => (
          <Link
            key={s.id}
            href={`/series/${s.id}`}
            aria-label={`${s.title} — ${i + 1} sur ${items.length}`}
            onFocus={pause}
            className={`group relative shrink-0 snap-start rounded-xl overflow-hidden bg-slate-900 active:scale-[0.99] transition-transform ${desktop ? "w-[calc(50%-8px)] lg:w-[calc(40%-10px)] h-[340px] lg:h-[380px]" : "w-[84%] h-[300px]"}`}
          >
            <Image
              src={s.image}
              alt=""
              fill
              priority={desktop && i === 0}
              sizes={desktop ? "(max-width: 1024px) 50vw, 520px" : "84vw"}
              className="object-cover object-[50%_20%] transition-transform duration-700 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />

            <div className="absolute top-3 left-3 flex gap-1.5">
              {s.tag && (
                <span className={`px-1.5 py-[3px] rounded-[3px] text-[11px] font-extrabold leading-none tracking-wide ${BADGES[s.tag].className}`}>
                  {BADGES[s.tag].label}
                </span>
              )}
              {s.hasNewEpisode && (
                <span className="px-1.5 py-[3px] rounded-[3px] bg-black text-[11px] font-bold leading-none text-webtoon-green">Nouvel épisode</span>
              )}
            </div>

            <div className="absolute inset-x-0 bottom-0 p-4 md:p-6">
              {s.genres?.[0] && <p className="text-[12px] md:text-[14px] text-white/70">{s.genres.slice(0, 2).join(" · ")}</p>}
              <h3 className="mt-0.5 text-[22px] md:text-[30px] font-bold text-white leading-tight line-clamp-1">{s.title}</h3>
              {(s.synopsis || s.author) && (
                <p className="mt-1 text-[13px] md:text-[15px] text-white/75 leading-snug line-clamp-2 md:max-w-[90%]">{s.synopsis || `Une série de ${s.author}.`}</p>
              )}
              <span className="mt-3 md:mt-4 inline-flex items-center gap-1.5 h-9 md:h-10 px-4 md:px-5 rounded-full bg-white text-[13px] md:text-[14px] font-semibold text-black">
                <BookOpen className="w-4 h-4 text-webtoon-green-dark" /> Lire
              </span>
            </div>
          </Link>
        ))}
      </div>

      {/* --- POSITION --- */}
      {items.length > 1 && (
        <div className="flex justify-center gap-1.5 mt-3">
          {items.map((s, i) => (
            <button
              key={s.id}
              onClick={() => {
                pause();
                setActive(i);
                goTo(i);
              }}
              aria-label={`Voir ${s.title}`}
              aria-current={i === active}
              className="p-1.5"
            >
              <span className={`block h-1.5 rounded-full transition-all duration-300 ${i === active ? "w-5 bg-black" : "w-1.5 bg-slate-300"}`} />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
