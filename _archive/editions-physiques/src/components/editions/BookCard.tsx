"use client";

import React from "react";
import Link from "next/link";
import { ShoppingBag, Check } from "lucide-react";
import { Product, formatPrice } from "@/data/productsData";
import { useCart } from "@/context/CartContext";
import BookCover3D from "@/components/editions/BookCover3D";

// Carte d'un livre dans la collection "Éditions physiques" (fond blanc)
export default function BookCard({ book }: { book: Product }) {
  const { addItem, lines } = useCart();
  const inCart = lines.some((l) => l.id === book.id);
  const thick = /coffret|collector/i.test(book.edition ?? "");

  return (
    <div className="group relative flex flex-col">
      <Link href={`/shop/editions/${book.id}`} className="absolute inset-0 z-20" aria-label={`Voir ${book.name}`} />

      {/* Vitrine du livre */}
      <div className="relative rounded-3xl bg-gradient-to-b from-slate-50 to-slate-100 border border-slate-100 px-[16%] pt-8 pb-9 overflow-hidden transition-colors group-hover:from-emerald-50/70 group-hover:to-slate-100">
        <div className="transition-transform duration-500 ease-out group-hover:-translate-y-2 group-hover:-rotate-1">
          <BookCover3D src={book.image} alt={book.name} thick={thick} sizes="(max-width: 640px) 40vw, 220px" />
        </div>
        {(book.tag || !book.inStock) && (
          <span
            className={`absolute top-3 left-3 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full ${
              book.inStock ? "bg-slate-900 text-white" : "bg-slate-200 text-slate-500"
            }`}
          >
            {book.inStock ? book.tag : "Épuisé"}
          </span>
        )}
      </div>

      {/* Infos */}
      <div className="pt-3 px-1 flex flex-col flex-1">
        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">{book.edition}</span>
        <h3 className="text-sm sm:text-base font-black text-slate-900 leading-snug line-clamp-2 mt-0.5 group-hover:text-emerald-700 transition-colors">
          {book.name}
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">{book.author}</p>
        <div className="mt-auto pt-3 flex items-center justify-between gap-2">
          <span className="text-base font-black text-slate-900">{formatPrice(book.price)}</span>
          <button
            onClick={() => addItem(book.id)}
            disabled={!book.inStock}
            aria-label={`Ajouter ${book.name} au panier`}
            className={`relative z-30 w-10 h-10 shrink-0 rounded-full flex items-center justify-center transition-all active:scale-95 disabled:opacity-30 ${
              inCart ? "bg-emerald-600 text-white" : "bg-slate-900 text-white hover:bg-emerald-600"
            }`}
          >
            {inCart ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
