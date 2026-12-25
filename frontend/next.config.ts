import type { NextConfig } from "next";

/** Adresse du backend Toon (API). Vide = le site utilise ses données locales. */
const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");

// Sécurité : en production sur Vercel, le site DOIT être relié au backend.
// Sans lui, les comptes, les « J'aime » et les commandes ne fonctionnent pas : on bloque le
// déploiement avec un message clair plutôt que de mettre en ligne un site déconnecté.
if (process.env.VERCEL_ENV === "production" && !API_URL) {
  throw new Error(
    "NEXT_PUBLIC_API_URL est vide : ajoutez-la dans Vercel (Settings › Environment Variables, " +
      "environnement Production), par exemple https://talen-backend.onrender.com, puis redéployez.",
  );
}

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      // Images ajoutées depuis l'admin (couvertures, produits, annonces)
      { protocol: "https", hostname: "res.cloudinary.com", pathname: "/**" },
      { protocol: "https", hostname: "images.pexels.com", pathname: "/**" },
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/**" },
      { protocol: "https", hostname: "picsum.photos", port: "", pathname: "/**" },
    ],
  },

  /**
   * Le navigateur appelle /backend/... sur l'adresse du site, et Vercel relaie vers l'API.
   * Pour le navigateur tout reste sur le même site : le cookie de session des lecteurs
   * fonctionne (même sur iPhone) et il n'y a pas de problème de CORS.
   */
  async rewrites() {
    return API_URL ? [{ source: "/backend/:path*", destination: `${API_URL}/api/:path*` }] : [];
  },
};

export default nextConfig;
