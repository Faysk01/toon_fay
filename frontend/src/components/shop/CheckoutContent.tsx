"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  ChevronLeft, Smartphone, Landmark, Banknote, CheckCircle2, Loader2, Copy, Check, ShieldCheck, Clock, ShoppingBag,
  User, MapPin, LocateFixed, Map as MapIcon, Printer, Navigation, Truck,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth, saveOrder, fromApiOrder, type ApiOrder, type ToonOrder } from "@/context/AuthContext";
import { apiFetch, errorMessage, isNoBackend } from "@/lib/client-api";
import { previousPath } from "@/lib/nav-trail";
import { formatPrice, DELIVERY_FEE, FREE_DELIVERY_FROM, type Product } from "@/data/productsData";
import { CITIES, cityCenter, coords, mapsUrl, round6, GeoPoint } from "@/lib/geo";

// La carte n'est chargée que dans le navigateur
const DeliveryMap = dynamic(() => import("@/components/shop/DeliveryMap"), {
  ssr: false,
  loading: () => <div className="h-[280px] rounded-2xl bg-slate-100 animate-pulse" />,
});

// ==============================================================================
// COMMANDE (fond blanc, style "bon de commande")
// 1. Livraison : adresse + position GPS sur la carte
// 2. Paiement : Mobile Money, à la livraison ou virement (SIMULATION)
// 3. Reçu de commande
// ⚠️ Aucun argent n'est débité. Pour le vrai paiement (CinetPay, PayDunya, FedaPay...),
//    il suffira de remplacer la fonction simulateMobileMoney.
// ==============================================================================

const OPERATORS = [
  { key: "orange", name: "Orange Money", color: "bg-orange-500", ring: "ring-orange-500", letter: "OM" },
  { key: "moov", name: "Moov Money", color: "bg-blue-600", ring: "ring-blue-600", letter: "MV" },
  { key: "wave", name: "Wave", color: "bg-sky-400", ring: "ring-sky-400", letter: "W" },
  { key: "telecel", name: "Telecel Money", color: "bg-red-600", ring: "ring-red-600", letter: "TC" },
] as const;

// ⚠️ COORDONNÉES BANCAIRES À REMPLACER PAR LES VRAIES
const BANK_DETAILS = {
  bank: "Nom de votre banque",
  holder: "AfrikStudio - Talen Shop",
  iban: "BF00 0000 0000 0000 0000 0000 000",
  swift: "XXXXXXXX",
};

const LABELS = ["Domicile", "Bureau", "Autre"];
type Method = "mobile_money" | "livraison" | "virement";
interface Line {
  product: Product;
  quantity: number;
}

