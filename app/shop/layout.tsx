import React from "react";
import ShopHeader from "@/components/shop/ShopHeader";
import ShopFooter from "@/components/shop/ShopFooter";
import CartDrawer from "@/components/shop/CartDrawer";

// ==============================================================================
// LAYOUT COMMUN À TOUTE LA BOUTIQUE (/shop, /shop/produit/..., /shop/checkout...)
// Le thème sombre, la navbar, le panier et le footer sont gérés ici une seule fois.
// ==============================================================================
export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="shop-theme min-h-screen bg-shop-bg font-sans text-shop-text flex flex-col selection:bg-shop-accent/30 pt-16 md:pt-20">
      <ShopHeader />
      <div className="flex-1 flex flex-col">{children}</div>
      <ShopFooter />
      <CartDrawer />
    </main>
  );
}
