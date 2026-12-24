"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { BookOpen, Clock, Heart, Library, Plus, Trash2 } from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { apiFetch, isNoBackend } from "@/lib/client-api";
import { formatLikes, updateDate } from "@/lib/format";
import { clearLocalHistory, readLocalHistory, readLocalSubscriptions } from "@/lib/library";

// =======================================================================
// MA BIBLIOTHÈQUE — Récents · Abonnements · J'aime (style Webtoon)
// =======================================================================

type Tab = "recents" | "abonnements" | "jaime";

interface LibSeries {
  slug: string;
  title: string;
  coverUrl: string;
  genres: string[];
  author?: string;
  latestEpisode: number | null;
  lastEpisodeAt: string | null;
}
interface Recent extends LibSeries {
  episodeNumber: number;
  readAt: string;
}
interface Liked {
  number: number;
  title: string;
  likesCount: number;
  seriesSlug: string;
  seriesTitle: string;
  thumbnailUrl: string;
  likedAt: string;
}
interface Library {
  recent: Recent[];
  subscriptions: LibSeries[];
  likes: Liked[];
}

const TABS: { key: Tab; label: string; icon: typeof Clock }[] = [
  { key: "recents", label: "Récents", icon: Clock },
  { key: "abonnements", label: "Abonnements", icon: Library },
  { key: "jaime", label: "J’aime", icon: Heart },
];

/** Historique de l'appareil, présenté comme celui du compte */
function localRecents(): Recent[] {
  return readLocalHistory().map((h) => ({
    slug: h.series,
    title: h.title,
    coverUrl: h.image,
    genres: [],
    latestEpisode: null,
    lastEpisodeAt: null,
    episodeNumber: h.number,
    readAt: h.readAt,
  }));
}

