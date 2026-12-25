import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarDays, ChevronRight, Clock, ExternalLink, MapPin, Newspaper, Sparkles } from "lucide-react";

import ArticleShare from "@/components/shop/ArticleShare";
import ArticleCard from "@/components/shop/ArticleCard";
import { getPost, getPosts, type ShopPost } from "@/lib/catalog";
import { eventPeriod, eventStatus, fr, longDate, parseBody, readingMinutes, shortDate } from "@/lib/actualites";

// Articles gérés dans l'admin (Annonces) : pages en cache, rafraîchies après chaque modification
export const revalidate = 300;

export async function generateStaticParams() {
  const posts = await getPosts().catch(() => []);
  return posts.filter((p) => p.slug).map((p) => ({ slug: p.slug as string }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug).catch(() => null);
  if (!post) return { title: "Article introuvable · Talen Shop" };
  return {
    title: `${post.title} · Talen Shop`,
    description: post.description ?? undefined,
    openGraph: { title: post.title, description: post.description ?? undefined, images: [post.imageUrl] },
  };
}

const STATUS_TONE = {
  live: "bg-shop-accent/15 text-shop-accent-hover border-shop-accent/30",
  soon: "bg-amber-500/10 text-amber-300 border-amber-500/25",
  past: "bg-neutral-500/10 text-neutral-400 border-neutral-500/25",
} as const;

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [post, all] = await Promise.all([getPost(slug), getPosts().catch(() => [] as ShopPost[])]);
  if (!post) return notFound();

  const isEvent = post.kind === "A_LA_UNE";
  const blocks = parseBody(post.body);
  const status = isEvent ? eventStatus(post.eventDate, post.eventEndDate) : null;
  const minutes = readingMinutes(post.body);
  // « À lire aussi » : d'abord la même rubrique, puis l'autre
  const others = [...all.filter((p) => p.slug !== post.slug && p.kind === post.kind), ...all.filter((p) => p.slug !== post.slug && p.kind !== post.kind)].slice(0, 3);
  const mapsUrl = post.location ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${post.location}, Burkina Faso`)}` : null;
  const external = post.linkUrl?.startsWith("http");

  return (
    <article className="w-full pb-16">
      {/* ================= EN-TÊTE : grande photo en dégradé ================= */}
      <header className="relative w-full h-[440px] md:h-[540px] overflow-hidden">
        <Image src={post.imageUrl} alt="" fill priority className="object-cover" sizes="100vw" />
        <div className="absolute inset-0 bg-gradient-to-t from-shop-bg via-shop-bg/70 to-black/20" />
        <div className="absolute inset-0 bg-gradient-to-r from-shop-bg/80 via-transparent to-transparent" />

        <div className="relative h-full max-w-5xl mx-auto px-5 sm:px-6 flex flex-col justify-end pb-8 md:pb-12">
          <nav className="flex items-center gap-1.5 text-xs text-neutral-300 mb-5" aria-label="Fil d'Ariane">
            <Link href="/shop" className="hover:text-white">Boutique</Link>
            <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            <Link href="/shop/actualites" className="hover:text-white">Actualités</Link>
            <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            <Link href={`/shop/actualites#${isEvent ? "evenements" : "a-savoir"}`} className="hover:text-white">{isEvent ? "Événements" : "À savoir"}</Link>
          </nav>

          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-shop-accent text-white text-xs font-bold">
              {isEvent ? <Sparkles className="w-3.5 h-3.5" /> : <Newspaper className="w-3.5 h-3.5" />}
              {isEvent ? "Événement à la une" : "À savoir"}
            </span>
            {post.category && <span className="px-3 py-1 rounded-full bg-white/15 backdrop-blur text-white text-xs font-semibold uppercase tracking-wider">{post.category}</span>}
            {status && <span className={`px-3 py-1 rounded-full border text-xs font-bold backdrop-blur ${STATUS_TONE[status.tone]}`}>{status.label}</span>}
          </div>

          <h1 className="max-w-3xl text-[28px] leading-[1.15] md:text-5xl md:leading-[1.1] font-black tracking-tight text-white drop-shadow-lg">{fr(post.title)}</h1>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-neutral-300">
            {isEvent && post.eventDate && (
              <span className="inline-flex items-center gap-1.5 font-semibold text-white"><CalendarDays className="w-4 h-4 text-shop-accent-hover" />{eventPeriod(post.eventDate, post.eventEndDate)}</span>
            )}
            {post.location && <span className="inline-flex items-center gap-1.5"><MapPin className="w-4 h-4" />{post.location}</span>}
            <span className="inline-flex items-center gap-1.5"><Clock className="w-4 h-4" />{minutes} min de lecture</span>
          </div>
        </div>
      </header>

      {/* ================= CORPS : article + encadré ================= */}
      <div className="max-w-5xl mx-auto px-5 sm:px-6 mt-8 md:mt-10 grid lg:grid-cols-[minmax(0,1fr)_300px] gap-10 lg:gap-14">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-shop-border">
            <p className="text-sm text-shop-muted">
              {post.publishedAt && <>Publié le <span className="text-shop-text font-medium">{longDate(post.publishedAt)}</span></>}
              {post.publishedAt && post.sourceName && " · "}
              {post.sourceName && <>D&rsquo;après <span className="text-shop-text font-medium">{post.sourceName}</span></>}
            </p>
            <ArticleShare title={post.title} />
          </div>

          {post.description && <p className="mt-7 text-lg md:text-xl leading-relaxed text-shop-text font-medium">{fr(post.description)}</p>}

          <div className="mt-6 space-y-5 text-[16px] md:text-[17px] leading-[1.8] text-neutral-300">
            {blocks.length === 0 && <p className="text-shop-muted italic">Le texte complet de cet article arrive bientôt.</p>}
            {blocks.map((b, i) =>
              b.type === "h" ? (
                <h2 key={i} className="!mt-10 flex items-center gap-3 text-xl md:text-2xl font-bold text-white tracking-tight">
                  <span className="w-1.5 h-6 rounded-full bg-shop-accent shrink-0" />
                  {fr(b.text)}
                </h2>
              ) : (
                <p key={i}>{fr(b.text)}</p>
              ),
            )}
          </div>

          {post.linkUrl && post.buttonText && (
            <Link
              href={post.linkUrl}
              {...(external && { target: "_blank", rel: "noopener noreferrer" })}
              className="mt-9 inline-flex items-center gap-2 h-12 px-7 rounded-full bg-shop-accent hover:bg-shop-accent-hover text-white font-bold transition-colors"
            >
              {post.buttonText} {external ? <ExternalLink className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
            </Link>
          )}

          {post.sourceUrl && (
            <div className="mt-10 rounded-2xl border border-shop-border bg-shop-surface p-5 flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-shop-muted">Source</p>
                <p className="mt-1 text-sm text-shop-text">Informations tirées de <strong>{post.sourceName ?? "l'article d'origine"}</strong>. Lisez l&rsquo;article complet pour plus de détails.</p>
              </div>
              <a href={post.sourceUrl} target="_blank" rel="noopener noreferrer" className="shrink-0 inline-flex items-center gap-2 h-10 px-5 rounded-full border border-shop-border text-sm font-semibold text-shop-text hover:border-shop-accent hover:text-shop-accent transition-colors">
                Lire la source <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          )}

          <Link href="/shop/actualites" className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-shop-muted hover:text-white transition-colors">
            <ArrowLeft className="w-4 h-4" /> Toutes les actualités
          </Link>
        </div>

        {/* Encadré : infos pratiques */}
        <aside className="lg:pt-1">
          <div className="lg:sticky lg:top-32 rounded-3xl border border-shop-border bg-shop-surface overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-shop-accent/25 via-shop-accent/10 to-transparent border-b border-shop-border">
              <p className="text-sm font-bold text-white">{isEvent ? "Infos pratiques" : "En bref"}</p>
            </div>
            <dl className="p-6 space-y-5 text-sm">
              {isEvent && post.eventDate && (
                <Info icon={<CalendarDays className="w-4 h-4" />} label="Date">{eventPeriod(post.eventDate, post.eventEndDate)}</Info>
              )}
              {isEvent && post.eventTime && <Info icon={<Clock className="w-4 h-4" />} label="Horaire">{post.eventTime}</Info>}
              {post.location && (
                <Info icon={<MapPin className="w-4 h-4" />} label="Lieu">
                  {post.location}
                  {mapsUrl && <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="block mt-1 text-shop-accent-hover hover:underline">Voir sur la carte</a>}
                </Info>
              )}
              {!isEvent && post.publishedAt && <Info icon={<CalendarDays className="w-4 h-4" />} label="Publié le">{shortDate(post.publishedAt)}</Info>}
              {post.sourceName && <Info icon={<Newspaper className="w-4 h-4" />} label="Source">{post.sourceName}</Info>}
            </dl>
            {status && (
              <div className={`mx-6 mb-6 rounded-2xl border px-4 py-3 text-sm font-semibold ${STATUS_TONE[status.tone]}`}>
                {status.tone === "past" ? "Cet événement est terminé." : status.tone === "live" ? "C’est en ce moment !" : `${status.label} : notez la date !`}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* ================= À LIRE AUSSI ================= */}
      {others.length > 0 && (
        <section className="max-w-5xl mx-auto px-5 sm:px-6 mt-16 pt-10 border-t border-shop-border">
          <h2 className="text-[22px] md:text-[28px] font-semibold text-shop-text tracking-tight">À lire aussi</h2>
          <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {others.map((p) => <ArticleCard key={p.id} post={p} />)}
          </div>
        </section>
      )}
    </article>
  );
}

function Info({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="w-9 h-9 shrink-0 rounded-xl bg-shop-card border border-shop-border flex items-center justify-center text-shop-accent-hover">{icon}</span>
      <div className="min-w-0">
        <dt className="text-xs text-shop-muted">{label}</dt>
        <dd className="mt-0.5 font-semibold text-shop-text leading-snug">{children}</dd>
      </div>
    </div>
  );
}
