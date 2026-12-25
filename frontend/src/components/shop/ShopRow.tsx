"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

// ==============================================================================
// RANGÉE DÉFILANTE DE LA BOUTIQUE
// - Téléphone : on fait glisser avec le doigt (comme avant)
// - Ordinateur : flèches ‹ › sur les côtés, qui avancent d'une « page » de cartes.
//   Une flèche disparaît quand on est au bout de la rangée.
// ==============================================================================

export default function ShopRow({
  children,
  label,
  gap = "gap-4 md:gap-5",
  className = "",
}: {
  children: React.ReactNode;
  /** Pour les lecteurs d'écran : « Produits Nouveautés & tendances »… */
  label: string;
  gap?: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    update();
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [update]);

  const go = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(240, el.clientWidth * 0.85), behavior: "smooth" });
  };

  const arrow =
    "hidden md:flex absolute top-1/2 -translate-y-1/2 z-40 w-11 h-11 items-center justify-center rounded-full bg-shop-card/95 border border-shop-border text-shop-text shadow-xl shadow-black/40 backdrop-blur hover:bg-shop-accent hover:border-shop-accent hover:text-white transition-all";

  return (
    <div className={`relative group/row ${className}`}>
      {!edges.start && (
        <button type="button" onClick={() => go(-1)} className={`${arrow} -left-5`} aria-label={`${label} : voir les précédents`}>
          <ChevronLeft className="w-5 h-5" />
        </button>
      )}
      <div
        ref={ref}
        onScroll={update}
        role="region"
        aria-label={label}
        className={`flex ${gap} overflow-x-auto snap-x snap-mandatory scroll-smooth scroll-px-4 sm:scroll-px-6 md:scroll-px-0 pb-6 pt-2 -mx-4 px-4 sm:-mx-6 sm:px-6 md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden [scrollbar-width:none]`}
      >
        {children}
        <div className="w-1 shrink-0" aria-hidden />
      </div>
      {!edges.end && (
        <button type="button" onClick={() => go(1)} className={`${arrow} -right-5`} aria-label={`${label} : voir les suivants`}>
          <ChevronRight className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}
