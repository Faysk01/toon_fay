"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ChevronLeft, Minus, Plus, ShoppingBag, Zap, Truck, ShieldCheck, Smartphone, Landmark, BookOpen, Check } from "lucide-react";
import { ALL_PRODUCTS, getProductById, formatPrice } from "@/data/productsData";
import { useCart } from "@/context/CartContext";
import ProductGridCard from "@/components/shop/ProductGridCard";

// ==============================================================================
// FICHE PRODUIT : image, infos, quantité, "Ajouter au panier" / "Acheter maintenant"
// ==============================================================================
export default function ProductDetail({ productId }: { productId: string }) {
  const product = getProductById(productId)!;
  const router = useRouter();
  const { addItem } = useCart();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const isBook = product.type === "book";
  const related = ALL_PRODUCTS.filter((p) => p.id !== product.id && p.type === product.type).slice(0, 4);

  const handleAdd = () => {
    addItem(product.id, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  // "Acheter maintenant" : on va directement au paiement avec CE produit uniquement
  const handleBuyNow = () => router.push(`/shop/checkout?item=${product.id}&qty=${qty}`);

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 md:py-12 pb-32 md:pb-12">
      {/* FIL D'ARIANE */}
      <nav className="flex items-center gap-1.5 text-xs text-shop-muted mb-5 md:mb-8">
        <Link href="/shop" className="flex items-center gap-1 hover:text-shop-text transition-colors">
          <ChevronLeft className="w-4 h-4" /> Boutique
        </Link>
        <span>/</span>
        <Link href={isBook ? "/shop/catalogue?type=livres" : "/shop/catalogue"} className="hover:text-shop-text transition-colors">
          {isBook ? "Éditions physiques" : product.category}
        </Link>
      </nav>

      <div className="grid md:grid-cols-2 gap-6 md:gap-12 lg:gap-16">
        {/* IMAGE */}
        <div
          className={`relative w-full rounded-3xl overflow-hidden border border-shop-border ${
            isBook ? "aspect-[3/4] max-w-md mx-auto md:max-w-none bg-shop-card" : "aspect-square bg-orange-100/60"
          }`}
        >
          <Image
            src={product.image}
            alt={product.name}
            fill
            priority
            className={isBook ? "object-cover" : "object-contain p-8 md:p-12 drop-shadow-2xl"}
            sizes="(max-width: 768px) 100vw, 50vw"
          />
          {product.tag && product.inStock && (
            <span className="absolute top-4 left-4 px-3 py-1 bg-shop-accent text-white text-[10px] font-bold uppercase tracking-wider rounded-full shadow">
              {product.tag}
            </span>
          )}
        </div>

        {/* INFOS */}
        <div className="flex flex-col">
          <span className="text-xs font-bold uppercase tracking-widest text-shop-accent">
            {isBook ? product.edition : product.category}
          </span>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-shop-text mt-2 leading-tight">{product.name}</h1>
          {isBook && product.author && <p className="text-sm text-shop-muted mt-2">par <span className="font-semibold text-shop-text">{product.author}</span></p>}

          <p className="text-3xl font-black text-shop-text mt-5">{formatPrice(product.price)}</p>
          <p className={`text-sm font-semibold mt-2 flex items-center gap-2 ${product.inStock ? "text-shop-accent" : "text-red-400"}`}>
            <span className={`w-2 h-2 rounded-full ${product.inStock ? "bg-shop-accent" : "bg-red-400"}`} />
            {product.inStock ? "En stock — expédié sous 24-48h" : "Épuisé pour le moment"}
          </p>

          <p className="text-sm md:text-base text-shop-muted leading-relaxed mt-5">{product.description}</p>

          {isBook && (
            <dl className="grid grid-cols-2 gap-3 mt-6 text-sm">
              {product.pages && (
                <div className="rounded-xl bg-shop-surface border border-shop-border px-4 py-3">
                  <dt className="text-[11px] text-shop-muted uppercase tracking-wide">Pages</dt>
                  <dd className="font-bold text-shop-text">{product.pages}</dd>
                </div>
              )}
              <div className="rounded-xl bg-shop-surface border border-shop-border px-4 py-3">
                <dt className="text-[11px] text-shop-muted uppercase tracking-wide">Format</dt>
                <dd className="font-bold text-shop-text">{product.edition}</dd>
              </div>
            </dl>
          )}

          {/* QUANTITÉ + BOUTONS (Desktop) */}
          {product.inStock && (
            <div className="hidden md:flex flex-col gap-3 mt-8">
              <QuantityPicker qty={qty} setQty={setQty} />
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={handleAdd}
                  className="py-3.5 rounded-2xl border border-shop-border bg-shop-surface text-shop-text font-bold text-sm flex items-center justify-center gap-2 hover:border-shop-accent hover:text-shop-accent active:scale-[0.98] transition-all"
                >
                  {added ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
                  {added ? "Ajouté !" : "Ajouter au panier"}
                </button>
                <button
                  onClick={handleBuyNow}
                  className="py-3.5 rounded-2xl bg-shop-accent text-white font-bold text-sm flex items-center justify-center gap-2 hover:bg-shop-accent-hover active:scale-[0.98] transition-all shadow-lg shadow-emerald-500/20"
                >
                  <Zap className="w-4 h-4" /> Acheter maintenant
                </button>
              </div>
            </div>
          )}

          {isBook && product.seriesId && (
            <Link href={`/series/${product.seriesId}`} className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-shop-accent hover:text-shop-accent-hover">
              <BookOpen className="w-4 h-4" /> Lire la série en ligne sur Toon
            </Link>
          )}

          {/* RÉASSURANCE */}
          <ul className="mt-8 grid gap-3 text-sm text-shop-muted">
            <li className="flex items-center gap-3"><Smartphone className="w-4 h-4 text-shop-accent" /> Paiement par Mobile Money (Orange, Moov, Wave...)</li>
            <li className="flex items-center gap-3"><Landmark className="w-4 h-4 text-shop-accent" /> Paiement par virement bancaire</li>
            <li className="flex items-center gap-3"><Truck className="w-4 h-4 text-shop-accent" /> Livraison offerte dès 50 000 FCFA</li>
            <li className="flex items-center gap-3"><ShieldCheck className="w-4 h-4 text-shop-accent" /> Retours simples sous 30 jours</li>
          </ul>
        </div>
      </div>

      {/* SUGGESTIONS */}
      {related.length > 0 && (
        <section className="mt-14 md:mt-20">
          <h2 className="text-xl md:text-2xl font-black text-shop-text tracking-tight mb-5">Vous aimerez aussi</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5">
            {related.map((p) => (
              <ProductGridCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* BARRE D'ACHAT FIXE (Mobile) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0f172a]/95 backdrop-blur-md border-t border-shop-border px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {product.inStock ? (
          <div className="flex items-center gap-2">
            <QuantityPicker qty={qty} setQty={setQty} compact />
            <button
              onClick={handleAdd}
              aria-label="Ajouter au panier"
              className="w-12 h-12 shrink-0 rounded-2xl border border-shop-border bg-shop-card text-shop-text flex items-center justify-center active:scale-95 transition-all"
            >
              {added ? <Check className="w-5 h-5 text-shop-accent" /> : <ShoppingBag className="w-5 h-5" />}
            </button>
            <button
              onClick={handleBuyNow}
              className="flex-1 h-12 rounded-2xl bg-shop-accent text-white font-bold text-sm flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all"
            >
              Acheter · {formatPrice(product.price * qty)}
            </button>
          </div>
        ) : (
          <p className="text-center text-sm font-semibold text-red-400 py-3">Produit épuisé pour le moment</p>
        )}
      </div>
    </div>
  );
}

function QuantityPicker({ qty, setQty, compact }: { qty: number; setQty: (n: number) => void; compact?: boolean }) {
  return (
    <div className={`flex items-center border border-shop-border rounded-2xl bg-shop-surface ${compact ? "h-12" : "h-12 w-fit"}`}>
      <button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Diminuer" className="w-10 h-full flex items-center justify-center text-shop-muted hover:text-shop-text">
        <Minus className="w-4 h-4" />
      </button>
      <span className="w-7 text-center font-bold text-shop-text">{qty}</span>
      <button onClick={() => setQty(Math.min(99, qty + 1))} aria-label="Augmenter" className="w-10 h-full flex items-center justify-center text-shop-muted hover:text-shop-text">
        <Plus className="w-4 h-4" />
      </button>
    </div>
  );
}
