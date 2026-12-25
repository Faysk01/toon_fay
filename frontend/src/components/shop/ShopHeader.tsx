"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { Search, ShoppingBag, X, ArrowRight, ArrowLeft, CheckCircle2 } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { normalizeText, formatPrice, Product, productHref } from "@/data/productsData";
import { previousPath } from "@/lib/nav-trail";
import { isLightShopPath } from "@/components/shop/ShopShell";

/** Rubriques de la boutique : liens dans la barre (ordinateur) et onglets sous la barre (téléphone) */
export const SHOP_TABS = [
  { href: "/shop", label: "Accueil" },
  { href: "/shop/catalogue", label: "Catalogue" },
  { href: "/shop/nouveautes", label: "Nouveautés" },
  { href: "/shop/selection", label: "Sélection" },
  { href: "/shop/univers", label: "Univers" },
];

const tabActive = (pathname: string | null, href: string) =>
  href === "/shop" ? pathname === "/shop" : !!pathname?.startsWith(href);

/** Recherche dans les produits (nom, marque, catégorie, description) */
function searchProducts(products: Product[], query: string): Product[] {
  const q = normalizeText(query);
  if (!q) return [];
  const words = q.split(/\s+/);
  return products.filter((p) => {
    const haystack = normalizeText(`${p.name} ${p.brand ?? ""} ${p.category} ${p.description}`);
    return words.every((w) => haystack.includes(w));
  });
}

// ==============================================================================
// NAVBAR DE LA BOUTIQUE (Smart Navbar : disparaît en descendant, revient en remontant)
// - Recherche des PRODUITS avec suggestions instantanées
// - Bouton panier avec compteur réel
// ==============================================================================
/**
 * Page « parente » quand on n'a pas d'historique (lien ouvert directement) :
 * fiche produit → catalogue, catalogue / commande → accueil de la boutique
 */
function parentOf(pathname: string): string {
  if (pathname.startsWith("/shop/produit/")) return "/shop/catalogue";
  if (pathname.startsWith("/shop/")) return "/shop";
  return "/";
}

