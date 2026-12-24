import React from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, Truck, RefreshCcw } from "lucide-react";

// Badges de réassurance + footer minimaliste, affichés sur toutes les pages boutique
export default function ShopFooter() {
  return (
    <div className="print:hidden">
      {/* =========================================
          BADGES DE RÉASSURANCE (Placés juste avant le footer)
      ========================================= */}
      <div className="w-full bg-shop-surface/40 border-t border-shop-border py-8 mt-auto shadow-sm">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-center gap-8 md:gap-24 overflow-x-auto snap-x snap-mandatory pb-4 md:pb-0 md:justify-center [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
            
            <div className="flex items-center gap-4 min-w-max snap-center">
              <div className="w-12 h-12 rounded-full bg-shop-card border border-shop-border flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-shop-accent" />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold text-shop-text">Paiement Sécurisé</span>
                <span className="text-xs text-shop-muted">100% garanti</span>
              </div>
            </div>

            <div className="flex items-center gap-4 min-w-max snap-center">
              <div className="w-12 h-12 rounded-full bg-shop-card border border-shop-border flex items-center justify-center shrink-0">
                <Truck className="w-5 h-5 text-shop-accent" />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold text-shop-text">Livraison Express</span>
                <span className="text-xs text-shop-muted">Dans les 2-3 jours</span>
              </div>
            </div>

            <div className="flex items-center gap-4 min-w-max snap-center">
              <div className="w-12 h-12 rounded-full bg-shop-card border border-shop-border flex items-center justify-center shrink-0">
                <RefreshCcw className="w-5 h-5 text-shop-accent" />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold text-shop-text">Retours Simples</span>
                <span className="text-xs text-shop-muted">Sous 30 jours</span>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* =========================================
          FOOTER MINIMALISTE BOUTIQUE
      ========================================= */}
      <footer className="bg-shop-bg border-t border-shop-border py-12 px-6">
        <div className="max-w-3xl mx-auto flex flex-col items-center text-center">
          <h3 className="font-logo text-xl font-black tracking-tight text-shop-text flex items-center gap-1 mb-4">
            TALEN<span className="text-shop-accent">.</span> Shop
          </h3>
          <p className="text-sm text-shop-muted leading-relaxed max-w-md mb-8">
            Achetez vos bandes dessinées préférées, et profitez d&rsquo;une expérience premium. Une sélection d&rsquo;articles de mode et d&rsquo;objets de collection disponibles exclusivement sur notre boutique.
          </p>
          {/* Sortie de la boutique, accessible depuis toutes ses pages */}
          <Link
            href="/"
            className="mb-8 inline-flex items-center gap-2 h-10 px-5 rounded-full border border-shop-border text-sm font-semibold text-shop-text hover:border-emerald-500 hover:text-emerald-500 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Retour sur Talen
          </Link>
          <div className="w-full border-t border-shop-border pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-shop-muted">
            <p>&copy; {new Date().getFullYear()} Talen Shop par AfrikStudio. Tous droits réservés.</p>
            <div className="flex items-center gap-6 font-medium">
              <span className="hover:text-shop-accent-hover cursor-pointer transition-colors">CGV</span>
              <span className="hover:text-shop-accent-hover cursor-pointer transition-colors">Confidentialité</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
