"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch, errorMessage, isNoBackend } from "@/lib/client-api";

// ==============================================================================
// COMPTES DES LECTEURS
// Les comptes sont enregistrés dans le backend Talen (base de données) : mot de passe
// chiffré, session dans un cookie sécurisé. Les épisodes « Membres » et l'historique
// des commandes en dépendent.
// Si le site tourne sans backend (NEXT_PUBLIC_API_URL vide), on garde un mode local
// de démonstration (navigateur uniquement).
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
  /** Commandes du lecteur connecté */
  fetchOrders: () => Promise<ToonOrder[]>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// ---------------------------------------------------------------- Mode local (sans backend)
const USER_KEY = "toon_user_v1";
const ACCOUNTS_KEY = "toon_accounts_v1";
const ORDERS_KEY = "toon_orders_v1";

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function writeJSON(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

/** Commande enregistrée dans le navigateur (mode local uniquement) */
export function saveOrder(order: ToonOrder) {
  writeJSON(ORDERS_KEY, [order, ...readJSON<ToonOrder[]>(ORDERS_KEY, [])]);
}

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
  const [local, setLocal] = useState(false); // true = site sans backend
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"signup" | "signin">("signup");

  // Session au chargement du site
  useEffect(() => {
    let cancelled = false;
    apiFetch<ToonUser | null>("/users/me")
      .then((u) => !cancelled && setUser(u))
      .catch((e) => {
        if (cancelled) return;
        if (isNoBackend(e)) {
          setLocal(true);
          setUser(readJSON<ToonUser | null>(USER_KEY, null));
        }
      })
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
    if (!local) {
      try {
        setUser(await apiFetch<ToonUser>("/users/register", { method: "POST", body: data }));
        return { ok: true };
      } catch (e) {
        if (!isNoBackend(e)) return { ok: false, error: errorMessage(e) };
        setLocal(true);
      }
    }
    // Mode local (démonstration sans backend)
    const email = data.email.trim().toLowerCase();
    const accounts = readJSON<ToonUser[]>(ACCOUNTS_KEY, []);
    if (accounts.some((a) => a.email === email)) return { ok: false, error: "Un compte existe déjà avec cet email. Connectez-vous." };
    const newUser: ToonUser = { name: data.name.trim(), email, phone: data.phone?.trim() || null, createdAt: new Date().toISOString() };
    writeJSON(ACCOUNTS_KEY, [...accounts, newUser]);
    writeJSON(USER_KEY, newUser);
    setUser(newUser);
    return { ok: true };
  };

  const signIn: AuthContextValue["signIn"] = async (emailInput, password) => {
    if (!local) {
      try {
        setUser(await apiFetch<ToonUser>("/users/login", { method: "POST", body: { email: emailInput, password } }));
        return { ok: true };
      } catch (e) {
        if (!isNoBackend(e)) return { ok: false, error: errorMessage(e) };
        setLocal(true);
      }
    }
    const email = emailInput.trim().toLowerCase();
    const found = readJSON<ToonUser[]>(ACCOUNTS_KEY, []).find((a) => a.email === email);
    if (!found) return { ok: false, error: "Aucun compte trouvé avec cet email." };
    writeJSON(USER_KEY, found);
    setUser(found);
    return { ok: true };
  };

  const signOut = async () => {
    if (!local) await apiFetch("/users/logout", { method: "POST" }).catch(() => undefined);
    try {
      localStorage.removeItem(USER_KEY);
    } catch {
      /* ignore */
    }
    setUser(null);
  };

  const fetchOrders = useCallback(async (): Promise<ToonOrder[]> => {
    if (local) return readJSON<ToonOrder[]>(ORDERS_KEY, []);
    const orders = await apiFetch<ApiOrder[]>("/users/me/orders");
    return orders.map((o) => fromApiOrder(o));
  }, [local]);

  return (
    <AuthContext.Provider
      value={{ user, ready, isAuthOpen, authMode, openAuth, closeAuth: () => setIsAuthOpen(false), signUp, signIn, signOut, fetchOrders }}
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
