import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";

// =======================================================================
// CONDITIONS D'UTILISATION (et mentions légales)
// Elles décrivent le fonctionnement réel du site : à tenir à jour si le site change.
// Les montants de livraison suivent le backend (1 500 FCFA, offerte dès 50 000 FCFA).
// =======================================================================

export const metadata: Metadata = { title: "Conditions d’utilisation" };

const UPDATED = "25 décembre 2026";

function Section({ n, title, id, children }: { n: number; title: string; id?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20">
      <h2 className="text-xl font-bold text-slate-900 mb-3">
        {n}. {title}
      </h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-white font-sans pb-24">
      {/* En-tête */}
      <div className="bg-white border-b border-slate-100 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-6 h-16 flex items-center">
          <Link href="/" className="flex items-center gap-2 text-slate-500 hover:text-emerald-600 font-medium text-sm transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Retour à l&rsquo;accueil
          </Link>
        </div>
      </div>

      <article className="max-w-3xl mx-auto px-6 pt-12 md:pt-16">
        <div className="flex items-center gap-3 mb-4">
          <FileText className="w-5 h-5 text-emerald-600" />
          <span className="text-xs font-bold tracking-widest uppercase text-emerald-600">Légal</span>
        </div>

        <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-4">Conditions d&rsquo;utilisation</h1>
        <p className="text-slate-400 text-sm font-medium mb-6">Dernière mise à jour : {UPDATED}</p>

        <div className="mb-10 rounded-2xl bg-emerald-50 border border-emerald-100 p-5 text-sm text-emerald-900 leading-relaxed">
          <strong>En bref :</strong> lisez, aimez et partagez le site, mais ne copiez pas les œuvres. Gardez votre mot de
          passe pour vous. Pour la boutique : prix en FCFA, livraison à domicile, paiement en Mobile Money, par virement
          ou à la livraison.
        </div>

        <div className="space-y-10 text-slate-600 leading-relaxed text-sm md:text-base">
          <Section n={1} title="Acceptation des conditions">
            <p>
              En utilisant Talen (le site de lecture et la boutique Talen Shop), vous acceptez les présentes conditions.
              Si vous ne les acceptez pas, merci de ne pas utiliser le service. Le traitement de vos données personnelles est
              expliqué dans notre{" "}
              <Link href="/support/privacy" className="font-semibold text-emerald-700 hover:underline">politique de confidentialité</Link>.
            </p>
          </Section>

          <Section n={2} title="Le service">
            <p>
              Talen vous permet de lire des séries de bandes dessinées numériques (webtoons). La plupart des épisodes sont
              gratuits et accessibles à tous ; certains sont réservés aux membres, avec un compte gratuit. Talen Shop vous
              permet d&rsquo;acheter des produits livrés à domicile.
            </p>
            <p>
              Nous faisons notre possible pour que le site soit disponible et à jour, mais il peut être interrompu pour
              maintenance ou en cas de problème technique. Les séries, épisodes et produits proposés peuvent évoluer.
            </p>
          </Section>

          <Section n={3} title="Votre compte">
            <ul className="list-disc pl-5 space-y-2">
              <li>Les informations que vous donnez doivent être exactes. Vous pouvez les corriger dans <Link href="/compte" className="font-semibold text-emerald-700 hover:underline">Mon compte</Link>.</li>
              <li>Votre mot de passe est personnel : ne le partagez pas. Vous êtes responsable de ce qui est fait avec votre compte.</li>
              <li>Si vous êtes mineur, demandez l&rsquo;accord d&rsquo;un parent avant de créer un compte ou de commander.</li>
              <li>Vous pouvez supprimer votre compte à tout moment, vous-même, depuis Mon compte.</li>
              <li>Nous pouvons suspendre un compte en cas de non-respect de ces conditions, de fraude ou d&rsquo;abus.</li>
            </ul>
          </Section>

          <Section n={4} title="Ce qui est interdit">
            <p>En utilisant Talen, vous vous engagez à ne pas :</p>
            <ul className="list-disc pl-5 space-y-2">
              <li>copier, télécharger, republier, revendre ou modifier les œuvres sans autorisation (captures d&rsquo;écran partagées en ligne comprises) ;</li>
              <li>utiliser des robots ou des programmes pour aspirer les épisodes ou les données du site ;</li>
              <li>contourner la protection des épisodes réservés aux membres ou tenter d&rsquo;accéder aux comptes d&rsquo;autres personnes ;</li>
              <li>passer de fausses commandes ou gonfler artificiellement les « J&rsquo;aime » et les classements.</li>
            </ul>
          </Section>

          <Section n={5} title="Propriété intellectuelle">
            <p>
              Les séries, dessins, textes, personnages, logos et la marque Talen appartiennent à leurs auteurs ou à Talen, et
              sont protégés par le droit d&rsquo;auteur. Lire une œuvre sur Talen ne vous en donne aucun droit de réutilisation.
              Toute reproduction ou diffusion non autorisée peut entraîner des poursuites.
            </p>
            <p>
              Vous pouvez partager le lien d&rsquo;une série ou d&rsquo;un épisode : c&rsquo;est la meilleure façon de soutenir
              les auteurs. Si vous pensez qu&rsquo;un contenu publié sur Talen porte atteinte à vos droits, écrivez-nous depuis
              la page <Link href="/support/help" className="font-semibold text-emerald-700 hover:underline">Aide</Link> : nous le
              retirerons rapidement si la demande est fondée.
            </p>
          </Section>

          <Section n={6} title="Talen Shop : commandes" id="boutique">
            <ul className="list-disc pl-5 space-y-2">
              <li><strong>Prix :</strong> affichés en francs CFA (FCFA), toutes taxes comprises. Le prix retenu est celui affiché au moment de la commande.</li>
              <li><strong>Livraison :</strong> 1 500 FCFA, offerte dès 50 000 FCFA d&rsquo;achat. Le montant exact est indiqué avant de valider la commande.</li>
              <li><strong>Commande :</strong> elle est enregistrée quand vous recevez sa référence (par exemple CMD-2612-7K3Q), visible ensuite dans Mon compte avec son suivi.</li>
              <li><strong>Disponibilité :</strong> si un produit n&rsquo;est plus disponible, nous vous prévenons et vous remboursons s&rsquo;il a déjà été payé.</li>
            </ul>
          </Section>

          <Section n={7} title="Talen Shop : paiement">
            <ul className="list-disc pl-5 space-y-2">
              <li><strong>Mobile Money</strong> (Orange Money, Moov Money, Wave, Telecel Money) : vous confirmez le paiement sur votre téléphone. Nous ne vous demanderons jamais votre code secret.</li>
              <li><strong>Virement bancaire</strong> : la commande est préparée à réception du virement.</li>
              <li><strong>Paiement à la livraison</strong> : vous payez le livreur à la réception.</li>
            </ul>
          </Section>

          <Section n={8} title="Talen Shop : livraison, retours et garantie">
            <ul className="list-disc pl-5 space-y-2">
              <li>Livraison à domicile en 24 à 72 h à Ouagadougou, plus selon la ville. Le livreur vous appelle avant de passer.</li>
              <li>Vérifiez votre colis à la réception et signalez-nous tout problème (produit abîmé ou erroné) au plus vite.</li>
              <li>Retour possible sous 30 jours si le produit ne vous convient pas, dans son état d&rsquo;origine. Contactez-nous depuis la page Aide pour organiser le retour.</li>
              <li>La garantie de chaque produit est indiquée sur sa fiche (12 mois par défaut).</li>
            </ul>
          </Section>

          <Section n={9} title="Responsabilité">
            <p>
              Talen n&rsquo;est pas responsable d&rsquo;une mauvaise utilisation du site, ni des interruptions dues à votre
              connexion internet ou à des événements hors de notre contrôle. Rien dans ces conditions ne limite les droits que
              la loi vous accorde en tant que consommateur.
            </p>
          </Section>

          <Section n={10} title="Litiges">
            <p>
              En cas de problème, écrivez-nous d&rsquo;abord depuis la page Aide : nous chercherons ensemble une solution amiable.
              À défaut, le litige sera porté devant les juridictions compétentes selon la loi applicable.
            </p>
          </Section>

          <Section n={11} title="Modifications">
            <p>
              Nous pouvons faire évoluer ces conditions. La date en haut de la page change alors ; en cas de changement
              important, nous vous prévenons sur le site.
            </p>
          </Section>

          <Section n={12} title="Mentions légales" id="mentions-legales">
            <p>
              Talen est une plateforme développée par AfrikStudio. Contact : page{" "}
              <Link href="/support/help" className="font-semibold text-emerald-700 hover:underline">Aide</Link>.
              Hébergement : Vercel (site), Render (serveur) et Neon (base de données).
            </p>
          </Section>
        </div>
      </article>
    </main>
  );
}
