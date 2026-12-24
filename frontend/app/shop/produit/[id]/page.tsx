import { notFound } from "next/navigation";
import type { Metadata } from "next";
import ProductDetail from "@/components/shop/ProductDetail";
import { getProduct, getProducts } from "@/lib/catalog";

// Produits gérés dans l'admin : pages mises en cache, rafraîchies après chaque modification
export const revalidate = 300;

// Pages préparées à la construction du site (les nouveaux produits sont créés à la première visite)
export async function generateStaticParams() {
  const products = await getProducts().catch(() => []);
  return products.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const product = await getProduct(id).catch(() => null);
  return product ? { title: product.name, description: product.description } : { title: "Produit introuvable" };
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [product, products] = await Promise.all([getProduct(id), getProducts()]);
  if (!product) return notFound();
  return <ProductDetail product={product} allProducts={products} />;
}
