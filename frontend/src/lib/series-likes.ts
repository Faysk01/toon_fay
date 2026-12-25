"use client";

// ==============================================================================
// « J'AIME » À JOUR D'UNE SÉRIE
// La page de la série est mise en cache (ISR) : ses compteurs peuvent dater de
// plusieurs minutes. Ce petit module va chercher les vrais chiffres au serveur
// (total, par épisode, épisodes déjà aimés par le lecteur) et les partage entre
// l'en-tête et la liste des épisodes avec une seule requête.
// ==============================================================================

import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/client-api";

export interface SeriesLikes {
  total: number;
  counts: Record<string, number>;
  liked: number[];
}

const inflight = new Map<string, Promise<SeriesLikes>>();
const EVENT = "talen:likes-changed";

function load(slug: string, userKey: string) {
  const key = `${slug}|${userKey}`;
  let p = inflight.get(key);
  if (!p) {
    p = apiFetch<SeriesLikes>(`/public/series/${encodeURIComponent(slug)}/likes`);
    inflight.set(key, p);
    // Requête partagée seulement le temps du chargement de la page
    p.finally(() => setTimeout(() => inflight.delete(key), 1500)).catch(() => undefined);
  }
  return p;
}

/** À appeler après un « J'aime » : la page de la série se remet à jour si elle est ouverte */
export function notifyLikesChanged(slug: string) {
  inflight.forEach((_, key) => key.startsWith(`${slug}|`) && inflight.delete(key));
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(EVENT, { detail: slug }));
}

export function useSeriesLikes(slug: string) {
  const { user, ready } = useAuth();
  const [data, setData] = useState<SeriesLikes | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const onChange = (e: Event) => (e as CustomEvent).detail === slug && setTick((t) => t + 1);
    const onShow = () => document.visibilityState === "visible" && setTick((t) => t + 1);
    window.addEventListener(EVENT, onChange);
    // Retour sur l'onglet ou retour arrière depuis le lecteur : chiffres rafraîchis
    window.addEventListener("pageshow", onShow);
    document.addEventListener("visibilitychange", onShow);
    return () => {
      window.removeEventListener(EVENT, onChange);
      window.removeEventListener("pageshow", onShow);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, [slug]);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    load(slug, user?.email ?? "anon")
      .then((d) => !cancelled && setData(d))
      .catch(() => undefined); // serveur injoignable : on garde les chiffres de la page
    return () => {
      cancelled = true;
    };
  }, [slug, ready, user?.email, tick]);

  return data;
}
