import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";

import EpisodeList, { type UpdateRow } from "@/components/EpisodeList";
import { getUpdates } from "@/lib/catalog";
import { isRecent, updateDate } from "@/lib/format";

// =======================================================================
// TOUTES LES MISES À JOUR : chaque épisode publié, du plus récent au plus ancien
// (24 par page : /episodes, /episodes?page=2, ...)
// =======================================================================

export const metadata: Metadata = { title: "Toutes les mises à jour" };

// La page lit ?page= : elle est rendue à chaque visite (les données restent en cache 5 min)
export const dynamic = "force-dynamic";

export default async function UpdatesPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { page: raw } = await searchParams;
  const requested = Math.max(1, Math.floor(Number(raw) || 1));
  const data = await getUpdates(requested);
  const pageHref = (p: number) => (p <= 1 ? "/episodes" : `/episodes?page=${p}`);
  // Page trop loin (ex. ?page=99) : retour à la dernière page
  if (data.items.length === 0 && requested > data.pages) redirect(pageHref(data.pages));

  const rows: UpdateRow[] = data.items.map((e) => ({
    key: `${e.seriesId}-ep-${e.number}`,
    href: `/read/${e.seriesId}/ep-${e.number}`,
    seriesTitle: e.seriesTitle,
    genre: e.genre,
    number: e.number,
    title: e.title,
    thumbnail: e.thumbnail,
    date: updateDate(e.publishedAt),
    isUp: isRecent(e.publishedAt),
    likes: e.likes,
    members: e.members,
  }));

  return (
    <main className="min-h-screen bg-white pb-24">
      <div className="max-w-4xl mx-auto px-4 md:px-6 pt-10 md:pt-14">
        <h1 className="text-[26px] md:text-[34px] font-semibold text-black leading-tight">Toutes les mises à jour</h1>
        <p className="mt-2 text-[15px] text-slate-500">
          {data.total} épisode{data.total > 1 ? "s" : ""} publié{data.total > 1 ? "s" : ""}, du plus récent au plus ancien.
        </p>

        <div className="mt-8">
          {rows.length > 0 ? (
            <EpisodeList episodes={rows} />
          ) : (
            <p className="py-16 text-center text-slate-500">Aucun épisode publié pour le moment. Revenez bientôt !</p>
          )}
        </div>

        {/* --- PAGES --- */}
        {data.pages > 1 && (
          <nav className="mt-10 flex items-center justify-center gap-3" aria-label="Pages">
            {data.page > 1 ? (
              <Link href={pageHref(data.page - 1)} className="inline-flex items-center gap-1.5 h-11 px-5 rounded-full bg-[#f2f2f2] text-[15px] font-semibold text-black hover:bg-[#e6e6e6]">
                <ChevronLeft className="w-4 h-4" /> Plus récents
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5 h-11 px-5 rounded-full bg-[#f7f7f7] text-[15px] font-semibold text-slate-300">
                <ChevronLeft className="w-4 h-4" /> Plus récents
              </span>
            )}
            <span className="text-[15px] text-slate-500">
              Page {data.page} sur {data.pages}
            </span>
            {data.page < data.pages ? (
              <Link href={pageHref(data.page + 1)} className="inline-flex items-center gap-1.5 h-11 px-5 rounded-full bg-[#f2f2f2] text-[15px] font-semibold text-black hover:bg-[#e6e6e6]">
                Plus anciens <ChevronRight className="w-4 h-4" />
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5 h-11 px-5 rounded-full bg-[#f7f7f7] text-[15px] font-semibold text-slate-300">
                Plus anciens <ChevronRight className="w-4 h-4" />
              </span>
            )}
          </nav>
        )}
      </div>
    </main>
  );
}
