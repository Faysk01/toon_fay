import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

// =======================================================================
// POLITIQUE DE CONFIDENTIALITÉ
// Elle décrit exactement ce que le site fait (à tenir à jour si le site change).
// Public principal : Burkina Faso et diaspora africaine.
// =======================================================================

export const metadata: Metadata = { title: "Politique de confidentialité" };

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

export default function PrivacyPage() {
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
          <ShieldCheck className="w-5 h-5 text-emerald-600" />
          <span className="text-xs font-bold tracking-widest uppercase text-emerald-600">Légal & Sécurité</span>
        </div>

        <h1 className="text-3xl md:text-5xl font-bold text-slate-900 mb-4">Politique de confidentialité</h1>
        <p className="text-slate-400 text-sm font-medium mb-6">Dernière mise à jour : {UPDATED}</p>

        <div className="mb-10 rounded-2xl bg-emerald-50 border border-emerald-100 p-5 text-sm text-emerald-900 leading-relaxed">
          <strong>En bref :</strong> nous gardons seulement ce qu&rsquo;il faut pour votre compte, vos lectures et vos commandes.
          Pas de publicité, pas de revente de vos données. Vous pouvez à tout moment télécharger vos données ou supprimer
          votre compte vous-même, depuis <Link href="/compte" className="font-semibold underline">Mon compte</Link>.
        </div>

        <div className="space-y-10 text-slate-600 leading-relaxed text-sm md:text-base">
          <Section n={1} title="Qui sommes-nous ?">
            <p>
              Talen, développée par AfrikStudio, est une plateforme de lecture de webtoons et une boutique en ligne (Talen Shop), pensée d&rsquo;abord
              pour les lecteurs du Burkina Faso et de la diaspora africaine. Talen est responsable des données décrites ici.
              Pour toute question sur vos données, écrivez-nous depuis la page{" "}
              <Link href="/support/help" className="font-semibold text-emerald-700 hover:underline">Aide</Link>.
            </p>
          </Section>

          <Section n={2} title="Les données que nous collectons">
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Votre compte :</strong> nom ou pseudo, adresse email, numéro de téléphone (facultatif) et mot de passe.
                Le mot de passe n&rsquo;est jamais enregistré en clair : nous gardons seulement une empreinte chiffrée (scrypt),
                impossible à relire, même pour nous.
              </li>
              <li>
                <strong>Votre lecture :</strong> le dernier épisode lu dans chaque série, les épisodes que vous aimez
                (« J&rsquo;aime »), les séries auxquelles vous êtes abonné, et la date de votre dernière connexion.
              </li>
              <li>
                <strong>Vos commandes (Talen Shop) :</strong> nom, téléphone, email, ville, quartier, rue, point de repère et,
                si vous la placez sur la carte, la position de livraison ; les produits commandés et le mode de paiement choisi.
                Nous ne demandons jamais votre code secret Mobile Money ni vos codes bancaires.
              </li>
              <li>
                <strong>Sur votre appareil :</strong> un cookie de connexion (voir plus bas), votre panier et l&rsquo;historique
                des épisodes lus quand vous n&rsquo;êtes pas connecté. Ces éléments restent dans votre navigateur.
              </li>
              <li>
                <strong>Données techniques :</strong> votre adresse IP est utilisée sur le moment pour bloquer les abus
                (par exemple trop de tentatives de connexion). Nous ne l&rsquo;enregistrons pas dans notre base de données ;
                nos hébergeurs peuvent la garder un temps limité dans leurs journaux de sécurité.
              </li>
            </ul>
            <p>
              Nous ne mesurons pas le temps passé sur le site, n&rsquo;utilisons aucun traceur publicitaire et ne vendons
              aucune donnée.
            </p>
          </Section>

          <Section n={3} title="Pourquoi nous les utilisons">
            <ul className="list-disc pl-5 space-y-2">
              <li>Créer et sécuriser votre compte, et vous laisser lire les épisodes réservés aux membres.</li>
              <li>Retrouver vos lectures, vos abonnements et vos « J&rsquo;aime » (Ma bibliothèque) et établir les classements.</li>
              <li>Préparer, livrer et suivre vos commandes, et vous contacter à leur sujet (appel, SMS ou WhatsApp).</li>
              <li>Protéger le site contre la fraude et les attaques.</li>
            </ul>
          </Section>

          <Section n={4} title="Cookies" id="cookies">
            <p>
              Talen utilise un seul cookie, indispensable : il garde votre connexion pendant 30 jours. Il est sécurisé
              (inaccessible aux scripts, limité à notre site) et disparaît quand vous vous déconnectez. Aucun cookie
              publicitaire ou de suivi n&rsquo;est utilisé, c&rsquo;est pourquoi nous ne vous demandons pas de bandeau
              d&rsquo;accord.
            </p>
          </Section>

          <Section n={5} title="Qui peut voir vos données">
            <p>
              Seule l&rsquo;équipe Talen y a accès, depuis un espace d&rsquo;administration protégé par mot de passe, où chaque
              action est enregistrée. Pour faire fonctionner le site, nous utilisons des prestataires techniques qui
              hébergent les données pour nous, sans pouvoir les utiliser pour eux-mêmes :
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li><strong>Vercel</strong> : affichage du site (serveurs dans plusieurs pays).</li>
              <li><strong>Render</strong> : serveur de l&rsquo;application (Francfort, Union européenne).</li>
              <li><strong>Neon</strong> : base de données (Londres, Royaume-Uni).</li>
              <li><strong>Cloudinary</strong> : images des séries et des produits (aucune donnée personnelle).</li>
            </ul>
            <p>
              Vos données sont donc conservées hors du Burkina Faso, chez ces prestataires reconnus, avec des connexions
              chiffrées. Nous ne les transmettons à personne d&rsquo;autre, sauf si la loi nous y oblige.
            </p>
          </Section>

          <Section n={6} title="Combien de temps nous les gardons">
            <ul className="list-disc pl-5 space-y-2">
              <li><strong>Compte, lectures, « J&rsquo;aime », abonnements :</strong> tant que votre compte existe. Tout est effacé dès que vous le supprimez.</li>
              <li>
                <strong>Commandes :</strong> le temps nécessaire à la livraison, au service après-vente et à nos obligations
                comptables. Si vous supprimez votre compte, vos coordonnées sont effacées des commandes terminées ;
                une commande encore en cours garde seulement ce qu&rsquo;il faut pour vous livrer.
              </li>
              <li><strong>Historique sur votre appareil :</strong> jusqu&rsquo;à ce que vous l&rsquo;effaciez (Ma bibliothèque › Effacer l&rsquo;historique).</li>
            </ul>
          </Section>

          <Section n={7} title="Sécurité">
            <p>
              Toutes les connexions sont chiffrées (HTTPS). Les mots de passe sont hachés avec scrypt, la connexion est
              protégée contre les tentatives répétées, et l&rsquo;espace d&rsquo;administration est séparé du site. Aucun
              système n&rsquo;est infaillible : en cas d&rsquo;incident touchant vos données, nous préviendrons
              l&rsquo;autorité compétente et les personnes concernées, comme la loi le prévoit.
            </p>
          </Section>

          <Section n={8} title="Vos droits, et comment les exercer">
            <p>Vous pouvez à tout moment, directement sur le site :</p>
            <ul className="list-disc pl-5 space-y-2">
              <li><strong>Obtenir une copie de vos données :</strong> Mon compte › Télécharger mes données.</li>
              <li><strong>Corriger vos informations :</strong> Mon compte › Mes informations (nom, pseudo, téléphone).</li>
              <li><strong>Supprimer votre compte et vos données :</strong> Mon compte › Supprimer mon compte (définitif).</li>
              <li><strong>Effacer votre historique de lecture :</strong> Ma bibliothèque › Récents.</li>
              <li><strong>Retirer un « J&rsquo;aime » ou un abonnement :</strong> en touchant à nouveau le cœur ou le bouton « Abonné ».</li>
            </ul>
            <p>
              Pour toute autre demande (changer d&rsquo;email, vous opposer à un traitement, poser une question), écrivez-nous
              depuis la page <Link href="/support/help" className="font-semibold text-emerald-700 hover:underline">Aide</Link> :
              nous répondons dans les meilleurs délais.
            </p>
          </Section>

          <Section n={9} title="Les lois qui vous protègent">
            <p>
              <strong>Au Burkina Faso</strong>, vos données sont protégées par la loi n°037-2026/ALP portant protection des
              personnes à l&rsquo;égard du traitement des données à caractère personnel, qui remplace la loi n°001-2021/AN.
              Si vous estimez que vos droits ne sont pas respectés, vous pouvez saisir l&rsquo;autorité de protection des
              données : l&rsquo;ARCOD (Autorité de régulation de la communication et du traitement des données à caractère
              personnel), ou la CIL (Commission de l&rsquo;informatique et des libertés) tant que l&rsquo;ARCOD n&rsquo;est pas
              encore installée.
            </p>
            <p>
              <strong>Dans l&rsquo;Union européenne</strong> (diaspora), le Règlement général sur la protection des données
              (RGPD) s&rsquo;applique également : vous pouvez vous adresser à l&rsquo;autorité de protection des données de
              votre pays.
            </p>
          </Section>

          <Section n={10} title="Mineurs">
            <p>
              Certaines séries s&rsquo;adressent à un public averti. Si vous êtes mineur, demandez l&rsquo;accord d&rsquo;un
              parent avant de créer un compte ou de passer une commande.
            </p>
          </Section>

          <Section n={11} title="Changements">
            <p>
              Si nous modifions cette politique, la date en haut de la page change. En cas de changement important, nous vous
              prévenons sur le site.
            </p>
          </Section>
        </div>
      </article>
    </main>
  );
}
