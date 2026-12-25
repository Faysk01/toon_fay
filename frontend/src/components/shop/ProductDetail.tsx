"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ChevronRight, Minus, Plus, ShoppingBag, Zap, Truck, ShieldCheck, Smartphone, Banknote, Landmark, Check, RotateCcw, BadgeCheck, MapPin,
} from "lucide-react";
import { formatPrice, DELIVERY_FEE, FREE_DELIVERY_FROM, isWhatsappProduct, whatsappOrderLink, type Product } from "@/data/productsData";
import WhatsAppIcon from "@/components/support/WhatsAppIcon";
import { useCart } from "@/context/CartContext";
import ProductGridCard from "@/components/shop/ProductGridCard";
import { categoryHref, normalizeCategory } from "@/lib/shop-categories";

// ==============================================================================
// FICHE PRODUIT (fond sombre) : électronique, audio, gaming, accessoires...
// (Les Éditions physiques sont archivées dans _archive/editions-physiques.)
// ==============================================================================

type Tab = "description" | "caracteristiques" | "livraison";

export default function ProductDetail({ product, allProducts }: { product: Product; allProducts: Product[] }) {
  const router = useRouter();
  const { addItem, openCart } = useCart();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [tab, setTab] = useState<Tab>("description");
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);

  // Suggestions : même catégorie d'abord, puis le reste des produits
  const others = allProducts.filter((p) => p.id !== product.id && p.type !== "book");
  const same = (p: Product) => normalizeCategory(p.category) === normalizeCategory(product.category);
  const related = [...others.filter(same), ...others.filter((p) => !same(p))].slice(0, 4);
  const delivery = product.price * qty >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE;
  // Snacks & fait maison : on écrit directement à la vendeuse sur WhatsApp (pas de panier)
  const viaWhatsapp = isWhatsappProduct(product);
  const seller = product.sellerName || "la vendeuse";

  const handleAdd = () => {
    addItem(product, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };
  const handleBuyNow = () => router.push(`/shop/checkout?item=${product.id}&qty=${qty}`);

  return (
    <div className="w-full">
      {/* ======================= PRÉSENTATION ======================= */}
      <section className="relative overflow-hidden">
        {/* Halo lumineux d'ambiance */}
        <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[600px] rounded-full bg-emerald-500/10 blur-[120px]" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-5 md:pt-10 pb-10 md:pb-16">
          {/* Fil d'Ariane */}
          <nav className="flex items-center gap-1.5 text-xs text-shop-muted mb-5 md:mb-8 overflow-hidden">
            <Link href="/shop" className="hover:text-shop-text whitespace-nowrap shrink-0">Talen Shop</Link>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            <Link href={categoryHref(product.category)} className="hover:text-shop-text whitespace-nowrap shrink-0">
              {normalizeCategory(product.category)}
            </Link>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            <span className="text-shop-text font-semibold truncate">{product.name}</span>
          </nav>

          <div className="grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] gap-6 md:gap-10 lg:gap-14 items-start">
            {/* ---------- IMAGE ---------- */}
            <div className="md:sticky md:top-28 w-full max-w-[340px] sm:max-w-[400px] md:max-w-[460px] mx-auto md:mx-0">
              <div
                className="relative aspect-square rounded-3xl overflow-hidden bg-product-stage cursor-zoom-in"
                onMouseMove={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
                }}
                onMouseLeave={() => setZoom(null)}
              >
                <Image
                  src={product.image}
                  alt={product.name}
                  fill
                  priority
                  sizes="(max-width: 768px) 90vw, 460px"
                  className="object-contain p-[13%] drop-shadow-[0_14px_20px_rgba(15,23,42,0.2)] transition-transform duration-300 ease-out"
                  style={zoom ? { transform: "scale(1.6)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
                />
                {product.tag && (
                  <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-emerald-500 text-white text-[10px] font-bold uppercase tracking-widest shadow-lg">
                    {product.tag}
                  </span>
                )}
                {!product.inStock && (
                  <span className="absolute top-4 right-4 px-3 py-1 rounded-full bg-neutral-700 text-white text-[10px] font-bold uppercase tracking-widest">Épuisé</span>
                )}
              </div>
              <div className="mt-4 hidden md:grid grid-cols-3 gap-3 text-[11px] text-shop-muted">
                {(viaWhatsapp
                  ? [
                      { icon: BadgeCheck, label: "Fait maison" },
                      { icon: ShieldCheck, label: "Préparé frais" },
                      { icon: Truck, label: "Livraison à convenir" },
                    ]
                  : [
                      { icon: BadgeCheck, label: "Produit authentique" },
                      { icon: ShieldCheck, label: product.warranty ?? "Garantie 12 mois" },
                      { icon: RotateCcw, label: "Retour sous 30 jours" },
                    ]
                ).map((b) => (
                  <div key={b.label} className="flex items-center gap-2 rounded-2xl border border-neutral-800 bg-neutral-900/60 px-3 py-2.5">
                    <b.icon className="w-4 h-4 text-emerald-400 shrink-0" /> {b.label}
                  </div>
                ))}
              </div>
            </div>

            {/* ---------- INFOS + ACHAT ---------- */}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                {product.brand && (
                  <span className="px-3 py-1 rounded-full bg-white text-neutral-900 text-[10px] font-black uppercase tracking-widest">{product.brand}</span>
                )}
                <Link href={categoryHref(product.category)} className="px-3 py-1 rounded-full border border-neutral-700 text-shop-muted text-[10px] font-bold uppercase tracking-widest hover:text-shop-text">{normalizeCategory(product.category)}</Link>
              </div>

              <h1 className="mt-3 text-2xl md:text-3xl font-extrabold tracking-tight text-shop-text leading-tight">{product.name}</h1>
              <p className="mt-3 text-sm text-shop-muted leading-relaxed max-w-xl">{product.description}</p>

              {/* Points forts */}
              {product.highlights && (
                <ul className="mt-5 grid gap-2">
                  {product.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-3 text-sm text-neutral-200">
                      <span className="mt-0.5 w-5 h-5 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3 text-emerald-400" />
                      </span>
                      {h}
                    </li>
                  ))}
                </ul>
              )}

              {/* BLOC ACHAT */}
              <div className="mt-6 rounded-2xl border border-neutral-800 bg-neutral-900/70 backdrop-blur p-4 md:p-5">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-shop-muted">Prix{product.unit ? ` · ${product.unit}` : ""}</p>
                    <p className="text-xl md:text-2xl font-extrabold tracking-tight text-shop-text">{formatPrice(product.price)}</p>
                  </div>
                  <p className={`text-xs font-bold flex items-center gap-1.5 ${product.inStock ? "text-emerald-400" : "text-red-400"}`}>
                    <span className={`w-2 h-2 rounded-full ${product.inStock ? "bg-emerald-400 animate-pulse" : "bg-red-400"}`} />
                    {product.inStock ? "En stock" : "Épuisé"}
                  </p>
                </div>

                {product.inStock && viaWhatsapp ? (
                  <>
                    <div className="mt-4 flex items-center gap-3 rounded-xl bg-neutral-800/70 border border-neutral-700 px-3 py-2.5">
                      <span className="w-9 h-9 rounded-full bg-[#25D366]/15 text-[#25D366] flex items-center justify-center font-black">
                        {seller.charAt(0).toUpperCase()}
                      </span>
                      <p className="text-[13px] text-shop-muted leading-snug">
                        Préparé et vendu par <span className="font-bold text-shop-text">{product.sellerName || "une vendeuse Talen"}</span>.
                        <br />Vous lui écrivez directement sur WhatsApp.
                      </p>
                    </div>
                    <div className="mt-4 flex items-center gap-3">
                      <span className="text-sm font-semibold text-shop-muted">Quantité</span>
                      <Qty qty={qty} setQty={setQty} />
                    </div>
                    <a
                      href={whatsappOrderLink(product, qty)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 hidden md:flex w-full py-3 rounded-xl bg-[#25D366] text-white font-bold text-sm items-center justify-center gap-2 hover:brightness-95 active:scale-[0.98] transition-all"
                    >
                      <WhatsAppIcon className="w-5 h-5" /> Commander sur WhatsApp · {formatPrice(product.price * qty)}
                    </a>
                  </>
                ) : product.inStock ? (
                  <>
                    <div className="mt-4 flex items-center gap-3">
                      <span className="text-sm font-semibold text-shop-muted">Quantité</span>
                      <Qty qty={qty} setQty={setQty} />
                    </div>
                    <div className="mt-4 hidden md:grid grid-cols-2 gap-3">
                      <button
                        onClick={handleAdd}
                        className="py-3 rounded-xl border border-neutral-600 text-shop-text font-bold text-sm flex items-center justify-center gap-2 hover:border-white hover:bg-white/5 active:scale-[0.98] transition-all"
                      >
                        {added ? <Check className="w-4 h-4 text-emerald-400" /> : <ShoppingBag className="w-4 h-4" />}
                        {added ? "Ajouté au panier" : "Ajouter au panier"}
                      </button>
                      <button
                        onClick={handleBuyNow}
                        className="py-3 rounded-xl bg-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-2 hover:bg-emerald-400 active:scale-[0.98] transition-all shadow-lg shadow-emerald-500/25"
                      >
                        <Zap className="w-4 h-4" /> Acheter maintenant
                      </button>
                    </div>
                    {added && (
                      <button onClick={openCart} className="mt-3 hidden md:block text-xs font-bold text-emerald-400 hover:underline">
                        Voir mon panier →
                      </button>
                    )}
                  </>
                ) : (
                  <p className="mt-4 text-sm text-shop-muted">Ce produit sera bientôt de retour. Découvrez nos suggestions ci-dessous.</p>
                )}

                {viaWhatsapp ? (
                  <div className="mt-4 pt-4 border-t border-dashed border-neutral-700 grid gap-2.5 text-[13px] text-shop-muted">
                    <p className="flex items-start gap-3">
                      <Truck className="w-4 h-4 mt-0.5 text-emerald-400 shrink-0" />
                      <span>Livraison, heure et paiement <span className="font-bold text-shop-text">à convenir avec {seller}</span> sur WhatsApp.</span>
                    </p>
                    <p className="flex items-start gap-3">
                      <Banknote className="w-4 h-4 mt-0.5 text-emerald-400 shrink-0" />
                      <span>En général : paiement à la livraison ou par Mobile Money.</span>
                    </p>
                  </div>
                ) : (
                <div className="mt-4 pt-4 border-t border-dashed border-neutral-700 grid gap-2.5 text-[13px] text-shop-muted">
                  <p className="flex items-start gap-3">
                    <Truck className="w-4 h-4 mt-0.5 text-emerald-400 shrink-0" />
                    <span>
                      <span className="font-bold text-shop-text">Livraison à domicile</span> en 24 à 72h —{" "}
                      {delivery === 0 ? <span className="font-bold text-emerald-400">offerte</span> : <>{formatPrice(DELIVERY_FEE)} (offerte dès {formatPrice(FREE_DELIVERY_FROM)})</>}
                    </span>
                  </p>
                  <p className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 mt-0.5 text-emerald-400 shrink-0" />
                    <span>Adresse et <span className="font-bold text-shop-text">position GPS sur la carte</span> au moment de commander.</span>
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {[
                      { icon: Smartphone, label: "Mobile Money" },
                      { icon: Banknote, label: "À la livraison" },
                      { icon: Landmark, label: "Virement" },
                    ].map((m) => (
                      <span key={m.label} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-neutral-800 border border-neutral-700 text-xs font-semibold text-neutral-200">
                        <m.icon className="w-3.5 h-3.5 text-neutral-400" /> {m.label}
                      </span>
                    ))}
                  </div>
                </div>
                )}
              </div>

              {/* ---------- ONGLETS ---------- */}
              <div className="mt-8">
                <div className="flex gap-1 p-1 rounded-2xl bg-neutral-900 border border-neutral-800 text-xs sm:text-sm font-bold overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {[
                    { key: "description" as const, label: "Description" },
                    { key: "caracteristiques" as const, label: "Caractéristiques" },
                    { key: "livraison" as const, label: viaWhatsapp ? "Commande & livraison" : "Livraison & retours" },
                  ].map((t) => (
                    <button
                      key={t.key}
                      onClick={() => setTab(t.key)}
                      className={`flex-1 whitespace-nowrap px-3 py-2.5 rounded-xl transition-colors ${tab === t.key ? "bg-white text-neutral-900" : "text-shop-muted hover:text-shop-text"}`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="mt-5 text-sm text-neutral-300 leading-relaxed">
                  {tab === "description" && (
                    <div className="space-y-3">
                      <p>{product.description}</p>
                      {product.highlights && (
                        <p>
                          Points forts : {product.highlights.join(", ").toLowerCase()}.
                        </p>
                      )}
                    </div>
                  )}
                  {tab === "caracteristiques" && (
                    <dl className="rounded-2xl border border-neutral-800 divide-y divide-neutral-800 overflow-hidden">
                      {[
                        ...(product.brand ? [["Marque", product.brand] as [string, string]] : []),
                        ...(viaWhatsapp && product.sellerName ? [["Vendeuse", product.sellerName] as [string, string]] : []),
                        ...(product.unit ? [["Vendu par", product.unit] as [string, string]] : []),
                        ...(product.specs ?? []),
                        ...(viaWhatsapp ? [] : [["Garantie", product.warranty ?? "12 mois"] as [string, string]]),
                      ].map(
                        ([k, v]) => (
                          <div key={k} className="flex justify-between gap-4 px-4 py-3 bg-neutral-900/50">
                            <dt className="text-shop-muted">{k}</dt>
                            <dd className="font-bold text-shop-text text-right">{v}</dd>
                          </div>
                        )
                      )}
                    </dl>
                  )}
                  {tab === "livraison" && viaWhatsapp && (
                    <ul className="space-y-3">
                      <li className="flex gap-3"><WhatsAppIcon className="w-4 h-4 text-[#25D366] shrink-0 mt-0.5" /> Touchez « Commander sur WhatsApp » : votre commande est déjà écrite, il suffit de l&apos;envoyer.</li>
                      <li className="flex gap-3"><Truck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /> {product.sellerName || "La vendeuse"} vous répond pour l&apos;heure et le lieu de livraison.</li>
                      <li className="flex gap-3"><Banknote className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /> Vous payez directement la vendeuse (à la livraison ou Mobile Money).</li>
                    </ul>
                  )}
                  {tab === "livraison" && !viaWhatsapp && (
                    <ul className="space-y-3">
                      <li className="flex gap-3"><Truck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /> Livraison à domicile en 24 à 72h à Ouagadougou, plus selon la ville.</li>
                      <li className="flex gap-3"><MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /> Le livreur vous appelle avant de passer, grâce à votre position GPS.</li>
                      <li className="flex gap-3"><Banknote className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /> Payez en Mobile Money, par virement ou à la livraison.</li>
                      <li className="flex gap-3"><RotateCcw className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /> Retour possible sous 30 jours si le produit ne vous convient pas.</li>
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ======================= SUGGESTIONS ======================= */}
      {related.length > 0 && (
        <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 pb-32 md:pb-16">
          <div className="flex items-end justify-between gap-4 mb-5">
            <h2 className="text-xl md:text-2xl font-black text-shop-text tracking-tight">Vous aimerez aussi</h2>
            <Link href="/shop/catalogue" className="text-sm font-bold text-emerald-400 hover:text-emerald-300 shrink-0">Tout voir →</Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-3 gap-y-7 sm:gap-x-5">
            {related.map((p) => (
              <ProductGridCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* ======================= BARRE D'ACHAT MOBILE ======================= */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-neutral-900/95 backdrop-blur-md border-t border-neutral-800 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {product.inStock && viaWhatsapp ? (
          <a
            href={whatsappOrderLink(product, qty)}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-12 rounded-2xl bg-[#25D366] text-white font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
          >
            <WhatsAppIcon className="w-5 h-5" /> Commander · {formatPrice(product.price * qty)}
          </a>
        ) : product.inStock ? (
          <div className="flex items-center gap-2">
            <button
              onClick={handleAdd}
              aria-label="Ajouter au panier"
              className={`w-12 h-12 shrink-0 rounded-2xl border flex items-center justify-center active:scale-95 transition-all ${
                added ? "border-emerald-500 text-emerald-400" : "border-neutral-600 text-white"
              }`}
            >
              {added ? <Check className="w-5 h-5" /> : <ShoppingBag className="w-5 h-5" />}
            </button>
            <button
              onClick={handleBuyNow}
              className="flex-1 h-12 rounded-2xl bg-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all"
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

function Qty({ qty, setQty }: { qty: number; setQty: (n: number) => void }) {
  return (
    <div className="flex items-center h-11 rounded-full border border-neutral-700 bg-neutral-950">
      <button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Diminuer" className="w-10 h-full flex items-center justify-center text-neutral-400 hover:text-white">
        <Minus className="w-4 h-4" />
      </button>
      <span className="w-6 text-center font-bold text-white">{qty}</span>
      <button onClick={() => setQty(Math.min(99, qty + 1))} aria-label="Augmenter" className="w-10 h-full flex items-center justify-center text-neutral-400 hover:text-white">
        <Plus className="w-4 h-4" />
      </button>
    </div>
  );
}
