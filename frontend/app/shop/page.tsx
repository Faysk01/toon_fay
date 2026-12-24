import React from "react";

// Imports des sections de la boutique
import ShopHeroCarousel from "@/components/shop/ShopHeroCarousel";
import ShopServices from "@/components/shop/ShopServices";
import ShopTrendingProducts from "@/components/shop/ShopTrendingProducts";
import ShopOurSelection from "@/components/shop/ShopOurSelection";
import ShopAlaUne from "@/components/shop/ShopAlaUne";
import ShopASavoir from "@/components/shop/ShopASavoir";
import { getPosts, getProducts } from "@/lib/catalog";

// Produits et annonces gérés dans l'admin : mis en cache, rafraîchis après chaque modification
export const revalidate = 300;

// NB : La navbar, le panier et le footer sont dans app/shop/layout.tsx
export default async function ShopPage() {
  const [products, posts] = await Promise.all([getProducts(), getPosts()]);

  return (
    <>
      <ShopHeroCarousel />

      {/* =========================================
          PRODUITS DE LA BOUTIQUE
          (Les Éditions physiques sont archivées dans _archive/editions-physiques)
      ========================================= */}
      <ShopServices />
      <ShopTrendingProducts products={products} />
      <ShopOurSelection products={products} />

      {/* =========================================
          ACTUALITÉS & ÉVÉNEMENTS
      ========================================= */}
      <ShopAlaUne posts={posts} />
      <ShopASavoir posts={posts} />
    </>
  );
}
