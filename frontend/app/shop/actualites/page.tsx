import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, MapPin, Newspaper, Sparkles } from "lucide-react";

import ArticleCard from "@/components/shop/ArticleCard";
import { getPosts } from "@/lib/catalog";
import { eventPeriod, eventStatus, postHref } from "@/lib/actualites";

export const metadata: Metadata = {
  title: "Actualités · Talen Shop",
  description: "Les événements à ne pas manquer et l'actualité du Burkina Faso, choisis par l'équipe Talen.",
};

// Annonces gérées dans l'admin ; rafraîchi après chaque modification
export const revalidate = 300;

export default async function ActualitesPage() {
  const posts = await getPosts().catch(() => []);
  const events = posts.filter((p) => p.kind === "A_LA_UNE");
  const news = posts.filter((p) => p.kind === "A_SAVOIR");
  // À l'affiche : le premier événement pas encore terminé (sinon le premier de la liste)
  const featured = events.find((e) => eventStatus(e.eventDate, e.eventEndDate)?.tone !== "past") ?? events[0];
  const status = featured ? eventStatus(featured.eventDate, featured.eventEndDate) : null;

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-8 md:py-12">
      <div className="max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-shop-accent-hover">Talen Shop</p>
        <h1 className="mt-2 text-3xl md:text-5xl font-black tracking-tight text-shop-text">Actualités</h1>
        <p className="mt-3 text-sm md:text-base text-shop-muted">Les événements à ne pas manquer et ce qu&rsquo;il faut savoir en ce moment au Burkina Faso.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <a href="#evenements" className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-shop-surface border border-shop-border text-sm font-semibold text-shop-text hover:border-shop-accent transition-colors">
            <Sparkles className="w-4 h-4 text-shop-accent-hover" /> Événements <span className="text-shop-muted">{events.length}</span>
          </a>
          <a href="#a-savoir" className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-shop-surface border border-shop-border text-sm font-semibold text-shop-text hover:border-shop-accent transition-colors">
            <Newspaper className="w-4 h-4 text-shop-accent-hover" /> À savoir <span className="text-shop-muted">{news.length}</span>
          </a>
        </div>
      </div>

      {/* À l'affiche */}
      {featured && (
        <Link href={postHref(featured)} className="group mt-8 md:mt-10 relative block rounded-3xl overflow-hidden border border-shop-border min-h-[360px] md:min-h-[420px]">
          <Image src={featured.imageUrl} alt="" fill priority className="object-cover transition-transform duration-1000 group-hover:scale-105" sizes="(max-width: 1280px) 100vw, 1280px" />
          <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-black/90 via-black/60 to-black/10" />
          <div className="relative h-full min-h-[360px] md:min-h-[420px] flex flex-col justify-end md:justify-center p-6 md:p-12 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-shop-accent text-white text-xs font-bold">À l&rsquo;affiche</span>
              {featured.category && <span className="px-3 py-1 rounded-full bg-white/15 backdrop-blur text-white text-xs font-semibold uppercase tracking-wider">{featured.category}</span>}
              {status && <span className="px-3 py-1 rounded-full bg-white/90 text-neutral-900 text-xs font-bold">{status.label}</span>}
            </div>
            <h2 className="mt-4 text-2xl md:text-4xl font-black text-white tracking-tight leading-tight">{featured.title}</h2>
            {featured.description && <p className="mt-3 text-sm md:text-base text-neutral-200 leading-relaxed line-clamp-3">{featured.description}</p>}
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-neutral-200">
              {featured.eventDate && <span className="inline-flex items-center gap-1.5 font-semibold"><CalendarDays className="w-4 h-4 text-shop-accent-hover" />{eventPeriod(featured.eventDate, featured.eventEndDate)}</span>}
              {featured.location && <span className="inline-flex items-center gap-1.5"><MapPin className="w-4 h-4" />{featured.location}</span>}
            </div>
            <span className="mt-6 inline-flex w-fit items-center gap-2 h-11 px-6 rounded-full bg-white text-neutral-900 text-sm font-bold group-hover:bg-shop-accent group-hover:text-white transition-colors">
              Lire l&rsquo;article <ArrowRight className="w-4 h-4" />
            </span>
          </div>
        </Link>
      )}

      <Section id="evenements" title="Événements à la une" subtitle="Concerts, festivals, sport : les rendez-vous qui arrivent.">
        {events.map((p) => <ArticleCard key={p.id} post={p} />)}
      </Section>

      <Section id="a-savoir" title="À savoir" subtitle="L’actualité du Burkina Faso, expliquée simplement.">
        {news.map((p) => <ArticleCard key={p.id} post={p} />)}
      </Section>

      {posts.length === 0 && (
        <div className="mt-10 text-center py-16 border border-dashed border-shop-border rounded-3xl">
          <p className="font-bold text-shop-text">Pas encore d&rsquo;actualités.</p>
          <p className="text-sm text-shop-muted mt-1">Revenez bientôt !</p>
        </div>
      )}
    </div>
  );
}

function Section({ id, title, subtitle, children }: { id: string; title: string; subtitle: string; children: React.ReactNode[] }) {
  if (children.length === 0) return null;
  return (
    <section id={id} className="mt-14 scroll-mt-36">
      <h2 className="text-[22px] md:text-[32px] font-semibold text-shop-text tracking-tight">{title}</h2>
      <p className="mt-1 text-sm text-shop-muted">{subtitle}</p>
      <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">{children}</div>
    </section>
  );
}
