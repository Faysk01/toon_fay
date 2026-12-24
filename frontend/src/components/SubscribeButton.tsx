"use client";

import React, { useEffect, useState } from "react";
import { Check, Plus } from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { apiFetch, ApiError, isNoBackend } from "@/lib/client-api";
import { readLocalSubscriptions, setLocalSubscription } from "@/lib/library";

// =======================================================================
// BOUTON « S'ABONNER » D'UNE SÉRIE
// La série rejoint « Ma bibliothèque › Abonnements ». Compte lecteur requis.
// =======================================================================

export default function SubscribeButton({ seriesId }: { seriesId: string }) {
  const { user, ready, openAuth } = useAuth();
  const [subscribed, setSubscribed] = useState(false);
  const [local, setLocal] = useState(false);
  const [busy, setBusy] = useState(false);

  const path = `/users/me/subscriptions/${encodeURIComponent(seriesId)}`;

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    apiFetch<{ subscribed: boolean }>(path)
      .then((r) => !cancelled && setSubscribed(r.subscribed))
      .catch((e) => {
        if (cancelled || !isNoBackend(e)) return;
        setLocal(true);
        setSubscribed(!!user && readLocalSubscriptions().includes(seriesId));
      });
    return () => {
      cancelled = true;
    };
  }, [path, ready, user, seriesId]);

  const toggle = async () => {
    if (!user) return openAuth("signup");
    const next = !subscribed;
    setSubscribed(next);
    if (local) return setLocalSubscription(seriesId, next);
    setBusy(true);
    try {
      await apiFetch(path, { method: next ? "PUT" : "DELETE" });
    } catch (e) {
      setSubscribed(!next);
      if (e instanceof ApiError && e.status === 401) openAuth("signin");
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      onClick={() => void toggle()}
      disabled={busy}
      aria-pressed={subscribed}
      className={`flex items-center justify-center gap-2 px-6 py-3.5 rounded-sm w-full sm:w-auto text-base md:text-lg font-bold transition-colors border ${
        subscribed ? "bg-white text-slate-900 border-white" : "bg-white/10 text-white border-white/40 hover:bg-white/20"
      }`}
    >
      {subscribed ? <Check className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
      {subscribed ? "Abonné" : "S'abonner"}
    </button>
  );
}
