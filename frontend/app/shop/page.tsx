import React from "react";

// Imports des sections de la boutique
import ShopHeroCarousel from "@/components/shop/ShopHeroCarousel";
import ShopServices from "@/components/shop/ShopServices";
import ShopCategories from "@/components/shop/ShopCategories";
import ShopSnacks from "@/components/shop/ShopSnacks";
import ShopSaveurs from "@/components/shop/ShopSaveurs";
import ShopTrendingProducts from "@/components/shop/ShopTrendingProducts";
import ShopOurSelection from "@/components/shop/ShopOurSelection";
import ShopAlaUne from "@/components/shop/ShopAlaUne";
import ShopASavoir from "@/components/shop/ShopASavoir";
import { getCollections, getPosts, getProducts } from "@/lib/catalog";

// Produits et annonces gérés dans l'admin : mis en cache, rafraîchis après chaque modification
export const revalidate = 300;

// NB : La navbar, le panier et le footer sont dans app/shop/layout.tsx
export default async function ShopPage() {
  const [products, posts, collections] = await Promise.all([getProducts(), getPosts(), getCollections()]);

  return (
    <>
      {/* Carrousel : sur ordinateur et tablette seulement (sur téléphone, on arrive directement sur les univers) */}
      <div className="hidden md:block">
        <ShopHeroCarousel />
      </div>

      {/* =========================================
          PRODUITS DE LA BOUTIQUE
          (Les Éditions physiques sont archivées dans _archive/editions-physiques)
      ========================================= */}
      {/* Catégories (Électronique, Jeux & Fun, Manga & BD…) → catalogue */}
      <ShopCategories products={products} />
      {/* « Découvre nos saveurs » : vraies photos de crêpes, viennoiseries et boissons maison */}
      <ShopSaveurs products={products} />
      {/* Produits cochés dans l'admin ; « Voir tout » ouvre /shop/nouveautes et /shop/selection */}
      <ShopTrendingProducts products={products} />
      {/* Snacks & boissons fait maison, commandés directement aux vendeuses sur WhatsApp */}
      <ShopSnacks products={products} />
      <ShopOurSelection products={products} />
      {/* Univers de la boutique, gérés dans l'admin */}
      <ShopServices collections={collections} />

      {/* =========================================
          ACTUALITÉS & ÉVÉNEMENTS
      ========================================= */}
      <ShopAlaUne posts={posts} />
      <ShopASavoir posts={posts} />
    </>
  );
}
