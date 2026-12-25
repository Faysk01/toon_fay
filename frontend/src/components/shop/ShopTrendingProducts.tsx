"use client";

import React from "react";
import type { Product } from "@/data/productsData";
import ShopProductRow from "@/components/shop/ShopProductRow";

// « Nouveautés & tendances » : produits cochés « Tendances » dans l'admin.
// « Voir tout » ouvre /shop/nouveautes avec la liste complète.
export default function ShopTrendingProducts({ products }: { products: Product[] }) {
  return (
    <ShopProductRow
      title="Nouveautés & tendances"
      subtitle="Ce qui vient d’arriver et ce que tout le monde s’arrache"
      href="/shop/nouveautes"
      products={products.filter((p) => p.inTrending)}
    />
  );
}
