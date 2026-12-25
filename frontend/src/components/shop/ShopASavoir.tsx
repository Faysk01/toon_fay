"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import ShopRow from "@/components/shop/ShopRow";
import ShopSectionHeader from "@/components/shop/ShopSectionHeader";
import { ArrowRight, Plus } from "lucide-react";

import type { ShopPost } from "@/lib/catalog";
import { postHref, shortDate } from "@/lib/actualites";

// Les informations « À savoir » sont gérées dans l'admin (Annonces) ; chaque carte ouvre sa page de lecture
export default function ShopASavoir({ posts }: { posts: ShopPost[] }) {
  const articles = posts.filter((p) => p.kind === "A_SAVOIR");
  if (articles.length === 0) return null;

  return (
    <section className="w-full max-w-7xl mx-auto px-6 py-12 relative z-10 border-t border-shop-border mt-8">
      <ShopSectionHeader title="À savoir" subtitle="L’actualité du Burkina Faso, en bref" href="/shop/actualites#a-savoir" linkLabel="Toutes les infos" />

      <ShopRow label="À savoir" gap="gap-5">
        {articles.map((article) => (
          <Link
            key={article.id}
            href={postHref(article)}
            className="group flex flex-col w-[290px] md:w-[340px] shrink-0 snap-start rounded-2xl overflow-hidden bg-shop-card border border-shop-border hover:border-shop-accent/40 shadow-sm hover:shadow-xl hover:shadow-shop-accent/10 transition-all duration-500"
          >
            <div className="relative h-[170px] md:h-[190px] overflow-hidden">
              <Image
                src={article.imageUrl}
                alt=""
                fill
                className="object-cover transition-transform duration-1000 ease-out group-hover:scale-110"
                sizes="(max-width: 768px) 290px, 340px"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
              {article.category && (
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/90 text-[11px] font-bold text-neutral-900 uppercase tracking-wider">
                  {article.category}
                </span>
              )}
            </div>
            <div className="flex flex-col flex-1 p-5">
              <p className="text-xs text-shop-muted">
                {shortDate(article.publishedAt)}
                {article.sourceName && <> · {article.sourceName}</>}
              </p>
              <h3 className="mt-1.5 text-[17px] md:text-lg font-bold text-shop-text leading-snug line-clamp-2 group-hover:text-white">
                {article.title}
              </h3>
              {article.description && <p className="mt-2 text-sm text-shop-muted line-clamp-2 leading-relaxed">{article.description}</p>}
              <span className="mt-auto pt-4 inline-flex items-center gap-2 text-sm font-semibold text-shop-accent-hover">
                Lire l&rsquo;article
                <span className="w-6 h-6 rounded-full bg-shop-accent/15 flex items-center justify-center group-hover:bg-shop-accent group-hover:text-white transition-colors">
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </span>
            </div>
          </Link>
        ))}

        <Link
          href="/shop/actualites#a-savoir"
          className="group flex flex-col items-center justify-center w-[160px] md:w-[190px] shrink-0 snap-start rounded-2xl border-2 border-dashed border-shop-border bg-shop-surface/30 hover:bg-shop-accent/5 hover:border-shop-accent/40 transition-all duration-300"
        >
          <div className="w-12 h-12 rounded-full bg-shop-card border border-shop-border flex items-center justify-center text-shop-muted group-hover:text-shop-accent group-hover:scale-110 transition-all duration-300 mb-3 shadow-sm">
            <Plus className="w-5 h-5" />
          </div>
          <span className="text-sm font-bold text-shop-text group-hover:text-shop-accent transition-colors text-center px-3">
            Toutes les infos
          </span>
        </Link>
      </ShopRow>
    </section>
  );
}
