"use client";

import { apiFetch } from "@/lib/client-api";

// ==============================================================================
// MA BIBLIOTHÈQUE côté navigateur
// - Historique de lecture : toujours gardé sur cet appareil (même sans compte),
//   et envoyé au compte quand le lecteur est connecté
// - Abonnements sans backend (site seul) : gardés sur cet appareil
// ==============================================================================

export interface LocalHistoryItem {
  series: string;
  title: string;
  image: string;
  number: number;
  readAt: string;
}

const HISTORY_KEY = "talen_history_v1";
const SUBS_KEY = "talen_subscriptions_v1";

function read<T>(key: string): T[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* stockage indisponible */
  }
}

export const readLocalHistory = () => read<LocalHistoryItem>(HISTORY_KEY);

/** Note l'épisode en cours de lecture (sur l'appareil, et sur le compte si connecté) */
export function recordReading(item: Omit<LocalHistoryItem, "readAt">, loggedIn: boolean) {
  const history = readLocalHistory().filter((h) => h.series !== item.series);
  write(HISTORY_KEY, [{ ...item, readAt: new Date().toISOString() }, ...history].slice(0, 60));
  if (loggedIn) {
    apiFetch("/users/me/history", { method: "PUT", body: { series: item.series, number: item.number } }).catch(() => undefined);
  }
}

export function clearLocalHistory() {
  write(HISTORY_KEY, []);
}

/** Abonnements gardés sur l'appareil (seulement quand le site tourne sans backend) */
export const readLocalSubscriptions = () => read<string>(SUBS_KEY);
export function setLocalSubscription(series: string, on: boolean) {
  const subs = readLocalSubscriptions().filter((s) => s !== series);
  write(SUBS_KEY, on ? [series, ...subs] : subs);
}
