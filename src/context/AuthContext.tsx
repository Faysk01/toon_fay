"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

// ==============================================================================
// COMPTE UTILISATEUR (SIMULATION)
// Pour l'instant, les comptes sont gardés dans le navigateur (localStorage).
// Aucun mot de passe n'est stocké. Quand le backend sera prêt (Supabase,
// Firebase, API maison...), il suffira de remplacer signUp / signIn / signOut.
// ==============================================================================

export interface ToonUser {
  name: string;
  email: string;
  phone?: string;
  createdAt: string;
}

export interface ToonOrder {
  id: string;
  date: string;
  items: { id: string; name: string; quantity: number; price: number }[];
  subtotal: number;
  delivery: number;
  total: number;
  paymentMethod: "mobile_money" | "virement" | "livraison";
  paymentDetail: string;
  status: "payée" | "en attente de virement" | "à payer à la livraison";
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

interface AuthContextValue {
  user: ToonUser | null;
  ready: boolean;
  isAuthOpen: boolean;
  authMode: "signup" | "signin";
  openAuth: (mode?: "signup" | "signin") => void;
  closeAuth: () => void;
  signUp: (data: { name: string; email: string; phone?: string }) => { ok: boolean; error?: string };
  signIn: (email: string) => { ok: boolean; error?: string };
  signOut: () => void;
}

const USER_KEY = "toon_user_v1";
const ACCOUNTS_KEY = "toon_accounts_v1";
const ORDERS_KEY = "toon_orders_v1";

const AuthContext = createContext<AuthContextValue | null>(null);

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

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ToonUser | null>(null);
  const [ready, setReady] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"signup" | "signin">("signup");

  useEffect(() => {
    // Chargement depuis le navigateur après le premier rendu (évite les erreurs d'hydratation)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUser(readJSON<ToonUser | null>(USER_KEY, null));
    setReady(true);
  }, []);

  const openAuth = useCallback((mode: "signup" | "signin" = "signup") => {
    setAuthMode(mode);
    setIsAuthOpen(true);
  }, []);

  const signUp: AuthContextValue["signUp"] = (data) => {
    const email = data.email.trim().toLowerCase();
    const accounts = readJSON<ToonUser[]>(ACCOUNTS_KEY, []);
    if (accounts.some((a) => a.email === email)) {
      return { ok: false, error: "Un compte existe déjà avec cet email. Connectez-vous." };
    }
    const newUser: ToonUser = {
      name: data.name.trim(),
      email,
      phone: data.phone?.trim() || undefined,
      createdAt: new Date().toISOString(),
    };
    writeJSON(ACCOUNTS_KEY, [...accounts, newUser]);
    writeJSON(USER_KEY, newUser);
    setUser(newUser);
    return { ok: true };
  };

  const signIn: AuthContextValue["signIn"] = (emailInput) => {
    const email = emailInput.trim().toLowerCase();
    const found = readJSON<ToonUser[]>(ACCOUNTS_KEY, []).find((a) => a.email === email);
    if (!found) return { ok: false, error: "Aucun compte trouvé avec cet email." };
    writeJSON(USER_KEY, found);
    setUser(found);
    return { ok: true };
  };

  const signOut = () => {
    try {
      localStorage.removeItem(USER_KEY);
    } catch {
      /* ignore */
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, ready, isAuthOpen, authMode, openAuth, closeAuth: () => setIsAuthOpen(false), signUp, signIn, signOut }}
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

// --- Commandes (historique local, simulation) ---
export function saveOrder(order: ToonOrder) {
  const orders = readJSON<ToonOrder[]>(ORDERS_KEY, []);
  writeJSON(ORDERS_KEY, [order, ...orders]);
}

export function getOrders(): ToonOrder[] {
  return readJSON<ToonOrder[]>(ORDERS_KEY, []);
}
