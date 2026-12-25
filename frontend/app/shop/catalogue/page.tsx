import React, { Suspense } from "react";
import CatalogueContent from "@/components/shop/CatalogueContent";
import { getProducts } from "@/lib/catalog";

// ==============================================================================
// CATALOGUE : tous les produits (gérés dans l'admin), filtrables + recherche
// URL : /shop/catalogue?type=Son%20%26%20Musique&q=casque
// ==============================================================================
export const revalidate = 300;

export default async function CataloguePage() {
  const products = await getProducts();
  return (
    <Suspense fallback={<div className="min-h-[50vh]" />}>
      <CatalogueContent products={products} />
    </Suspense>
  );
}
