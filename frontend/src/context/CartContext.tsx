"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Product } from "@/data/productsData";

// ==============================================================================
// PANIER : sauvegardé dans le navigateur (localStorage) pour ne rien perdre
// quand on recharge la page. On garde une copie du produit (nom, prix, image) ;
// au moment de commander, le backend recalcule toujours les vrais prix.
// ==============================================================================

export interface CartItem {
  id: string; // identifiant du produit (slug)
  quantity: number;
  name: string;
  price: number;
  image: string;
  category: string;
}

export interface CartLine extends CartItem {
  product: Product;
  lineTotal: number;
}

interface CartContextValue {
  ready: boolean; // true quand le panier a été chargé depuis le navigateur
  lines: CartLine[];
  count: number;
  subtotal: number;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (product: Product, quantity?: number) => void;
  updateQuantity: (id: string, quantity: number) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
  toast: string | null;
}

const STORAGE_KEY = "toon_cart_v2";
const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // 1. Chargement depuis le navigateur
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CartItem[];
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (Array.isArray(parsed)) setItems(parsed.filter((i) => i && typeof i.id === "string" && typeof i.price === "number"));
      }
    } catch {
      /* stockage indisponible : on garde un panier vide */
    }
    setLoaded(true);
  }, []);

  // 2. Sauvegarde à chaque changement
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* ignore */
    }
  }, [items, loaded]);

  // 3. Petit message "Ajouté au panier" qui disparaît tout seul
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const addItem = useCallback((product: Product, quantity = 1) => {
    if (!product.inStock) return;
    const id = product.id;
    setItems((prev) => {
      const existing = prev.find((i) => i.id === id);
      if (existing) {
        return prev.map((i) => (i.id === id ? { ...i, price: product.price, quantity: Math.min(i.quantity + quantity, 99) } : i));
      }
      return [...prev, { id, quantity: Math.min(quantity, 99), name: product.name, price: product.price, image: product.image, category: product.category }];
    });
    setToast(`« ${product.name} » ajouté au panier`);
  }, []);

  const updateQuantity = useCallback((id: string, quantity: number) => {
    setItems((prev) =>
      quantity <= 0
        ? prev.filter((i) => i.id !== id)
        : prev.map((i) => (i.id === id ? { ...i, quantity: Math.min(quantity, 99) } : i))
    );
  }, []);

  const removeItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const lines = useMemo<CartLine[]>(
    () =>
      items.map((i) => {
        const product: Product = {
          id: i.id,
          type: "product",
          name: i.name,
          description: "",
          price: i.price,
          formattedPrice: "",
          category: i.category,
          image: i.image,
          inStock: true,
        };
        return { ...i, product, lineTotal: i.price * i.quantity };
      }),
    [items]
  );

  const value: CartContextValue = {
    ready: loaded,
    lines,
    count: lines.reduce((n, l) => n + l.quantity, 0),
    subtotal: lines.reduce((n, l) => n + l.lineTotal, 0),
    isOpen,
    openCart: () => setIsOpen(true),
    closeCart: () => setIsOpen(false),
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    toast,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart doit être utilisé dans <CartProvider>");
  return ctx;
}
