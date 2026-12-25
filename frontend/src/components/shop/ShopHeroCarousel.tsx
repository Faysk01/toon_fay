"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { categoryHref } from "@/lib/shop-categories";

// ==============================================================================
// CARROUSEL DE TALEN SHOP (style boutique Webtoon)
// - « Illustrées » : fond pastel à pois, grand titre « autocollant » sur deux couleurs,
//   petit texte, bouton contour, image détourée à droite
// - « Photo » : photo plein cadre avec un voile pour lire le texte
// Flèches rondes blanches en bas à droite. Défilement auto toutes les 5 s (pause au survol).
// ==============================================================================

type Slide =
  | {
      kind: "illustration";
      bg: string;
      line1: string;
      line2: string;
      color1: string;
      color2: string;
      text: string;
      button: string;
      href: string;
      images: { src: string; className: string }[];
    }
  | {
      kind: "photo";
      image: string;
      line1: string;
      line2: string;
      text: string;
      button: string;
      href: string;
      overlay: string;
    };

const SLIDES: Slide[] = [
  {
    kind: "illustration",
    bg: "bg-[#ffc4c8]",
    line1: "LE GOÛTER",
    line2: "FAIT MAISON",
    color1: "text-[#e8355a]",
    color2: "text-[#ffbe2e]",
    text: "Croissants, crêpes et jus frais, livrés par les filles du quartier.",
    button: "Commander",
    href: categoryHref("Snacks & Boissons"),
    images: [
      { src: "/assets/snacks/croissants.png", className: "right-[30%] top-[10%] w-[30%] -rotate-6" },
      { src: "/assets/snacks/bissap.png", className: "right-[4%] top-[6%] w-[26%] rotate-6" },
      { src: "/assets/snacks/crepes-sucre.png", className: "right-[14%] bottom-[-8%] w-[32%] rotate-2" },
    ],
  },
  {
    kind: "illustration",
    bg: "bg-[#ffb547]",
    line1: "MONTE",
    line2: "LE SON",
    color1: "text-[#7b2ff7]",
    color2: "text-[#ff4f79]",
    text: "Casques, écouteurs, téléphones : la tech qui suit ton rythme.",
    button: "Découvrir",
    href: categoryHref("Électronique"),
    images: [{ src: "/assets/shopCarousel/girlHeadphone.png", className: "right-[8%] bottom-0 h-[105%] w-auto" }],
  },
  {
    kind: "illustration",
    bg: "bg-[#a6ebc9]",
    line1: "GAME ON !",
    line2: "JEUX & FUN",
    color1: "text-[#0b8a4a]",
    color2: "text-[#2b6cff]",
    text: "Consoles, manettes et gadgets pour jouer entre potes.",
    button: "Je joue",
    href: categoryHref("Jeux & Fun"),
    images: [{ src: "/assets/shopCarousel/game.png", className: "right-[8%] top-1/2 -translate-y-1/2 h-[88%] w-auto" }],
  },
  {
    kind: "photo",
    image: "/assets/shopCarousel/filleLecture.png",
    line1: "TES SÉRIES",
    line2: "EN VRAI PAPIER",
    text: "Les BD de vos webtoons Talen préférés, à garder et à collectionner.",
    button: "Voir les BD",
    href: categoryHref("Manga & BD"),
    overlay: "bg-gradient-to-r from-black/80 via-black/45 to-transparent",
  },
  {
    kind: "photo",
    image: "/assets/shopCarousel/chambre.png",
    line1: "UNE CHAMBRE",
    line2: "QUI TE RESSEMBLE",
    text: "LED, posters et petites touches déco pour ton coin à toi.",
    button: "Découvrir",
    href: categoryHref("Déco & Chambre"),
    overlay: "bg-gradient-to-r from-[#3b0a2a]/85 via-[#3b0a2a]/45 to-transparent",
  },
];

