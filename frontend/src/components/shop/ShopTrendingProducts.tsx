"use client";

import React from "react";
import { Flame } from "lucide-react";
import type { Product } from "@/data/productsData";
import ShopProductRow from "@/components/shop/ShopProductRow";

// « Nouveautés & tendances » : produits cochés « Tendances » dans l'admin.
// « Voir tout » ouvre /shop/nouveautes avec la liste complète.
export default function ShopTrendingProducts({ products }: { products: Product[] }) {
  return (
    <ShopProductRow
      title="Nouveautés & tendances"
      subtitle="Ce qui vient d’arriver et ce que tout le monde s’arrache"
      icon={Flame}
      iconClass="text-orange-400 bg-orange-500/10 border-orange-500/20"
      href="/shop/nouveautes"
      products={products.filter((p) => p.inTrending)}
    />
  );
}
