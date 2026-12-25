"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";

import { isWhatsappProduct, type Product } from "@/data/productsData";
import { categoryHref, normalizeCategory } from "@/lib/shop-categories";
import ProductGridCard from "@/components/shop/ProductGridCard";
import ShopRow from "@/components/shop/ShopRow";
import ShopSectionHeader from "@/components/shop/ShopSectionHeader";
import WhatsAppIcon from "@/components/support/WhatsAppIcon";

// ==============================================================================
// SNACKS & BOISSONS FAIT MAISON
// Les jeunes vendeuses (croissants, crêpes, bissap…) vendent sur WhatsApp : chaque produit
// a son numéro dans l'admin, et le client lui écrit directement (pas de panier).
// Bannière façon boutique Webtoon (pastel, pois, titre « autocollant », illustrations).
// ==============================================================================

const SNACKS = "Snacks & Boissons";

export default function ShopSnacks({ products }: { products: Product[] }) {
  const snacks = products.filter((p) => normalizeCategory(p.category) === SNACKS || isWhatsappProduct(p));
  if (snacks.length === 0) return null;
  const href = categoryHref(SNACKS);

  return (
    <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-8 md:py-12">
      {/* BANNIÈRE */}
      <div className="relative overflow-hidden rounded-3xl bg-[#ffd86b] bg-dots min-h-[260px] md:min-h-[300px] flex flex-col md:flex-row">
        <div className="relative z-10 p-6 md:p-10 md:w-[55%] flex flex-col justify-center">
          <p className="text-[13px] md:text-sm font-extrabold text-[#7a3d00] uppercase tracking-wide">Fait maison · Livré par les filles du quartier</p>
          <h2 className="title-sticker mt-2 font-logo font-black text-[34px] leading-[0.95] md:text-[56px] text-[#e8355a]">
            SNACKS &amp;
            <br />
            <span className="text-[#ff8a00]">BOISSONS</span>
          </h2>
          <p className="mt-3 max-w-sm text-[14px] md:text-base font-semibold text-[#3a2216]">
            Croissants, crêpes, bissap, gingembre, dèguè… Commandez directement à la vendeuse sur WhatsApp.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link href={href} className="inline-flex items-center gap-2 h-11 px-5 border-[3px] border-[#3a2216] text-[#3a2216] font-extrabold text-sm hover:bg-[#3a2216] hover:text-[#ffd86b] transition-colors">
              Voir les snacks <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/support/help?chat=1" className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#3a2216] underline underline-offset-4 decoration-2">
              <WhatsAppIcon className="w-4 h-4" /> Vous vendez des snacks ? Rejoignez-nous
            </Link>
          </div>
        </div>

        {/* Illustrations « autocollants » */}
        <div className="relative h-56 md:h-auto md:flex-1" aria-hidden>
          <Image src="/assets/snacks/croissants.png" alt="" width={300} height={300} className="absolute w-40 md:w-60 left-[6%] md:left-[2%] top-[8%] md:top-[12%] -rotate-6" />
          <Image src="/assets/snacks/bissap.png" alt="" width={300} height={300} className="absolute w-36 md:w-56 right-[4%] md:right-[6%] top-[2%] md:top-[6%] rotate-6" />
          <Image src="/assets/snacks/crepes-chocolat.png" alt="" width={300} height={300} className="absolute w-40 md:w-60 left-[30%] md:left-[26%] bottom-[-6%] md:bottom-[-4%] rotate-3" />
        </div>
      </div>

      {/* PRODUITS */}
      <div className="mt-8">
        <ShopSectionHeader title="Le goûter du jour" subtitle="Préparé ce matin par nos vendeuses" href={href} />
        <ShopRow label="Snacks et boissons">
          {snacks.map((p) => (
            <ProductGridCard key={p.id} product={p} className="w-[44vw] max-w-[210px] sm:w-52 md:w-[220px] shrink-0 snap-start" />
          ))}
        </ShopRow>
      </div>
    </section>
  );
}
