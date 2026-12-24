import type { Metadata } from "next";
import EpisodeReader from "@/components/EpisodeReader";
import { getEpisodePage } from "@/lib/catalog";

// Les épisodes publiés depuis l'admin sont mis en cache, puis rafraîchis à chaque modification
export const revalidate = 300;

// Pages créées à la première visite puis gardées en cache (ISR)
export async function generateStaticParams() {
  return [];
}

/** « ep-3 » → 3 */
const parseNumber = (episodeId: string) => {
  const n = Number(episodeId.replace(/^ep-/, ""));
  return Number.isInteger(n) && n > 0 ? n : null;
};

export async function generateMetadata({ params }: { params: Promise<{ seriesId: string; episodeId: string }> }): Promise<Metadata> {
  const { seriesId, episodeId } = await params;
  const n = parseNumber(episodeId);
  const data = n ? await getEpisodePage(seriesId, n).catch(() => null) : null;
  return data ? { title: `${data.series.title} — ${data.episode.title}` } : { title: "Épisode" };
}

export default async function ReadEpisodePage({ params }: { params: Promise<{ seriesId: string; episodeId: string }> }) {
  const { seriesId, episodeId } = await params;
  const n = parseNumber(episodeId);
  const data = n ? await getEpisodePage(seriesId, n) : null;
  // data = null → l'écran « En cours de production » s'affiche
  return <EpisodeReader key={`${seriesId}-${episodeId}`} seriesId={seriesId} data={data} />;
}
