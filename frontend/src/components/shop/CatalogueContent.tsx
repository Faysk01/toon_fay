"use client";

import React, { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, LayoutGrid, Search, SlidersHorizontal, X } from "lucide-react";
import { normalizeText, type Product } from "@/data/productsData";
import ProductGridCard from "@/components/shop/ProductGridCard";
import { SHOP_CATEGORIES, categoryMeta, normalizeCategory } from "@/lib/shop-categories";

// ==============================================================================
// CATALOGUE DE TALEN SHOP
// - Ordinateur : colonne de filtres à gauche (catégories, prix, disponibilité) + grille
// - Téléphone : catégories en puces qui défilent, prix / tri / stock juste en dessous
// URL : /shop/catalogue?type=%C3%89lectronique&q=casque (catégorie et recherche partageables)
// ==============================================================================

/** Recherche dans les produits (nom, marque, catégorie, description) */
function searchProducts(products: Product[], query: string): Product[] {
  const q = normalizeText(query);
  if (!q) return products;
  const words = q.split(/\s+/);
  return products.filter((p) => words.every((w) => normalizeText(`${p.name} ${p.brand ?? ""} ${p.category} ${p.description}`).includes(w)));
}

type SortKey = "pertinence" | "prix-asc" | "prix-desc" | "nom";
type PriceKey = "tous" | "moins-50" | "50-200" | "plus-200";

const PRICES: { key: PriceKey; label: string; test: (p: number) => boolean }[] = [
  { key: "tous", label: "Tous les prix", test: () => true },
  { key: "moins-50", label: "Moins de 50 000 FCFA", test: (p) => p < 50_000 },
  { key: "50-200", label: "50 000 à 200 000 FCFA", test: (p) => p >= 50_000 && p <= 200_000 },
  { key: "plus-200", label: "Plus de 200 000 FCFA", test: (p) => p > 200_000 },
];

const SORTS: { key: SortKey; label: string }[] = [
  { key: "pertinence", label: "Pertinence" },
  { key: "prix-asc", label: "Prix croissant" },
  { key: "prix-desc", label: "Prix décroissant" },
  { key: "nom", label: "Nom (A → Z)" },
];

