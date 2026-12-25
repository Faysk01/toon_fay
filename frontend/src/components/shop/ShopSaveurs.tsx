"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, ChevronRight } from "lucide-react";

import { formatPrice, normalizeText, type Product } from "@/data/productsData";
import { normalizeCategory } from "@/lib/shop-categories";
import ShopRow from "@/components/shop/ShopRow";

// ==============================================================================
// « DÉCOUVRE NOS SAVEURS » : vraies photos (crêpes, viennoiseries, bissap, jus frais)
// sur un grand fond dégradé orange → rose → violet. Chaque carte ouvre les snacks
// correspondants dans le catalogue. Photos : Pexels (licence libre), dans public/assets/saveurs.
// ==============================================================================

const SNACKS = "Snacks & Boissons";

const FLAVORS = [
  { key: "crepes", title: "Crêpes", text: "Fines, roulées, nappées de chocolat", q: "crepe", image: "/assets/saveurs/crepes.jpg", tag: "Gourmand", tagClass: "bg-[#ff4f79]" },
  { key: "viennoiseries", title: "Croissants & friands", text: "Dorés, feuilletés, du matin même", q: "croissant pain", image: "/assets/saveurs/viennoiseries.jpg", tag: "Fait maison", tagClass: "bg-[#ff8a00]" },
  { key: "bissap", title: "Bissap & gingembre", text: "Bien frais, comme à la maison", q: "bissap gingembre", image: "/assets/saveurs/bissap.jpg", tag: "Bien frais", tagClass: "bg-[#e8355a]" },
  { key: "jus", title: "Jus frais", text: "Fruits pressés, couleurs vitaminées", q: "jus", image: "/assets/saveurs/jus-frais.jpg", tag: "Vitaminé", tagClass: "bg-[#00b956]" },
] as const;

/** Snacks qui correspondent à l'un des mots (ex. « croissant pain » → croissants et pains au chocolat) */
function matching(products: Product[], q: string) {
  const words = q.split(" ");
  return products.filter((p) => normalizeCategory(p.category) === SNACKS && words.some((w) => normalizeText(p.name).includes(w)));
}

export default function ShopSaveurs({ products }: { products: Product[] }) {
  const cards = FLAVORS.map((f) => {
    const found = matching(products, f.q);
    const from = found.length ? Math.min(...found.map((p) => p.price)) : null;
    // Un seul mot cherché : le catalogue filtre dessus ; plusieurs : on ouvre la catégorie entière
    const href = `/shop/catalogue?type=${encodeURIComponent(SNACKS)}${f.q.includes(" ") ? "" : `&q=${encodeURIComponent(f.q)}`}`;
    return { ...f, from, href };
  });

  const card = (c: (typeof cards)[number], className: string, big = false) => (
    <Link
      key={c.key}
      href={c.href}
      className={`group relative overflow-hidden rounded-[22px] ring-1 ring-white/25 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.45)] ${className}`}
    >
      <Image
        src={c.image}
        alt={c.title}
        fill
        sizes={big ? "(max-width: 1024px) 80vw, 600px" : "(max-width: 1024px) 70vw, 300px"}
        className="object-cover transition-transform duration-700 ease-out group-hover:scale-110"
      />
      {/* Dégradés : lisibilité en bas + petite lueur colorée en haut */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-br from-[#ff8a3d]/25 via-transparent to-[#8b3dff]/25 mix-blend-overlay" />

      <span className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wide text-white shadow ${c.tagClass}`}>{c.tag}</span>
      <span className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 text-black flex items-center justify-center opacity-0 -translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all">
        <ArrowUpRight className="w-5 h-5" />
      </span>

      <div className="absolute inset-x-0 bottom-0 p-4 md:p-5">
        <h3 className={`font-logo font-black text-white leading-tight drop-shadow ${big ? "text-[26px] md:text-[34px]" : "text-[19px] md:text-[22px]"}`}>{c.title}</h3>
        <p className="text-[13px] text-white/85 mt-0.5 line-clamp-1">{c.text}</p>
        <p className="mt-2 inline-flex items-center gap-1 text-[13px] font-bold text-white">
          {c.from != null ? <>dès {formatPrice(c.from)}</> : "Bientôt sur Talen"}
          <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </p>
      </div>
    </Link>
  );

  return (
    <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-8 md:pt-10 md:pb-12">
      <div className="relative overflow-hidden rounded-[28px] p-5 md:p-8 bg-[linear-gradient(135deg,#ff9a3c_0%,#ff4f79_48%,#8b3dff_100%)]">
        {/* Halos et pois pour donner du relief au dégradé */}
        <div className="pointer-events-none absolute -top-24 -left-20 w-80 h-80 rounded-full bg-[#ffd86b]/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 -right-16 w-96 h-96 rounded-full bg-[#4f46e5]/40 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 bg-dots opacity-30" />

        {/* En-tête */}
        <div className="relative flex flex-wrap items-end justify-between gap-4 mb-5 md:mb-7">
          <div>
            <p className="text-[12px] md:text-[13px] font-extrabold uppercase tracking-[0.18em] text-white/85">Snacks &amp; boissons fait maison</p>
            <h2 className="mt-1 font-logo font-black text-[30px] md:text-[48px] leading-[0.95] text-white drop-shadow-[0_4px_0_rgba(0,0,0,0.12)]">
              Découvre nos saveurs
            </h2>
            <p className="mt-2 max-w-md text-[14px] md:text-base font-medium text-white/90">
              Préparé ce matin par les filles du quartier, commandé en deux secondes sur WhatsApp.
            </p>
          </div>
          <Link
            href={`/shop/catalogue?type=${encodeURIComponent(SNACKS)}`}
            className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-white text-[#2a1a12] text-sm font-extrabold shadow-lg hover:scale-[1.03] active:scale-95 transition-transform"
          >
            Tout goûter <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Téléphone : cartes qui défilent */}
        <div className="relative md:hidden">
          <ShopRow label="Nos saveurs" gap="gap-3">
            {cards.map((c, i) => card(c, `${i === 0 ? "w-[78vw]" : "w-[62vw]"} max-w-[320px] h-72 shrink-0 snap-start`, i === 0))}
          </ShopRow>
        </div>

        {/* Ordinateur : mosaïque (grande carte crêpes + trois autres) */}
        <div className="relative hidden md:grid grid-cols-4 grid-rows-2 gap-4 h-[480px]">
          {card(cards[0], "col-span-2 row-span-2", true)}
          {card(cards[1], "col-span-2")}
          {card(cards[2], "col-span-1")}
          {card(cards[3], "col-span-1")}
        </div>
      </div>
    </section>
  );
}
