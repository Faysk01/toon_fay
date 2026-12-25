import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight, PackageOpen } from "lucide-react";

import ProductGridCard from "@/components/shop/ProductGridCard";
import { COLLECTION_THEMES } from "@/components/shop/ShopServices";
import { getCollection, getCollections } from "@/lib/catalog";

// =======================================================================
// PAGE D'UN UNIVERS DE LA BOUTIQUE (ex. Beauté & Soins, Cadeaux…)
// Son image en haut, puis ses produits, affichés sur le fond propre à l'univers.
// Tout se règle dans l'admin : Talen Shop › Univers.
// =======================================================================

export const revalidate = 300;

export async function generateStaticParams() {
  const collections = await getCollections().catch(() => []);
  return collections.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = await getCollection(slug).catch(() => null);
  return c ? { title: `${c.title} · Talen Shop`, description: c.description ?? undefined } : { title: "Univers introuvable" };
}

export default async function CollectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const collection = await getCollection(slug);
  if (!collection) return notFound();
  const theme = COLLECTION_THEMES[collection.theme] ?? COLLECTION_THEMES.SOMBRE;
  const count = collection.products.length;

  return (
    <div className="pb-16">
      {/* --- BANNIÈRE DE L'UNIVERS --- */}
      <section className="relative w-full h-[260px] md:h-[340px] overflow-hidden border-b border-shop-border">
        <Image src={collection.imageUrl} alt="" fill priority className="object-cover" sizes="100vw" />
        <div className={`absolute inset-0 ${theme.overlay}`} />
        <div className="relative z-10 max-w-7xl mx-auto h-full px-4 sm:px-6 flex flex-col justify-end pb-8 md:pb-10">
          <nav className={`flex items-center gap-1.5 text-xs font-semibold mb-3 ${theme.desc}`} aria-label="Fil d'Ariane">
            <Link href="/shop" className="hover:underline">Talen Shop</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link href="/shop/univers" className="hover:underline">Univers</Link>
          </nav>
          <h1 className={`text-3xl md:text-5xl font-black tracking-tight ${theme.title}`}>{collection.title}</h1>
          {collection.description && <p className={`mt-2 max-w-xl text-sm md:text-base font-medium ${theme.desc}`}>{collection.description}</p>}
        </div>
      </section>

      {/* --- PRODUITS DE L'UNIVERS --- */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 md:pt-10">
        <p className="text-sm text-shop-muted mb-5">
          {count} produit{count > 1 ? "s" : ""}
        </p>

        {count === 0 ? (
          <div className="flex flex-col items-center text-center py-16 rounded-3xl border border-dashed border-shop-border">
            <PackageOpen className="w-10 h-10 text-shop-muted mb-3" />
            <p className="text-shop-text font-bold">Les produits de cet univers arrivent bientôt.</p>
            <Link href="/shop/catalogue" className="mt-4 text-sm font-semibold text-shop-accent hover:underline">
              Voir tout le catalogue
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-3 gap-y-7 sm:gap-x-5">
            {collection.products.map((p) => (
              <ProductGridCard key={p.id} product={p} stageImage={collection.productBgUrl} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
