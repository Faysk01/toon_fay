"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Check, Plus, Truck } from "lucide-react";
import { Product, formatPrice, productHref, FREE_DELIVERY_FROM, isWhatsappProduct, whatsappOrderLink } from "@/data/productsData";
import WhatsAppIcon from "@/components/support/WhatsAppIcon";
import { useCart } from "@/context/CartContext";
import { categoryMeta } from "@/lib/shop-categories";

// ==============================================================================
// CARTE PRODUIT DE TALEN SHOP (la même partout : accueil, sélection, catalogue, univers)
// Inspirée des boutiques des grandes plateformes : grande image sur le fond des produits,
// badge, bouton « + » posé sur l'image, puis catégorie · nom · prix bien lisibles.
// stageImage : fond propre à un univers de la boutique (sinon le fond habituel des produits)
// ==============================================================================

export default function ProductGridCard({
  product,
  stageImage,
  className = "",
}: {
  product: Product;
  stageImage?: string | null;
  className?: string;
}) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  const isBook = product.type === "book";
  const cat = categoryMeta(product.category);
  // Snacks & fait maison : commande directe à la vendeuse par WhatsApp (pas de panier)
  const viaWhatsapp = isWhatsappProduct(product);
  const freeDelivery = !viaWhatsapp && product.price >= FREE_DELIVERY_FROM;

  const add = () => {
    addItem(product);
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  return (
    <div className={`group relative flex flex-col ${className}`}>
      <Link href={productHref(product)} className="absolute inset-0 z-30 rounded-[20px]" aria-label={`Voir ${product.name}`} />

      {/* IMAGE */}
      <div
        className={`relative w-full overflow-hidden rounded-[20px] ${isBook ? "aspect-[3/4] bg-shop-card" : "aspect-square bg-product-stage"}`}
        style={stageImage && !isBook ? { backgroundImage: `url("${stageImage}")`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
      >
        <Image
          src={product.image}
          alt={product.name}
          fill
          className={`transition-transform duration-500 ease-out ${isBook ? "object-cover group-hover:scale-105" : "object-contain p-[12%] drop-shadow-[0_10px_14px_rgba(15,23,42,0.18)] group-hover:scale-110"}`}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 260px"
        />

        {/* Badge (Nouveau, Best-seller…) ou « Épuisé » */}
        {!product.inStock ? (
          <span className="absolute top-2.5 left-2.5 px-2 py-1 rounded-lg bg-black/75 text-white text-[10px] font-extrabold uppercase tracking-wide">Épuisé</span>
        ) : (
          product.tag && (
            <span className="absolute top-2.5 left-2.5 px-2 py-1 rounded-lg bg-shop-accent text-white text-[10px] font-extrabold uppercase tracking-wide shadow-md">
              {product.tag}
            </span>
          )
        )}

        {/* Commande WhatsApp (snacks, fait maison) */}
        {product.inStock && viaWhatsapp && (
          <a
            href={whatsappOrderLink(product)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Commander ${product.name} sur WhatsApp`}
            className="absolute z-40 bottom-2.5 right-2.5 h-10 pl-2.5 pr-3 rounded-full bg-[#25D366] text-white text-xs font-bold flex items-center gap-1.5 shadow-lg hover:brightness-95 active:scale-95 transition"
          >
            <WhatsAppIcon className="w-5 h-5" /> Commander
          </a>
        )}

        {/* Ajout rapide au panier */}
        {product.inStock && !viaWhatsapp && (
          <button
            onClick={add}
            aria-label={`Ajouter ${product.name} au panier`}
            className={`absolute z-40 bottom-2.5 right-2.5 w-10 h-10 rounded-full flex items-center justify-center shadow-lg transition-all active:scale-90 ${
              added ? "bg-shop-accent text-white" : "bg-neutral-900 text-white hover:bg-shop-accent md:opacity-0 md:translate-y-1 md:group-hover:opacity-100 md:group-hover:translate-y-0 md:focus-visible:opacity-100"
            }`}
          >
            {added ? <Check className="w-5 h-5" strokeWidth={3} /> : <Plus className="w-5 h-5" strokeWidth={2.5} />}
          </button>
        )}
      </div>

      {/* TEXTES */}
      <div className="pt-3 px-0.5 flex flex-col flex-1">
        <span className={`text-[11px] font-bold truncate ${cat.accent}`}>
          {isBook ? product.author : viaWhatsapp ? (product.sellerName ? `Fait par ${product.sellerName}` : "Fait maison") : product.brand || cat.name}
        </span>
        <h3 className="mt-0.5 text-[14px] sm:text-[15px] font-semibold text-shop-text leading-snug line-clamp-2 group-hover:underline decoration-shop-accent underline-offset-2">
          {product.name}
        </h3>
        {product.unit && <p className="text-[12px] text-shop-muted">{product.unit}</p>}
        <p className="mt-1.5 text-[15px] sm:text-base font-black text-shop-text">{formatPrice(product.price)}</p>
        {viaWhatsapp && product.inStock && (
          <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#25D366]">
            <WhatsAppIcon className="w-3.5 h-3.5" /> Commande sur WhatsApp
          </p>
        )}
        {freeDelivery && product.inStock && (
          <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-shop-accent">
            <Truck className="w-3.5 h-3.5" /> Livraison offerte
          </p>
        )}
      </div>
    </div>
  );
}
