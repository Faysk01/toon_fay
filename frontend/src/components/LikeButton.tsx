"use client";

import React, { useEffect, useState } from "react";
import { Heart } from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { apiFetch, ApiError, errorMessage, isNoBackend } from "@/lib/client-api";
import { formatLikes } from "@/lib/format";

// =======================================================================
// BOUTON « J'AIME » D'UN ÉPISODE (comme Webtoon : un cœur + le compteur)
// - Il faut un compte lecteur pour aimer (sinon la fenêtre de connexion s'ouvre)
// - Un lecteur compte une seule fois par épisode ; un 2e clic retire le « J'aime »
// - Sans backend (site seul), les « J'aime » restent sur cet appareil
// =======================================================================

const LOCAL_KEY = "toon_likes_v1";

function readLocal(): string[] {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) ?? "[]") as string[];
  } catch {
    return [];
  }
}

function writeLocal(keys: string[]) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(keys));
  } catch {
    /* stockage indisponible : tant pis */
  }
}

type LikeState = { liked: boolean; likesCount: number };

export default function LikeButton({ seriesId, number, initialCount }: { seriesId: string; number: number; initialCount: number }) {
  const { user, ready, openAuth } = useAuth();
  const [state, setState] = useState<LikeState>({ liked: false, likesCount: initialCount });
  const [local, setLocal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pop, setPop] = useState(false);

  const path = `/public/series/${encodeURIComponent(seriesId)}/episodes/${number}/like`;
  const localId = `${seriesId}/${number}`;

  // Compteur à jour + « déjà aimé ? » (la page elle-même est en cache)
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    apiFetch<LikeState>(path)
      .then((r) => {
        if (!cancelled) setState(r);
      })
      .catch((e) => {
        if (cancelled || !isNoBackend(e)) return;
        setLocal(true);
        const liked = readLocal().includes(localId);
        setState({ liked, likesCount: initialCount + (liked ? 1 : 0) });
      });
    return () => {
      cancelled = true;
    };
  }, [path, ready, user, localId, initialCount]);

  const toggle = async () => {
    if (busy) return;
    setError(null);
    if (!user) return openAuth("signin");

    const next = !state.liked;
    const before = state;
    setState({ liked: next, likesCount: Math.max(0, state.likesCount + (next ? 1 : -1)) });
    if (next) {
      setPop(true);
      setTimeout(() => setPop(false), 350);
    }

    if (local) {
      const keys = readLocal().filter((k) => k !== localId);
      writeLocal(next ? [...keys, localId] : keys);
      return;
    }

    setBusy(true);
    try {
      setState(await apiFetch<LikeState>(path, { method: next ? "PUT" : "DELETE" }));
    } catch (e) {
      setState(before);
      if (e instanceof ApiError && e.status === 401) openAuth("signin");
      else setError(errorMessage(e, "Impossible d'enregistrer votre « J'aime ». Réessayez."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col items-center">
      <button
        onClick={() => void toggle()}
        aria-pressed={state.liked}
        aria-label={state.liked ? "Retirer mon « J'aime »" : "J'aime cet épisode"}
        className={`group flex flex-col items-center justify-center w-24 h-24 rounded-full border-2 transition-colors ${
          state.liked ? "border-webtoon-green bg-webtoon-green/10" : "border-slate-200 bg-white hover:border-webtoon-green"
        }`}
      >
        <Heart
          className={`w-8 h-8 transition-transform duration-300 ${pop ? "scale-125" : "scale-100"} ${
            state.liked ? "text-webtoon-green fill-current" : "text-slate-400 group-hover:text-webtoon-green-dark"
          }`}
          strokeWidth={state.liked ? 0 : 2}
        />
        <span className={`mt-1 text-sm font-semibold ${state.liked ? "text-webtoon-green-dark" : "text-slate-600"}`}>
          {formatLikes(state.likesCount)}
        </span>
      </button>
      <p className="mt-3 text-xs text-slate-400">
        {!user && ready ? "Connectez-vous pour aimer cet épisode" : state.liked ? "Vous aimez cet épisode" : "Vous avez aimé ? Dites-le !"}
      </p>
      {error && <p className="mt-2 text-xs font-semibold text-red-500">{error}</p>}
    </div>
  );
}
