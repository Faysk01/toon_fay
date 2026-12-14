import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ALL_PRODUCTS, getProductById } from "@/data/productsData";
import ProductDetail from "@/components/shop/ProductDetail";

// Génère une page pour chaque produit au moment du build (rapide + bon SEO)
export function generateStaticParams() {
  return ALL_PRODUCTS.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const product = getProductById(id);
  return product ? { title: product.name, description: product.description } : { title: "Produit introuvable" };
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = getProductById(id);
  if (!product) return notFound();
  return <ProductDetail productId={product.id} />;
}
