import React from "react";
import CheckoutContent from "@/components/shop/CheckoutContent";
import { getProduct } from "@/lib/catalog";

// ==============================================================================
// COMMANDE (fond blanc, style « bon de commande »)
// /shop/checkout                 → contenu du panier
// /shop/checkout?item=<produit>  → « Acheter maintenant » (un seul produit)
// ==============================================================================
export const dynamic = "force-dynamic";

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ item?: string; qty?: string }> }) {
  const { item, qty } = await searchParams;
  const buyNowProduct = item ? await getProduct(item).catch(() => null) : null;
  const buyNowQty = Math.max(1, Math.min(99, Number(qty) || 1));
  return <CheckoutContent buyNowProduct={buyNowProduct} buyNowQty={buyNowQty} />;
}
