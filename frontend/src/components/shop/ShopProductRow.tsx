"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import type { Product } from "@/data/productsData";
import ProductGridCard from "@/components/shop/ProductGridCard";
import ShopRow from "@/components/shop/ShopRow";
import ShopSectionHeader from "@/components/shop/ShopSectionHeader";

// ==============================================================================
// SECTION « RANGÉE DE PRODUITS » DE L'ACCUEIL DE LA BOUTIQUE
// Titre + « Voir tout » (vers la page complète) + cartes qui défilent
// (doigt sur téléphone, flèches sur ordinateur) + carte finale « Voir tout ».
// ==============================================================================

export default function ShopProductRow({
  title,
  subtitle,
  href,
  products,
  large = false,
  bordered = false,
}: {
  title: string;
  subtitle?: string;
  href: string;
  products: Product[];
  /** Cartes un peu plus grandes (Notre sélection) */
  large?: boolean;
  bordered?: boolean;
}) {
  if (products.length === 0) return null;
  const width = large ? "w-[58vw] max-w-[260px] sm:w-64 md:w-[272px]" : "w-[44vw] max-w-[210px] sm:w-52 md:w-[220px]";

  return (
    <section className={`w-full max-w-7xl mx-auto px-4 sm:px-6 py-8 md:py-12 ${bordered ? "border-t border-shop-border" : ""}`}>
      <ShopSectionHeader title={title} subtitle={subtitle} href={href} />

      <ShopRow label={title}>
        {products.map((p) => (
          <ProductGridCard key={p.id} product={p} className={`${width} shrink-0 snap-start`} />
        ))}
        <Link
          href={href}
          className={`${large ? "w-36 md:w-44" : "w-32 md:w-40"} shrink-0 snap-start aspect-square self-start rounded-2xl border border-dashed border-shop-border flex flex-col items-center justify-center gap-3 text-shop-muted hover:text-white hover:border-shop-accent hover:bg-shop-accent/10 transition-colors`}
        >
          <span className="w-11 h-11 rounded-full bg-shop-card border border-shop-border flex items-center justify-center">
            <ArrowRight className="w-5 h-5" />
          </span>
          <span className="text-xs font-bold text-center px-3">Voir tout</span>
        </Link>
      </ShopRow>
    </section>
  );
}
