import React from "react";

// Imports des sections de la boutique
import ShopHeroCarousel from "@/components/shop/ShopHeroCarousel";
import ShopServices from "@/components/shop/ShopServices";
import ShopTrendingProducts from "@/components/shop/ShopTrendingProducts";
import ShopOurSelection from "@/components/shop/ShopOurSelection";
import ShopAlaUne from "@/components/shop/ShopAlaUne";
import ShopASavoir from "@/components/shop/ShopASavoir";

// NB : La navbar, le panier et le footer sont dans app/shop/layout.tsx
export default function ShopPage() {
  return (
    <>
      <ShopHeroCarousel />

      {/* =========================================
          PRODUITS DE LA BOUTIQUE
          (Les Éditions physiques sont archivées dans _archive/editions-physiques)
      ========================================= */}
      <ShopServices />
      <ShopTrendingProducts />
      <ShopOurSelection />

      {/* =========================================
          ACTUALITÉS & ÉVÉNEMENTS
      ========================================= */}
      <ShopAlaUne />
      <ShopASavoir />
    </>
  );
}
