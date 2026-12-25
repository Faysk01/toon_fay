"use client";

import { formatLikes } from "@/lib/format";
import { useSeriesLikes } from "@/lib/series-likes";

/** Total des « J'aime » de la série, relu au serveur (la page elle-même est en cache) */
export default function SeriesLikesTotal({ seriesId, initial }: { seriesId: string; initial: number }) {
  const live = useSeriesLikes(seriesId);
  return <>{formatLikes(live?.total ?? initial)}</>;
}
