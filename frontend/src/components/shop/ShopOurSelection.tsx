"use client";

import React from "react";
import { Star } from "lucide-react";
import type { Product } from "@/data/productsData";
import ShopProductRow from "@/components/shop/ShopProductRow";

// « Notre sélection » : produits cochés « Sélection » dans l'admin.
// « Voir tout » ouvre /shop/selection avec la liste complète.
export default function ShopOurSelection({ products }: { products: Product[] }) {
  return (
    <ShopProductRow
      title="Notre sélection"
      subtitle="Les coups de cœur de l’équipe Talen"
      icon={Star}
      iconClass="text-amber-400 bg-amber-500/10 border-amber-500/20"
      href="/shop/selection"
      products={products.filter((p) => p.inSelection)}
      large
      bordered
    />
  );
}
