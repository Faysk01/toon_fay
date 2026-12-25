import React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

// En-tête de section façon boutique Webtoon : grand titre clair, puis « Voir tout »
// en vert avec la petite pastille ronde et sa flèche.
export default function ShopSectionHeader({
  title,
  subtitle,
  href,
  linkLabel = "Voir tout",
}: {
  title: string;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-5 md:mb-7">
      <h2 className="text-[22px] md:text-[32px] font-semibold text-shop-text tracking-tight leading-tight">{title}</h2>
      {subtitle && <p className="mt-1 text-sm text-shop-muted">{subtitle}</p>}
      {href && (
        <Link href={href} className="group mt-2.5 inline-flex items-center gap-2.5 text-[15px] md:text-base text-shop-accent-hover hover:text-shop-accent transition-colors">
          {linkLabel}
          <span className="w-7 h-7 rounded-full bg-shop-accent/15 flex items-center justify-center group-hover:bg-shop-accent/25 transition-colors">
            <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </span>
        </Link>
      )}
    </div>
  );
}