export default function ShopHeroCarousel() {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const go = useCallback((i: number) => setCurrent((i + SLIDES.length) % SLIDES.length), []);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setCurrent((c) => (c + 1) % SLIDES.length), 5000);
    return () => clearInterval(t);
  }, [paused]);

  return (
    <div
      className="relative w-full h-[320px] lg:h-[400px] overflow-hidden bg-shop-bg"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      role="region"
      aria-roledescription="carrousel"
      aria-label="À la une sur Talen Shop"
    >
      {SLIDES.map((s, i) => {
        const active = i === current;
        return (
          <div
            key={s.line1}
            className={`absolute inset-0 transition-opacity duration-700 ${active ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"}`}
            aria-hidden={!active}
          >
            {s.kind === "illustration" ? (
              <div className={`absolute inset-0 ${s.bg} bg-dots`}>
                {s.images.map((img) => (
                  <Image
                    key={img.src}
                    src={img.src}
                    alt=""
                    width={700}
                    height={700}
                    priority={i === 0}
                    className={`absolute object-contain drop-shadow-xl transition-transform duration-700 ${active ? "scale-100" : "scale-95"} ${img.className}`}
                  />
                ))}
              </div>
            ) : (
              <>
                <Image src={s.image} alt="" fill priority={false} sizes="100vw" className="object-cover object-right" />
                <div className={`absolute inset-0 ${s.overlay}`} />
              </>
            )}

            {/* Texte */}
            <div className="relative z-10 h-full max-w-7xl mx-auto px-6 lg:px-8 flex flex-col justify-center">
              <div className="max-w-[54%]">
                {s.kind === "illustration" ? (
                  <h2 className="font-logo font-black leading-[0.92] tracking-tight">
                    <span className={`title-sticker block text-[40px] lg:text-[64px] ${s.color1}`}>{s.line1}</span>
                    <span className={`title-sticker block text-[46px] lg:text-[76px] ${s.color2}`}>{s.line2}</span>
                  </h2>
                ) : (
                  <h2 className="font-logo font-black leading-[0.92] tracking-tight text-white drop-shadow-lg">
                    <span className="block text-[40px] lg:text-[64px]">{s.line1}</span>
                    <span className="block text-[40px] lg:text-[64px] text-webtoon-green">{s.line2}</span>
                  </h2>
                )}
                <p className={`mt-4 max-w-md text-[15px] lg:text-lg font-semibold ${s.kind === "illustration" ? "text-[#2a1a12]" : "text-white/90"}`}>{s.text}</p>
                <Link
                  href={s.href}
                  tabIndex={active ? 0 : -1}
                  className={`mt-6 inline-flex items-center h-12 px-6 border-[3px] font-extrabold text-[15px] transition-colors ${
                    s.kind === "illustration"
                      ? "border-[#2a1a12] text-[#2a1a12] hover:bg-[#2a1a12] hover:text-white"
                      : "border-white text-white hover:bg-white hover:text-black"
                  }`}
                >
                  {s.button}
                </Link>
              </div>
            </div>
          </div>
        );
      })}

      {/* Flèches rondes (en bas à droite, comme la boutique Webtoon) */}
      <div className="absolute z-20 bottom-6 right-6 lg:right-[max(2rem,calc((100vw-80rem)/2+2rem))] flex gap-3">
        <button onClick={() => go(current - 1)} aria-label="Image précédente" className="w-12 h-12 lg:w-14 lg:h-14 rounded-full bg-white text-black shadow-lg flex items-center justify-center hover:scale-105 active:scale-95 transition-transform">
          <ChevronLeft className="w-6 h-6" />
        </button>
        <button onClick={() => go(current + 1)} aria-label="Image suivante" className="w-12 h-12 lg:w-14 lg:h-14 rounded-full bg-white text-black shadow-lg flex items-center justify-center hover:scale-105 active:scale-95 transition-transform">
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>

      {/* Indicateurs */}
      <div className="absolute z-20 bottom-7 left-1/2 -translate-x-1/2 flex gap-1.5">
        {SLIDES.map((s, i) => (
          <button
            key={s.line1}
            onClick={() => go(i)}
            aria-label={`Aller à l’image ${i + 1}`}
            className={`h-2 rounded-full transition-all ${i === current ? "w-6 bg-white" : "w-2 bg-white/50 hover:bg-white/80"}`}
          />
        ))}
      </div>
    </div>
  );
}
