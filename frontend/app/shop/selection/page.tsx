import type { Metadata } from "next";
import { Star } from "lucide-react";
import ShopProductList from "@/components/shop/ShopProductList";
import { getProducts } from "@/lib/catalog";

export const metadata: Metadata = { title: "Notre sélection · Talen Shop" };

// Produits cochés « Sélection » dans l'admin ; rafraîchi après chaque modification
export const revalidate = 300;

export default async function SelectionPage() {
  const products = (await getProducts()).filter((p) => p.inSelection);
  return (
    <ShopProductList
      title="Notre sélection"
      description="Les coups de cœur de l’équipe Talen, choisis un par un."
      icon={Star}
      iconClass="text-amber-400 bg-amber-500/10 border-amber-500/20"
      products={products}
    />
  );
}
