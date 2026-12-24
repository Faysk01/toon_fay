import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BOOKS_DATA } from "@/data/booksData";
import BookDetail from "@/components/editions/BookDetail";

// Une page par livre, générée au build
export function generateStaticParams() {
  return BOOKS_DATA.map((b) => ({ id: b.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const book = BOOKS_DATA.find((b) => b.id === id);
  return book
    ? { title: `${book.name} — Édition physique`, description: book.description, openGraph: { images: [book.image] } }
    : { title: "Édition introuvable" };
}

export default async function EditionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const book = BOOKS_DATA.find((b) => b.id === id);
  if (!book || book.type !== "book") return notFound();
  return <BookDetail bookId={book.id} />;
}
