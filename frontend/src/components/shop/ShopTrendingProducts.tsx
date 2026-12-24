"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ShoppingBag, Plus } from "lucide-react";

// 1. IMPORT DE TES VRAIES DONNÉES
import type { Product } from "@/data/productsData";
import { useCart } from "@/context/CartContext";

export default function ShopTrendingProducts({ products }: { products: Product[] }) {
  const { addItem } = useCart();
  
  // Produits cochés « Tendances » dans l'admin
  const trendingProducts = products.filter((p) => p.inTrending);
  if (trendingProducts.length === 0) return null;

  return (
    <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-10 md:py-12 relative z-10 mt-4 md:mt-8">
      
      {/* --- EN-TÊTE : Titre et Bouton "Voir plus" --- */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <h2 className="text-2xl font-black text-shop-text tracking-tight">
          Nouveautés & Tendances
        </h2>
        
        {/* Bouton sombre lié au thème */}
        <Link 
          href="/shop/catalogue" 
          className="group flex items-center gap-2 px-4 py-2 rounded-full bg-shop-surface border border-shop-border text-xs font-semibold text-shop-text hover:bg-shop-card hover:border-shop-accent/50 transition-colors shadow-sm w-fit shrink-0"
        >
          Voir plus
          <ArrowRight className="w-3.5 h-3.5 text-shop-muted group-hover:text-shop-accent group-hover:translate-x-1 transition-all" />
        </Link>
      </div>

      {/* --- CARTES PRODUITS SCROLLABLES (Miniatures) --- */}
      <div className="flex gap-5 overflow-x-auto snap-x snap-mandatory pb-6 pt-2 -mx-4 px-4 sm:-mx-6 sm:px-6 md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
        
        {trendingProducts.map((product) => (
          <div 
            key={product.id}
            // Carte principale
            className="group relative flex flex-col w-[62vw] max-w-60 sm:w-60 md:w-64 shrink-0 snap-start rounded-2xl cursor-pointer hover:-translate-y-1 transition-all duration-300 ease-out hover:shadow-xl hover:shadow-shop-accent/10 border border-shop-border overflow-hidden bg-shop-surface"
          >
            {/* Lien vers la fiche produit (couvre toute la carte) */}
            <Link href={`/shop/produit/${product.id}`} className="absolute inset-0 z-30" aria-label={`Voir ${product.name}`} />

            {/* 1. IMAGE DU PRODUIT : même fond que « Notre Sélection » */}
            {/* L'aspect ratio passe de 4/3 à 1/1 (Carré) pour donner plus de hauteur à l'image */}
            <div className="relative w-full aspect-square bg-product-stage overflow-hidden flex items-center justify-center p-2">
              
              {/* Image agrandie (padding réduit p-4 au lieu de p-6) et Zoom plus fort au survol (scale-125) */}
              <Image 
                src={product.image}
                alt={product.name}
                fill
                className="object-contain transition-transform duration-700 ease-out group-hover:scale-125 p-4 drop-shadow-2xl z-10"
                sizes="(max-width: 768px) 250px, 300px"
              />
              
              {/* Assombrissement au survol, comme « Notre Sélection » */}
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors duration-500 z-0"></div>

              {/* Tag miniature */}
              {product.tag && (
                <div className="absolute top-3 left-3 px-2 py-0.5 bg-shop-accent text-white text-[9px] font-bold uppercase tracking-wider rounded-full z-20 shadow-md">
                  {product.tag}
                </div>
              )}

              {/* Bouton Panier Rapide */}
              {/* Toujours visible sur mobile (pas de survol au doigt), au survol sur PC */}
              <button
                onClick={() => addItem(product)}
                aria-label={`Ajouter ${product.name} au panier`}
                className="absolute bottom-3 right-3 w-9 h-9 bg-shop-accent text-white rounded-full flex items-center justify-center md:translate-y-4 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 transition-all duration-300 shadow-md hover:bg-shop-accent-hover hover:scale-110 active:scale-95 z-40"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
              </button>
            </div>
            
            {/* 2. INFORMATIONS PRODUIT : Fond SOMBRE (shop-surface) */}
            <div className="p-4 flex flex-col flex-1 bg-shop-surface border-t border-shop-border relative">
              
              {/* Nom du produit */}
              <h3 className="text-sm font-bold text-shop-text mb-1 line-clamp-1 group-hover:text-shop-accent transition-colors">
                {product.name}
              </h3>
              
              {/* Description courte */}
              <p className="text-[11px] text-shop-muted line-clamp-2 leading-relaxed mb-4 flex-1">
                {product.description}
              </p>
              
              {/* Ligne Prix / Action */}
              <div className="mt-auto flex items-center justify-between">
                <span className="text-sm font-black text-shop-text">
                  {product.formattedPrice} FCFA
                </span>
                
                {/* Petit bouton "+" stylisé pour fond sombre */}
                <button
                  onClick={() => addItem(product)}
                  aria-label={`Ajouter ${product.name} au panier`}
                  className="relative z-40 w-7 h-7 rounded-full border border-shop-border flex items-center justify-center text-shop-muted group-hover:bg-shop-accent group-hover:text-white group-hover:border-shop-accent transition-colors shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

          </div>
        ))}
        
        {/* ==========================================================
            CARTE FINALE : FLÈCHE STYLISÉE "VOIR TOUT"
        ========================================================== */}
        <Link 
          href="/shop/catalogue"
          // self-stretch permet à la carte de prendre la même hauteur que les autres cartes produits
          className="group relative flex flex-col items-center justify-center w-[140px] md:w-[180px] self-stretch shrink-0 snap-start rounded-2xl bg-shop-surface/40 border border-shop-border hover:bg-shop-surface hover:border-shop-accent/40 transition-all duration-300 cursor-pointer overflow-hidden"
        >
          {/* Effet de brillance (Shine) qui traverse la carte au hover */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-shop-accent/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out z-0"></div>

          {/* Cercle avec la Flèche (S'anime vers la droite) */}
          <div className="w-12 h-12 rounded-full bg-shop-card border border-shop-border flex items-center justify-center text-shop-muted group-hover:text-white group-hover:bg-shop-accent group-hover:border-shop-accent transition-all duration-300 mb-3 shadow-sm relative z-10">
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform duration-300" />
          </div>
          
          <span className="text-xs font-bold text-shop-muted group-hover:text-white transition-colors text-center px-4 relative z-10">
            Voir toutes les tendances
          </span>
        </Link>

        {/* Espace pour le scroll */}
        <div className="w-4 shrink-0"></div>

      </div>

    </section>
  );
}