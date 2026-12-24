import type { Metadata } from "next";

import LibraryContent from "@/components/LibraryContent";

// Ma bibliothèque : Récents, Abonnements, J'aime (contenu propre à chaque lecteur, chargé dans le navigateur)
export const metadata: Metadata = { title: "Ma bibliothèque", robots: { index: false } };

export default function LibraryPage() {
  return <LibraryContent />;
}
