import type { Metadata } from "next";
import { Flame } from "lucide-react";
import ShopProductList from "@/components/shop/ShopProductList";
import { getProducts } from "@/lib/catalog";

export const metadata: Metadata = { title: "Nouveautés & tendances · Talen Shop" };

// Produits cochés « Tendances » dans l'admin ; rafraîchi après chaque modification
export const revalidate = 300;

export default async function NouveautesPage() {
  const products = (await getProducts()).filter((p) => p.inTrending);
  return (
    <ShopProductList
      title="Nouveautés & tendances"
      description="Ce qui vient d’arriver et ce que tout le monde s’arrache en ce moment."
      icon={Flame}
      iconClass="text-orange-400 bg-orange-500/10 border-orange-500/20"
      products={products}
    />
  );
}
