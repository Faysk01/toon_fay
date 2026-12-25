"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, LayoutGrid } from "lucide-react";

import type { Product } from "@/data/productsData";
import { SHOP_CATEGORIES, categoryHref, normalizeCategory } from "@/lib/shop-categories";
import ShopRow from "@/components/shop/ShopRow";

// ==============================================================================
// « EXPLORER LE CATALOGUE » : une tuile colorée par catégorie (Électronique, Son & Musique,
// Jeux & Fun, Manga & BD…). La tuile montre un produit de la catégorie quand il y en a.
// Téléphone : rangée qui défile. Ordinateur : grille de 5 colonnes.
// ==============================================================================

export default function ShopCategories({ products }: { products: Product[] }) {
  const tiles = SHOP_CATEGORIES.map((c) => {
    const items = products.filter((p) => normalizeCategory(p.category) === c.name);
    return { ...c, count: items.length, cover: items.find((p) => p.type !== "book")?.image ?? items[0]?.image };
  });

  const tile = (t: (typeof tiles)[number], className: string) => {
    const Icon = t.icon;
    return (
      <Link
        key={t.name}
        href={categoryHref(t.name)}
        className={`group relative overflow-hidden rounded-2xl bg-gradient-to-br ${t.gradient} p-4 flex flex-col justify-between hover:-translate-y-1 hover:shadow-xl hover:shadow-black/40 transition-all duration-300 ${className}`}
      >
        {t.cover && (
          <Image
            src={t.cover}
            alt=""
            width={160}
            height={160}
            className="absolute -right-3 top-1 w-[52%] h-auto object-contain drop-shadow-[0_12px_18px_rgba(0,0,0,0.45)] transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-3"
          />
        )}
        <span className="relative w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-white">
          <Icon className="w-5 h-5" />
        </span>
        <div className="relative">
          <h3 className="text-[15px] md:text-base font-black text-white leading-tight drop-shadow">{t.name}</h3>
          <p className="text-[11px] md:text-xs text-white/85 leading-snug mt-0.5 line-clamp-2">{t.tagline}</p>
          <p className="mt-2 text-[11px] font-bold text-white/90">{t.count > 0 ? `${t.count} article${t.count > 1 ? "s" : ""}` : "Bientôt"}</p>
        </div>
      </Link>
    );
  };

  return (
    <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-8 md:py-12">
      <div className="flex items-end justify-between gap-4 mb-5 md:mb-7">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-9 h-9 shrink-0 rounded-full flex items-center justify-center border text-sky-400 bg-sky-500/10 border-sky-500/20">
            <LayoutGrid className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-lg md:text-2xl font-black text-shop-text tracking-tight leading-tight">Explorer le catalogue</h2>
            <p className="text-xs md:text-sm text-shop-muted truncate">Trouve ton bonheur par catégorie</p>
          </div>
        </div>
        <Link href="/shop/catalogue" className="group shrink-0 inline-flex items-center gap-1.5 text-sm font-bold text-shop-muted hover:text-shop-accent transition-colors">
          <span className="md:hidden">Tout voir</span>
          <span className="hidden md:inline">Tout le catalogue</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>

      {/* Téléphone : rangée */}
      <div className="md:hidden">
        <ShopRow label="Catégories" gap="gap-3">
          {tiles.map((t) => tile(t, "w-[42vw] max-w-[180px] h-44 shrink-0 snap-start"))}
        </ShopRow>
      </div>
      {/* Ordinateur : grille */}
      <div className="hidden md:grid grid-cols-5 gap-4">{tiles.map((t) => tile(t, "h-48"))}</div>
    </section>
  );
}
