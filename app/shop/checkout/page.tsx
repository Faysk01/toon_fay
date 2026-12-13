"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  ChevronLeft, Smartphone, Landmark, CheckCircle2, Loader2, Copy, Check, ShieldCheck, Lock, Clock, ShoppingBag, User, MapPin,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth, saveOrder, ToonOrder } from "@/context/AuthContext";
import { getProductById, formatPrice, DELIVERY_FEE, FREE_DELIVERY_FROM, Product } from "@/data/productsData";

// ==============================================================================
// PAIEMENT (SIMULATION)
// Étape 1 : informations de livraison
// Étape 2 : paiement Mobile Money ou virement bancaire
// Étape 3 : confirmation
// ⚠️ Aucun argent n'est débité : quand l'API de paiement sera prête (CinetPay,
// PayDunya, FedaPay...), il suffira de remplacer la fonction simulateMobileMoney.
// ==============================================================================

const OPERATORS = [
  { key: "orange", name: "Orange Money", color: "bg-orange-500", ring: "ring-orange-500", letter: "OM" },
  { key: "moov", name: "Moov Money", color: "bg-blue-600", ring: "ring-blue-500", letter: "MV" },
  { key: "wave", name: "Wave", color: "bg-sky-400", ring: "ring-sky-400", letter: "W" },
  { key: "telecel", name: "Telecel Money", color: "bg-red-600", ring: "ring-red-500", letter: "TC" },
] as const;

// ⚠️ COORDONNÉES BANCAIRES À REMPLACER PAR LES VRAIES
const BANK_DETAILS = {
  bank: "Nom de votre banque",
  holder: "AfrikStudio - Toon Shop",
  iban: "BF00 0000 0000 0000 0000 0000 000",
  swift: "XXXXXXXX",
};

interface Line {
  product: Product;
  quantity: number;
}

