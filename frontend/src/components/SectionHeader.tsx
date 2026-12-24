import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface SectionHeaderProps {
  title: string;
  href?: string; // Lien "Voir tout" optionnel
}

export default function SectionHeader({ title, href }: SectionHeaderProps) {
  return (
    <div className="flex items-center justify-between mb-6 md:mb-8 group">
      
      {/* --- TITRE --- */}
      {/* Titre de section façon Webtoon : grand, semi-gras, noir, sans décoration */}
      <h2 className="text-[22px] md:text-[28px] font-semibold text-black leading-tight">
        {title}
      </h2>

      {/* --- LIEN "VOIR TOUT" --- */}
      {href && (
        <Link 
          href={href} 
          className="flex items-center gap-1 text-[15px] text-slate-500 hover:text-black transition-colors"
        >
          Voir tout 
          {/* L'icône se décale légèrement au survol global du composant (ou du lien) */}
          <ArrowRight className="w-4 h-4 transition-transform duration-300 hover:translate-x-1" />
        </Link>
      )}
      
    </div>
  );
}