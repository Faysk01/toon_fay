import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { CollectionCard } from "@/components/shop/ShopServices";
import { getCollections } from "@/lib/catalog";

// Tous les univers de la boutique (bouton « Tout voir »)
export const revalidate = 300;
export const metadata: Metadata = { title: "Nos univers · Talen Shop" };

export default async function CollectionsPage() {
  const collections = await getCollections();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 md:py-12 w-full">
      <nav className="flex items-center gap-1.5 text-xs font-semibold text-shop-muted mb-3" aria-label="Fil d'Ariane">
        <Link href="/shop" className="hover:text-shop-text">Talen Shop</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-shop-text">Univers</span>
      </nav>
      <h1 className="text-3xl md:text-4xl font-black text-shop-text tracking-tight">Nos univers</h1>
      <p className="mt-2 text-sm text-shop-muted">Choisissez un univers pour découvrir ses produits.</p>

      {collections.length === 0 ? (
        <p className="mt-10 text-shop-muted">Aucun univers pour le moment.</p>
      ) : (
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {collections.map((c) => (
            <CollectionCard key={c.slug} collection={c} className="h-[380px] md:h-[420px]" />
          ))}
        </div>
      )}
    </div>
  );
}
