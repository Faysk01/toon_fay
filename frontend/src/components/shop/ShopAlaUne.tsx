"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import ShopRow from "@/components/shop/ShopRow";
import ShopSectionHeader from "@/components/shop/ShopSectionHeader";
import { ArrowRight, MapPin, Plus } from "lucide-react";

import type { ShopPost } from "@/lib/catalog";
import { dateBadge, eventPeriod, eventStatus, postHref } from "@/lib/actualites";

const TONE = {
  live: "bg-shop-accent text-white",
  soon: "bg-white/90 text-neutral-900",
  past: "bg-neutral-800/80 text-neutral-300",
} as const;

// Les événements « À la une » sont gérés dans l'admin (Annonces) ; chaque carte ouvre sa page de lecture
export default function ShopAlaUne({ posts }: { posts: ShopPost[] }) {
  const events = posts.filter((p) => p.kind === "A_LA_UNE");
  if (events.length === 0) return null;

  return (
    <section className="w-full max-w-7xl mx-auto px-6 py-12 relative z-10 border-t border-shop-border mt-8">
      <ShopSectionHeader title="Événements à la une" subtitle="Les rendez-vous à ne pas manquer au Burkina" href="/shop/actualites#evenements" linkLabel="Tous les événements" />

      <ShopRow label="Événements à la une" gap="gap-5 md:gap-6">
        {events.map((event) => {
          const badge = event.eventDate ? dateBadge(event.eventDate) : null;
          const status = eventStatus(event.eventDate, event.eventEndDate);
          return (
            <Link
              key={event.id}
              href={postHref(event)}
              className="group relative flex flex-col w-[270px] md:w-[310px] h-[400px] md:h-[450px] shrink-0 snap-start bg-shop-card border border-shop-border rounded-3xl overflow-hidden shadow-sm hover:shadow-xl hover:shadow-shop-accent/10 transition-all duration-500 ease-out"
            >
              <Image
                src={event.imageUrl}
                alt=""
                fill
                className="object-cover transition-transform duration-700 ease-in-out group-hover:scale-110"
                sizes="(max-width: 768px) 270px, 310px"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/10 z-10" />

              {/* Pastille calendrier + état de l'événement */}
              <div className="absolute top-4 left-4 right-4 z-20 flex items-start justify-between gap-2">
                {badge ? (
                  <div className="w-[54px] rounded-2xl bg-white text-neutral-900 text-center overflow-hidden shadow-lg">
                    <div className="bg-shop-accent text-white text-[10px] font-bold tracking-wider py-0.5">{badge.month}</div>
                    <div className="text-[22px] font-black leading-none py-1.5">{badge.day}</div>
                  </div>
                ) : <span />}
                {status && (
                  <span suppressHydrationWarning className={`px-3 py-1 rounded-full text-[11px] font-bold backdrop-blur ${TONE[status.tone]}`}>
                    {status.tone === "live" && <span className="inline-block w-1.5 h-1.5 rounded-full bg-white mr-1.5 align-middle animate-pulse" />}
                    {status.label}
                  </span>
                )}
              </div>

              {/* Texte en bas : il remonte au survol pour laisser voir le résumé */}
              <div className="absolute inset-x-0 bottom-0 z-20 p-5 md:p-6">
                {event.category && (
                  <span className="inline-block mb-2.5 px-2.5 py-1 rounded-full bg-white/15 backdrop-blur text-[11px] font-semibold text-white uppercase tracking-wider">
                    {event.category}
                  </span>
                )}
                <h3 className="text-xl md:text-[22px] font-black text-white tracking-tight leading-tight drop-shadow-md line-clamp-3">
                  {event.title}
                </h3>
                <div className="mt-2 space-y-1 text-[13px] text-neutral-200">
                  {event.eventDate && <p suppressHydrationWarning className="font-semibold">{eventPeriod(event.eventDate, event.eventEndDate)}</p>}
                  {event.location && (
                    <p className="flex items-center gap-1.5 text-neutral-300"><MapPin className="w-3.5 h-3.5 shrink-0" />{event.location}</p>
                  )}
                </div>
                <div className="grid grid-rows-[0fr] group-hover:grid-rows-[1fr] transition-[grid-template-rows] duration-500 ease-out">
                  <div className="overflow-hidden">
                    {event.description && <p className="pt-3 text-sm text-neutral-200 leading-relaxed line-clamp-3">{event.description}</p>}
                    <span className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-shop-accent text-white font-bold text-sm">
                      Lire l&rsquo;article <ArrowRight className="w-4 h-4" />
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          );
        })}

        <Link
          href="/shop/actualites#evenements"
          className="group flex flex-col items-center justify-center w-[200px] md:w-[230px] h-[400px] md:h-[450px] shrink-0 snap-start rounded-3xl border-2 border-dashed border-shop-border bg-shop-surface/30 hover:bg-shop-accent/5 hover:border-shop-accent/40 transition-all duration-300"
        >
          <div className="w-14 h-14 rounded-full bg-shop-card border border-shop-border flex items-center justify-center text-shop-muted group-hover:text-shop-accent group-hover:scale-110 transition-all duration-300 mb-4 shadow-sm">
            <Plus className="w-6 h-6" />
          </div>
          <span className="text-sm font-bold text-shop-text group-hover:text-shop-accent transition-colors text-center px-4">
            Voir tous les événements
          </span>
        </Link>
      </ShopRow>
    </section>
  );
}
