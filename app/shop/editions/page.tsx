"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search, X, Truck, Smartphone, MapPin, BookOpen, ChevronLeft, PackageCheck } from "lucide-react";
import { BOOKS_DATA, searchBooks } from "@/data/productsData";
import BookCard from "@/components/editions/BookCard";
import BookCover3D from "@/components/editions/BookCover3D";

// ==============================================================================
// COLLECTION "ÉDITIONS PHYSIQUES" (fond blanc)
// Toutes les éditions papier des toons mises en vente.
// ==============================================================================

const EDITION_FILTERS = ["Toutes", ...Array.from(new Set(BOOKS_DATA.map((b) => b.edition ?? "Autre")))];
type SortKey = "nouveautes" | "prix-asc" | "prix-desc";

function EditionsContent() {
  const params = useSearchParams();
  const urlQuery = params.get("q") ?? "";
  const [query, setQuery] = useState(urlQuery);
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);
  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery);
    setQuery(urlQuery);
  }
  const [edition, setEdition] = useState("Toutes");
  const [sort, setSort] = useState<SortKey>("nouveautes");

  const books = useMemo(() => {
    let list = query.trim() ? searchBooks(query) : BOOKS_DATA;
    if (edition !== "Toutes") list = list.filter((b) => b.edition === edition);
    if (sort === "prix-asc") list = [...list].sort((a, b) => a.price - b.price);
    if (sort === "prix-desc") list = [...list].sort((a, b) => b.price - a.price);
    // Les livres disponibles d'abord
    return [...list].sort((a, b) => Number(b.inStock) - Number(a.inStock));
  }, [query, edition, sort]);

  const showcase = BOOKS_DATA.filter((b) => b.inStock).slice(0, 3);

  return (
    <div className="bg-white">
      {/* ======================= EN-TÊTE ======================= */}
      <section className="relative overflow-hidden bg-gradient-to-br from-amber-50 via-white to-emerald-50 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 md:py-16 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <Link href="/shop" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900 mb-5">
              <ChevronLeft className="w-4 h-4" /> Toon Shop
            </Link>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-bold uppercase tracking-widest text-emerald-700 shadow-sm">
              <BookOpen className="w-3.5 h-3.5" /> Éditions physiques
            </span>
            <h1 className="mt-4 text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-slate-900 leading-[1.05]">
              Vos toons préférés,
              <br />
              <span className="text-emerald-600">en version papier.</span>
            </h1>
            <p className="mt-4 text-sm md:text-base text-slate-600 max-w-md leading-relaxed">
              Tomes, éditions collector et coffrets de nos séries. Commandez en quelques secondes, on vous livre à domicile.
            </p>
            <div className="mt-6 flex flex-wrap gap-2 text-xs font-semibold text-slate-700">
              <span className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-white border border-slate-200 shadow-sm"><Truck className="w-4 h-4 text-emerald-600" /> Livraison à domicile</span>
              <span className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-white border border-slate-200 shadow-sm"><Smartphone className="w-4 h-4 text-emerald-600" /> Mobile Money</span>
              <span className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-white border border-slate-200 shadow-sm"><MapPin className="w-4 h-4 text-emerald-600" /> Position GPS</span>
            </div>
          </div>

          {/* Pile de livres en éventail */}
          <div className="relative h-64 sm:h-80 md:h-96 hidden sm:block">
            {showcase.map((b, i) => (
              <Link
                key={b.id}
                href={`/shop/editions/${b.id}`}
                className="absolute top-1/2 w-36 sm:w-44 md:w-52 hover:!z-30"
                style={{
                  left: `${18 + i * 22}%`,
                  transform: `translateY(-50%) rotate(${(i - 1) * 8}deg)`,
                  zIndex: i === 1 ? 20 : 10,
                }}
              >
                <div className="transition-transform duration-500 hover:-translate-y-4">
                  <BookCover3D src={b.image} alt={b.name} sizes="220px" priority />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ======================= FILTRES ======================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8">
        <div className="flex flex-col md:flex-row gap-3 md:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un titre, un auteur..."
              className="w-full h-12 pl-11 pr-10 rounded-2xl bg-slate-50 border border-slate-200 text-[16px] sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all"
            />
            {query && (
              <button onClick={() => setQuery("")} aria-label="Effacer" className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="h-12 px-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-700 focus:outline-none focus:border-emerald-500"
          >
            <option value="nouveautes">Nouveautés</option>
            <option value="prix-asc">Prix croissant</option>
            <option value="prix-desc">Prix décroissant</option>
          </select>
        </div>

        <div className="mt-4 flex gap-2 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 pb-1 [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
          {EDITION_FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setEdition(f)}
              className={`shrink-0 h-9 px-4 rounded-full text-xs font-bold border transition-colors ${
                edition === f ? "bg-slate-900 border-slate-900 text-white" : "bg-white border-slate-200 text-slate-600 hover:border-slate-400"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <p className="mt-4 text-sm text-slate-500">
          {books.length} édition{books.length > 1 ? "s" : ""} {query ? `pour « ${query} »` : "disponible" + (books.length > 1 ? "s" : "")}
        </p>
      </section>

      {/* ======================= GRILLE ======================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-14">
        {books.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-10">
            {books.map((b) => (
              <BookCard key={b.id} book={b} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20 border border-dashed border-slate-200 rounded-3xl">
            <Search className="w-10 h-10 text-slate-300 mx-auto mb-4" />
            <p className="font-bold text-slate-900">Aucune édition trouvée</p>
            <p className="text-sm text-slate-500 mt-1">Essayez un autre titre ou un autre auteur.</p>
          </div>
        )}
      </section>

      {/* ======================= COMMENT ÇA MARCHE ======================= */}
      <section className="bg-slate-50 border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 md:py-16">
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight text-center">Comment ça marche ?</h2>
          <div className="mt-8 grid sm:grid-cols-3 gap-4 md:gap-6">
            {[
              { icon: BookOpen, title: "1. Choisissez votre édition", text: "Tome, collector ou coffret : ajoutez-le au panier ou achetez-le directement." },
              { icon: MapPin, title: "2. Indiquez où vous livrer", text: "Votre adresse et votre position GPS sur la carte, pour que le livreur vous trouve facilement." },
              { icon: PackageCheck, title: "3. Payez et recevez", text: "Mobile Money, virement ou paiement à la livraison. Votre livre arrive chez vous." },
            ].map((s) => (
              <div key={s.title} className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm">
                <div className="w-11 h-11 rounded-2xl bg-emerald-50 flex items-center justify-center mb-4">
                  <s.icon className="w-5 h-5 text-emerald-600" />
                </div>
                <h3 className="font-black text-slate-900">{s.title}</h3>
                <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export default function EditionsPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] bg-white" />}>
      <EditionsContent />
    </Suspense>
  );
}