export default function LibraryContent() {
  const { user, ready, openAuth } = useAuth();
  const [tab, setTab] = useState<Tab>("recents");
  const [lib, setLib] = useState<Library | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    // Sans compte : l'historique de cet appareil
    if (!user) {
      Promise.resolve().then(() => {
        if (cancelled) return;
        setLib({ recent: localRecents(), subscriptions: [], likes: [] });
        setLoading(false);
      });
      return () => {
        cancelled = true;
      };
    }
    (async () => {
      try {
        // Ce qui a été lu sans compte sur cet appareil rejoint le compte
        const local = readLocalHistory();
        if (local.length) await apiFetch("/users/me/history/import", { method: "POST", body: { items: local.map((h) => ({ series: h.series, number: h.number, readAt: h.readAt })) } }).catch(() => undefined);
        const data = await apiFetch<Library>("/users/me/library");
        if (!cancelled) setLib(data);
      } catch (e) {
        if (cancelled) return;
        if (isNoBackend(e)) {
          // Site sans backend : historique et abonnements de l'appareil
          const recents = localRecents();
          const subs = readLocalSubscriptions().map((slug) => recents.find((r) => r.slug === slug) ?? { slug, title: slug, coverUrl: "/favicon-talen.ico", genres: [], latestEpisode: null, lastEpisodeAt: null });
          setLib({ recent: recents, subscriptions: subs, likes: [] });
        } else setError("Impossible de charger votre bibliothèque. Réessayez dans un instant.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [ready, user]);

  const counts: Record<Tab, number> = { recents: lib?.recent.length ?? 0, abonnements: lib?.subscriptions.length ?? 0, jaime: lib?.likes.length ?? 0 };

  const clearHistory = async () => {
    clearLocalHistory();
    if (user) await apiFetch("/users/me/history", { method: "DELETE" }).catch(() => undefined);
    setLib((l) => (l ? { ...l, recent: [] } : l));
  };

  return (
    <main className="min-h-screen bg-white pb-24">
      <div className="max-w-4xl mx-auto px-4 md:px-6 pt-7 md:pt-10">
        <h1 className="text-[26px] md:text-[34px] font-semibold text-black leading-tight">Ma bibliothèque</h1>
        <p className="mt-1.5 text-[14px] md:text-[15px] text-slate-500">
          {user ? `Bonjour ${user.name.split(" ")[0]} : vos lectures, vos abonnements et vos coups de cœur.` : "Vos lectures sur cet appareil. Connectez-vous pour les retrouver partout."}
        </p>

        {/* --- ONGLETS --- */}
        <div className="mt-6 flex border-b border-slate-200" role="tablist">
          {TABS.map(({ key, label }) => (
            <button
              key={key}
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={`flex-1 sm:flex-none sm:px-6 h-12 text-[15px] md:text-base border-b-2 -mb-px transition-colors ${
                tab === key ? "border-black text-black font-semibold" : "border-transparent text-slate-500 hover:text-black"
              }`}
            >
              {label}
              {lib && counts[key] > 0 && <span className="ml-1 text-[13px] text-slate-400">{counts[key]}</span>}
            </button>
          ))}
        </div>

        <div className="mt-2">
          {loading || !lib ? (
            <ul aria-busy="true">
              {[0, 1, 2].map((i) => (
                <li key={i} className="flex items-center gap-4 py-3 border-b border-slate-100">
                  <div className="w-[72px] h-[72px] bg-slate-100 animate-pulse" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-1/2 bg-slate-100 animate-pulse rounded" />
                    <div className="h-3 w-1/3 bg-slate-100 animate-pulse rounded" />
                  </div>
                </li>
              ))}
            </ul>
          ) : error ? (
            <p className="py-12 text-center text-red-500 text-sm font-semibold">{error}</p>
          ) : tab === "recents" ? (
            lib.recent.length === 0 ? (
              <Empty icon={Clock} text="Vous n’avez encore rien lu. Les séries que vous lisez apparaîtront ici." cta={{ href: "/categories", label: "Trouver une série" }} />
            ) : (
              <>
                <ul>
                  {lib.recent.map((r) => {
                    const hasNext = r.latestEpisode !== null && r.latestEpisode > r.episodeNumber;
                    return (
                      <Row
                        key={r.slug}
                        href={`/read/${r.slug}/ep-${hasNext ? r.episodeNumber + 1 : r.episodeNumber}`}
                        image={r.coverUrl}
                        title={r.title}
                        line={`Lu : épisode ${r.episodeNumber}${r.latestEpisode ? ` sur ${r.latestEpisode}` : ""}`}
                        badge={hasNext ? "Épisode suivant dispo" : undefined}
                        side={updateDate(r.readAt)}
                        action={hasNext ? "Continuer" : "Relire"}
                      />
                    );
                  })}
                </ul>
                <button onClick={() => void clearHistory()} className="mt-6 mx-auto flex items-center gap-1.5 text-[13px] text-slate-500 hover:text-red-600">
                  <Trash2 className="w-3.5 h-3.5" /> Effacer l’historique
                </button>
              </>
            )
          ) : !user ? (
            <Empty
              icon={tab === "abonnements" ? Library : Heart}
              text={tab === "abonnements" ? "Connectez-vous pour vous abonner à vos séries et être prévenu des nouveaux épisodes." : "Connectez-vous pour retrouver les épisodes que vous avez aimés."}
              onClick={() => openAuth("signin")}
              ctaLabel="Se connecter"
            />
          ) : tab === "abonnements" ? (
            lib.subscriptions.length === 0 ? (
              <Empty icon={Plus} text="Aucun abonnement. Touchez « S’abonner » sur la page d’une série pour la retrouver ici." cta={{ href: "/categories", label: "Parcourir les séries" }} />
            ) : (
              <ul>
                {lib.subscriptions.map((s) => (
                  <Row
                    key={s.slug}
                    href={`/series/${s.slug}`}
                    image={s.coverUrl}
                    title={s.title}
                    line={[s.genres[0], s.latestEpisode ? `${s.latestEpisode} épisode${s.latestEpisode > 1 ? "s" : ""}` : "Bientôt"].filter(Boolean).join(" · ")}
                    side={s.lastEpisodeAt ? updateDate(s.lastEpisodeAt) : ""}
                    action="Voir"
                  />
                ))}
              </ul>
            )
          ) : lib.likes.length === 0 ? (
            <Empty icon={Heart} text="Aucun « J’aime » pour l’instant. Touchez le cœur à la fin d’un épisode." cta={{ href: "/episodes", label: "Derniers épisodes" }} />
          ) : (
            <ul>
              {lib.likes.map((l) => (
                <Row
                  key={`${l.seriesSlug}-${l.number}`}
                  href={`/read/${l.seriesSlug}/ep-${l.number}`}
                  image={l.thumbnailUrl}
                  title={l.seriesTitle}
                  line={l.title}
                  side={`♥ ${formatLikes(l.likesCount)}`}
                  action="Lire"
                />
              ))}
            </ul>
          )}
        </div>
      </div>
    </main>
  );
}

function Row({ href, image, title, line, side, action, badge }: { href: string; image: string; title: string; line: string; side?: string; action: string; badge?: string }) {
  return (
    <li className="border-b border-slate-100">
      <Link href={href} className="group flex items-center gap-4 py-3 hover:bg-slate-50 transition-colors">
        <div className="relative w-[72px] h-[72px] shrink-0 overflow-hidden bg-slate-100">
          <Image src={image} alt="" fill className="object-cover object-top" sizes="72px" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[15px] md:text-[17px] font-semibold text-black truncate">{title}</p>
          <p className="mt-0.5 text-[14px] text-slate-600 truncate">{line}</p>
          {badge && <p className="mt-0.5 text-[12px] font-medium text-webtoon-green-dark">{badge}</p>}
        </div>
        <div className="flex flex-col items-end gap-1.5 shrink-0">
          {side && <span className="text-[12px] md:text-[13px] text-slate-500">{side}</span>}
          <span className="inline-flex items-center gap-1 h-8 px-3 rounded-full bg-[#f2f2f2] text-[13px] font-semibold text-black group-hover:bg-black group-hover:text-white transition-colors">
            <BookOpen className="w-3.5 h-3.5" /> {action}
          </span>
        </div>
      </Link>
    </li>
  );
}

function Empty({ icon: Icon, text, cta, onClick, ctaLabel }: { icon: typeof Clock; text: string; cta?: { href: string; label: string }; onClick?: () => void; ctaLabel?: string }) {
  return (
    <div className="flex flex-col items-center text-center py-14 px-6">
      <div className="w-14 h-14 rounded-full bg-[#f2f2f2] flex items-center justify-center mb-4">
        <Icon className="w-6 h-6 text-slate-500" />
      </div>
      <p className="text-[15px] text-slate-600 max-w-sm">{text}</p>
      {cta && (
        <Link href={cta.href} className="mt-5 inline-flex items-center h-11 px-6 rounded-full bg-black text-white text-[15px] font-semibold">
          {cta.label}
        </Link>
      )}
      {onClick && (
        <button onClick={onClick} className="mt-5 inline-flex items-center h-11 px-6 rounded-full bg-black text-white text-[15px] font-semibold">
          {ctaLabel}
        </button>
      )}
    </div>
  );
}