function generateOrderId() {
  const d = new Date();
  const datePart = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `TOON-${datePart}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

function CheckoutContent() {
  const params = useSearchParams();
  const { lines: cartLines, clearCart, ready: cartReady } = useCart();
  const { user, ready, openAuth } = useAuth();

  // Mode "Acheter maintenant" (un seul produit) ou mode panier
  const buyNowId = params.get("item");
  const buyNowQty = Math.max(1, Math.min(99, Number(params.get("qty")) || 1));
  const lines: Line[] = useMemo(() => {
    if (buyNowId) {
      const p = getProductById(buyNowId);
      return p && p.inStock ? [{ product: p, quantity: buyNowQty }] : [];
    }
    return cartLines.map((l) => ({ product: l.product, quantity: l.quantity }));
  }, [buyNowId, buyNowQty, cartLines]);

  const subtotal = lines.reduce((n, l) => n + l.product.price * l.quantity, 0);
  const delivery = subtotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE;
  const total = subtotal + delivery;

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [orderId, setOrderId] = useState("");
  const [customer, setCustomer] = useState({ name: "", phone: "", city: "Ouagadougou", address: "", email: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [method, setMethod] = useState<"mobile_money" | "virement">("mobile_money");
  const [operator, setOperator] = useState<(typeof OPERATORS)[number]["key"]>("orange");
  const [momoNumber, setMomoNumber] = useState("");
  const [momoError, setMomoError] = useState("");
  const [processing, setProcessing] = useState<"idle" | "sent" | "confirming">("idle");
  const [copied, setCopied] = useState<string | null>(null);
  const [finalOrder, setFinalOrder] = useState<ToonOrder | null>(null);

  // Pré-remplissage avec le compte connecté
  const [prefilledFor, setPrefilledFor] = useState<string | null>(null);
  if (user && prefilledFor !== user.email) {
    setPrefilledFor(user.email);
    setCustomer((c) => ({ ...c, name: c.name || user.name, email: c.email || user.email, phone: c.phone || user.phone || "" }));
  }

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  // Attente du chargement du panier (évite d'afficher "panier vide" une fraction de seconde)
  if (!buyNowId && !cartReady) return <div className="min-h-[50vh]" />;

  // --- PANIER VIDE ---
  if (lines.length === 0 && step !== 3) {
    return (
      <div className="flex-1 flex items-center justify-center px-6 py-24">
        <div className="text-center max-w-sm">
          <div className="w-16 h-16 rounded-full bg-shop-surface border border-shop-border flex items-center justify-center mx-auto mb-5">
            <ShoppingBag className="w-7 h-7 text-shop-muted" />
          </div>
          <h1 className="text-xl font-black text-shop-text">Votre panier est vide</h1>
          <p className="text-sm text-shop-muted mt-2 mb-6">Ajoutez des articles avant de passer commande.</p>
          <Link href="/shop/catalogue" className="inline-flex h-11 px-6 items-center rounded-full bg-shop-accent text-white text-sm font-bold hover:bg-shop-accent-hover transition-colors">
            Voir le catalogue
          </Link>
        </div>
      </div>
    );
  }

  // --- ÉTAPE 1 : VALIDATION ---
  const validateCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (customer.name.trim().length < 2) errs.name = "Entrez votre nom complet";
    if (customer.phone.replace(/\D/g, "").length < 8) errs.phone = "Numéro de téléphone invalide";
    if (!customer.city.trim()) errs.city = "Indiquez votre ville";
    if (customer.address.trim().length < 3) errs.address = "Indiquez votre adresse ou quartier";
    if (customer.email && !/^\S+@\S+\.\S+$/.test(customer.email)) errs.email = "Email invalide";
    setErrors(errs);
    if (Object.keys(errs).length === 0) {
      if (!orderId) setOrderId(generateOrderId());
      if (!momoNumber) setMomoNumber(customer.phone);
      setStep(2);
    }
  };

  // --- FINALISATION DE LA COMMANDE ---
  const finalizeOrder = (status: ToonOrder["status"], paymentDetail: string) => {
    const order: ToonOrder = {
      id: orderId,
      date: new Date().toISOString(),
      items: lines.map((l) => ({ id: l.product.id, name: l.product.name, quantity: l.quantity, price: l.product.price })),
      subtotal,
      delivery,
      total,
      paymentMethod: method,
      paymentDetail,
      status,
      customer: { ...customer, email: customer.email || undefined },
    };
    saveOrder(order);
    setFinalOrder(order);
    if (!buyNowId) clearCart();
    setStep(3);
  };

  // --- SIMULATION MOBILE MONEY ---
  const simulateMobileMoney = () => {
    setMomoError("");
    if (momoNumber.replace(/\D/g, "").length < 8) {
      setMomoError("Entrez un numéro Mobile Money valide");
      return;
    }
    const op = OPERATORS.find((o) => o.key === operator)!;
    setProcessing("sent");
    // 1. Demande envoyée sur le téléphone du client
    setTimeout(() => setProcessing("confirming"), 2500);
    // 2. Le client valide avec son code secret -> paiement confirmé
    setTimeout(() => {
      setProcessing("idle");
      finalizeOrder("payée", `${op.name} · ${momoNumber}`);
    }, 5000);
  };

  const copy = (label: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopied(label);
    setTimeout(() => setCopied(null), 1500);
  };

  const fieldCls = (err?: string) =>
    `w-full h-12 px-4 bg-shop-bg border rounded-xl text-[16px] sm:text-sm text-shop-text placeholder-shop-muted focus:outline-none focus:ring-4 transition-all ${
      err ? "border-red-500/60 focus:ring-red-500/10" : "border-shop-border focus:border-emerald-500/50 focus:ring-emerald-500/10"
    }`;

  // ===========================================================================
  // ÉTAPE 3 : CONFIRMATION
  // ===========================================================================
  if (step === 3 && finalOrder) {
    const pending = finalOrder.status !== "payée";
    return (
      <div className="w-full max-w-2xl mx-auto px-4 sm:px-6 py-10 md:py-16">
        <div className="bg-shop-surface border border-shop-border rounded-3xl p-6 md:p-10 text-center">
          <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-5 ${pending ? "bg-amber-500/10" : "bg-emerald-500/10"}`}>
            {pending ? <Clock className="w-10 h-10 text-amber-400" /> : <CheckCircle2 className="w-10 h-10 text-shop-accent" />}
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-shop-text">{pending ? "Commande enregistrée !" : "Paiement réussi !"}</h1>
          <p className="text-sm text-shop-muted mt-2">
            {pending
              ? "Votre commande sera expédiée dès réception de votre virement (1 à 3 jours ouvrés)."
              : "Merci pour votre achat. Vous allez recevoir un SMS de confirmation."}
          </p>
          <div className="mt-6 inline-flex flex-col items-center px-6 py-3 rounded-2xl bg-shop-bg border border-shop-border">
            <span className="text-[11px] uppercase tracking-wider text-shop-muted">Numéro de commande</span>
            <span className="text-lg font-black text-shop-text tracking-wide">{finalOrder.id}</span>
          </div>

          <ul className="mt-8 text-left divide-y divide-shop-border border-y border-shop-border">
            {finalOrder.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-4 py-3 text-sm">
                <span className="text-shop-text truncate">{i.quantity} × {i.name}</span>
                <span className="text-shop-muted shrink-0">{formatPrice(i.price * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 text-sm text-left space-y-1">
            <div className="flex justify-between text-shop-muted"><span>Livraison</span><span>{finalOrder.delivery === 0 ? "Offerte" : formatPrice(finalOrder.delivery)}</span></div>
            <div className="flex justify-between text-shop-text font-black text-base"><span>Total</span><span>{formatPrice(finalOrder.total)}</span></div>
            <div className="flex justify-between text-shop-muted"><span>Paiement</span><span className="text-right">{finalOrder.paymentDetail}</span></div>
            <div className="flex justify-between text-shop-muted"><span>Livraison à</span><span className="text-right">{finalOrder.customer.address}, {finalOrder.customer.city}</span></div>
          </div>

          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/shop" className="h-12 px-6 rounded-2xl bg-shop-accent text-white font-bold text-sm flex items-center justify-center hover:bg-shop-accent-hover transition-colors">
              Continuer mes achats
            </Link>
            {ready && user ? (
              <Link href="/compte" className="h-12 px-6 rounded-2xl border border-shop-border text-shop-text font-bold text-sm flex items-center justify-center hover:border-shop-accent transition-colors">
                Voir mes commandes
              </Link>
            ) : (
              <button onClick={() => openAuth("signup")} className="h-12 px-6 rounded-2xl border border-shop-border text-shop-text font-bold text-sm hover:border-shop-accent transition-colors">
                Créer un compte pour suivre ma commande
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ===========================================================================
  // ÉTAPES 1 & 2
  // ===========================================================================
  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 md:py-12">
      <button
        onClick={() => (step === 2 && processing === "idle" ? setStep(1) : history.back())}
        className="flex items-center gap-1 text-xs text-shop-muted hover:text-shop-text transition-colors mb-5"
      >
        <ChevronLeft className="w-4 h-4" /> Retour
      </button>

      <h1 className="text-2xl md:text-4xl font-black tracking-tight text-shop-text">Finaliser la commande</h1>

      {/* INDICATEUR D'ÉTAPES */}
      <div className="mt-5 flex items-center gap-3 text-xs font-bold">
        <span className={`flex items-center gap-2 ${step >= 1 ? "text-shop-text" : "text-shop-muted"}`}>
          <span className={`w-6 h-6 rounded-full flex items-center justify-center ${step > 1 ? "bg-shop-accent text-white" : "bg-shop-text text-shop-bg"}`}>
            {step > 1 ? <Check className="w-3.5 h-3.5" /> : "1"}
          </span>
          Livraison
        </span>
        <span className="flex-1 max-w-16 h-px bg-shop-border" />
        <span className={`flex items-center gap-2 ${step === 2 ? "text-shop-text" : "text-shop-muted"}`}>
          <span className={`w-6 h-6 rounded-full flex items-center justify-center ${step === 2 ? "bg-shop-text text-shop-bg" : "bg-shop-card text-shop-muted"}`}>2</span>
          Paiement
        </span>
      </div>

      <div className="mt-6 grid lg:grid-cols-[1fr_380px] gap-6 lg:gap-10 items-start">
        {/* COLONNE PRINCIPALE */}
        <div className="order-2 lg:order-1">
          {step === 1 && (
            <form onSubmit={validateCustomer} className="bg-shop-surface border border-shop-border rounded-3xl p-5 md:p-8" noValidate>
              <div className="flex items-center justify-between gap-3 mb-5">
                <h2 className="text-lg font-black text-shop-text flex items-center gap-2"><MapPin className="w-5 h-5 text-shop-accent" /> Informations de livraison</h2>
                {ready && !user && (
                  <button type="button" onClick={() => openAuth("signin")} className="text-xs font-bold text-shop-accent hover:text-shop-accent-hover flex items-center gap-1">
                    <User className="w-3.5 h-3.5" /> Se connecter
                  </button>
                )}
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Nom complet" error={errors.name}>
                  <input className={fieldCls(errors.name)} value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} placeholder="Ex : Awa Ouédraogo" autoComplete="name" />
                </Field>
                <Field label="Téléphone" error={errors.phone}>
                  <input className={fieldCls(errors.phone)} type="tel" inputMode="tel" value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} placeholder="Ex : 70 00 00 00" autoComplete="tel" />
                </Field>
                <Field label="Ville" error={errors.city}>
                  <input className={fieldCls(errors.city)} value={customer.city} onChange={(e) => setCustomer({ ...customer, city: e.target.value })} autoComplete="address-level2" />
                </Field>
                <Field label="Adresse / Quartier" error={errors.address}>
                  <input className={fieldCls(errors.address)} value={customer.address} onChange={(e) => setCustomer({ ...customer, address: e.target.value })} placeholder="Ex : Ouaga 2000, rue 15.42" autoComplete="street-address" />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="Email (optionnel, pour recevoir la facture)" error={errors.email}>
                    <input className={fieldCls(errors.email)} type="email" value={customer.email} onChange={(e) => setCustomer({ ...customer, email: e.target.value })} placeholder="vous@exemple.com" autoComplete="email" />
                  </Field>
                </div>
              </div>
              <button type="submit" className="mt-6 w-full h-12 rounded-2xl bg-shop-accent text-white font-bold text-sm hover:bg-shop-accent-hover active:scale-[0.98] transition-all shadow-lg shadow-emerald-500/20">
                Continuer vers le paiement
              </button>
            </form>
          )}

          {step === 2 && (
            <div className="bg-shop-surface border border-shop-border rounded-3xl p-5 md:p-8">
              <h2 className="text-lg font-black text-shop-text mb-5 flex items-center gap-2"><Lock className="w-5 h-5 text-shop-accent" /> Mode de paiement</h2>

              {/* CHOIX DE LA MÉTHODE */}
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: "mobile_money" as const, label: "Mobile Money", icon: Smartphone, desc: "Orange, Moov, Wave..." },
                  { key: "virement" as const, label: "Virement bancaire", icon: Landmark, desc: "1 à 3 jours" },
                ].map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    disabled={processing !== "idle"}
                    onClick={() => setMethod(m.key)}
                    className={`text-left p-4 rounded-2xl border transition-all ${
                      method === m.key ? "border-shop-accent bg-emerald-500/10 ring-1 ring-shop-accent" : "border-shop-border bg-shop-bg hover:border-emerald-500/40"
                    }`}
                  >
                    <m.icon className={`w-5 h-5 mb-2 ${method === m.key ? "text-shop-accent" : "text-shop-muted"}`} />
                    <p className="text-sm font-bold text-shop-text">{m.label}</p>
                    <p className="text-[11px] text-shop-muted">{m.desc}</p>
                  </button>
                ))}
              </div>

              {/* ---------- MOBILE MONEY ---------- */}
              {method === "mobile_money" && (
                <div className="mt-6">
                  {processing === "idle" ? (
                    <>
                      <p className="text-xs font-bold uppercase tracking-wider text-shop-muted mb-3">Choisissez votre opérateur</p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {OPERATORS.map((op) => (
                          <button
                            key={op.key}
                            type="button"
                            onClick={() => setOperator(op.key)}
                            className={`flex flex-col items-center gap-2 p-3 rounded-2xl border bg-shop-bg transition-all ${
                              operator === op.key ? `border-transparent ring-2 ${op.ring}` : "border-shop-border hover:border-slate-400/40"
                            }`}
                          >
                            <span className={`w-10 h-10 rounded-xl ${op.color} text-white text-xs font-black flex items-center justify-center shadow`}>{op.letter}</span>
                            <span className="text-xs font-semibold text-shop-text text-center leading-tight">{op.name}</span>
                          </button>
                        ))}
                      </div>
                      <div className="mt-5">
                        <Field label={`Numéro ${OPERATORS.find((o) => o.key === operator)!.name}`} error={momoError}>
                          <input className={fieldCls(momoError)} type="tel" inputMode="tel" value={momoNumber} onChange={(e) => setMomoNumber(e.target.value)} placeholder="Ex : 70 00 00 00" />
                        </Field>
                      </div>
                      <button
                        type="button"
                        onClick={simulateMobileMoney}
                        className="mt-6 w-full h-12 rounded-2xl bg-shop-accent text-white font-bold text-sm hover:bg-shop-accent-hover active:scale-[0.98] transition-all shadow-lg shadow-emerald-500/20"
                      >
                        Payer {formatPrice(total)}
                      </button>
                      <p className="text-[11px] text-shop-muted text-center mt-3">Vous recevrez une demande de confirmation sur votre téléphone.</p>
                    </>
                  ) : (
                    <div className="text-center py-8">
                      <div className="relative w-20 h-20 mx-auto mb-5">
                        <div className="absolute inset-0 rounded-full bg-emerald-500/20 animate-ping" />
                        <div className="relative w-20 h-20 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
                          {processing === "sent" ? <Smartphone className="w-8 h-8 text-shop-accent" /> : <Loader2 className="w-8 h-8 text-shop-accent animate-spin" />}
                        </div>
                      </div>
                      <p className="font-black text-shop-text text-lg">
                        {processing === "sent" ? "Demande envoyée sur votre téléphone" : "Confirmation du paiement..."}
                      </p>
                      <p className="text-sm text-shop-muted mt-2 max-w-sm mx-auto">
                        {processing === "sent"
                          ? `Validez le paiement de ${formatPrice(total)} sur le ${momoNumber} en saisissant votre code secret.`
                          : "Ne fermez pas cette page, nous vérifions la transaction."}
                      </p>
                      <p className="mt-4 inline-block text-[10px] font-bold uppercase tracking-wider text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-full px-3 py-1">
                        Mode simulation — aucun débit réel
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* ---------- VIREMENT BANCAIRE ---------- */}
              {method === "virement" && (
                <div className="mt-6">
                  <p className="text-sm text-shop-muted mb-4">
                    Effectuez un virement du montant total vers le compte ci-dessous, en indiquant <span className="font-bold text-shop-text">votre numéro de commande</span> comme référence.
                  </p>
                  <div className="rounded-2xl bg-shop-bg border border-shop-border divide-y divide-shop-border">
                    {[
                      { label: "Montant", value: formatPrice(total) },
                      { label: "Référence", value: orderId },
                      { label: "Banque", value: BANK_DETAILS.bank },
                      { label: "Titulaire", value: BANK_DETAILS.holder },
                      { label: "IBAN", value: BANK_DETAILS.iban },
                      { label: "BIC / SWIFT", value: BANK_DETAILS.swift },
                    ].map((row) => (
                      <div key={row.label} className="flex items-center justify-between gap-3 px-4 py-3">
                        <div className="min-w-0">
                          <p className="text-[11px] uppercase tracking-wide text-shop-muted">{row.label}</p>
                          <p className="text-sm font-bold text-shop-text break-all">{row.value}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => copy(row.label, row.value)}
                          aria-label={`Copier ${row.label}`}
                          className="w-8 h-8 shrink-0 rounded-lg bg-shop-card flex items-center justify-center text-shop-muted hover:text-shop-text transition-colors"
                        >
                          {copied === row.label ? <Check className="w-3.5 h-3.5 text-shop-accent" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => finalizeOrder("en attente de virement", "Virement bancaire")}
                    className="mt-6 w-full h-12 rounded-2xl bg-shop-accent text-white font-bold text-sm hover:bg-shop-accent-hover active:scale-[0.98] transition-all shadow-lg shadow-emerald-500/20"
                  >
                    J&rsquo;ai effectué le virement
                  </button>
                  <p className="text-[11px] text-shop-muted text-center mt-3">Votre commande sera expédiée dès réception du virement.</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* RÉCAPITULATIF */}
        <aside className="order-1 lg:order-2 lg:sticky lg:top-24 bg-shop-surface border border-shop-border rounded-3xl p-5 md:p-6">
          <h2 className="text-base font-black text-shop-text mb-4">Récapitulatif ({lines.reduce((n, l) => n + l.quantity, 0)})</h2>
          <ul className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {lines.map((l) => (
              <li key={l.product.id} className="flex items-center gap-3">
                <div className={`relative w-12 h-14 rounded-lg overflow-hidden shrink-0 ${l.product.type === "book" ? "bg-shop-card" : "bg-orange-100/60"}`}>
                  <Image src={l.product.image} alt={l.product.name} fill className={l.product.type === "book" ? "object-cover" : "object-contain p-1"} sizes="48px" />
                  <span className="absolute -top-0 -right-0 min-w-5 h-5 px-1 rounded-bl-lg bg-shop-text text-shop-bg text-[10px] font-black flex items-center justify-center">{l.quantity}</span>
                </div>
                <p className="flex-1 text-sm text-shop-text line-clamp-2">{l.product.name}</p>
                <span className="text-sm font-bold text-shop-text shrink-0">{formatPrice(l.product.price * l.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-5 pt-4 border-t border-shop-border space-y-1.5 text-sm">
            <div className="flex justify-between text-shop-muted"><span>Sous-total</span><span>{formatPrice(subtotal)}</span></div>
            <div className="flex justify-between text-shop-muted"><span>Livraison</span><span>{delivery === 0 ? "Offerte" : formatPrice(delivery)}</span></div>
            <div className="flex justify-between text-shop-text font-black text-lg pt-2"><span>Total</span><span>{formatPrice(total)}</span></div>
          </div>
          <p className="mt-4 text-[11px] text-shop-muted flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-shop-accent shrink-0" /> Paiement 100% sécurisé</p>
        </aside>
      </div>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-shop-muted mb-1.5">{label}</span>
      {children}
      {error && <span className="block text-xs text-red-400 mt-1">{error}</span>}
    </label>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-[50vh]" />}>
      <CheckoutContent />
    </Suspense>
  );
}
