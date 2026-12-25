import React from "react";
import Link from "next/link";
import { ArrowRight, type LucideIcon } from "lucide-react";

import type { Product } from "@/data/productsData";
import ProductGridCard from "@/components/shop/ProductGridCard";

// ==============================================================================
// PAGE « LISTE DE PRODUITS » (Notre sélection, Nouveautés & tendances)
// Les produits viennent des cases cochées dans l'admin (Talen Shop › Produits).
// ==============================================================================

export default function ShopProductList({
  title,
  description,
  icon: Icon,
  iconClass,
  products,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  iconClass: string;
  products: Product[];
}) {
  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-8 md:py-12">
      <div className="flex items-start gap-4">
        <span className={`w-12 h-12 shrink-0 rounded-2xl flex items-center justify-center border ${iconClass}`}>
          <Icon className="w-6 h-6" />
        </span>
        <div>
          <h1 className="text-2xl md:text-4xl font-black tracking-tight text-shop-text">{title}</h1>
          <p className="text-sm md:text-base text-shop-muted mt-1">{description}</p>
          <p className="text-xs font-bold text-shop-muted mt-2">
            {products.length} article{products.length > 1 ? "s" : ""}
          </p>
        </div>
      </div>

      {products.length > 0 ? (
        <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-3 gap-y-7 sm:gap-x-5">
          {products.map((p) => (
            <ProductGridCard key={p.id} product={p} />
          ))}
        </div>
      ) : (
        <div className="mt-10 text-center py-16 border border-dashed border-shop-border rounded-3xl">
          <p className="font-bold text-shop-text">Rien ici pour le moment.</p>
          <p className="text-sm text-shop-muted mt-1">Revenez bientôt, ou parcourez tout le catalogue.</p>
        </div>
      )}

      <div className="mt-12 flex justify-center">
        <Link
          href="/shop/catalogue"
          className="inline-flex items-center gap-2 h-12 px-6 rounded-full bg-shop-surface border border-shop-border text-sm font-bold text-shop-text hover:border-shop-accent hover:text-shop-accent transition-colors"
        >
          Voir tout le catalogue <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
