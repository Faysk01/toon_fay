"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { X, Minus, Plus, Trash2, ShoppingBag, ArrowRight, Truck } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatPrice, DELIVERY_FEE, FREE_DELIVERY_FROM, productHref } from "@/data/productsData";

// ==============================================================================
// PANIER LATÉRAL (s'ouvre depuis l'icône sac de la navbar boutique)
// ==============================================================================
export default function CartDrawer() {
  const { lines, subtotal, count, isOpen, closeCart, updateQuantity, removeItem } = useCart();

  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeCart();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, closeCart]);

  if (!isOpen) return null;

  const remaining = FREE_DELIVERY_FROM - subtotal;
  const delivery = subtotal >= FREE_DELIVERY_FROM || subtotal === 0 ? 0 : DELIVERY_FEE;

  return (
    <div className="fixed inset-0 z-[110] flex justify-end">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={closeCart} />

      <aside className="relative w-full sm:max-w-md h-full bg-shop-surface border-l border-shop-border flex flex-col shadow-2xl">
        {/* EN-TÊTE */}
        <div className="flex items-center justify-between px-5 h-16 border-b border-shop-border">
          <h2 className="text-lg font-black text-shop-text flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-shop-accent" /> Mon panier
            <span className="text-sm font-semibold text-shop-muted">({count})</span>
          </h2>
          <button onClick={closeCart} aria-label="Fermer le panier" className="w-9 h-9 flex items-center justify-center rounded-full bg-shop-card text-shop-muted hover:text-shop-text transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-8">
            <div className="w-16 h-16 rounded-full bg-shop-card flex items-center justify-center mb-4">
              <ShoppingBag className="w-7 h-7 text-shop-muted" />
            </div>
            <p className="font-bold text-shop-text">Votre panier est vide</p>
            <p className="text-sm text-shop-muted mt-1 mb-6">Découvrez nos éditions physiques et nos produits.</p>
            <Link href="/shop/catalogue" onClick={closeCart} className="h-11 px-6 rounded-full bg-shop-accent text-white text-sm font-bold flex items-center gap-2 hover:bg-shop-accent-hover transition-colors">
              Voir le catalogue <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <>
            {/* BARRE LIVRAISON OFFERTE */}
            <div className="px-5 py-3 border-b border-shop-border bg-[#020617]/40">
              <p className="text-xs text-shop-muted flex items-center gap-2">
                <Truck className="w-4 h-4 text-shop-accent" />
                {remaining > 0 ? (
                  <>Plus que <span className="font-bold text-shop-text">{formatPrice(remaining)}</span> pour la livraison offerte</>
                ) : (
                  <span className="font-bold text-shop-accent">Livraison offerte !</span>
                )}
              </p>
              <div className="mt-2 h-1.5 rounded-full bg-shop-card overflow-hidden">
                <div className="h-full bg-shop-accent rounded-full transition-all" style={{ width: `${Math.min(100, (subtotal / FREE_DELIVERY_FROM) * 100)}%` }} />
              </div>
            </div>

            {/* LISTE */}
            <ul className="flex-1 overflow-y-auto divide-y divide-shop-border">
              {lines.map((l) => (
                <li key={l.id} className="flex gap-4 px-5 py-4">
                  <Link href={productHref(l.product)} onClick={closeCart} className={`relative w-20 h-24 rounded-xl overflow-hidden shrink-0 ${l.product.type === "book" ? "bg-shop-card" : "bg-product-stage"}`}>
                    <Image src={l.product.image} alt={l.product.name} fill className={l.product.type === "book" ? "object-cover" : "object-contain p-2"} sizes="80px" />
                  </Link>
                  <div className="flex-1 min-w-0 flex flex-col">
                    <div className="flex justify-between gap-2">
                      <Link href={productHref(l.product)} onClick={closeCart} className="text-sm font-bold text-shop-text line-clamp-2 hover:text-shop-accent">
                        {l.product.name}
                      </Link>
                      <button onClick={() => removeItem(l.id)} aria-label="Retirer" className="text-shop-muted hover:text-red-400 transition-colors shrink-0">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-shop-muted mt-0.5">{formatPrice(l.product.price)}</p>
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <div className="flex items-center border border-shop-border rounded-full">
                        <button onClick={() => updateQuantity(l.id, l.quantity - 1)} aria-label="Diminuer" className="w-8 h-8 flex items-center justify-center text-shop-muted hover:text-shop-text">
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-6 text-center text-sm font-bold text-shop-text">{l.quantity}</span>
                        <button onClick={() => updateQuantity(l.id, l.quantity + 1)} aria-label="Augmenter" className="w-8 h-8 flex items-center justify-center text-shop-muted hover:text-shop-text">
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="text-sm font-black text-shop-text">{formatPrice(l.lineTotal)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            {/* TOTAL + ACTION */}
            <div className="border-t border-shop-border px-5 pt-4 pb-6 bg-shop-surface">
              <div className="flex justify-between text-sm text-shop-muted mb-1">
                <span>Sous-total</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm text-shop-muted mb-3">
                <span>Livraison</span>
                <span>{delivery === 0 ? "Offerte" : formatPrice(delivery)}</span>
              </div>
              <div className="flex justify-between text-base font-black text-shop-text mb-4">
                <span>Total</span>
                <span>{formatPrice(subtotal + delivery)}</span>
              </div>
              <Link
                href="/shop/checkout"
                onClick={closeCart}
                className="w-full h-12 rounded-2xl bg-shop-accent text-white font-bold text-sm flex items-center justify-center gap-2 hover:bg-shop-accent-hover active:scale-[0.98] transition-all shadow-lg shadow-emerald-500/20"
              >
                Passer la commande <ArrowRight className="w-4 h-4" />
              </Link>
              <p className="text-[11px] text-center text-shop-muted mt-3">Paiement par Mobile Money ou virement bancaire</p>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
