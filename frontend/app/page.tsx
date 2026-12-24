import Link from "next/link";
// 1. IMPORT DU COMPOSANT IMAGE DE NEXT.JS
import Image from "next/image";
import { ArrowRight, Heart, TrendingUp } from "lucide-react";
import SectionHeader from "@/components/SectionHeader";
import CategoryTabs from "@/components/CategoryTabs";
import WebtoonCarousel from "@/components/WebtoonCarousel";
import EpisodeList from "@/components/EpisodeList"; 
import HeroSlider from "@/components/HeroSlider";
import { byGenre, getCatalog } from "@/lib/catalog";
import { formatLikes, isRecent, updateDate } from "@/lib/format";
import type { UpdateRow } from "@/components/EpisodeList";

// Toutes les séries et épisodes viennent de l'admin (backend), mis en cache et rafraîchis après chaque publication
export const revalidate = 300;

export default async function Home() {
  const catalog = await getCatalog();
  const featured = catalog.series.filter((s) => s.isFeatured);
  const POPULAR_SERIES = featured.length ? featured : [...catalog.series].sort((a, b) => b.likes - a.likes).slice(0, 8);
  const fresh = catalog.series.filter((s) => s.isNew);
  const NEW_RELEASES = fresh.length ? fresh : catalog.series.slice(0, 8);
  // Dernières mises à jour : les 5 derniers épisodes publiés
  const latestEpisodes: UpdateRow[] = catalog.latestEpisodes.slice(0, 5).map((e) => ({
    key: `${e.seriesId}-ep-${e.number}`,
    href: `/read/${e.seriesId}/ep-${e.number}`,
    seriesTitle: e.seriesTitle,
    genre: catalog.series.find((s) => s.id === e.seriesId)?.genres[0] ?? null,
    number: e.number,
    title: e.title,
    thumbnail: e.thumbnail,
    date: updateDate(e.publishedAt),
    isUp: isRecent(e.publishedAt),
    likes: e.likes,
  }));

  // Carrousel mobile : les séries mises à jour le plus récemment (sinon les plus aimées)
  const updated = [...catalog.series].filter((s) => s.lastEpisodeAt).sort((a, b) => (b.lastEpisodeAt ?? "").localeCompare(a.lastEpisodeAt ?? ""));
  const HERO_SERIES = (updated.length >= 3 ? updated : [...updated, ...POPULAR_SERIES.filter((s) => !updated.includes(s))])
    .slice(0, 6)
    .map((s) => ({ id: s.id, title: s.title, image: s.image, genres: s.genres, synopsis: s.synopsis, author: s.author, hasNewEpisode: s.hasNewEpisode, tag: s.tag }));

  // Top de la semaine : les séries qui ont reçu le plus de « J'aime » ces 7 derniers jours.
  // S'il y en a moins de 5, on complète avec les plus aimées depuis toujours.
  const TOP_WEEK = [...catalog.series]
    .sort((a, b) => b.weeklyLikes - a.weeklyLikes || b.likes - a.likes)
    .slice(0, 5);

  return (
    // La page d'accueil principale
    <main className="min-h-screen bg-white pb-24 selection:bg-emerald-500/30">
      
      {/* --- CARROUSEL (ordinateur seulement), tout en haut, avant Top Séries --- */}
      <div className="hidden md:block pt-10">
        <HeroSlider items={HERO_SERIES} variant="desktop" />
      </div>

      <div className="space-y-12 md:space-y-20 mt-8 md:mt-16"> {/* Espacement global aéré et moderne */}

        {/* --- SECTION 1 : POPULAIRES --- */}
        <section>
          <div className="max-w-7xl mx-auto px-6">
            <SectionHeader title="Top Séries" href="/categories" />
            <div className="mt-6">
              <WebtoonCarousel items={POPULAR_SERIES} />
            </div>
          </div>
        </section>

        {/* --- CARROUSEL (téléphone seulement), juste après Top Séries --- */}
        <HeroSlider items={HERO_SERIES} variant="mobile" />

        {/* --- SECTION 2 : PAR CATÉGORIES --- */}
        {/* Un fond très légèrement grisé pour casser la monotonie du blanc */}
        <section className="bg-slate-50/50 py-16 border-y border-slate-100">
          <div className="max-w-7xl mx-auto px-6">
            <SectionHeader title="Explorer par Genre" />
            <div className="mt-6">
              <CategoryTabs categories={catalog.genres} dataByCategory={byGenre(catalog)} />
            </div>
          </div>
        </section>

        {/* --- SECTION 3 : NOUVEAUTÉS --- */}
        <section>
          <div className="max-w-7xl mx-auto px-6">
            <SectionHeader title="Fraîchement Sortis" href="/originals?tri=nouveautes" />
            <div className="mt-6">
              <WebtoonCarousel items={NEW_RELEASES} />
            </div>
          </div>
        </section>

        {/* --- SECTION 4 : DERNIERS ÉPISODES & CLASSEMENT --- */}
        <section>
          <div className="max-w-7xl mx-auto px-6">
             <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 lg:gap-16">
                
                {/* --- Colonne Gauche : Liste Épisodes (Prend 2 colonnes sur 3) --- */}
                <div className="lg:col-span-2">
                  <SectionHeader title="Dernières mises à jour" href="/episodes" />
                  <div className="mt-2">
                    {latestEpisodes.length > 0 ? (
                      <EpisodeList episodes={latestEpisodes} />
                    ) : (
                      <p className="text-sm text-slate-500 py-6">Les nouveaux épisodes apparaîtront ici dès leur publication.</p>
                    )}
                  </div>

                  {/* Toutes les mises à jour, page par page */}
                  <div className="mt-8 flex justify-center">
                    <Link
                      href="/episodes"
                      className="group flex items-center gap-2 px-6 h-12 rounded-full bg-[#f2f2f2] text-[15px] font-semibold text-black hover:bg-[#e6e6e6] transition-colors"
                    >
                      Voir toutes les mises à jour
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </Link>
                  </div>
                </div>
                
                {/* --- Colonne Droite : Top Classement (Widget Premium) --- */}
                <div>
                  <div className="bg-white rounded-3xl p-6 h-fit lg:sticky lg:top-28 border border-slate-200 shadow-xl shadow-slate-200/40">
                    
                    {/* En-tête du Widget */}
                    <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
                      <h3 className="font-bold text-slate-900 flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
                          <TrendingUp className="w-4 h-4" />
                        </div>
                        Top de la semaine
                      </h3>
                    </div>
                    
                    {/* Liste du classement */}
                    <ul className="space-y-2">
                        {TOP_WEEK.map((serie, i) => (
                          <li key={serie.id}>
                            <Link 
                              href={`/series/${serie.id}`}
                              className="group flex items-center gap-4 hover:bg-slate-50 p-3 rounded-2xl transition-all border border-transparent hover:border-slate-100"
                            >
                                {/* Numéro du classement */}
                                <span className={`text-2xl font-bold w-6 text-center transition-colors ${i === 0 ? 'text-emerald-500 drop-shadow-sm' : i === 1 ? 'text-emerald-400' : i === 2 ? 'text-emerald-300' : 'text-slate-200 group-hover:text-slate-300'}`}>
                                  {i + 1}
                                </span>
                                
                                {/* REMPLACEMENT DE <img /> PAR <Image /> ICI */}
                                <div className="w-12 h-12 rounded-lg bg-slate-100 overflow-hidden shrink-0 relative border border-slate-200/60">
                                  <Image 
                                    src={serie.image} 
                                    alt={serie.title} 
                                    fill
                                    sizes="48px"
                                    className="object-cover group-hover:scale-110 transition-transform duration-500" 
                                  />
                                </div>

                                {/* Infos */}
                                <div className="flex-1 min-w-0">
                                  <div className="text-sm font-bold text-slate-900 truncate group-hover:text-emerald-600 transition-colors">
                                    {serie.title}
                                  </div>
                                  <div className="mt-0.5 flex items-center gap-1 text-xs text-webtoon-green-dark truncate">
                                    <Heart className="w-3.5 h-3.5 shrink-0 fill-current" strokeWidth={0} />
                                    {serie.weeklyLikes > 0 ? `${formatLikes(serie.weeklyLikes)} cette semaine` : formatLikes(serie.likes)}
                                  </div>
                                </div>
                            </Link>
                          </li>
                        ))}
                    </ul>
                    
                    {/* Lien bas du widget */}
                    <p className="mt-3 text-[11px] leading-snug text-slate-400">Classé selon les « J&rsquo;aime » reçus ces 7 derniers jours.</p>
                    <Link href="/rankings?periode=semaine" className="mt-4 pt-4 border-t border-slate-100 w-full flex items-center justify-center text-xs font-bold text-slate-400 hover:text-emerald-600 transition-colors">
                      Voir le classement complet
                    </Link>

                  </div>
                </div>

             </div>
          </div>
        </section>

      </div>
    </main>
  );
}