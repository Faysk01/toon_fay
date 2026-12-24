"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ChevronLeft, Minus, Plus, ShoppingBag, Zap, Check, Star, BookOpen, Truck, MapPin, Smartphone, Banknote, Landmark,
  Ruler, Layers, Languages, CalendarDays, FileText, X, ChevronRight, ShieldCheck,
} from "lucide-react";
import { formatPrice, DELIVERY_FEE, FREE_DELIVERY_FROM } from "@/data/productsData";
import { BOOKS_DATA } from "@/data/booksData";
import { POPULAR_SERIES, NEW_RELEASES, DATA_BY_CATEGORY } from "@/data/Webtoons";
import { useCart } from "@/context/CartContext";
import BookCover3D from "@/components/editions/BookCover3D";
import BookCard from "@/components/editions/BookCard";

// ==============================================================================
// PAGE D'UNE ÉDITION PHYSIQUE (fond blanc, présentation "librairie")
// ==============================================================================

const ALL_SERIES = [...POPULAR_SERIES, ...NEW_RELEASES, ...Object.values(DATA_BY_CATEGORY).flat()];

export default function BookDetail({ bookId }: { bookId: string }) {
  const book = BOOKS_DATA.find((b) => b.id === bookId)!;
  const router = useRouter();
  const { addItem, openCart } = useCart();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [readerPage, setReaderPage] = useState<number | null>(null);

  const series = ALL_SERIES.find((s) => s.id === book.seriesId);
  const thick = /coffret|collector/i.test(book.edition ?? "");
  const others = BOOKS_DATA.filter((b) => b.id !== book.id).slice(0, 4);
  const delivery = book.price * qty >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE;

  const handleAdd = () => {
    addItem(book.id, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };
  const handleBuyNow = () => router.push(`/shop/checkout?item=${book.id}&qty=${qty}`);

  // Lecteur d'extrait : Échap pour fermer, flèches pour tourner les pages
  useEffect(() => {
    if (readerPage === null || !book.preview) return;
    const total = book.preview.length;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setReaderPage(null);
      if (e.key === "ArrowRight") setReaderPage((p) => (p === null ? p : Math.min(total - 1, p + 1)));
      if (e.key === "ArrowLeft") setReaderPage((p) => (p === null ? p : Math.max(0, p - 1)));
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", onKey);
    };
  }, [readerPage, book.preview]);

  const specs = [
    { icon: FileText, label: "Pages", value: book.pages ? `${book.pages} pages` : undefined },
    { icon: Ruler, label: "Format", value: book.dimensions },
    { icon: Layers, label: "Reliure", value: book.binding },
    { icon: Languages, label: "Langue", value: book.language },
    { icon: CalendarDays, label: "Parution", value: book.releaseDate },
  ].filter((s) => s.value);

  return (
    <div className="bg-white text-slate-900">
      {/* ======================= PRÉSENTATION ======================= */}
      <section className="relative overflow-hidden">
        {/* Fond : la couverture très floutée pour donner l'ambiance du livre */}
        <div className="absolute inset-0 -z-0">
          <Image src={book.image} alt="" fill className="object-cover scale-125 blur-3xl opacity-25" sizes="100vw" priority />
          <div className="absolute inset-0 bg-gradient-to-b from-white/40 via-white/80 to-white" />
        </div>

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-5 md:pt-10 pb-10 md:pb-16">
          <nav className="flex items-center gap-1.5 text-xs text-slate-500 mb-6 md:mb-10">
            <Link href="/shop" className="hover:text-slate-900 whitespace-nowrap shrink-0">Toon Shop</Link>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            <Link href="/shop/editions" className="hover:text-slate-900 whitespace-nowrap shrink-0">Éditions physiques</Link>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            <span className="text-slate-900 font-semibold truncate">{book.name}</span>
          </nav>

          <div className="grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-8 md:gap-16 items-start">
            {/* LIVRE */}
            <div className="flex flex-col items-center">
              <div className="w-[50%] sm:w-[42%] md:w-[78%] max-w-[340px] [perspective:1200px]">
                <div className="transition-transform duration-700 hover:[transform:rotateY(-12deg)]">
                  <BookCover3D src={book.image} alt={book.name} thick={thick} priority sizes="(max-width: 768px) 60vw, 340px" />
                </div>
              </div>
              {book.preview && book.preview.length > 0 && (
                <button
                  onClick={() => setReaderPage(0)}
                  className="mt-6 md:mt-8 inline-flex items-center gap-2 h-10 px-5 rounded-full bg-white border border-slate-200 text-sm font-bold text-slate-700 shadow-sm hover:border-slate-900 transition-colors"
                >
                  <BookOpen className="w-4 h-4" /> Feuilleter un extrait
                </button>
              )}
            </div>

            {/* INFOS + ACHAT */}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-slate-900 text-white text-[10px] font-bold uppercase tracking-widest">{book.edition}</span>
                {book.tag && book.inStock && (
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 text-[10px] font-bold uppercase tracking-widest">{book.tag}</span>
                )}
              </div>

              <h1 className="mt-4 text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-[1.05]">{book.name}</h1>
              <p className="mt-3 text-sm text-slate-600">
                par <span className="font-bold text-slate-900">{book.author}</span>
                {series && (
                  <>
                    <span className="mx-2 text-slate-300">•</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" /> {series.rating}
                    </span>
                    <span className="text-slate-400"> sur Toon</span>
                  </>
                )}
              </p>

              <p className="mt-5 text-base text-slate-600 leading-relaxed max-w-xl">{book.description}</p>

              {/* BLOC ACHAT */}
              <div className="mt-7 rounded-3xl border border-slate-200 bg-white/90 backdrop-blur p-5 md:p-6 shadow-[0_20px_50px_-25px_rgba(15,23,42,0.25)]">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-slate-500">Prix</p>
                    <p className="text-3xl md:text-4xl font-black tracking-tight">{formatPrice(book.price)}</p>
                  </div>
                  <p className={`text-xs font-bold flex items-center gap-1.5 ${book.inStock ? "text-emerald-600" : "text-red-500"}`}>
                    <span className={`w-2 h-2 rounded-full ${book.inStock ? "bg-emerald-500 animate-pulse" : "bg-red-500"}`} />
                    {book.inStock ? "En stock" : "Épuisé"}
                  </p>
                </div>

                {book.inStock ? (
                  <>
                    <div className="mt-5 flex items-center gap-3">
                      <span className="text-sm font-semibold text-slate-600">Quantité</span>
                      <Qty qty={qty} setQty={setQty} />
                    </div>
                    <div className="mt-5 hidden md:grid grid-cols-2 gap-3">
                      <button
                        onClick={handleAdd}
                        className="py-3.5 rounded-2xl border-2 border-slate-900 text-slate-900 font-bold text-sm flex items-center justify-center gap-2 hover:bg-slate-50 active:scale-[0.98] transition-all"
                      >
                        {added ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
                        {added ? "Ajouté au panier" : "Ajouter au panier"}
                      </button>
                      <button
                        onClick={handleBuyNow}
                        className="py-3.5 rounded-2xl bg-slate-900 text-white font-bold text-sm flex items-center justify-center gap-2 hover:bg-emerald-600 active:scale-[0.98] transition-all shadow-lg shadow-slate-900/20"
                      >
                        <Zap className="w-4 h-4" /> Acheter maintenant
                      </button>
                    </div>
                    {added && (
                      <button onClick={openCart} className="mt-3 hidden md:block text-xs font-bold text-emerald-700 hover:underline">
                        Voir mon panier →
                      </button>
                    )}
                  </>
                ) : (
                  <p className="mt-4 text-sm text-slate-500">Cette édition reviendra bientôt. Découvrez les autres éditions ci-dessous.</p>
                )}

                {/* Livraison + paiement */}
                <div className="mt-5 pt-5 border-t border-dashed border-slate-200 grid gap-3 text-sm">
                  <p className="flex items-start gap-3 text-slate-600">
                    <Truck className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span>
                      <span className="font-bold text-slate-900">Livraison à domicile</span> en 24 à 72h —{" "}
                      {delivery === 0 ? <span className="font-bold text-emerald-700">offerte</span> : <>{formatPrice(DELIVERY_FEE)} (offerte dès {formatPrice(FREE_DELIVERY_FROM)})</>}
                    </span>
                  </p>
                  <p className="flex items-start gap-3 text-slate-600">
                    <MapPin className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span>Indiquez votre adresse et votre <span className="font-bold text-slate-900">position sur la carte</span> au moment de commander.</span>
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {[
                      { icon: Smartphone, label: "Mobile Money" },
                      { icon: Banknote, label: "À la livraison" },
                      { icon: Landmark, label: "Virement" },
                    ].map((m) => (
                      <span key={m.label} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700">
                        <m.icon className="w-3.5 h-3.5 text-slate-500" /> {m.label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {series && (
                <Link href={`/series/${series.id}`} className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-emerald-700 hover:text-emerald-800">
                  <BookOpen className="w-4 h-4" /> Lire « {series.title} » en ligne sur Toon
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ======================= DÉTAILS ======================= */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-12 md:pb-16 grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] gap-6 md:gap-10">
        <div className="flex flex-col gap-6">
          {book.synopsis && (
            <div>
              <h2 className="text-xl md:text-2xl font-black tracking-tight">Résumé</h2>
              <p className="mt-3 text-slate-600 leading-relaxed">{book.synopsis}</p>
            </div>
          )}
          {book.extras && book.extras.length > 0 && (
            <div className="rounded-3xl bg-amber-50/70 border border-amber-100 p-5 md:p-6">
              <h2 className="text-lg font-black tracking-tight">Dans cette édition</h2>
              <ul className="mt-3 grid sm:grid-cols-2 gap-2.5">
                {book.extras.map((x) => (
                  <li key={x} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <span className="mt-0.5 w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3" />
                    </span>
                    {x}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div>
          <h2 className="text-xl md:text-2xl font-black tracking-tight">Caractéristiques</h2>
          <dl className="mt-3 rounded-3xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
            {specs.map((s) => (
              <div key={s.label} className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm">
                <dt className="flex items-center gap-2.5 text-slate-500"><s.icon className="w-4 h-4" /> {s.label}</dt>
                <dd className="font-bold text-slate-900 text-right">{s.value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-xs text-slate-500 flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-emerald-600" /> Livre neuf, emballé avec soin. Retours sous 30 jours.</p>
        </div>
      </section>

      {/* ======================= EXTRAIT ======================= */}
      {book.preview && book.preview.length > 0 && (
        <section className="bg-slate-50 border-y border-slate-100">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 md:py-14">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="text-xl md:text-2xl font-black tracking-tight">Feuilleter un extrait</h2>
                <p className="text-sm text-slate-500 mt-1">Les premières pages de cette édition.</p>
              </div>
            </div>
            <div className="mt-6 flex gap-4 overflow-x-auto snap-x -mx-4 px-4 sm:mx-0 sm:px-0 pb-2 [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
              {book.preview.map((src, i) => (
                <button
                  key={src}
                  onClick={() => setReaderPage(i)}
                  className="relative shrink-0 snap-start w-36 sm:w-44 aspect-[5/8] rounded-xl overflow-hidden bg-white border border-slate-200 shadow-md hover:-translate-y-1 hover:shadow-xl transition-all"
                >
                  <Image src={src} alt={`Page ${i + 1}`} fill className="object-cover" sizes="180px" />
                  <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-full bg-black/60 text-white text-[10px] font-bold">p. {i + 1}</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ======================= AUTRES ÉDITIONS ======================= */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 md:py-16 pb-36 md:pb-16">
        <div className="flex items-end justify-between gap-4 mb-6">
          <h2 className="text-xl md:text-2xl font-black tracking-tight">Dans la même collection</h2>
          <Link href="/shop/editions" className="text-sm font-bold text-emerald-700 hover:text-emerald-800 shrink-0">Tout voir →</Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-10">
          {others.map((b) => (
            <BookCard key={b.id} book={b} />
          ))}
        </div>
      </section>

      {/* ======================= BARRE D'ACHAT MOBILE ======================= */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {book.inStock ? (
          <div className="flex items-center gap-2">
            <button
              onClick={handleAdd}
              aria-label="Ajouter au panier"
              className={`w-12 h-12 shrink-0 rounded-2xl border-2 flex items-center justify-center active:scale-95 transition-all ${
                added ? "border-emerald-600 bg-emerald-50 text-emerald-700" : "border-slate-900 text-slate-900"
              }`}
            >
              {added ? <Check className="w-5 h-5" /> : <ShoppingBag className="w-5 h-5" />}
            </button>
            <button onClick={handleBuyNow} className="flex-1 h-12 rounded-2xl bg-slate-900 text-white font-bold text-sm active:scale-[0.98] transition-all">
              Acheter · {formatPrice(book.price * qty)}
            </button>
          </div>
        ) : (
          <p className="text-center text-sm font-semibold text-red-500 py-3">Édition épuisée pour le moment</p>
        )}
      </div>

      {/* ======================= LECTEUR D'EXTRAIT ======================= */}
      {readerPage !== null && book.preview && (
        <div className="fixed inset-0 z-[150] bg-slate-950/95 flex flex-col">
          <div className="flex items-center justify-between px-4 h-14 text-white">
            <span className="text-sm font-semibold truncate">{book.name} — page {readerPage + 1}/{book.preview.length}</span>
            <button onClick={() => setReaderPage(null)} aria-label="Fermer" className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="relative flex-1">
            <Image src={book.preview[readerPage]} alt={`Page ${readerPage + 1}`} fill className="object-contain" sizes="100vw" />
            <button
              onClick={() => setReaderPage(Math.max(0, readerPage - 1))}
              disabled={readerPage === 0}
              aria-label="Page précédente"
              className="absolute left-2 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 text-white flex items-center justify-center disabled:opacity-20"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              onClick={() => setReaderPage(Math.min(book.preview!.length - 1, readerPage + 1))}
              disabled={readerPage === book.preview.length - 1}
              aria-label="Page suivante"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 text-white flex items-center justify-center disabled:opacity-20"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>
          <div className="p-4 text-center">
            {book.inStock && (
              <button onClick={() => { setReaderPage(null); handleBuyNow(); }} className="h-11 px-6 rounded-full bg-white text-slate-900 text-sm font-bold">
                Envie de lire la suite ? Acheter · {formatPrice(book.price)}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Qty({ qty, setQty }: { qty: number; setQty: (n: number) => void }) {
  return (
    <div className="flex items-center h-11 rounded-full border border-slate-200 bg-white">
      <button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Diminuer" className="w-10 h-full flex items-center justify-center text-slate-500 hover:text-slate-900">
        <Minus className="w-4 h-4" />
      </button>
      <span className="w-6 text-center font-bold">{qty}</span>
      <button onClick={() => setQty(Math.min(99, qty + 1))} aria-label="Augmenter" className="w-10 h-full flex items-center justify-center text-slate-500 hover:text-slate-900">
        <Plus className="w-4 h-4" />
      </button>
    </div>
  );
}
