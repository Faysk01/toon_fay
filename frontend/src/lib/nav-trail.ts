"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// ==============================================================================
// PARCOURS DE NAVIGATION (dans cet onglet)
// On garde la liste des pages visitées pour que les boutons « Retour » se comportent
// comme le bouton retour du navigateur, et sachent où ils mènent.
// ==============================================================================

const KEY = "talen_nav_trail";
const MAX = 40;

export function readTrail(): string[] {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function writeTrail(trail: string[]) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(trail.slice(-MAX)));
  } catch {
    /* stockage indisponible : les boutons utiliseront leur page par défaut */
  }
}

/** La page visitée juste avant celle-ci (null si on est arrivé directement ici) */
export function previousPath(): string | null {
  const trail = readTrail();
  return trail.length >= 2 ? trail[trail.length - 2] : null;
}

/** Enregistre chaque changement de page (monté une fois pour tout le site) */
export function NavTrailTracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pathname) return;
    const trail = readTrail();
    const last = trail[trail.length - 1];
    if (last === pathname) return; // rechargement de la même page
    if (trail[trail.length - 2] === pathname) trail.pop(); // retour en arrière
    else trail.push(pathname);
    writeTrail(trail);
  }, [pathname]);
  return null;
}
