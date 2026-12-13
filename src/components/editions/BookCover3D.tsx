import React from "react";
import Image from "next/image";

// ==============================================================================
// COUVERTURE EN "VRAI LIVRE" : tranche, épaisseur des pages, reflet et ombre.
// Utilisée dans la collection et sur la page du livre.
// ==============================================================================
interface BookCover3DProps {
  src: string;
  alt: string;
  sizes?: string;
  priority?: boolean;
  thick?: boolean; // coffret / collector : livre plus épais
  className?: string;
}

export default function BookCover3D({ src, alt, sizes = "300px", priority, thick, className = "" }: BookCover3DProps) {
  const depth = thick ? 7 : 4.5; // épaisseur en % de la largeur
  return (
    <div className={`relative w-full ${className}`} style={{ aspectRatio: "2 / 3" }}>
      {/* Ombre au sol */}
      <div className="absolute -bottom-3 left-[6%] right-[-2%] h-6 rounded-[50%] bg-black/25 blur-xl" />

      {/* Dos du livre (couverture arrière) */}
      <div
        className="absolute rounded-r-md rounded-l-sm bg-slate-800"
        style={{ top: "1%", bottom: "-1%", left: "2%", right: `-${depth + 0.8}%` }}
      />
      {/* Épaisseur des pages */}
      <div
        className="absolute rounded-r-sm"
        style={{
          top: "1.6%",
          bottom: "0.2%",
          left: "2%",
          right: `-${depth}%`,
          background: "repeating-linear-gradient(90deg, #ffffff 0px, #ffffff 2px, #e2e8f0 2px, #e2e8f0 3px)",
          boxShadow: "inset 4px 0 6px -2px rgba(0,0,0,0.15)",
        }}
      />

      {/* Couverture */}
      <div className="absolute inset-0 rounded-r-md rounded-l-[3px] overflow-hidden shadow-[0_18px_35px_-12px_rgba(15,23,42,0.45)]">
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
        {/* Tranche / charnière */}
        <div className="absolute inset-y-0 left-0 w-[8%] bg-gradient-to-r from-black/35 via-white/15 to-transparent" />
        <div className="absolute inset-y-0 left-[6.5%] w-px bg-black/20" />
        {/* Reflet brillant */}
        <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-transparent to-white/25" />
      </div>
    </div>
  );
}
