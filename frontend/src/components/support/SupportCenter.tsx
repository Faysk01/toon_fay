"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ChevronDown, FileText, Headphones, Mail, MessageCircle, Package, Search, ShieldCheck } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/client-api";
import { formatPhone, whatsappLink, type SupportConfig } from "@/lib/support";
import SupportChat from "./SupportChat";
import WhatsAppIcon from "./WhatsAppIcon";

/** Sans accents ni majuscules, pour la recherche dans les questions */
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function SupportCenter({ config }: { config: SupportConfig }) {
  const { user } = useAuth();
  const params = useSearchParams();
  const [chatOpen, setChatOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [unread, setUnread] = useState(0);
  const wa = whatsappLink(config);

  // /support/help?chat=1 ouvre directement le chat
  useEffect(() => {
    if (params.get("chat") === "1") setChatOpen(true);
  }, [params]);

  // Pastille « nouveau message » quand le chat est fermé
  useEffect(() => {
    if (!user || chatOpen) return;
    const check = () => apiFetch<{ unread: number }>("/support/unread").then((d) => setUnread(d.unread)).catch(() => undefined);
    check();
    const t = setInterval(() => document.visibilityState === "visible" && check(), 30000);
    return () => clearInterval(t);
  }, [user, chatOpen]);

  const onUnread = useCallback((n: number) => setUnread(n), []);
  const close = useCallback(() => setChatOpen(false), []);

  const results = useMemo(() => {
    const words = norm(query).split(/\s+/).filter((w) => w.length > 1);
    if (!words.length) return config.questions;
    return config.questions.filter((q) => {
      const hay = norm(`${q.question} ${q.answer}`);
      return words.every((w) => hay.includes(w));
    });
  }, [query, config.questions]);

  return (
    <main className="min-h-screen bg-[#f4f6f5] font-webtoon pb-28">
      {/* Retour */}
      <div className="bg-white border-b border-black/5">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center">
          <Link href="/" className="flex items-center gap-2 text-slate-600 hover:text-black font-semibold text-sm">
            <ArrowLeft className="w-4 h-4" /> Retour sur Talen
          </Link>
        </div>
      </div>

      {/* En-tête */}
      <section className="bg-black text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-10 pb-16 sm:pt-14 sm:pb-20">
          <p className="text-webtoon-green text-xs font-extrabold tracking-[0.2em] uppercase mb-3">Centre d’aide</p>
          <h1 className="text-[28px] sm:text-4xl font-black leading-tight">Comment pouvons-nous vous aider&nbsp;?</h1>
          <p className="text-white/60 mt-2 text-[15px]">Une question sur la lecture, votre compte ou une commande Talen Shop.</p>
          <div className="relative mt-7">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher : livraison, compte…"
              aria-label="Rechercher dans les questions fréquentes"
              className="w-full pl-12 pr-4 py-4 bg-white rounded-2xl text-slate-900 text-[15px] placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-webtoon-green/40"
            />
          </div>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 -mt-8">
        {/* Nous contacter */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button onClick={() => setChatOpen(true)} className="group text-left bg-webtoon-green rounded-2xl p-5 shadow-sm hover:brightness-[0.97] transition">
            <div className="flex items-center justify-between">
              <span className="w-11 h-11 rounded-full bg-black text-webtoon-green flex items-center justify-center"><MessageCircle className="w-5 h-5" /></span>
              {unread > 0 && <span className="text-xs font-extrabold bg-black text-white rounded-full px-2.5 py-1">{unread} nouveau{unread > 1 ? "x" : ""}</span>}
            </div>
            <p className="mt-4 font-black text-lg text-black">Discuter avec nous</p>
            <p className="text-sm text-black/70">Réponse immédiate de l’assistant, puis un membre de l’équipe si besoin.</p>
          </button>

          {wa ? (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="text-left bg-white rounded-2xl p-5 shadow-sm border border-black/5 hover:border-[#25D366]/50 transition">
              <span className="w-11 h-11 rounded-full bg-[#25D366] text-white flex items-center justify-center"><WhatsAppIcon className="w-6 h-6" /></span>
              <p className="mt-4 font-black text-lg text-slate-900">Écrire sur WhatsApp</p>
              <p className="text-sm text-slate-500">{formatPhone(config.whatsappNumber)}</p>
            </a>
          ) : (
            <Link href="/compte" className="text-left bg-white rounded-2xl p-5 shadow-sm border border-black/5 hover:border-black/20 transition">
              <span className="w-11 h-11 rounded-full bg-slate-900 text-white flex items-center justify-center"><Package className="w-5 h-5" /></span>
              <p className="mt-4 font-black text-lg text-slate-900">Suivre ma commande</p>
              <p className="text-sm text-slate-500">Références et état de vos commandes dans Mon compte.</p>
            </Link>
          )}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {wa && (
            <Link href="/compte" className="inline-flex items-center gap-2 bg-white border border-black/5 rounded-full px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-black/20">
              <Package className="w-4 h-4" /> Suivre ma commande
            </Link>
          )}
          {config.contactEmail && (
            <a href={`mailto:${config.contactEmail}`} className="inline-flex items-center gap-2 bg-white border border-black/5 rounded-full px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-black/20">
              <Mail className="w-4 h-4" /> {config.contactEmail}
            </a>
          )}
        </div>

        {/* Questions fréquentes */}
        <h2 className="mt-10 mb-4 text-xl font-black text-slate-900">
          {query.trim() ? `Résultats (${results.length})` : "Questions fréquentes"}
        </h2>
        {results.length > 0 ? (
          <div className="bg-white rounded-2xl border border-black/5 shadow-sm divide-y divide-black/5 overflow-hidden">
            {results.map((q) => (
              <details key={q.id} className="group" open={!!query.trim() && results.length <= 2}>
                <summary className="flex items-center justify-between gap-4 cursor-pointer list-none px-5 py-4 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
                  <span className="font-bold text-[15px] text-slate-900">{q.question}</span>
                  <ChevronDown className="w-5 h-5 text-slate-400 shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <p className="px-5 pb-5 -mt-1 text-[15px] leading-relaxed text-slate-600 whitespace-pre-line">{q.answer}</p>
              </details>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-black/5 p-8 text-center">
            <p className="font-bold text-slate-900">Aucune réponse trouvée.</p>
            <p className="text-sm text-slate-500 mt-1">Posez directement votre question à l’équipe.</p>
            <button onClick={() => setChatOpen(true)} className="mt-4 inline-flex items-center gap-2 rounded-full bg-black text-white px-5 py-2.5 text-sm font-bold">
              <Headphones className="w-4 h-4" /> Parler à l’équipe
            </button>
          </div>
        )}

        {/* Pages utiles */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Link href="/support/terms" className="flex items-center gap-3 bg-white rounded-2xl border border-black/5 px-5 py-4 hover:border-black/20">
            <FileText className="w-5 h-5 text-webtoon-green-dark" />
            <span><span className="block font-bold text-slate-900 text-[15px]">Conditions d’utilisation</span><span className="text-sm text-slate-500">Boutique, livraison, retours</span></span>
          </Link>
          <Link href="/support/privacy" className="flex items-center gap-3 bg-white rounded-2xl border border-black/5 px-5 py-4 hover:border-black/20">
            <ShieldCheck className="w-5 h-5 text-webtoon-green-dark" />
            <span><span className="block font-bold text-slate-900 text-[15px]">Confidentialité</span><span className="text-sm text-slate-500">Vos données et vos droits</span></span>
          </Link>
        </div>
      </div>

      {/* Bouton flottant du chat */}
      {!chatOpen && (
        <button
          onClick={() => setChatOpen(true)}
          className="fixed z-[90] right-4 bottom-[max(16px,env(safe-area-inset-bottom))] sm:right-6 sm:bottom-6 flex items-center gap-2 rounded-full bg-black text-white pl-4 pr-5 h-14 shadow-[0_12px_30px_-8px_rgba(0,0,0,0.5)] hover:bg-slate-800"
          aria-label="Ouvrir le chat du support"
        >
          <span className="relative">
            <MessageCircle className="w-6 h-6 text-webtoon-green" />
            {unread > 0 && <span className="absolute -top-2 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-[11px] font-bold flex items-center justify-center">{unread}</span>}
          </span>
          <span className="font-bold text-[15px]">Aide</span>
        </button>
      )}

      <SupportChat config={config} open={chatOpen} onClose={close} onUnread={onUnread} />
    </main>
  );
}
