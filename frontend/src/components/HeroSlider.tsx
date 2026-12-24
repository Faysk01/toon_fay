"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { BookOpen } from "lucide-react";

// =======================================================================
// CARROUSEL MOBILE — « À ne pas manquer »
// Cartes qu'on fait glisser du doigt (la suivante dépasse sur le bord, comme
// dans les applis de webtoons). Défilement automatique toutes les 3,5 s, mis en
// pause quand on touche, quand l'onglet est caché ou si « Réduire les animations »
// est activé sur le téléphone. Affiché sur téléphone seulement.
// =======================================================================

export interface HeroItem {
  id: string;
  title: string;
  image: string;
  genres?: string[];
  synopsis?: string | null;
  author?: string;
  hasNewEpisode?: boolean;
}

const AUTOPLAY_MS = 3500;
/** Après un geste du lecteur, on attend un peu avant de reprendre le défilement */
const RESUME_AFTER_MS = 6000;

export default function HeroSlider({ items, title = "À ne pas manquer" }: { items: HeroItem[]; title?: string }) {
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
    track.scrollTo({ left: card.offsetLeft - 16, behavior: "smooth" });
  }, []);

  // Carte visible = la plus proche du bord gauche
  const onScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    const cards = Array.from(track.children) as HTMLElement[];
    let best = 0;
    let bestDist = Infinity;
    cards.forEach((c, i) => {
      const d = Math.abs(c.offsetLeft - 16 - track.scrollLeft);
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

  return (
    <section className="md:hidden" aria-roledescription="carrousel" aria-label={title}>
      <div className="flex items-center justify-between px-4 mb-3">
        <h2 className="text-[22px] font-semibold text-black leading-tight">{title}</h2>
        <span className="text-[13px] text-slate-500 tabular-nums" aria-live="polite">
          {active + 1} / {items.length}
        </span>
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
        className="relative flex gap-3 overflow-x-auto snap-x snap-mandatory scroll-px-4 px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((s, i) => (
          <Link
            key={s.id}
            href={`/series/${s.id}`}
            aria-label={`${s.title} — ${i + 1} sur ${items.length}`}
            className="relative shrink-0 snap-start w-[84%] h-[300px] rounded-xl overflow-hidden bg-slate-900 active:scale-[0.99] transition-transform"
          >
            <Image
              src={s.image}
              alt=""
              fill
              priority={i === 0}
              sizes="84vw"
              className="object-cover object-[50%_20%]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />

            {s.hasNewEpisode && (
              <span className="absolute top-3 left-3 px-1.5 py-[3px] rounded-[3px] bg-black text-[11px] font-bold leading-none text-webtoon-green">
                Nouvel épisode
              </span>
            )}

            <div className="absolute inset-x-0 bottom-0 p-4">
              {s.genres?.[0] && <p className="text-[12px] text-white/70">{s.genres.slice(0, 2).join(" · ")}</p>}
              <h3 className="mt-0.5 text-[22px] font-bold text-white leading-tight line-clamp-1">{s.title}</h3>
              {(s.synopsis || s.author) && (
                <p className="mt-1 text-[13px] text-white/75 leading-snug line-clamp-2">{s.synopsis || `Une série de ${s.author}.`}</p>
              )}
              <span className="mt-3 inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-white text-[13px] font-semibold text-black">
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
