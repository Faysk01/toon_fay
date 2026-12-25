"use client";

import React, { useState } from "react";
import { Check, Link2, Share2 } from "lucide-react";
import WhatsAppIcon from "@/components/support/WhatsAppIcon";

// Partager un article : WhatsApp, copier le lien, ou le menu de partage du téléphone
export default function ArticleShare({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  const url = () => window.location.href;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* presse-papiers indisponible */
    }
  };
  const whatsapp = () => window.open(`https://wa.me/?text=${encodeURIComponent(`${title}\n${url()}`)}`, "_blank", "noopener,noreferrer");
  const native = () => navigator.share?.({ title, url: url() }).catch(() => undefined);

  const btn = "w-10 h-10 rounded-full border border-shop-border bg-shop-surface flex items-center justify-center text-shop-muted hover:text-white hover:border-shop-accent transition-colors";
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-semibold text-shop-muted mr-1">Partager</span>
      <button type="button" onClick={whatsapp} className={btn} aria-label="Partager sur WhatsApp"><WhatsAppIcon className="w-[18px] h-[18px]" /></button>
      <button type="button" onClick={() => void copy()} className={btn} aria-label="Copier le lien">
        {copied ? <Check className="w-4 h-4 text-shop-accent" /> : <Link2 className="w-4 h-4" />}
      </button>
      <button type="button" onClick={() => void native()} className={`${btn} md:hidden`} aria-label="Plus d'options de partage"><Share2 className="w-4 h-4" /></button>
      {copied && <span className="text-xs text-shop-accent">Lien copié</span>}
    </div>
  );
}
