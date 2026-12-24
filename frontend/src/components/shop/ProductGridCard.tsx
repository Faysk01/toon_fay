"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ShoppingBag } from "lucide-react";
import { Product, formatPrice, productHref } from "@/data/productsData";
import { useCart } from "@/context/CartContext";

// Carte produit utilisée dans le catalogue, les univers et les suggestions.
// stageImage : fond propre à un univers de la boutique (sinon le fond habituel des produits)
export default function ProductGridCard({ product, stageImage }: { product: Product; stageImage?: string | null }) {
  const { addItem } = useCart();
  const isBook = product.type === "book";

  return (
    <div className="group relative flex flex-col rounded-2xl overflow-hidden border border-shop-border bg-shop-surface hover:border-emerald-500/40 hover:-translate-y-1 hover:shadow-xl hover:shadow-emerald-500/10 transition-all duration-300">
      <Link href={productHref(product)} className="absolute inset-0 z-30" aria-label={`Voir ${product.name}`} />

      <div
        className={`relative w-full overflow-hidden ${isBook ? "aspect-[3/4] bg-shop-card" : "aspect-square bg-product-stage"}`}
        style={stageImage && !isBook ? { backgroundImage: `url("${stageImage}")`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
      >
        <Image
          src={product.image}
          alt={product.name}
          fill
          className={`transition-transform duration-700 ease-out ${isBook ? "object-cover group-hover:scale-105" : "object-contain p-5 drop-shadow-2xl group-hover:scale-110"}`}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
        />
        {(product.tag || !product.inStock) && (
          <span
            className={`absolute top-2.5 left-2.5 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider rounded-md shadow-sm ${
              product.inStock ? "bg-shop-accent text-white" : "bg-slate-700 text-white"
            }`}
          >
            {product.inStock ? product.tag : "Épuisé"}
          </span>
        )}
      </div>

      <div className="p-3 sm:p-4 flex flex-col flex-1">
        <span className="text-[10px] font-bold uppercase tracking-wide text-shop-muted truncate">
          {isBook ? product.author : product.category}
        </span>
        <h3 className="text-sm font-bold text-shop-text line-clamp-2 leading-snug mt-0.5 group-hover:text-shop-accent transition-colors">
          {product.name}
        </h3>
        <div className="mt-auto pt-3 flex items-center justify-between gap-2">
          <span className="text-sm font-black text-shop-text">{formatPrice(product.price)}</span>
          <button
            onClick={() => addItem(product)}
            disabled={!product.inStock}
            aria-label={`Ajouter ${product.name} au panier`}
            className="relative z-40 w-9 h-9 shrink-0 rounded-full bg-shop-card border border-shop-border text-shop-text flex items-center justify-center hover:bg-shop-accent hover:border-shop-accent hover:text-white active:scale-95 transition-all disabled:opacity-40 disabled:hover:bg-shop-card disabled:hover:text-shop-text"
          >
            <ShoppingBag className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