function generateOrderId() {
  const d = new Date();
  const datePart = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `TALEN-${datePart}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

export default function CheckoutContent({ buyNowProduct, buyNowQty }: { buyNowProduct: Product | null; buyNowQty: number }) {
  const router = useRouter();
  const { lines: cartLines, clearCart, ready: cartReady } = useCart();
  const { user, ready, openAuth } = useAuth();

  // "Acheter maintenant" (un seul produit) ou contenu du panier
  const buyNowId = buyNowProduct?.id ?? null;
  const lines: Line[] = useMemo(() => {
    if (buyNowProduct) return buyNowProduct.inStock ? [{ product: buyNowProduct, quantity: buyNowQty }] : [];
    return cartLines.map((l) => ({ product: l.product, quantity: l.quantity }));
  }, [buyNowProduct, buyNowQty, cartLines]);

  const subtotal = lines.reduce((n, l) => n + l.product.price * l.quantity, 0);
  const delivery = subtotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE;
  const total = subtotal + delivery;
  const itemCount = lines.reduce((n, l) => n + l.quantity, 0);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [orderId, setOrderId] = useState("");
  const [form, setForm] = useState({ label: "Domicile", name: "", phone: "", city: "Ouagadougou", district: "", street: "", landmark: "", email: "" });
  const [point, setPoint] = useState<GeoPoint | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoProblem, setGeoProblem] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [method, setMethod] = useState<Method>("mobile_money");
  const [operator, setOperator] = useState<(typeof OPERATORS)[number]["key"]>("orange");
  const [momoNumber, setMomoNumber] = useState("");
  const [momoError, setMomoError] = useState("");
  const [processing, setProcessing] = useState<"idle" | "sent" | "confirming">("idle");
  const [copied, setCopied] = useState<string | null>(null);
  const [finalOrder, setFinalOrder] = useState<ToonOrder | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Pré-remplissage avec le compte connecté
  const [prefilledFor, setPrefilledFor] = useState<string | null>(null);
  if (user && prefilledFor !== user.email) {
    setPrefilledFor(user.email);
    setForm((f) => ({ ...f, name: f.name || user.name, email: f.email || user.email, phone: f.phone || user.phone || "" }));
  }

  const clearPlaceError = () =>
    setErrors((prev) => {
      const next = { ...prev };
      delete next.place;
      return next;
    });

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const goTo = (s: 1 | 2 | 3) => {
    setStep(s);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // --- GPS du navigateur ---
  const locate = () => {
    setGeoProblem(null);
    if (!navigator.geolocation) {
      setGeoProblem("Votre navigateur ne permet pas la localisation. Placez l'épingle vous-même sur la carte.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPoint({
          latitude: round6(pos.coords.latitude),
          longitude: round6(pos.coords.longitude),
          accuracy: pos.coords.accuracy ? Math.round(pos.coords.accuracy) : null,
        });
        clearPlaceError();
        setLocating(false);
      },
      () => {
        setGeoProblem("Impossible d'obtenir votre position. Autorisez la localisation ou placez l'épingle vous-même sur la carte.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  };

  // ===========================================================================
  // ATTENTE / PANIER VIDE
  // ===========================================================================
  if (!buyNowId && !cartReady) return <div className="min-h-[50vh] bg-white" />;

  if (lines.length === 0 && step !== 3) {
    return (
      <div className="flex-1 flex items-center justify-center px-6 py-24 bg-white">
        <div className="text-center max-w-sm">
          <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-5">
            <ShoppingBag className="w-7 h-7 text-slate-400" />
          </div>
          <h1 className="text-xl font-black text-slate-900">Votre panier est vide</h1>
          <p className="text-sm text-slate-500 mt-2 mb-6">Découvrez nos produits et ajoutez vos coups de cœur au panier.</p>
          <Link href="/shop/catalogue" className="inline-flex h-11 px-6 items-center rounded-full bg-slate-900 text-white text-sm font-bold hover:bg-emerald-600 transition-colors">
            Voir le catalogue
          </Link>
        </div>
      </div>
    );
  }

  // ===========================================================================
  // ÉTAPE 1 → 2 : validation de l'adresse
  // ===========================================================================
  const validateAddress = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (form.name.trim().length < 2) errs.name = "Indiquez le nom du destinataire";
    if (form.phone.replace(/\D/g, "").length < 8) errs.phone = "Numéro de téléphone invalide";
    if (!form.city.trim()) errs.city = "Indiquez la ville";
    if (!point && form.street.trim().length < 3) errs.place = "Indiquez votre position sur la carte (ou une adresse ci-dessous)";
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) errs.email = "Email invalide";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    if (!orderId) setOrderId(generateOrderId());
    if (!momoNumber) setMomoNumber(form.phone);
    goTo(2);
  };

  const addressText = [form.street, form.district].map((x) => x.trim()).filter(Boolean).join(", ") || "Position GPS";

  // ===========================================================================
  // FINALISATION
  // ===========================================================================
  /**
   * Enregistre la commande dans le backend (les prix sont recalculés côté serveur).
   * Sans backend (site de démonstration) : la commande est gardée dans le navigateur.
   */
  const finalizeOrder = async (status: ToonOrder["status"], paymentDetail: string, operatorName?: string): Promise<boolean> => {
    const customer: ToonOrder["customer"] = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      city: form.city.trim(),
      address: addressText,
      email: form.email.trim() || undefined,
      label: form.label,
      landmark: form.landmark.trim() || undefined,
      latitude: point?.latitude,
      longitude: point?.longitude,
    };
    setOrderError(null);
    setSubmitting(true);
    let order: ToonOrder;
    try {
      const created = await apiFetch<ApiOrder>("/public/orders", {
        method: "POST",
        body: {
          items: lines.map((l) => ({ slug: l.product.id, quantity: l.quantity })),
          customer: {
            name: customer.name,
            phone: customer.phone,
            email: customer.email ?? "",
            city: customer.city,
            district: form.district.trim() || undefined,
            street: form.street.trim() || undefined,
            landmark: customer.landmark,
            label: form.label,
            latitude: point?.latitude ?? null,
            longitude: point?.longitude ?? null,
          },
          payment: {
            method: method === "mobile_money" ? "MOBILE_MONEY" : method === "livraison" ? "LIVRAISON" : "VIREMENT",
            ...(method === "mobile_money" && { operator: operatorName, phone: momoNumber.trim() }),
          },
        },
      });
      order = fromApiOrder(created, customer);
    } catch (e) {
      if (!isNoBackend(e)) {
        setOrderError(errorMessage(e, "La commande n’a pas pu être enregistrée. Réessayez."));
        setSubmitting(false);
        return false;
      }
      // Mode démonstration sans backend
      order = {
        id: orderId,
        date: new Date().toISOString(),
        items: lines.map((l) => ({ id: l.product.id, name: l.product.name, quantity: l.quantity, price: l.product.price })),
        subtotal,
        delivery,
        total,
        paymentMethod: method,
        paymentDetail,
        status,
        customer,
      };
      saveOrder(order);
    }
    setSubmitting(false);
    setFinalOrder(order);
    if (!buyNowId) clearCart();
    goTo(3);
    return true;
  };

  // --- SIMULATION MOBILE MONEY ---
  const simulateMobileMoney = () => {
    setMomoError("");
    if (momoNumber.replace(/\D/g, "").length < 8) return setMomoError("Entrez un numéro Mobile Money valide");
    const op = OPERATORS.find((o) => o.key === operator)!;
    setProcessing("sent");
    // SIMULATION : le client « valide » sur son téléphone, puis on enregistre la commande payée
    setTimeout(() => setProcessing("confirming"), 2500);
    setTimeout(async () => {
      const ok = await finalizeOrder("payée", `${op.name} · ${momoNumber}`, op.name);
      if (!ok) setProcessing("idle");
    }, 4000);
  };

  const copy = (label: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopied(label);
    setTimeout(() => setCopied(null), 1500);
  };

  const inputCls = (err?: string) =>
    `w-full h-12 px-4 rounded-xl bg-white border text-[16px] sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 transition-all ${
      err ? "border-red-400 focus:ring-red-500/10" : "border-slate-200 focus:border-emerald-500 focus:ring-emerald-500/10"
    }`;

  // ===========================================================================
  // ÉTAPE 3 : REÇU
  // ===========================================================================
  if (step === 3 && finalOrder) return <Receipt order={finalOrder} loggedIn={ready && !!user} onSignup={() => openAuth("signup")} />;

  // ===========================================================================
  // ÉTAPES 1 & 2
  // ===========================================================================
  return (
    <div className="bg-slate-50 flex-1">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 md:py-10">
        <button
          onClick={() => (step === 2 && processing === "idle" ? goTo(1) : previousPath() ? router.back() : router.push("/shop"))}
          className="flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors mb-4"
        >
          <ChevronLeft className="w-4 h-4" /> Retour
        </button>

        <h1 className="text-2xl md:text-4xl font-black tracking-tight text-slate-900">Finaliser la commande</h1>

        {/* ÉTAPES */}
        <ol className="mt-5 flex items-center gap-3 text-xs font-bold">
          {["Livraison", "Paiement", "Reçu"].map((label, i) => {
            const n = (i + 1) as 1 | 2 | 3;
            const done = step > n;
            const active = step === n;
            return (
              <li key={label} className="flex items-center gap-3">
                <span className={`flex items-center gap-2 ${active || done ? "text-slate-900" : "text-slate-400"}`}>
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center ${
                      done ? "bg-emerald-600 text-white" : active ? "bg-slate-900 text-white" : "bg-slate-200 text-slate-500"
                    }`}
                  >
                    {done ? <Check className="w-3.5 h-3.5" /> : n}
                  </span>
                  {label}
                </span>
                {i < 2 && <span className="w-6 sm:w-12 h-px bg-slate-300" />}
              </li>
            );
          })}
        </ol>

        <div className="mt-6 grid lg:grid-cols-[minmax(0,1fr)_380px] gap-6 lg:gap-8 items-start">
          {/* ------------------------------ COLONNE PRINCIPALE ------------------------------ */}
          <div className="order-2 lg:order-1">
            {step === 1 && (
              <form onSubmit={validateAddress} noValidate className="bg-white rounded-3xl border border-slate-200 p-5 md:p-8 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                    <Truck className="w-5 h-5 text-emerald-600" /> Adresse de livraison
                  </h2>
                  {ready && !user && (
                    <button type="button" onClick={() => openAuth("signin")} className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                      <User className="w-3.5 h-3.5" /> Se connecter
                    </button>
                  )}
                </div>

                {/* --- OÙ VOUS LIVRER ? --- */}
                <div className={`mt-5 rounded-2xl border p-4 ${errors.place ? "border-red-300 bg-red-50/40" : "border-slate-200 bg-slate-50"}`}>
                  {!point ? (
                    <>
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                          <MapPin className="w-5 h-5 text-emerald-700" />
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">Où vous livrer ?</p>
                          <p className="text-sm text-slate-500 leading-snug">Votre position GPS permet au livreur de vous trouver, même sans adresse précise.</p>
                        </div>
                      </div>
                      <div className="mt-4 grid sm:grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={locate}
                          disabled={locating}
                          className="h-11 rounded-xl bg-slate-900 text-white text-sm font-bold flex items-center justify-center gap-2 hover:bg-emerald-600 transition-colors disabled:opacity-60"
                        >
                          {locating ? <Loader2 className="w-4 h-4 animate-spin" /> : <LocateFixed className="w-4 h-4" />}
                          Utiliser ma position actuelle
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPoint(cityCenter(form.city));
                            clearPlaceError();
                          }}
                          className="h-11 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-bold flex items-center justify-center gap-2 hover:border-slate-900 transition-colors"
                        >
                          <MapIcon className="w-4 h-4" /> Placer l&rsquo;épingle sur la carte
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="font-bold text-slate-900 mb-3">Lieu de livraison</p>
                      <DeliveryMap point={point} onMove={setPoint} />
                      <p className="mt-3 text-xs text-slate-600 flex items-start gap-2 leading-relaxed">
                        <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>
                          {point.accuracy ? `Position GPS trouvée (précision ±${point.accuracy} m). ` : "Épingle placée sur la carte. "}
                          Faites glisser la carte pour mettre l&rsquo;épingle exactement sur votre porte.
                        </span>
                      </p>
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={locate}
                          disabled={locating}
                          className="flex-1 h-10 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 flex items-center justify-center gap-1.5 hover:border-slate-900"
                        >
                          {locating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LocateFixed className="w-3.5 h-3.5" />} Me relocaliser
                        </button>
                        <button type="button" onClick={() => setPoint(null)} className="h-10 px-4 rounded-xl text-xs font-bold text-slate-500 hover:text-red-500">
                          Retirer
                        </button>
                      </div>
                    </>
                  )}
                  {geoProblem && <p className="mt-3 text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2">{geoProblem}</p>}
                  {errors.place && <p className="mt-3 text-xs font-semibold text-red-500">{errors.place}</p>}
                </div>

                {/* --- TYPE D'ADRESSE --- */}
                <div className="mt-5 flex gap-2">
                  {LABELS.map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, label: l }))}
                      className={`h-9 px-4 rounded-full text-xs font-bold border transition-colors ${
                        form.label === l ? "bg-slate-900 border-slate-900 text-white" : "bg-white border-slate-200 text-slate-600 hover:border-slate-400"
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>

                {/* --- CHAMPS --- */}
                <div className="mt-5 grid sm:grid-cols-2 gap-4">
                  <Field label="Nom du destinataire" error={errors.name}>
                    <input className={inputCls(errors.name)} value={form.name} onChange={set("name")} placeholder="Ex : Awa Ouédraogo" autoComplete="name" />
                  </Field>
                  <Field label="Téléphone" error={errors.phone}>
                    <input className={inputCls(errors.phone)} type="tel" inputMode="tel" value={form.phone} onChange={set("phone")} placeholder="Ex : 70 12 34 56" autoComplete="tel" />
                  </Field>
                  <Field label="Ville" error={errors.city}>
                    <input className={inputCls(errors.city)} value={form.city} onChange={set("city")} list="toon-cities" autoComplete="address-level2" />
                    <datalist id="toon-cities">
                      {CITIES.map((c) => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                  </Field>
                  <Field label="Quartier">
                    <input className={inputCls()} value={form.district} onChange={set("district")} placeholder="Ex : Ouaga 2000, Gounghin, Zogona…" />
                  </Field>
                  <div className="sm:col-span-2">
                    <Field label={point ? "Adresse (facultatif)" : "Adresse"}>
                      <input
                        className={inputCls(!point ? errors.place : undefined)}
                        value={form.street}
                        onChange={set("street")}
                        placeholder={point ? "Rue, villa — si vous en avez une" : "Rue, villa, immeuble"}
                        autoComplete="street-address"
                      />
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <Field label="Repères et instructions pour le livreur (facultatif)">
                      <textarea
                        className={`${inputCls()} h-auto py-3 min-h-[84px] resize-none`}
                        value={form.landmark}
                        onChange={set("landmark")}
                        placeholder="Ex : portail bleu face à la pharmacie, appeler en arrivant"
                      />
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <Field label="Email (facultatif, pour recevoir le reçu)" error={errors.email}>
                      <input className={inputCls(errors.email)} type="email" value={form.email} onChange={set("email")} placeholder="vous@exemple.com" autoComplete="email" />
                    </Field>
                  </div>
                </div>

                <button type="submit" className="mt-6 w-full h-12 rounded-2xl bg-slate-900 text-white font-bold text-sm hover:bg-emerald-600 active:scale-[0.98] transition-all shadow-lg shadow-slate-900/10">
                  Continuer vers le paiement
                </button>
              </form>
            )}

            {step === 2 && (
              <div className="flex flex-col gap-4">
                {/* Rappel de l'adresse */}
                <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0 text-sm">
                    <p className="font-bold text-slate-900">{form.label} — {form.name}</p>
                    <p className="text-slate-500 truncate">{addressText}, {form.city} · {form.phone}</p>
                    {point && <p className="text-xs text-emerald-700 font-semibold mt-0.5">📍 Position GPS enregistrée</p>}
                  </div>
                  {processing === "idle" && (
                    <button onClick={() => goTo(1)} className="text-xs font-bold text-slate-500 hover:text-slate-900">Modifier</button>
                  )}
                </div>

                <div className="bg-white rounded-3xl border border-slate-200 p-5 md:p-8 shadow-sm">
                  <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-emerald-600" /> Mode de paiement
                  </h2>

                  {/* CHOIX */}
                  <div className="mt-5 grid gap-3">
                    {[
                      { key: "mobile_money" as const, icon: Smartphone, title: "Mobile Money maintenant", desc: "Orange Money, Moov Money, Wave, Telecel Money." },
                      { key: "livraison" as const, icon: Banknote, title: "Paiement à la livraison", desc: "En espèces ou Mobile Money à la réception du colis." },
                      { key: "virement" as const, icon: Landmark, title: "Virement bancaire", desc: "Expédition dès réception du virement (1 à 3 jours)." },
                    ].map((m) => (
                      <button
                        key={m.key}
                        type="button"
                        disabled={processing !== "idle"}
                        onClick={() => setMethod(m.key)}
                        className={`flex items-center gap-4 text-left p-4 rounded-2xl border transition-all ${
                          method === m.key ? "border-slate-900 ring-1 ring-slate-900 bg-slate-50" : "border-slate-200 hover:border-slate-400"
                        }`}
                      >
                        <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${method === m.key ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-500"}`}>
                          <m.icon className="w-5 h-5" />
                        </span>
                        <span className="flex-1">
                          <span className="block text-sm font-bold text-slate-900">{m.title}</span>
                          <span className="block text-xs text-slate-500">{m.desc}</span>
                        </span>
                        <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${method === m.key ? "border-slate-900" : "border-slate-300"}`}>
                          {method === m.key && <span className="w-2.5 h-2.5 rounded-full bg-slate-900" />}
                        </span>
                      </button>
                    ))}
                  </div>

                  {orderError && <p className="mt-5 text-sm font-semibold text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3">{orderError}</p>}

                  {/* ---------- MOBILE MONEY ---------- */}
                  {method === "mobile_money" && (
                    <div className="mt-6 pt-6 border-t border-dashed border-slate-200">
                      {processing === "idle" ? (
                        <>
                          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Votre opérateur</p>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                            {OPERATORS.map((op) => (
                              <button
                                key={op.key}
                                type="button"
                                onClick={() => setOperator(op.key)}
                                className={`flex flex-col items-center gap-2 p-3 rounded-2xl border bg-white transition-all ${
                                  operator === op.key ? `border-transparent ring-2 ${op.ring}` : "border-slate-200 hover:border-slate-400"
                                }`}
                              >
                                <span className={`w-10 h-10 rounded-xl ${op.color} text-white text-xs font-black flex items-center justify-center shadow`}>{op.letter}</span>
                                <span className="text-xs font-semibold text-slate-800 text-center leading-tight">{op.name}</span>
                              </button>
                            ))}
                          </div>
                          <div className="mt-5">
                            <Field label={`Numéro ${OPERATORS.find((o) => o.key === operator)!.name} qui va payer`} error={momoError}>
                              <input className={inputCls(momoError)} type="tel" inputMode="tel" value={momoNumber} onChange={(e) => setMomoNumber(e.target.value)} placeholder="Ex : 70 12 34 56" />
                            </Field>
                          </div>
                          <button
                            type="button"
                            onClick={simulateMobileMoney}
                            className="mt-6 w-full h-12 rounded-2xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700 active:scale-[0.98] transition-all shadow-lg shadow-emerald-600/20"
                          >
                            Payer {formatPrice(total)}
                          </button>
                          <p className="text-[11px] text-slate-500 text-center mt-3">Vous recevrez une demande de confirmation sur votre téléphone.</p>
                        </>
                      ) : (
                        <div className="text-center py-6">
                          <div className="relative w-20 h-20 mx-auto mb-5">
                            <div className="absolute inset-0 rounded-full bg-emerald-500/20 animate-ping" />
                            <div className="relative w-20 h-20 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                              {processing === "sent" ? <Smartphone className="w-8 h-8 text-emerald-600" /> : <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />}
                            </div>
                          </div>
                          <p className="font-black text-slate-900 text-lg">
                            {processing === "sent" ? "Demande envoyée sur votre téléphone" : "Confirmation du paiement…"}
                          </p>
                          <p className="text-sm text-slate-500 mt-2 max-w-sm mx-auto">
                            {processing === "sent"
                              ? `Validez le paiement de ${formatPrice(total)} sur le ${momoNumber} en saisissant votre code secret.`
                              : "Ne fermez pas cette page, nous vérifions la transaction."}
                          </p>
                          <p className="mt-4 inline-block text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-3 py-1">
                            Mode simulation — aucun débit réel
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ---------- À LA LIVRAISON ---------- */}
                  {method === "livraison" && (
                    <div className="mt-6 pt-6 border-t border-dashed border-slate-200">
                      <p className="text-sm text-slate-600 leading-relaxed">
                        Vous réglerez <span className="font-bold text-slate-900">{formatPrice(total)}</span> au livreur, en espèces ou par Mobile Money, à la réception de votre colis.
                      </p>
                      <button
                        type="button"
                        onClick={() => void finalizeOrder("à payer à la livraison", "Paiement à la livraison")}
                        disabled={submitting}
                        className="mt-5 w-full h-12 rounded-2xl bg-slate-900 text-white font-bold text-sm hover:bg-emerald-600 active:scale-[0.98] transition-all"
                      >
                        {submitting ? "Enregistrement…" : "Confirmer la commande"}
                      </button>
                    </div>
                  )}

                  {/* ---------- VIREMENT ---------- */}
                  {method === "virement" && (
                    <div className="mt-6 pt-6 border-t border-dashed border-slate-200">
                      <p className="text-sm text-slate-600 mb-4">
                        Validez la commande : vous recevrez votre <span className="font-bold text-slate-900">numéro de commande</span>, à indiquer comme référence du virement.
                      </p>
                      <div className="rounded-2xl border border-slate-200 divide-y divide-slate-100">
                        {[
                          { label: "Montant", value: formatPrice(total) },
                          { label: "Référence", value: "Votre n° de commande (après validation)" },
                          { label: "Banque", value: BANK_DETAILS.bank },
                          { label: "Titulaire", value: BANK_DETAILS.holder },
                          { label: "IBAN", value: BANK_DETAILS.iban },
                          { label: "BIC / SWIFT", value: BANK_DETAILS.swift },
                        ].map((row) => (
                          <div key={row.label} className="flex items-center justify-between gap-3 px-4 py-3">
                            <div className="min-w-0">
                              <p className="text-[11px] uppercase tracking-wide text-slate-400">{row.label}</p>
                              <p className="text-sm font-bold text-slate-900 break-all">{row.value}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => copy(row.label, row.value)}
                              aria-label={`Copier ${row.label}`}
                              className="w-8 h-8 shrink-0 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500 hover:text-slate-900"
                            >
                              {copied === row.label ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => void finalizeOrder("en attente de virement", "Virement bancaire")}
                        disabled={submitting}
                        className="mt-5 w-full h-12 rounded-2xl bg-slate-900 text-white font-bold text-sm hover:bg-emerald-600 active:scale-[0.98] transition-all"
                      >
                        {submitting ? "Enregistrement…" : "Valider la commande"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* ------------------------------ RÉCAPITULATIF (bon de commande) ------------------------------ */}
          <aside className="order-1 lg:order-2 lg:sticky lg:top-24 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 pt-5 pb-4 border-b border-dashed border-slate-200 flex items-center justify-between">
              <h2 className="font-black text-slate-900">Votre commande</h2>
              <span className="text-xs font-semibold text-slate-500">{itemCount} article{itemCount > 1 ? "s" : ""}</span>
            </div>
            <ul className="px-5 py-4 space-y-4 max-h-72 overflow-y-auto">
              {lines.map((l) => {
                const isBook = l.product.type === "book";
                return (
                  <li key={l.product.id} className="flex items-center gap-3">
                    <div className={`relative w-12 h-16 rounded-md overflow-hidden shrink-0 shadow ${isBook ? "bg-slate-100" : "bg-product-stage"}`}>
                      <Image src={l.product.image} alt={l.product.name} fill className={isBook ? "object-cover" : "object-contain p-1"} sizes="48px" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-900 line-clamp-2 leading-snug">{l.product.name}</p>
                      <p className="text-xs text-slate-500">
                        {l.quantity} × {formatPrice(l.product.price)}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-slate-900 shrink-0">{formatPrice(l.product.price * l.quantity)}</span>
                  </li>
                );
              })}
            </ul>
            <div className="px-5 pb-5 pt-4 border-t border-dashed border-slate-200 space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-500"><span>Sous-total</span><span>{formatPrice(subtotal)}</span></div>
              <div className="flex justify-between text-slate-500"><span>Livraison à domicile</span><span>{delivery === 0 ? "Offerte" : formatPrice(delivery)}</span></div>
              <div className="flex justify-between text-slate-900 font-black text-xl pt-2"><span>Total</span><span>{formatPrice(total)}</span></div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

// ==============================================================================
// REÇU DE COMMANDE (imprimable)
// ==============================================================================
function Receipt({ order, loggedIn, onSignup }: { order: ToonOrder; loggedIn: boolean; onSignup: () => void }) {
  const paid = order.status === "payée";
  const gps = order.customer.latitude != null && order.customer.longitude != null
    ? { latitude: order.customer.latitude, longitude: order.customer.longitude }
    : null;

  return (
    <div className="bg-slate-50 flex-1 print:bg-white">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 md:py-14">
        <div className="text-center mb-6 print:hidden">
          <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${paid ? "bg-emerald-100" : "bg-amber-100"}`}>
            {paid ? <CheckCircle2 className="w-8 h-8 text-emerald-600" /> : <Clock className="w-8 h-8 text-amber-600" />}
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900">{paid ? "Paiement réussi !" : "Commande confirmée !"}</h1>
          <p className="text-sm text-slate-500 mt-1">
            {order.paymentMethod === "livraison"
              ? "Vous paierez à la réception. Le livreur vous appellera avant de passer."
              : order.paymentMethod === "virement"
              ? "Votre commande sera expédiée dès réception du virement."
              : "Merci ! Votre commande est en préparation, vous allez recevoir un SMS."}
          </p>
        </div>

        {/* LE "DOCUMENT" */}
        <div className="relative bg-white rounded-3xl border border-slate-200 shadow-[0_30px_60px_-30px_rgba(15,23,42,0.35)] overflow-hidden">
          <div className="h-2 bg-gradient-to-r from-emerald-500 via-amber-400 to-emerald-600" />
          <div className="p-6 md:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-logo text-xl font-black tracking-tight text-slate-900">TALEN<span className="text-emerald-500">.</span> <span className="text-sm font-bold text-slate-400">Shop</span></p>
                <p className="text-xs text-slate-500 mt-0.5">Reçu de commande</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-widest text-slate-400">N° de commande</p>
                <p className="font-black text-slate-900">{order.id}</p>
                <p className="text-xs text-slate-500">{new Date(order.date).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" })}</p>
              </div>
            </div>

            {/* Tampon */}
            <div
              className={`inline-block mt-5 sm:mt-0 sm:absolute sm:right-8 sm:top-28 rotate-[-8deg] border-[3px] rounded-lg px-3 py-1 text-xs md:text-sm font-black uppercase tracking-widest opacity-80 ${
                paid ? "border-emerald-600 text-emerald-600" : "border-amber-500 text-amber-600"
              }`}
            >
              {paid ? "Payé" : order.paymentMethod === "livraison" ? "À payer à la livraison" : "En attente"}
            </div>

            <div className="mt-6 sm:mt-8 grid sm:grid-cols-2 gap-5 text-sm">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-slate-400 mb-1">Livré à</p>
                <p className="font-bold text-slate-900">{order.customer.name}</p>
                <p className="text-slate-600">{order.customer.address}, {order.customer.city}</p>
                <p className="text-slate-600">{order.customer.phone}</p>
                {order.customer.landmark && <p className="text-slate-500 italic mt-1">« {order.customer.landmark} »</p>}
                {gps && (
                  <a href={mapsUrl(gps)} target="_blank" rel="noopener noreferrer" className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline">
                    <Navigation className="w-3.5 h-3.5" /> GPS {coords(gps)}
                  </a>
                )}
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-widest text-slate-400 mb-1">Paiement</p>
                <p className="font-bold text-slate-900">{order.paymentDetail}</p>
                <p className="text-slate-600 first-letter:uppercase">{order.status}</p>
              </div>
            </div>

            {order.paymentMethod === "virement" && order.status === "en attente de virement" && (
              <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50/60 p-4 text-sm">
                <p className="font-bold text-slate-900">Virement à effectuer</p>
                <p className="text-slate-600 mt-1">
                  Montant : <span className="font-bold">{formatPrice(order.total)}</span> · Référence : <span className="font-bold">{order.id}</span>
                </p>
                <p className="text-slate-600">Banque : {BANK_DETAILS.bank} · Titulaire : {BANK_DETAILS.holder}</p>
                <p className="text-slate-600 break-all">IBAN : {BANK_DETAILS.iban} · BIC : {BANK_DETAILS.swift}</p>
              </div>
            )}

            <table className="mt-8 w-full text-sm">
              <thead>
                <tr className="text-[10px] uppercase tracking-widest text-slate-400 border-b border-slate-200">
                  <th className="text-left font-semibold pb-2">Article</th>
                  <th className="text-center font-semibold pb-2 w-12">Qté</th>
                  <th className="text-right font-semibold pb-2">Montant</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((i) => (
                  <tr key={i.id} className="border-b border-dashed border-slate-200">
                    <td className="py-3 pr-2 text-slate-900 font-medium">{i.name}</td>
                    <td className="py-3 text-center text-slate-600">{i.quantity}</td>
                    <td className="py-3 text-right text-slate-900">{formatPrice(i.price * i.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-4 ml-auto max-w-xs space-y-1 text-sm">
              <div className="flex justify-between text-slate-500"><span>Sous-total</span><span>{formatPrice(order.subtotal)}</span></div>
              <div className="flex justify-between text-slate-500"><span>Livraison</span><span>{order.delivery === 0 ? "Offerte" : formatPrice(order.delivery)}</span></div>
              <div className="flex justify-between text-slate-900 font-black text-lg pt-1 border-t border-slate-200"><span>Total</span><span>{formatPrice(order.total)}</span></div>
            </div>

            <p className="mt-8 text-[11px] text-slate-400 text-center">Merci pour votre confiance — Talen Shop par AfrikStudio</p>
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center print:hidden">
          <button onClick={() => window.print()} className="h-12 px-5 rounded-2xl border border-slate-300 bg-white text-slate-700 font-bold text-sm flex items-center justify-center gap-2 hover:border-slate-900">
            <Printer className="w-4 h-4" /> Imprimer / PDF
          </button>
          <Link href="/shop" className="h-12 px-6 rounded-2xl bg-slate-900 text-white font-bold text-sm flex items-center justify-center hover:bg-emerald-600 transition-colors">
            Continuer mes achats
          </Link>
          {loggedIn ? (
            <Link href="/compte" className="h-12 px-5 rounded-2xl border border-slate-300 bg-white text-slate-700 font-bold text-sm flex items-center justify-center hover:border-slate-900">
              Mes commandes
            </Link>
          ) : (
            <button onClick={onSignup} className="h-12 px-5 rounded-2xl border border-slate-300 bg-white text-slate-700 font-bold text-sm hover:border-slate-900">
              Créer un compte pour suivre ma commande
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-slate-600 mb-1.5">{label}</span>
      {children}
      {error && <span className="block text-xs text-red-500 mt-1">{error}</span>}
    </label>
  );
}
