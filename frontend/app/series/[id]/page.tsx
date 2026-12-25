import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Play, Heart } from "lucide-react";

import SeriesEpisodes, { type SeriesEpisodeRow } from "@/components/SeriesEpisodes";
import SeriesLikesTotal from "@/components/SeriesLikesTotal";
import SubscribeButton from "@/components/SubscribeButton";
import { getSeriesPage } from "@/lib/catalog";
import { isRecent, shortDate } from "@/lib/format";
import { BADGES } from "@/lib/badges";

// La série et ses épisodes viennent de l'admin ; la page est mise en cache puis rafraîchie après chaque publication
export const revalidate = 300;

// Pages créées à la première visite puis gardées en cache (ISR)
export async function generateStaticParams() {
  return [];
}

export default async function SeriesDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;
  const data = await getSeriesPage(resolvedParams.id);

  if (!data) return notFound();
  const { series } = data;

  // Épisodes publiés, du plus récent au plus ancien
  const episodes: SeriesEpisodeRow[] = data.episodes.map((ep) => ({
    number: ep.number,
    title: ep.title,
    href: `/read/${series.id}/ep-${ep.number}`,
    thumbnail: ep.thumbnailUrl ?? series.image,
    date: shortDate(ep.publishedAt),
    isUp: isRecent(ep.publishedAt),
    likes: ep.likesCount ?? 0,
    members: ep.access === "MEMBRES",
  }));
  const firstEpisode = episodes.length ? episodes[episodes.length - 1] : null;

  return (
    <main className="min-h-screen bg-white pb-32">

      {/* --- HEADER : PREND EXACTEMENT 2/3 DE L'ÉCRAN --- */}
      <div className="relative h-[60vh] md:h-[66vh] w-full flex items-end justify-center md:justify-start bg-black overflow-hidden">

        {/* Image Background */}
        <Image
          src={series.image}
          alt={series.title}
          fill
          priority
          className="object-cover object-top opacity-90"
          sizes="100vw"
        />

        {/* Gradient lisibilité : Ne couvre que la partie basse pour le texte */}
        <div className="absolute inset-x-0 bottom-0 h-3/4 md:h-2/3 bg-gradient-to-t from-slate-950 via-slate-950/80 to-transparent" />

        {/* Bouton retour */}
        <Link
          href="/"
          className="absolute top-6 left-6 z-20 p-2.5 bg-black/40 rounded-full text-white hover:bg-black/60 backdrop-blur-md transition-colors"
        >
          <ArrowLeft className="w-6 h-6" />
        </Link>

        {/* Contenu bannière : Ancré au bas de l'image (pb-8 / pb-12) */}
        <div className="relative z-10 container mx-auto px-6 pb-8 md:pb-12 flex flex-col md:flex-row items-center md:items-end gap-6 md:gap-10">

          {/* Cover Webtoon */}
          <div className="relative w-40 md:w-56 aspect-[2/3] shadow-2xl shadow-black/80 overflow-hidden border border-white/20 flex-shrink-0 bg-slate-800 rounded-sm">
            <Image
              src={series.image}
              alt={series.title}
              fill
              className="object-cover"
              sizes="(max-width:768px) 160px, 224px"
            />

            {series.tag && (
              <span className={`absolute top-2 left-2 px-2 py-1 rounded-[3px] text-[10px] md:text-xs font-extrabold tracking-wide z-10 ${BADGES[series.tag].className}`}>
                {BADGES[series.tag].label}
              </span>
            )}
          </div>

          {/* Infos série */}
          <div className="flex flex-col text-center md:text-left text-white mb-1 md:mb-4 w-full">

            <h1 className="text-3xl md:text-5xl lg:text-6xl font-bold mb-2 md:mb-4 leading-tight drop-shadow-2xl">
              {series.title}
            </h1>

            <p className="text-slate-200 font-medium text-base md:text-xl mb-3 drop-shadow-md">
              Une œuvre de{" "}
              <span className="text-white font-bold">{series.author}</span>
            </p>

            {/* Genre + total des « J'aime » (style Webtoon) */}
            <p className="flex items-center justify-center md:justify-start gap-3 text-sm md:text-base mb-6">
              {series.genres[0] && <span className="text-slate-300">{series.genres[0]}</span>}
              <span className="inline-flex items-center gap-1.5 font-semibold text-webtoon-green">
                <Heart className="w-4 h-4 fill-current" strokeWidth={0} />
                <SeriesLikesTotal seriesId={series.id} initial={series.likes} />
              </span>
            </p>

            {series.synopsis && (
              <p className="text-slate-300 text-sm md:text-base max-w-2xl mb-6 leading-relaxed line-clamp-3 drop-shadow-md mx-auto md:mx-0">
                {series.synopsis}
              </p>
            )}

            <div className="flex flex-col sm:flex-row gap-3 justify-center md:justify-start">
              {firstEpisode ? (
                <Link
                  href={firstEpisode.href}
                  className="flex items-center justify-center gap-3 bg-emerald-500 hover:bg-emerald-600 px-10 py-3.5 rounded-sm transition-colors w-full sm:w-auto text-base md:text-lg font-bold shadow-lg shadow-emerald-600/30"
                >
                  <Play className="w-5 h-5 fill-white" />
                  Lire le 1er épisode
                </Link>
              ) : (
                <span className="flex items-center justify-center gap-3 bg-white/10 border border-white/20 px-10 py-3.5 rounded-sm w-full sm:w-auto text-base font-bold text-white/80">
                  Premiers épisodes bientôt disponibles
                </span>
              )}
              {/* Ajoute la série à « Ma bibliothèque › Abonnements » */}
              <SubscribeButton seriesId={series.id} />
            </div>

          </div>
        </div>
      </div>

      {/* --- LISTE DES ÉPISODES (style Webtoon) --- */}
      <div className="max-w-5xl mx-auto px-4 md:px-6 mt-8 md:mt-12">
        <SeriesEpisodes seriesId={series.id} episodes={episodes} />
      </div>
    </main>
  );
}