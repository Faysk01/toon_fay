import type { Metadata, Viewport } from "next";
// Outfit : réservée au logo « TALEN. » ; les textes utilisent la police du système, comme Webtoon
import { Outfit } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

// NOUVEAU : Import du contrôleur de thème
import ThemeController from "@/components/ThemeController";
import Providers from "@/components/Providers";
import { getCatalog } from "@/lib/catalog";

// Configuration de la police
const outfit = Outfit({
  subsets: ["latin"],
  weight: ["900"],
  display: "swap",
  variable: "--font-outfit",
});

// 2. Métadonnées optimisées pour le SEO et le partage
export const metadata: Metadata = {
  title: {
    default: "Talen - Votre Plateforme de Webtoons",
    template: "%s | Talen", // Permet d'avoir "Solo Leveling | Talen" automatiquement
  },
  description: "Lisez vos mangas et webtoons préférés en version animée et immersive.",
  icons: {
    icon: [{ url: "/favicon-talen.ico", sizes: "any" }, { url: "/icon-512.png", type: "image/png", sizes: "512x512" }],
    apple: "/apple-touch-icon.png",
  },
};

// ==============================================================================
// 3. CONFIGURATION VIEWPORT & BARRE DE STATUT (iOS/Android)
// ==============================================================================
export const viewport: Viewport = {
  // C'EST ÇA QUI CAUSAIT LE VIOLET ! On le passe en blanc (#ffffff)
  themeColor: "#ffffff", 
  width: "device-width",
  initialScale: 1,
  maximumScale: 1, // Très important sur mobile : empêche le zoom forcé quand on clique sur un input
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Séries publiées (pour la recherche de la barre du haut)
  const catalog = await getCatalog().catch(() => null);
  const searchIndex = (catalog?.series ?? []).map(({ id, title, author, likes, image, tag, tagColor, genres, isFeatured }) => ({ id, title, author, likes, image, tag, tagColor, genres, isFeatured }));

  return (
    // Ajout de 'bg-white' directement sur la balise html pour sécuriser le fond caché
    <html lang="fr" className="scroll-smooth bg-white">
      <body className={`${outfit.variable} font-webtoon antialiased bg-white text-slate-900 min-h-screen flex flex-col`}>
        
        {/* LE CONTRÔLEUR DE THÈME : Gère le fond dynamique (blanc ou sombre) silencieusement */}
        <ThemeController />

        {/* Compte + Panier disponibles partout sur le site */}
        <Providers>
          {/* Navbar fixe ou sticky */}
          <Navbar series={searchIndex} />
        
          {/* Le contenu principal */}
          {/* On ajoute flex-grow pour que le footer soit toujours poussé en bas, même si la page est vide */}
          <div className="flex-grow bg-white">
            {children}
          </div>
        
          <Footer />
        </Providers>
        
      </body>
    </html>
  );
}