export default function ShopHeader({ products }: { products: Product[] }) {
  const router = useRouter();
  const pathname = usePathname() ?? "/shop";
  // Accueil de la boutique : le bouton fait sortir vers Talen. Ailleurs : retour à la page précédente.
  const isShopHome = pathname === "/shop";
  // Onglets des rubriques partout sauf sur la page de commande (fond clair, sans distraction)
  const showTabs = !isLightShopPath(pathname);
  const backHref = isShopHome ? "/" : parentOf(pathname);

  const goBack = (e: React.MouseEvent) => {
    e.preventDefault();
    const prev = previousPath();
    if (isShopHome) {
      // On revient sur la page Talen d'où l'on vient, sinon sur l'accueil de Talen
      if (prev && !prev.startsWith("/shop")) router.back();
      else router.push("/");
      return;
    }
    // Comme le bouton retour du navigateur ; sans historique, la page parente
    if (prev) router.back();
    else router.push(backHref);
  };
  const { count, openCart, toast } = useCart();

  const [showNavbar, setShowNavbar] = useState(true);
  const lastScrollY = useRef(0);
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const mobileInputRef = useRef<HTMLInputElement>(null);

  // LOGIQUE DE DÉFILEMENT
  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY;
      // On ne cache pas la barre si la recherche mobile est ouverte
      if (y > lastScrollY.current && y > 80 && !mobileSearchOpen) setShowNavbar(false);
      else setShowNavbar(true);
      lastScrollY.current = y;
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [mobileSearchOpen]);

  useEffect(() => {
    if (mobileSearchOpen) setTimeout(() => mobileInputRef.current?.focus(), 50);
  }, [mobileSearchOpen]);

  const results = searchProducts(products, query).slice(0, 5);
  const showDropdown = focused && query.trim().length > 0;

  const goToResults = (e?: React.FormEvent) => {
    e?.preventDefault();
    const q = query.trim();
    setFocused(false);
    setMobileSearchOpen(false);
    router.push(`/shop/catalogue${q ? `?q=${encodeURIComponent(q)}` : ""}`);
  };

  const pick = () => {
    setQuery("");
    setFocused(false);
    setMobileSearchOpen(false);
  };

  return (
    <>
      <header
        className={`print:hidden fixed top-0 left-0 right-0 z-50 w-full bg-shop-surface border-b border-shop-border transition-transform duration-300 ease-in-out ${
          showNavbar ? "translate-y-0" : "-translate-y-full"
        }`}
      >
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 h-16 md:h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            {/* BOUTON RETOUR : page précédente dans la boutique, ou sortie vers Talen depuis l'accueil */}
            <a
              href={backHref}
              onClick={goBack}
              aria-label={isShopHome ? "Quitter la boutique et revenir sur Talen" : "Revenir à la page précédente"}
              className="group flex items-center gap-1.5 h-9 pl-2 pr-3 rounded-full border border-shop-border bg-shop-card text-shop-text text-xs font-bold hover:border-emerald-500 hover:text-emerald-500 transition-colors shrink-0"
            >
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
              {isShopHome ? (
                <>
                  <span className="sm:hidden">Talen</span>
                  <span className="hidden sm:inline">Retour à Talen</span>
                </>
              ) : (
                <span>Retour</span>
              )}
            </a>
            <span className="hidden md:block w-px h-6 bg-shop-border" />
            {/* Logo : centré sur téléphone, à gauche sur ordinateur. Ramène à l'accueil de Talen Shop */}
            <Link
              href="/shop"
              aria-label="Accueil de Talen Shop"
              className="max-md:absolute max-md:left-1/2 max-md:top-1/2 max-md:-translate-x-1/2 max-md:-translate-y-1/2 font-logo text-2xl max-[380px]:text-xl font-black tracking-tight text-shop-text flex items-center gap-1.5">
              TALEN<span className="text-shop-accent">.</span>
              <span className="text-xs font-bold uppercase tracking-widest text-shop-muted mt-1">Shop</span>
            </Link>
          </div>

          {/* RUBRIQUES (ordinateur) */}
          {showTabs && (
            <nav className="hidden lg:flex items-center gap-1 mr-auto ml-4" aria-label="Rubriques de la boutique">
              {SHOP_TABS.map((t) => (
                <Link
                  key={t.href}
                  href={t.href}
                  className={`px-3 py-2 rounded-full text-sm font-bold transition-colors ${
                    tabActive(pathname, t.href) ? "text-shop-text bg-shop-card" : "text-shop-muted hover:text-shop-text"
                  }`}
                >
                  {t.label}
                </Link>
              ))}
            </nav>
          )}

          <div className="flex items-center gap-4 md:gap-6">
            {/* RECHERCHE DESKTOP */}
            <form onSubmit={goToResults} className="hidden lg:flex relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-shop-muted group-focus-within:text-shop-accent transition-colors" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => setFocused(true)}
                onBlur={() => setTimeout(() => setFocused(false), 150)}
                placeholder="Rechercher un produit, une marque..."
                className="w-52 xl:w-72 pl-10 pr-4 py-2 bg-shop-bg border border-shop-border rounded-full text-sm text-shop-text placeholder-shop-muted focus:outline-none focus:border-emerald-500/50 focus:bg-shop-surface focus:ring-4 focus:ring-emerald-500/10 transition-all shadow-sm"
              />
              {showDropdown && (
                <div className="absolute top-full mt-2 right-0 w-96">
                  <SearchResults results={results} query={query} onPick={pick} onSeeAll={() => goToResults()} />
                </div>
              )}
            </form>

            {/* RECHERCHE MOBILE (ouvre une barre sous la navbar) */}
            <button
              onClick={() => setMobileSearchOpen((v) => !v)}
              aria-label="Rechercher un produit"
              className="lg:hidden text-shop-muted hover:text-shop-text transition-colors"
            >
              {mobileSearchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
            </button>

            {/* PANIER */}
            <button onClick={openCart} aria-label="Ouvrir le panier" className="relative text-shop-muted hover:text-shop-text transition-colors group">
              <ShoppingBag className="w-5 h-5" />
              <span
                className={`absolute -top-1.5 -right-1.5 min-w-4 h-4 px-1 bg-shop-accent text-white text-[9px] font-bold rounded-full flex items-center justify-center border-2 border-shop-surface group-hover:scale-110 transition-transform shadow-sm ${
                  count > 0 ? "" : "opacity-70"
                }`}
              >
                {count > 99 ? "99+" : count}
              </span>
            </button>

          </div>
        </div>

        {/* RUBRIQUES (téléphone et tablette) : onglets qui défilent sous la barre */}
        {showTabs && (
          <nav
            className="lg:hidden h-11 border-t border-shop-border flex items-stretch gap-1 overflow-x-auto px-3 [&::-webkit-scrollbar]:hidden [scrollbar-width:none]"
            aria-label="Rubriques de la boutique"
          >
            {SHOP_TABS.map((t) => {
              const active = tabActive(pathname, t.href);
              return (
                <Link
                  key={t.href}
                  href={t.href}
                  className={`relative shrink-0 flex items-center px-3 text-[14px] font-bold transition-colors ${active ? "text-shop-text" : "text-shop-muted"}`}
                >
                  {t.label}
                  {active && <span className="absolute left-3 right-3 bottom-0 h-[3px] rounded-full bg-shop-accent" />}
                </Link>
              );
            })}
          </nav>
        )}

        {/* PANNEAU DE RECHERCHE MOBILE */}
        {mobileSearchOpen && (
          <div className="lg:hidden border-t border-shop-border bg-shop-surface px-4 pb-4 pt-3">
            <form onSubmit={goToResults} className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-shop-muted" />
              <input
                ref={mobileInputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher un produit, une marque..."
                enterKeyHint="search"
                className="w-full h-11 pl-10 pr-4 bg-shop-bg border border-shop-border rounded-full text-[16px] text-shop-text placeholder-shop-muted focus:outline-none focus:border-emerald-500/50 focus:ring-4 focus:ring-emerald-500/10"
              />
            </form>
            {query.trim() && (
              <div className="mt-3">
                <SearchResults results={results} query={query} onPick={pick} onSeeAll={() => goToResults()} />
              </div>
            )}
          </div>
        )}
      </header>

      {/* TOAST "AJOUTÉ AU PANIER" */}
      {toast && (
        <div className="fixed bottom-24 md:bottom-8 inset-x-0 z-[120] flex justify-center px-4 pointer-events-none">
          <div className="pointer-events-auto w-full max-w-sm animate-fade-in-up flex items-center gap-3 bg-shop-card border border-emerald-500/30 text-shop-text rounded-2xl px-4 py-3 shadow-2xl shadow-black/40">
            <CheckCircle2 className="w-5 h-5 text-shop-accent shrink-0" />
            <p className="text-sm font-medium flex-1 line-clamp-2">{toast}</p>
            <button onClick={openCart} className="text-xs font-bold text-shop-accent hover:text-shop-accent-hover shrink-0">
              Voir
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function SearchResults({
  results,
  query,
  onPick,
  onSeeAll,
}: {
  results: Product[];
  query: string;
  onPick: () => void;
  onSeeAll: () => void;
}) {
  return (
    <div className="bg-shop-surface border border-shop-border rounded-2xl shadow-2xl shadow-black/40 overflow-hidden">
      {results.length === 0 ? (
        <p className="px-4 py-5 text-sm text-shop-muted text-center">Aucun produit trouvé pour « {query} »</p>
      ) : (
        <ul className="py-2 max-h-[60vh] overflow-y-auto">
          {results.map((b) => (
            <li key={b.id}>
              <Link
                href={productHref(b)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={onPick}
                className="flex items-center gap-3 px-4 py-2.5 hover:bg-shop-card transition-colors"
              >
                <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-product-stage shrink-0">
                  <Image src={b.image} alt={b.name} fill className="object-contain p-1" sizes="48px" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-shop-text line-clamp-1">{b.name}</p>
                  <p className="text-xs text-shop-muted line-clamp-1">{b.brand ? `${b.brand} · ` : ""}{b.category}</p>
                </div>
                <span className="text-xs font-black text-shop-text shrink-0">{formatPrice(b.price)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onSeeAll}
        className="w-full flex items-center justify-center gap-2 px-4 py-3 border-t border-shop-border text-xs font-bold text-shop-accent hover:bg-shop-card transition-colors"
      >
        Voir tous les résultats <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
