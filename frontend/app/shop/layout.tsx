import React from "react";
import ShopShell from "@/components/shop/ShopShell";
import ShopHeader from "@/components/shop/ShopHeader";
import ShopFooter from "@/components/shop/ShopFooter";
import CartDrawer from "@/components/shop/CartDrawer";
import { getProducts } from "@/lib/catalog";

// ==============================================================================
// LAYOUT COMMUN À TOUTE LA BOUTIQUE
// - Pages sombres : /shop, /shop/catalogue, /shop/produit/...
// - Page claire (fond blanc) : /shop/checkout
// La navbar, le panier et le footer sont gérés ici une seule fois.
// ==============================================================================
export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  // Produits pour la recherche de la barre du haut
  const products = await getProducts().catch(() => []);

  return (
    <ShopShell>
      <ShopHeader products={products} />
      <div className="flex-1 flex flex-col">{children}</div>
      <ShopFooter />
      <CartDrawer />
    </ShopShell>
  );
}
