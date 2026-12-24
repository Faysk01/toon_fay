"use client";

import React, { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X, SlidersHorizontal } from "lucide-react";
import { normalizeText, type Product } from "@/data/productsData";
import ProductGridCard from "@/components/shop/ProductGridCard";

// ==============================================================================
// CATALOGUE : tous les produits, filtrables (Livres / catégories) + recherche
// URL : /shop/catalogue?type=Audio&q=casque
// ==============================================================================

/** Recherche dans les produits (nom, marque, catégorie, description) */
function searchProducts(products: Product[], query: string): Product[] {
  const q = normalizeText(query);
  if (!q) return [];
  const words = q.split(/\s+/);
  return products.filter((p) => words.every((w) => normalizeText(`${p.name} ${p.brand ?? ""} ${p.category} ${p.description}`).includes(w)));
}

type SortKey = "pertinence" | "prix-asc" | "prix-desc";

export default function CatalogueContent({ products: ALL_PRODUCTS }: { products: Product[] }) {
  const FILTERS = useMemo(
    () => [{ key: "tous", label: "Tout" }, ...Array.from(new Set(ALL_PRODUCTS.map((p) => p.category))).map((c) => ({ key: c, label: c }))],
    [ALL_PRODUCTS]
  );
  const router = useRouter();
  const params = useSearchParams();
  const type = params.get("type") ?? "tous";
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [sort, setSort] = useState<SortKey>("pertinence");

  // Si l'URL change (ex : recherche depuis la navbar), on met à jour le champ
  const urlQuery = params.get("q") ?? "";
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);
  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery);
    setQuery(urlQuery);
  }

  const setType = (key: string) => {
    const sp = new URLSearchParams(params.toString());
    if (key === "tous") sp.delete("type");
    else sp.set("type", key);
    router.replace(`/shop/catalogue${sp.toString() ? `?${sp}` : ""}`, { scroll: false });
  };

  const products = useMemo(() => {
    let list = type === "tous" ? ALL_PRODUCTS : ALL_PRODUCTS.filter((p) => p.category === type);
    if (query.trim()) {
      const found = new Set(searchProducts(ALL_PRODUCTS, query).map((p) => p.id));
      list = list.filter((p) => found.has(p.id));
    }

    if (sort === "prix-asc") list = [...list].sort((a, b) => a.price - b.price);
    if (sort === "prix-desc") list = [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [type, query, sort, ALL_PRODUCTS]);

  const title = type === "tous" ? "Tout le catalogue" : type;

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-8 md:py-12">
      <h1 className="text-2xl md:text-4xl font-black tracking-tight text-shop-text">{title}</h1>
      <p className="text-sm text-shop-muted mt-1">
        {products.length} article{products.length > 1 ? "s" : ""}
      </p>

      {/* RECHERCHE + TRI */}
      <div className="mt-6 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-shop-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un produit, une marque..."
            className="w-full h-12 pl-11 pr-10 bg-shop-surface border border-shop-border rounded-2xl text-[16px] sm:text-sm text-shop-text placeholder-shop-muted focus:outline-none focus:border-emerald-500/50 focus:ring-4 focus:ring-emerald-500/10"
          />
          {query && (
            <button onClick={() => setQuery("")} aria-label="Effacer" className="absolute right-4 top-1/2 -translate-y-1/2 text-shop-muted hover:text-shop-text">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <label className="relative flex items-center gap-2 h-12 px-4 bg-shop-surface border border-shop-border rounded-2xl text-sm text-shop-text">
          <SlidersHorizontal className="w-4 h-4 text-shop-muted" />
          <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="bg-transparent outline-none pr-2 text-sm [&>option]:bg-shop-surface">
            <option value="pertinence">Pertinence</option>
            <option value="prix-asc">Prix croissant</option>
            <option value="prix-desc">Prix décroissant</option>
          </select>
        </label>
      </div>

      {/* FILTRES (scroll horizontal sur mobile) */}
      <div className="mt-4 flex gap-2 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 pb-2 [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setType(f.key)}
            className={`shrink-0 h-9 px-4 rounded-full text-xs font-bold border transition-colors ${
              type === f.key
                ? "bg-shop-accent border-shop-accent text-white"
                : "bg-shop-surface border-shop-border text-shop-muted hover:text-shop-text hover:border-emerald-500/40"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* GRILLE */}
      {products.length > 0 ? (
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {products.map((p) => (
            <ProductGridCard key={p.id} product={p} />
          ))}
        </div>
      ) : (
        <div className="mt-10 text-center py-16 border border-dashed border-shop-border rounded-3xl">
          <Search className="w-10 h-10 text-shop-muted mx-auto mb-4" />
          <p className="font-bold text-shop-text">Aucun résultat{query ? ` pour « ${query} »` : ""}</p>
          <p className="text-sm text-shop-muted mt-1">Essayez un autre mot-clé ou une autre catégorie.</p>
        </div>
      )}
    </div>
  );
}
