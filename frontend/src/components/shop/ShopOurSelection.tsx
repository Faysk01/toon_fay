"use client";

import React from "react";
import type { Product } from "@/data/productsData";
import ShopProductRow from "@/components/shop/ShopProductRow";

// « Notre sélection » : produits cochés « Sélection » dans l'admin.
// « Voir tout » ouvre /shop/selection avec la liste complète.
export default function ShopOurSelection({ products }: { products: Product[] }) {
  return (
    <ShopProductRow
      title="Notre sélection"
      subtitle="Les coups de cœur de l’équipe Talen"
      href="/shop/selection"
      products={products.filter((p) => p.inSelection)}
      large
      bordered
    />
  );
}
