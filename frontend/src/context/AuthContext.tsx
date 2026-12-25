"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch, errorMessage, isNoBackend } from "@/lib/client-api";

// ==============================================================================
// COMPTES DES LECTEURS
// Les comptes sont enregistrés dans le backend Talen (base de données) : mot de passe
// chiffré, session dans un cookie sécurisé. Les épisodes « Membres » et l'historique
// des commandes en dépendent.
// SÉCURITÉ : la connexion passe TOUJOURS par le backend, qui vérifie le mot de passe.
// Il n'y a plus de « mode local » : si le backend est injoignable, la connexion est
// refusée avec un message d'erreur (jamais de connexion sans mot de passe).
// ==============================================================================

export interface ToonUser {
  name: string;
  email: string;
  phone?: string | null;
  createdAt: string;
}

export type OrderStatusLabel =
  | "payée"
  | "en attente de virement"
  | "à payer à la livraison"
  | "en préparation"
  | "expédiée"
  | "livrée"
  | "annulée";

export interface ToonOrder {
  id: string; // Référence : CMD-2612-7K3Q
  date: string;
  items: { id: string; name: string; quantity: number; price: number }[];
  subtotal: number;
  delivery: number;
  total: number;
  paymentMethod: "mobile_money" | "virement" | "livraison";
  paymentDetail: string;
  status: OrderStatusLabel;
  customer: {
    name: string;
    phone: string;
    city: string;
    address: string; // Quartier + rue (texte lisible)
    email?: string;
    label?: string; // Domicile, Bureau...
    landmark?: string; // Repères pour le livreur
    latitude?: number; // Position GPS du lieu de livraison
    longitude?: number;
  };
}

type Result = { ok: boolean; error?: string };

interface AuthContextValue {
  user: ToonUser | null;
  ready: boolean;
  isAuthOpen: boolean;
  authMode: "signup" | "signin";
  openAuth: (mode?: "signup" | "signin") => void;
  closeAuth: () => void;
  signUp: (data: { name: string; email: string; phone?: string; password: string }) => Promise<Result>;
  signIn: (email: string, password: string) => Promise<Result>;
  signOut: () => Promise<void>;
  /** Met à jour le lecteur affiché (après modification du profil) ou le retire (compte supprimé) */
  setCurrentUser: (u: ToonUser | null) => void;
  /** Commandes du lecteur connecté */
  fetchOrders: () => Promise<ToonOrder[]>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// ---------------------------------------------------------------- Nettoyage de l'ancien mode local
// Anciennes versions : faux comptes et sessions gardés dans le navigateur, sans mot de passe.
// On les efface au chargement pour qu'aucune « session » locale ne subsiste.
const LEGACY_KEYS = ["toon_user_v1", "toon_accounts_v1", "toon_orders_v1"];
function purgeLegacyLocalAccounts() {
  try {
    LEGACY_KEYS.forEach((k) => localStorage.removeItem(k));
  } catch {
    /* stockage indisponible */
  }
}

/** Message quand le service des comptes ne répond pas */
const UNAVAILABLE = "Le service des comptes est momentanément indisponible. Réessayez dans un instant.";

// ---------------------------------------------------------------- Conversion des commandes du backend
export const STATUS_LABEL: Record<string, OrderStatusLabel> = {
  PAYEE: "payée",
  ATTENTE_VIREMENT: "en attente de virement",
  A_PAYER_LIVRAISON: "à payer à la livraison",
  EN_PREPARATION: "en préparation",
  EXPEDIEE: "expédiée",
  LIVREE: "livrée",
  ANNULEE: "annulée",
};
const METHOD: Record<string, ToonOrder["paymentMethod"]> = { MOBILE_MONEY: "mobile_money", VIREMENT: "virement", LIVRAISON: "livraison" };

export type ApiOrder = {
  reference: string;
  createdAt: string;
  items: { slug: string; name: string; price: number; quantity: number }[];
  subtotal: number;
  delivery: number;
  total: number;
  paymentMethod: string;
  paymentDetail: string;
  status: string;
  customerName?: string;
  city?: string;
  district?: string | null;
  street?: string | null;
};

export function fromApiOrder(o: ApiOrder, customer?: ToonOrder["customer"]): ToonOrder {
  return {
    id: o.reference,
    date: o.createdAt,
    items: o.items.map((i) => ({ id: i.slug, name: i.name, quantity: i.quantity, price: i.price })),
    subtotal: o.subtotal,
    delivery: o.delivery,
    total: o.total,
    paymentMethod: METHOD[o.paymentMethod] ?? "mobile_money",
    paymentDetail: o.paymentDetail,
    status: STATUS_LABEL[o.status] ?? "payée",
    customer: customer ?? {
      name: o.customerName ?? "",
      phone: "",
      city: o.city ?? "",
      address: [o.street, o.district].filter(Boolean).join(", ") || "Position GPS",
    },
  };
}

// ---------------------------------------------------------------- Fournisseur
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ToonUser | null>(null);
  const [ready, setReady] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"signup" | "signin">("signup");

  // Session au chargement du site
  useEffect(() => {
    let cancelled = false;
    purgeLegacyLocalAccounts();
    // La session vient uniquement du cookie sécurisé vérifié par le backend
    apiFetch<ToonUser | null>("/users/me")
      .then((u) => !cancelled && setUser(u))
      .catch(() => !cancelled && setUser(null))
      .finally(() => !cancelled && setReady(true));
    return () => {
      cancelled = true;
    };
  }, []);

  const openAuth = useCallback((mode: "signup" | "signin" = "signup") => {
    setAuthMode(mode);
    setIsAuthOpen(true);
  }, []);

  const signUp: AuthContextValue["signUp"] = async (data) => {
    try {
      setUser(await apiFetch<ToonUser>("/users/register", { method: "POST", body: data }));
      return { ok: true };
    } catch (e) {
      return { ok: false, error: isNoBackend(e) ? UNAVAILABLE : errorMessage(e) };
    }
  };

  // Connexion : le backend vérifie l'email ET le mot de passe. Aucune autre voie.
  const signIn: AuthContextValue["signIn"] = async (email, password) => {
    try {
      setUser(await apiFetch<ToonUser>("/users/login", { method: "POST", body: { email, password } }));
      return { ok: true };
    } catch (e) {
      return { ok: false, error: isNoBackend(e) ? UNAVAILABLE : errorMessage(e) };
    }
  };

  const signOut = async () => {
    await apiFetch("/users/logout", { method: "POST" }).catch(() => undefined);
    setUser(null);
  };

  const fetchOrders = useCallback(async (): Promise<ToonOrder[]> => {
    const orders = await apiFetch<ApiOrder[]>("/users/me/orders");
    return orders.map((o) => fromApiOrder(o));
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, ready, isAuthOpen, authMode, openAuth, closeAuth: () => setIsAuthOpen(false), signUp, signIn, signOut, fetchOrders, setCurrentUser: setUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth doit être utilisé dans <AuthProvider>");
  return ctx;
}
