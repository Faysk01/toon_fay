import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays } from "lucide-react";

import type { ShopPost } from "@/lib/catalog";
import { eventPeriod, postHref, shortDate } from "@/lib/actualites";

/** Carte d'article (aussi utilisée par la page « Actualités ») */
export default function ArticleCard({ post }: { post: ShopPost }) {
  const isEvent = post.kind === "A_LA_UNE";
  return (
    <Link href={postHref(post)} className="group flex flex-col rounded-2xl overflow-hidden bg-shop-card border border-shop-border hover:border-shop-accent/40 hover:shadow-xl hover:shadow-shop-accent/10 transition-all duration-300">
      <div className="relative aspect-[16/10] overflow-hidden">
        <Image src={post.imageUrl} alt="" fill className="object-cover transition-transform duration-700 group-hover:scale-105" sizes="(max-width: 640px) 100vw, 33vw" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/90 text-[11px] font-bold text-neutral-900 uppercase tracking-wider">
          {post.category ?? (isEvent ? "Événement" : "À savoir")}
        </span>
        {isEvent && post.eventDate && (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 text-xs font-semibold text-white"><CalendarDays className="w-3.5 h-3.5" />{eventPeriod(post.eventDate, post.eventEndDate)}</span>
        )}
      </div>
      <div className="flex flex-col flex-1 p-5">
        <p className="text-xs text-shop-muted">{isEvent ? post.location ?? "Événement" : shortDate(post.publishedAt) || post.sourceName || "À savoir"}</p>
        <h3 className="mt-1.5 text-[17px] font-bold text-shop-text leading-snug line-clamp-2 group-hover:text-white">{post.title}</h3>
        {post.description && <p className="mt-2 text-sm text-shop-muted line-clamp-2">{post.description}</p>}
        <span className="mt-auto pt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-shop-accent-hover">Lire l&rsquo;article <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" /></span>
      </div>
    </Link>
  );
}