export default function CatalogueContent({ products: ALL }: { products: Product[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const type = normalizeCategory(params.get("type") ?? "tous");
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [sort, setSort] = useState<SortKey>("pertinence");
  const [price, setPrice] = useState<PriceKey>("tous");
  const [inStockOnly, setInStockOnly] = useState(false);

  // Si l'URL change (recherche depuis la barre du haut), le champ suit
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

  // Catégories : toutes celles de la boutique (les vides indiquent « Bientôt »), + d'éventuelles autres
  const categories = useMemo(() => {
    const count = (name: string) => ALL.filter((p) => normalizeCategory(p.category) === name).length;
    const extra = Array.from(new Set(ALL.map((p) => normalizeCategory(p.category)))).filter((c) => !SHOP_CATEGORIES.some((k) => k.name === c));
    return [...SHOP_CATEGORIES.map((c) => c.name), ...extra].map((name) => ({ name, n: count(name), meta: categoryMeta(name) }));
  }, [ALL]);

  const products = useMemo(() => {
    let list = searchProducts(ALL, query);
    if (type !== "tous") list = list.filter((p) => normalizeCategory(p.category) === type);
    const range = PRICES.find((r) => r.key === price)!;
    list = list.filter((p) => range.test(p.price));
    if (inStockOnly) list = list.filter((p) => p.inStock);
    if (sort === "prix-asc") list = [...list].sort((a, b) => a.price - b.price);
    if (sort === "prix-desc") list = [...list].sort((a, b) => b.price - a.price);
    if (sort === "nom") list = [...list].sort((a, b) => a.name.localeCompare(b.name, "fr"));
    return list;
  }, [ALL, query, type, price, inStockOnly, sort]);

  const meta = type === "tous" ? null : categoryMeta(type);
  const MetaIcon = meta?.icon ?? LayoutGrid;
  const activeFilters = (type !== "tous" ? 1 : 0) + (price !== "tous" ? 1 : 0) + (inStockOnly ? 1 : 0) + (query.trim() ? 1 : 0);
  const reset = () => {
    setQuery("");
    setPrice("tous");
    setInStockOnly(false);
    setType("tous");
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 md:py-10">
      {/* EN-TÊTE */}
      <div className="flex items-center gap-4">
        <span
          className={`w-12 h-12 md:w-14 md:h-14 shrink-0 rounded-2xl flex items-center justify-center text-white shadow-lg bg-gradient-to-br ${meta ? meta.gradient : "from-emerald-500 to-teal-600"}`}
        >
          <MetaIcon className="w-6 h-6" />
        </span>
        <div className="min-w-0">
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-shop-text">{meta ? type : "Catalogue"}</h1>
          <p className="text-sm text-shop-muted mt-0.5 truncate">{meta?.tagline || "Tous les articles de Talen Shop"}</p>
        </div>
      </div>

      {/* RECHERCHE (pleine largeur) */}
      <div className="mt-6 relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-shop-muted" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher un produit, une marque…"
          className="w-full h-12 pl-11 pr-10 bg-shop-surface border border-shop-border rounded-2xl text-[16px] sm:text-sm text-shop-text placeholder-shop-muted focus:outline-none focus:border-emerald-500/50 focus:ring-4 focus:ring-emerald-500/10"
        />
        {query && (
          <button onClick={() => setQuery("")} aria-label="Effacer la recherche" className="absolute right-4 top-1/2 -translate-y-1/2 text-shop-muted hover:text-shop-text">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* TÉLÉPHONE / TABLETTE : catégories en puces + filtres */}
      <div className="lg:hidden">
        <div className="mt-4 flex gap-2 overflow-x-auto -mx-4 px-4 sm:-mx-6 sm:px-6 pb-1 [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
          <Chip active={type === "tous"} onClick={() => setType("tous")} label="Tout" n={ALL.length} />
          {categories.map((c) => (
            <Chip key={c.name} active={type === c.name} onClick={() => setType(c.name)} label={c.name} n={c.n} icon={c.meta.icon} />
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Select value={price} onChange={(v) => setPrice(v as PriceKey)} options={PRICES} ariaLabel="Prix" />
          <Select value={sort} onChange={(v) => setSort(v as SortKey)} options={SORTS} ariaLabel="Trier" icon />
        </div>
        <label className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-shop-muted cursor-pointer">
          <Toggle on={inStockOnly} onChange={setInStockOnly} /> En stock seulement
        </label>
      </div>

      <div className="mt-6 lg:mt-8 lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-10">
        {/* ORDINATEUR : colonne de filtres */}
        <aside className="hidden lg:block">
          <div className="sticky top-28 space-y-8">
            <div>
              <h2 className="text-xs font-black uppercase tracking-widest text-shop-muted mb-3">Catégories</h2>
              <ul className="space-y-0.5">
                <SideItem active={type === "tous"} onClick={() => setType("tous")} label="Tout le catalogue" n={ALL.length} icon={LayoutGrid} />
                {categories.map((c) => (
                  <SideItem key={c.name} active={type === c.name} onClick={() => setType(c.name)} label={c.name} n={c.n} icon={c.meta.icon} />
                ))}
              </ul>
            </div>
            <div>
              <h2 className="text-xs font-black uppercase tracking-widest text-shop-muted mb-3">Prix</h2>
              <ul className="space-y-0.5">
                {PRICES.map((r) => (
                  <li key={r.key}>
                    <button
                      onClick={() => setPrice(r.key)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-left transition-colors ${
                        price === r.key ? "bg-shop-card text-shop-text font-bold" : "text-shop-muted hover:text-shop-text hover:bg-shop-surface"
                      }`}
                    >
                      <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${price === r.key ? "border-shop-accent" : "border-shop-border"}`}>
                        {price === r.key && <span className="w-2 h-2 rounded-full bg-shop-accent" />}
                      </span>
                      {r.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="text-xs font-black uppercase tracking-widest text-shop-muted mb-3">Disponibilité</h2>
              <label className="flex items-center gap-2.5 px-3 text-sm text-shop-text cursor-pointer">
                <Toggle on={inStockOnly} onChange={setInStockOnly} /> En stock seulement
              </label>
            </div>
          </div>
        </aside>

        {/* RÉSULTATS */}
        <div>
          <div className="flex items-center justify-between gap-4 mb-5">
            <p className="text-sm text-shop-muted">
              <span className="font-bold text-shop-text">{products.length}</span> article{products.length > 1 ? "s" : ""}
              {activeFilters > 0 && (
                <button onClick={reset} className="ml-3 text-xs font-bold text-shop-accent hover:underline">
                  Effacer les filtres
                </button>
              )}
            </p>
            <div className="hidden lg:block w-56">
              <Select value={sort} onChange={(v) => setSort(v as SortKey)} options={SORTS} ariaLabel="Trier" icon />
            </div>
          </div>

          {products.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-x-3 gap-y-7 sm:gap-x-5">
              {products.map((p) => (
                <ProductGridCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16 border border-dashed border-shop-border rounded-3xl">
              <Search className="w-10 h-10 text-shop-muted mx-auto mb-4" />
              <p className="font-bold text-shop-text">
                {query ? `Aucun résultat pour « ${query} »` : meta && !categories.find((c) => c.name === type)?.n ? "Bientôt disponible" : "Aucun article ne correspond"}
              </p>
              <p className="text-sm text-shop-muted mt-1">
                {meta && !categories.find((c) => c.name === type)?.n && !query
                  ? "Les premiers articles de cette catégorie arrivent très vite."
                  : "Essayez un autre mot-clé, une autre catégorie ou un autre prix."}
              </p>
              {activeFilters > 0 && (
                <button onClick={reset} className="mt-5 h-10 px-5 rounded-full bg-shop-accent text-white text-sm font-bold">
                  Voir tout le catalogue
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Petits éléments

type Icon = React.ComponentType<{ className?: string }>;

function Chip({ active, onClick, label, n, icon: I }: { active: boolean; onClick: () => void; label: string; n: number; icon?: Icon }) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 h-9 px-3.5 rounded-full text-xs font-bold border inline-flex items-center gap-1.5 transition-colors ${
        active ? "bg-shop-accent border-shop-accent text-white" : "bg-shop-surface border-shop-border text-shop-muted hover:text-shop-text"
      }`}
    >
      {I && <I className="w-3.5 h-3.5" />}
      {label}
      <span className={active ? "text-white/75" : "text-shop-muted/60"}>{n}</span>
    </button>
  );
}

function SideItem({ active, onClick, label, n, icon: I }: { active: boolean; onClick: () => void; label: string; n: number; icon: Icon }) {
  return (
    <li>
      <button
        onClick={onClick}
        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-left transition-colors ${
          active ? "bg-shop-card text-shop-text font-bold" : "text-shop-muted hover:text-shop-text hover:bg-shop-surface"
        }`}
      >
        <I className={`w-4 h-4 shrink-0 ${active ? "text-shop-accent" : ""}`} />
        <span className="flex-1 truncate">{label}</span>
        <span className="text-xs">{n > 0 ? n : "Bientôt"}</span>
      </button>
    </li>
  );
}

function Select({
  value,
  onChange,
  options,
  ariaLabel,
  icon,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { key: string; label: string }[];
  ariaLabel: string;
  icon?: boolean;
}) {
  return (
    <label className="relative flex items-center gap-2 h-11 px-3.5 bg-shop-surface border border-shop-border rounded-2xl text-sm text-shop-text">
      {icon && <SlidersHorizontal className="w-4 h-4 text-shop-muted shrink-0" />}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel}
        className="w-full min-w-0 bg-transparent outline-none text-sm truncate [&>option]:bg-shop-surface"
      >
        {options.map((o) => (
          <option key={o.key} value={o.key}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={`relative w-10 h-6 rounded-full transition-colors shrink-0 ${on ? "bg-shop-accent" : "bg-shop-border"}`}
    >
      <span className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow flex items-center justify-center transition-transform ${on ? "translate-x-4" : ""}`}>
        {on && <Check className="w-3 h-3 text-shop-accent" strokeWidth={3} />}
      </span>
    </button>
  );
}
