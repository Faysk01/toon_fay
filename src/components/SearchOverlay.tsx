"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Search, X, Star, TrendingUp } from "lucide-react";
import { POPULAR_SERIES, NEW_RELEASES, DATA_BY_CATEGORY, CATEGORIES, Series } from "@/data/Webtoons";
import { normalizeText } from "@/data/productsData";

// ==============================================================================
// RECHERCHE DU SITE : cherche dans toutes les séries (titre, auteur, genre)
// ==============================================================================

export interface IndexedSeries extends Series {
  genres: string[];
}

// On rassemble toutes les séries une seule fois, sans doublons (même id = même série)
function buildIndex(): IndexedSeries[] {
  const map = new Map<string, IndexedSeries>();
  const add = (s: Series, genre?: string) => {
    const existing = map.get(s.id);
    if (existing) {
      if (genre && !existing.genres.includes(genre)) existing.genres.push(genre);
    } else {
      map.set(s.id, { ...s, genres: genre ? [genre] : [] });
    }
  };
  POPULAR_SERIES.forEach((s) => add(s));
  NEW_RELEASES.forEach((s) => add(s));
  Object.entries(DATA_BY_CATEGORY).forEach(([genre, list]) => list.forEach((s) => add(s, genre)));
  return Array.from(map.values());
}

export const INDEX = buildIndex();

/** Recherche dans toutes les séries (titre, auteur, genre) — utilisée par l'overlay et la barre de la navbar */
export function searchSeries(query: string): IndexedSeries[] {
  const q = normalizeText(query);
  if (!q) return [];
  const words = q.split(/\s+/);
  return INDEX.filter((s) => {
    const haystack = normalizeText(`${s.title} ${s.author} ${s.genres.join(" ")} ${s.tag ?? ""}`);
    return words.every((w) => haystack.includes(w));
  }).sort((a, b) => {
    // Les titres qui commencent par la recherche passent en premier
    const aStarts = normalizeText(a.title).startsWith(q) ? 0 : 1;
    const bStarts = normalizeText(b.title).startsWith(q) ? 0 : 1;
    return aStarts - bStarts || b.rating - a.rating;
  });
}

interface SearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  initialQuery?: string; // Texte déjà tapé dans la barre de recherche (ordinateur)
}

export default function SearchOverlay({ isOpen, onClose, initialQuery = "" }: SearchOverlayProps) {
  const [query, setQuery] = useState(initialQuery);
  // À chaque ouverture, on reprend le texte de la barre de recherche
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) setQuery(initialQuery);
  }
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => inputRef.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, onClose]);

  const results = useMemo(() => searchSeries(query), [query]);

  if (!isOpen) return null;

  const close = () => {
    setQuery("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[150] bg-white/95 backdrop-blur-xl flex flex-col animate-fade-in-up">
      {/* BARRE DE RECHERCHE */}
      <div className="border-b border-slate-200 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-20 flex items-center gap-3">
          <form
            onSubmit={(e) => e.preventDefault()}
            className="flex-1 flex items-center gap-3 h-12 px-4 rounded-full bg-slate-100 border border-transparent focus-within:border-emerald-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-emerald-500/10 transition-all"
          >
            <Search className="w-5 h-5 text-slate-400 shrink-0" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher une série, un auteur, un genre..."
              className="flex-1 bg-transparent outline-none text-[16px] text-slate-900 placeholder-slate-400"
              enterKeyHint="search"
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} className="text-slate-400 hover:text-slate-700" aria-label="Effacer">
                <X className="w-4 h-4" />
              </button>
            )}
          </form>
          <button onClick={close} className="text-sm font-bold text-slate-500 hover:text-emerald-600 px-2">
            Fermer
          </button>
        </div>
      </div>

      {/* RÉSULTATS */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6">
          {!query.trim() ? (
            <>
              <h5 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">Genres</h5>
              <div className="flex flex-wrap gap-2 mb-8">
                {CATEGORIES.map((c) => (
                  <button
                    key={c}
                    onClick={() => setQuery(c)}
                    className="px-4 py-2 rounded-full bg-slate-100 text-sm font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                  >
                    {c}
                  </button>
                ))}
              </div>
              <h5 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5" /> Populaires
              </h5>
              <ResultsGrid items={POPULAR_SERIES.map((s) => INDEX.find((i) => i.id === s.id)!)} onPick={close} />
            </>
          ) : results.length > 0 ? (
            <>
              <p className="text-sm text-slate-500 mb-4">
                {results.length} résultat{results.length > 1 ? "s" : ""} pour « <span className="font-semibold text-slate-900">{query}</span> »
              </p>
              <ResultsGrid items={results} onPick={close} />
            </>
          ) : (
            <div className="text-center py-20">
              <Search className="w-10 h-10 text-slate-300 mx-auto mb-4" />
              <p className="font-bold text-slate-900">Aucun résultat pour « {query} »</p>
              <p className="text-sm text-slate-500 mt-1">Essayez un autre titre, un auteur ou un genre.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ResultsGrid({ items, onPick }: { items: IndexedSeries[]; onPick: () => void }) {
  return (
    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3 sm:gap-5">
      {items.map((s) => (
        <Link key={s.id} href={`/series/${s.id}`} onClick={onPick} className="group">
          <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-slate-100 shadow-sm">
            <Image src={s.image} alt={s.title} fill className="object-cover group-hover:scale-105 transition-transform duration-500" sizes="(max-width: 640px) 33vw, 180px" />
          </div>
          <h4 className="mt-2 text-xs sm:text-sm font-bold text-slate-900 line-clamp-1 group-hover:text-emerald-600">{s.title}</h4>
          <p className="text-[11px] text-slate-500 line-clamp-1 flex items-center gap-1">
            <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> {s.rating} · {s.author}
          </p>
        </Link>
      ))}
    </div>
  );
}
