"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { Search, ShoppingBag, Menu, Heart, ArrowRight } from "lucide-react";
import { formatLikes } from "@/lib/format";

// On importe le modal (menu latéral : profil, navigation, boutique)
import NavModal from "@/components/NavModal";
import SearchOverlay, { searchSeries, type IndexedSeries } from "@/components/SearchOverlay";

export default function Navbar({ series = [] }: { series?: IndexedSeries[] }) {
  const pathname = usePathname();
  const router = useRouter();
  // État pour gérer l'ouverture du menu latéral
  const [isModalOpen, setIsModalOpen] = useState(false);
  // État pour la recherche plein écran (téléphone / "voir tous les résultats")
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  // Barre de recherche (ordinateur)
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  // Onglets du téléphone : on fait défiler jusqu'à l'onglet de la page ouverte
  const tabsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = tabsRef.current;
    const active = box?.querySelector<HTMLElement>("[data-active]");
    // Défilement de la bande d'onglets seulement (jamais de la page)
    if (box && active) box.scrollLeft = active.offsetLeft - (box.clientWidth - active.offsetWidth) / 2;
  }, [pathname]);

  // 1. LE LECTEUR & LE SHOP : On cache totalement la Navbar principale
  if (pathname?.startsWith("/read") || pathname?.startsWith("/shop")) {
    return null;
  }

  const isHome = pathname === "/";

  // Onglets du téléphone (sous le logo) : les pages principales de Talen, toujours visibles
  const TABS = [
    { href: "/", label: "Accueil", active: isHome },
    { href: "/originals", label: "Originals", active: !!pathname?.startsWith("/originals") },
    { href: "/categories", label: "Catégories", active: !!pathname?.startsWith("/categories") },
    { href: "/rankings", label: "Top 15", active: !!pathname?.startsWith("/rankings") },
    { href: "/bibliotheque", label: "Bibliothèque", active: !!pathname?.startsWith("/bibliotheque") },
  ];
  const results = searchSeries(series, query).slice(0, 5);
  const showDropdown = focused && query.trim().length > 0;

  const openFullSearch = () => {
    setFocused(false);
    setIsSearchOpen(true);
  };

  return (
    <>
      <nav
        className={`
          ${isHome ? "sticky top-0" : "relative"} 
          z-50 w-full bg-white/95 border-b border-black backdrop-blur-md transition-all duration-300
        `}
      >
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 h-16 md:h-20 flex items-center justify-between gap-4">
          {/* ==========================================
              GAUCHE : Logo + Recherche (Téléphone)
          ========================================== */}
          <div className="flex items-center gap-3">
            <Link href="/" className="font-logo text-2xl font-black tracking-tight text-slate-900 shrink-0">
              TALEN<span className="text-emerald-500">.</span>
            </Link>

            {/* --- ICÔNE DE RECHERCHE (Téléphone uniquement) --- */}
            <button
              onClick={() => setIsSearchOpen(true)}
              aria-label="Rechercher"
              className="flex md:hidden p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-full transition-colors focus:outline-none"
            >
              <Search className="w-5 h-5" />
            </button>
          </div>

          {/* ==========================================
              CENTRE (Ordinateur) : Liens
          ========================================== */}
          <div className="hidden md:flex items-center gap-8 lg:gap-10 font-semibold text-slate-500 text-sm">
            <Link href="/originals" className="hover:text-emerald-600 transition-colors relative group">
              Originals
              <span className="absolute -bottom-1.5 left-0 w-0 h-0.5 bg-emerald-500 transition-all group-hover:w-full rounded-full"></span>
            </Link>
            <Link href="/categories" className="hover:text-emerald-600 transition-colors relative group">
              Catégories
              <span className="absolute -bottom-1.5 left-0 w-0 h-0.5 bg-emerald-500 transition-all group-hover:w-full rounded-full"></span>
            </Link>
            <Link href="/rankings" className="hover:text-emerald-600 transition-colors relative group">
              Classement
              <span className="absolute -bottom-1.5 left-0 w-0 h-0.5 bg-emerald-500 transition-all group-hover:w-full rounded-full"></span>
            </Link>
            <Link href="/bibliotheque" className="hover:text-emerald-600 transition-colors relative group">
              Ma bibliothèque
              <span className="absolute -bottom-1.5 left-0 w-0 h-0.5 bg-emerald-500 transition-all group-hover:w-full rounded-full"></span>
            </Link>
          </div>

          {/* ==========================================
              DROITE : Recherche, Boutique, Menu
          ========================================== */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* --- BARRE DE RECHERCHE (Ordinateur) --- */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (query.trim()) openFullSearch();
              }}
              className="hidden lg:block relative"
            >
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => setFocused(true)}
                onBlur={() => setTimeout(() => setFocused(false), 150)}
                placeholder="Rechercher une série, un auteur..."
                className="w-64 xl:w-72 h-10 pl-10 pr-4 rounded-full bg-slate-100 border border-transparent text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all"
              />

              {/* Suggestions instantanées */}
              {showDropdown && (
                <div className="absolute right-0 top-full mt-2 w-96 bg-white border border-slate-200 rounded-2xl shadow-2xl shadow-slate-900/10 overflow-hidden">
                  {results.length === 0 ? (
                    <p className="px-4 py-5 text-sm text-slate-500 text-center">Aucune série trouvée pour « {query} »</p>
                  ) : (
                    <ul className="py-2">
                      {results.map((s) => (
                        <li key={s.id}>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              setQuery("");
                              setFocused(false);
                              router.push(`/series/${s.id}`);
                            }}
                            className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50 transition-colors"
                          >
                            <div className="relative w-10 h-14 rounded-md overflow-hidden bg-slate-100 shrink-0">
                              <Image src={s.image} alt={s.title} fill className="object-cover" sizes="40px" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-bold text-slate-900 line-clamp-1">{s.title}</p>
                              <p className="text-xs text-slate-500 line-clamp-1">
                                {s.author}
                                {s.genres.length > 0 && ` · ${s.genres.join(", ")}`}
                              </p>
                            </div>
                            <span className="flex items-center gap-1 text-xs font-semibold text-webtoon-green-dark shrink-0">
                              <Heart className="w-3.5 h-3.5 fill-current" strokeWidth={0} /> {formatLikes(s.likes)}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={openFullSearch}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 border-t border-slate-100 text-xs font-bold text-emerald-600 hover:bg-emerald-50 transition-colors"
                  >
                    Voir tous les résultats <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </form>

            {/* --- ICÔNE DE RECHERCHE (Tablette) --- */}
            <button
              onClick={() => setIsSearchOpen(true)}
              aria-label="Rechercher"
              className="hidden md:block lg:hidden p-2 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-full transition-colors focus:outline-none"
            >
              <Search className="w-5 h-5" />
            </button>

            {/* --- BOUTIQUE : entre dans Talen Shop (compact sur mobile, complet sur PC) --- */}
            <Link
              href="/shop"
              aria-label="Boutique"
              className="flex items-center gap-2 px-3 py-2 md:px-4 rounded-full bg-slate-50 border border-slate-200 text-slate-700 hover:text-emerald-700 hover:border-emerald-200 hover:bg-emerald-50 transition-all font-semibold text-sm shadow-sm"
            >
              <ShoppingBag className="w-4 h-4 text-emerald-600" />
              <span className="hidden sm:inline">Boutique</span>
            </Link>

            {/* --- MENU (Profil, navigation, déconnexion) --- */}
            <button
              onClick={() => setIsModalOpen(true)}
              aria-label="Ouvrir le menu"
              className="p-2 text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 rounded-full transition-colors focus:outline-none"
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* ==========================================
            ONGLETS (Téléphone) : défilent sur le côté si l'écran est étroit
        ========================================== */}
        <div ref={tabsRef} className="relative md:hidden flex justify-between gap-4 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="Pages principales">
          {TABS.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              aria-current={t.active ? "page" : undefined}
              data-active={t.active || undefined}
              className={`shrink-0 h-11 flex items-center border-b-[3px] text-[14px] min-[400px]:text-[15px] whitespace-nowrap transition-colors ${
                t.active ? "border-black text-black font-semibold" : "border-transparent text-slate-500"
              }`}
            >
              {t.label}
            </Link>
          ))}
        </div>
      </nav>

      {/* 2. LE MODAL / MENU LATÉRAL */}
      <NavModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />

      {/* 3. LA RECHERCHE PLEIN ÉCRAN */}
      <SearchOverlay
        series={series}
        isOpen={isSearchOpen}
        initialQuery={query}
        onClose={() => {
          setIsSearchOpen(false);
          setQuery("");
        }}
      />
    </>
  );
}
