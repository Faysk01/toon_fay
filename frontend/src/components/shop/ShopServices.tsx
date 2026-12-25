import React from "react";
import Link from "next/link";
import Image from "next/image";
import ShopRow from "@/components/shop/ShopRow";
import ShopSectionHeader from "@/components/shop/ShopSectionHeader";
import { ArrowRight } from "lucide-react";

import type { CollectionTheme, ShopCollection } from "@/lib/catalog";

// ==============================================================================
// UNIVERS DE LA BOUTIQUE (grandes cartes sous le carrousel)
// Gérés dans l'admin (Talen Shop › Univers) : image, texte, couleurs et produits.
// « Découvrir » ouvre la page de l'univers avec ses produits.
// ==============================================================================

/** Couleurs d'une carte selon le thème choisi dans l'admin */
export const COLLECTION_THEMES: Record<CollectionTheme, { title: string; desc: string; btn: string; overlay: string; glow: string }> = {
  SOMBRE: {
    title: "text-shop-text",
    desc: "text-shop-muted",
    btn: "bg-shop-surface text-shop-text border border-shop-border group-hover:bg-shop-accent group-hover:border-shop-accent group-hover:text-white",
    overlay: "bg-gradient-to-t from-shop-bg/90 via-shop-bg/40 to-transparent",
    glow: "hover:shadow-shop-accent/20",
  },
  ORANGE: {
    title: "text-orange-50",
    desc: "text-orange-200/80",
    btn: "bg-orange-500 text-white group-hover:bg-orange-400",
    overlay: "bg-gradient-to-t from-orange-950/90 via-orange-950/40 to-transparent",
    glow: "hover:shadow-orange-500/20",
  },
  VERT: {
    title: "text-white",
    desc: "text-shop-muted",
    btn: "bg-shop-accent text-white group-hover:bg-shop-accent-hover",
    overlay: "bg-gradient-to-t from-shop-bg/90 via-shop-bg/50 to-transparent",
    glow: "hover:shadow-shop-accent/30",
  },
  CLAIR: {
    title: "text-neutral-900",
    desc: "text-neutral-700",
    btn: "bg-neutral-900 text-white group-hover:bg-neutral-800",
    overlay: "bg-gradient-to-t from-white/90 via-white/50 to-transparent",
    glow: "hover:shadow-white/10",
  },
};

export const collectionHref = (c: Pick<ShopCollection, "slug">) => `/shop/univers/${c.slug}`;

/** Une carte d'univers (utilisée sur l'accueil de la boutique et sur la page « Tous les univers ») */
export function CollectionCard({ collection, className = "" }: { collection: ShopCollection; className?: string }) {
  const t = COLLECTION_THEMES[collection.theme] ?? COLLECTION_THEMES.SOMBRE;
  return (
    <Link
      href={collectionHref(collection)}
      className={`group relative block rounded-3xl transition-all duration-500 ease-out hover:-translate-y-2 hover:shadow-xl overflow-hidden border border-shop-border ${t.glow} ${className}`}
    >
      <Image
        src={collection.imageUrl}
        alt=""
        fill
        className="object-cover transition-transform duration-700 group-hover:scale-105"
        sizes="(max-width: 768px) 280px, 320px"
      />
      <div className={`absolute inset-0 ${t.overlay}`} />
      <div className="absolute inset-0 p-6 md:p-8 flex flex-col justify-end z-10">
        <h3 className={`text-2xl font-black mb-2 tracking-tight ${t.title}`}>{collection.title}</h3>
        {collection.description && (
          <p className={`text-sm leading-relaxed mb-6 font-medium line-clamp-3 ${t.desc}`}>{collection.description}</p>
        )}
        <span className={`flex items-center justify-center gap-2 w-full py-3.5 rounded-2xl font-bold text-sm transition-all duration-300 shadow-lg ${t.btn}`}>
          {collection.buttonText}
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </span>
      </div>
    </Link>
  );
}

export default function ShopServices({ collections }: { collections: ShopCollection[] }) {
  if (collections.length === 0) return null;

  return (
    <section className="w-full max-w-7xl mx-auto px-6 py-10 md:py-20 relative z-10">
      <ShopSectionHeader title="Nos univers" href="/shop/univers" subtitle="Beauté, déco, cadeaux… des boutiques dans la boutique" />

      {/* --- CARTES SCROLLABLES --- */}
      <ShopRow label="Nos univers" gap="gap-5 md:gap-6">
        {collections.map((c) => (
          <CollectionCard key={c.slug} collection={c} className="w-[280px] md:w-[320px] h-[380px] md:h-[420px] shrink-0 snap-start" />
        ))}
      </ShopRow>
    </section>
  );
}
