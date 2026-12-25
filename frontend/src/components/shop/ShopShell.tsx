"use client";

import React, { useEffect } from "react";
import { usePathname } from "next/navigation";

// Pages de la boutique affichées sur fond blanc
export const LIGHT_SHOP_PATHS = ["/shop/checkout"];

export function isLightShopPath(pathname: string | null) {
  return !!pathname && LIGHT_SHOP_PATHS.some((p) => pathname.startsWith(p));
}

// Choisit le thème (sombre ou clair) de la boutique selon la page.
// Hors commande, la barre du haut a une ligne d'onglets en plus sur téléphone et tablette (44 px).
export default function ShopShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const light = isLightShopPath(pathname);

  // À chaque nouvelle page, on remonte tout en haut (sinon le haut de page reste caché sous la navbar fixe)
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <main
      className={`shop-theme ${light ? "shop-theme-light" : ""} min-h-screen bg-shop-bg font-sans text-shop-text flex flex-col selection:bg-emerald-500/30 ${light ? "pt-16 md:pt-20" : "pt-[108px] md:pt-[124px] lg:pt-20"} print:pt-0`}
    >
      {children}
    </main>
  );
}
