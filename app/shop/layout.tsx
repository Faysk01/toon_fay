import React from "react";
import ShopShell from "@/components/shop/ShopShell";
import ShopHeader from "@/components/shop/ShopHeader";
import ShopFooter from "@/components/shop/ShopFooter";
import CartDrawer from "@/components/shop/CartDrawer";

// ==============================================================================
// LAYOUT COMMUN À TOUTE LA BOUTIQUE
// - Pages sombres : /shop, /shop/catalogue, /shop/produit/...
// - Pages claires (fond blanc) : /shop/editions/..., /shop/checkout
// La navbar, le panier et le footer sont gérés ici une seule fois.
// ==============================================================================
export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <ShopShell>
      <ShopHeader />
      <div className="flex-1 flex flex-col">{children}</div>
      <ShopFooter />
      <CartDrawer />
    </ShopShell>
  );
}
