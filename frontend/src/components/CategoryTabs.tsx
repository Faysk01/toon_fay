"use client";

import React, { useState } from 'react';
import WebtoonCarousel from './WebtoonCarousel';
import type { SeriesCard } from '@/lib/catalog';

// Les genres et leurs séries viennent de l'admin (passés par la page d'accueil)
export default function CategoryTabs({ categories: CATEGORIES, dataByCategory: DATA_BY_CATEGORY }: { categories: string[]; dataByCategory: Record<string, SeriesCard[]> }) {
  // On met la première catégorie par défaut
  // Astuce : On peut utiliser CATEGORIES[0] pour être sûr que ça existe toujours
  const [activeCategory, setActiveCategory] = useState(CATEGORIES[0] || "Action");

  const activeData = DATA_BY_CATEGORY[activeCategory as keyof typeof DATA_BY_CATEGORY] || [];

  return (
    <div className="flex flex-col gap-8">
      
      {/* --- 1. NAVIGATION DES ONGLETS (Scrollable sur mobile) --- */}
      <div className="w-full overflow-hidden">
        <div className="
          flex gap-3 overflow-x-auto pb-4 px-1
          snap-x 
          [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]
        ">
          {CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat;
            
            return (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`
                  snap-start
                  px-5 md:px-7 h-10 md:h-12 rounded-full text-[15px] md:text-lg font-medium transition-colors duration-200
                  active:scale-95 whitespace-nowrap
                  ${isActive 
                    ? 'bg-black text-white' 
                    : 'bg-[#f2f2f2] text-slate-900 hover:bg-[#e6e6e6]'}
                `}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* --- 2. CONTENU (Avec Animation) --- */}
      {/* L'astuce ici est la prop 'key={activeCategory}'.
          Quand la clé change, React détruit et recrée le composant, 
          ce qui déclenche l'animation CSS 'animate-in' à chaque fois.
      */}
      <div 
        key={activeCategory} 
        className="min-h-[300px] animate-in fade-in slide-in-from-bottom-4 duration-500 ease-out"
      > 
        <WebtoonCarousel items={activeData} />
      </div>
      
    </div>
  );
}