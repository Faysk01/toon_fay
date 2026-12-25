"use client";

// ==============================================================================
// CHAT DU SUPPORT (inspiré de la messagerie SaheloPay, aux couleurs de Talen)
// - L'assistant accueille le lecteur et répond tout seul aux questions fréquentes
// - « Parler à l'équipe » : le message part au support, un conseiller répond ici
// - Pas de socket : on interroge le serveur toutes les 4 s tant que le chat est ouvert
// - Envoi sans doublon : chaque message a un identifiant choisi ici (renvoi = même message)
// ==============================================================================

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, ArrowUp, Check, CheckCheck, ChevronDown, Clock, Headphones, Info, Lock, MessageCircle, RotateCcw, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, ApiError, errorMessage } from "@/lib/client-api";
import { whatsappLink, type SupportConfig, type SupportMessage, type SupportTicket } from "@/lib/support";
import WhatsAppIcon from "./WhatsAppIcon";

const POLL_ACTIVE_MS = 4000;
const TEXT_MAX = 2000;
const HIDDEN_KEY = "talen_support_hidden_ticket";

/** Élément affiché : message du serveur, ou bulle locale (assistant, envoi en cours) */
type Item = {
  key: string;
  sender: "LECTEUR" | "EQUIPE" | "SYSTEME" | "BOT";
  text: string;
  at: number;
  agentName?: string | null;
  /** Bulle locale du lecteur : en cours / partie / non partie */
  state?: "sending" | "sent" | "failed";
  clientMessageId?: string;
  /** Boutons sous une bulle de l'assistant */
  actions?: "questions" | "followup" | "login" | "none";
};

const newId = () =>
  (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}${Math.random()}`).replace(/[^A-Za-z0-9]/g, "").slice(0, 32);

const time = (t: number) => new Date(t).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
function dayLabel(t: number) {
  const d = new Date(t);
  const today = new Date();
  const yesterday = new Date(Date.now() - 864e5);
  if (d.toDateString() === today.toDateString()) return "Aujourd’hui";
  if (d.toDateString() === yesterday.toDateString()) return "Hier";
  return d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
}

export default function SupportChat({ config, open, onClose, onUnread }: { config: SupportConfig; open: boolean; onClose: () => void; onUnread?: (n: number) => void }) {
  const { user, ready, openAuth } = useAuth();
  const [ticket, setTicket] = useState<SupportTicket | null>(null);
  const [serverMessages, setServerMessages] = useState<SupportMessage[]>([]);
  const [local, setLocal] = useState<Item[]>([]);
  const [pending, setPending] = useState<Item[]>([]);
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [hiddenTicket, setHiddenTicket] = useState<string | null>(null);
  const openedAt = useRef(Date.now());
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [showDown, setShowDown] = useState(false);
  const wa = whatsappLink(config);

  useEffect(() => {
    try {
      setHiddenTicket(sessionStorage.getItem(HIDDEN_KEY));
    } catch {}
  }, []);

  // ---------- Chargement / rafraîchissement de la conversation ----------
  const load = useCallback(async () => {
    if (!user) return;
    try {
      const data = await apiFetch<{ ticket: SupportTicket | null; messages: SupportMessage[] }>("/support/conversation");
      setTicket(data.ticket);
      setServerMessages(data.messages);
      // Bulles locales arrivées au serveur : on les retire de la file d'envoi
      const ids = new Set(data.messages.map((m) => m.clientMessageId).filter(Boolean));
      setPending((p) => p.filter((i) => !ids.has(i.clientMessageId!)));
      onUnread?.(0);
      if (data.ticket?.unread) apiFetch("/support/read", { method: "POST" }).catch(() => undefined);
    } catch {
      // Hors ligne un instant : on réessaie au prochain tour
    }
  }, [user, onUnread]);

  useEffect(() => {
    if (!open || !user) return;
    load();
    const active = ticket && ticket.status !== "RESOLU";
    const t = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, active ? POLL_ACTIVE_MS : POLL_ACTIVE_MS * 3);
    return () => clearInterval(t);
  }, [open, user, load, ticket?.status, ticket]);

  // Déconnexion : on oublie la conversation affichée
  useEffect(() => {
    if (!user) {
      setTicket(null);
      setServerMessages([]);
      setPending([]);
    }
  }, [user]);

  // Mobile : la page derrière ne défile pas pendant que le chat est ouvert
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    if (window.innerWidth < 640) document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  // ---------- Liste affichée ----------
  const visibleTicket = ticket && ticket.id !== hiddenTicket ? ticket : null;
  const isActive = !!visibleTicket && visibleTicket.status !== "RESOLU";
  const isResolved = visibleTicket?.status === "RESOLU";

  const items = useMemo<Item[]>(() => {
    const welcome: Item = { key: "welcome", sender: "BOT", text: config.welcomeMessage, at: openedAt.current, actions: isActive ? "none" : "questions" };
    const fromServer: Item[] = visibleTicket
      ? serverMessages.map((m) => ({
          key: m.id,
          sender: m.sender,
          text: m.text,
          at: new Date(m.createdAt).getTime(),
          agentName: m.agentName,
          state: m.sender === "LECTEUR" ? "sent" : undefined,
        }))
      : [];
    const all = [...fromServer, ...local, ...pending].sort((a, b) => a.at - b.at);
    // L'accueil reste en tête, même si la conversation a commencé avant l'ouverture du chat
    return [{ ...welcome, at: Math.min(openedAt.current, all[0]?.at ?? openedAt.current) }, ...all];
  }, [config.welcomeMessage, visibleTicket, serverMessages, local, pending, isActive]);

  // Défilement automatique vers le dernier message
  const nearBottom = () => {
    const el = listRef.current;
    return !el || el.scrollHeight - el.scrollTop - el.clientHeight < 140;
  };
  const scrollDown = (smooth = true) => listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  // « Collé en bas » tant que le lecteur n'a pas remonté la conversation
  const stick = useRef(true);
  const lastItem = items[items.length - 1];
  useEffect(() => {
    if (!open) return;
    stick.current = true;
    requestAnimationFrame(() => scrollDown(false));
  }, [open]);
  useEffect(() => {
    if (stick.current || lastItem?.sender === "LECTEUR") {
      requestAnimationFrame(() => scrollDown());
      setShowDown(false);
    } else setShowDown(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastItem?.key, typing]);

  // ---------- Assistant : questions fréquentes ----------
  const botSay = (reply: Omit<Item, "key" | "sender" | "at">, delay = 650) => {
    setTyping(true);
    setTimeout(() => {
      setTyping(false);
      setLocal((l) => [...l, { key: newId(), sender: "BOT", at: Date.now(), ...reply }]);
    }, delay);
  };

  const ask = (q: { question: string; answer: string }) => {
    setLocal((l) => [...l, { key: newId(), sender: "LECTEUR", text: q.question, at: Date.now() }]);
    botSay({ text: q.answer, actions: "followup" });
  };

  const talkToTeam = () => {
    setLocal((l) => [...l, { key: newId(), sender: "LECTEUR", text: "Je veux parler à l’équipe", at: Date.now() }]);
    if (!config.chatEnabled) {
      botSay({ text: wa ? "Le chat avec l’équipe est fermé pour le moment. Écrivez-nous sur WhatsApp : nous vous répondrons là-bas." : "Le chat avec l’équipe est fermé pour le moment. Revenez un peu plus tard.", actions: "none" });
    } else if (!user) {
      botSay({ text: "Pour écrire à l’équipe ici, connectez-vous à votre compte Talen. Vous pouvez aussi nous écrire sur WhatsApp.", actions: "login" });
    } else {
      botSay({ text: "Très bien ! Écrivez votre message ci-dessous (commande, compte, série…). Un conseiller vous répondra ici même.", actions: "none" });
      setTimeout(() => inputRef.current?.focus(), 700);
    }
  };

  // ---------- Envoi au support ----------
  const send = async (item: Item) => {
    setPending((p) => p.map((i) => (i.key === item.key ? { ...i, state: "sending" } : i)));
    try {
      await apiFetch("/support/messages", { method: "POST", body: { clientMessageId: item.clientMessageId, text: item.text } });
      setPending((p) => p.map((i) => (i.key === item.key ? { ...i, state: "sent" } : i)));
      if (hiddenTicket) {
        setHiddenTicket(null);
        try {
          sessionStorage.removeItem(HIDDEN_KEY);
        } catch {}
      }
      await load();
    } catch (e) {
      setPending((p) => p.map((i) => (i.key === item.key ? { ...i, state: "failed" } : i)));
      if (e instanceof ApiError && e.status !== 0) setError(errorMessage(e));
      if (e instanceof ApiError && e.status === 401) openAuth("signin");
    }
  };

  const submit = () => {
    const value = text.trim();
    if (!value || !user) return;
    setError("");
    const item: Item = { key: newId(), sender: "LECTEUR", text: value.slice(0, TEXT_MAX), at: Date.now(), state: "sending", clientMessageId: newId() };
    setPending((p) => [...p, item]);
    setText("");
    requestAnimationFrame(() => scrollDown());
    send(item);
  };

  const newConversation = () => {
    if (!ticket) return;
    setHiddenTicket(ticket.id);
    try {
      sessionStorage.setItem(HIDDEN_KEY, ticket.id);
    } catch {}
    setLocal([]);
    openedAt.current = Date.now();
  };

  // ---------- En-tête ----------
  const agent = isActive && visibleTicket?.agentName ? visibleTicket.agentName : null;
  const subtitle = agent
    ? "Équipe Talen · en ligne"
    : isActive
      ? "Un conseiller va vous répondre"
      : "Assistant · répond tout de suite";

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[120] sm:inset-auto sm:bottom-6 sm:right-6 flex sm:block" role="dialog" aria-modal="true" aria-label="Chat avec le support Talen">
      <div className="hidden sm:block fixed inset-0 -z-10" onClick={onClose} aria-hidden />
      <div className="relative flex flex-col w-full h-[100dvh] sm:w-[400px] sm:h-[min(680px,calc(100dvh-48px))] bg-[#f4f6f5] sm:rounded-3xl sm:shadow-[0_24px_70px_-12px_rgba(0,0,0,0.35)] sm:border sm:border-black/5 overflow-hidden font-webtoon animate-fade-in-up">
        {/* En-tête */}
        <header className="flex items-center gap-3 px-3 sm:px-4 h-16 bg-white border-b border-black/5 shrink-0">
          <button onClick={onClose} className="sm:hidden p-2 -ml-1 rounded-full hover:bg-slate-100" aria-label="Fermer le chat">
            <ChevronDown className="w-6 h-6 text-slate-700" />
          </button>
          <div className="relative">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-white ${agent ? "bg-slate-900" : "bg-black"}`}>
              {agent ? agent.charAt(0).toUpperCase() : <span className="font-logo text-[13px] tracking-tight">T<span className="text-webtoon-green">.</span></span>}
            </div>
            <span className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${agent || !isActive ? "bg-webtoon-green" : "bg-amber-400"}`} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-extrabold text-[15px] text-slate-900 truncate">{agent || config.botName}</p>
            <p className="text-xs text-slate-500 truncate">{subtitle}</p>
          </div>
          {wa && (
            <a href={whatsappLink(config, ticket ? "(Je vous écris depuis le chat du site.)" : undefined)} target="_blank" rel="noopener noreferrer" className="p-2 rounded-full text-[#25D366] hover:bg-[#25D366]/10" aria-label="Continuer sur WhatsApp" title="Continuer sur WhatsApp">
              <WhatsAppIcon className="w-6 h-6" />
            </a>
          )}
          <button onClick={onClose} className="hidden sm:flex p-2 rounded-full hover:bg-slate-100" aria-label="Fermer le chat">
            <X className="w-5 h-5 text-slate-600" />
          </button>
        </header>

        {/* Messages */}
        <div ref={listRef} onScroll={() => {
            stick.current = nearBottom();
            if (stick.current) setShowDown(false);
          }} className="relative flex-1 overflow-y-auto overscroll-contain px-3 sm:px-4 py-4">
          {/* Présentation */}
          <div className="mx-auto max-w-[300px] text-center mb-5">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-black flex items-center justify-center mb-2">
              <span className="font-logo text-white font-black text-lg">TALEN<span className="text-webtoon-green">.</span></span>
            </div>
            <p className="font-extrabold text-slate-900">Support Talen</p>
            <div className="mt-2 flex flex-col gap-1 text-[12px] text-slate-500">
              <span className="inline-flex items-center justify-center gap-1.5"><MessageCircle className="w-3.5 h-3.5 text-webtoon-green-dark" /> Réponses immédiates aux questions fréquentes</span>
              <span className="inline-flex items-center justify-center gap-1.5"><Headphones className="w-3.5 h-3.5 text-webtoon-green-dark" /> Un membre de l’équipe prend le relais si besoin</span>
            </div>
          </div>

          {items.map((item, i) => {
            const prev = items[i - 1];
            const newDay = !prev || new Date(prev.at).toDateString() !== new Date(item.at).toDateString();
            const sameSide = (a?: Item, b?: Item) => !!a && !!b && (a.sender === "LECTEUR") === (b.sender === "LECTEUR") && a.sender !== "SYSTEME" && b.sender !== "SYSTEME";
            const first = newDay || !sameSide(prev, item);
            const next = items[i + 1];
            const last = !next || !sameSide(item, next) || new Date(next.at).toDateString() !== new Date(item.at).toDateString();
            return (
              <div key={item.key}>
                {newDay && i > 0 && (
                  <div className="flex justify-center my-3">
                    <span className="text-[11px] font-semibold text-slate-500 bg-white/80 border border-black/5 rounded-full px-3 py-1 first-letter:uppercase">{dayLabel(item.at)}</span>
                  </div>
                )}
                <Bubble item={item} first={first} last={last} botName={config.botName} />
                {/* Boutons de l'assistant */}
                {item.sender === "BOT" && item.actions === "questions" && config.questions.length > 0 && (
                  <div className="pl-10 pt-1 pb-3 flex flex-wrap gap-2">
                    {config.questions.map((q) => (
                      <Chip key={q.id} onClick={() => ask(q)}>{q.question}</Chip>
                    ))}
                    <Chip strong onClick={talkToTeam}><Headphones className="w-3.5 h-3.5" /> Parler à l’équipe</Chip>
                  </div>
                )}
                {item.sender === "BOT" && item.actions === "questions" && config.questions.length === 0 && (
                  <div className="pl-10 pt-1 pb-3"><Chip strong onClick={talkToTeam}><Headphones className="w-3.5 h-3.5" /> Parler à l’équipe</Chip></div>
                )}
                {item.sender === "BOT" && item.actions === "followup" && i === items.length - 1 && (
                  <div className="pl-10 pt-1 pb-3 flex flex-wrap gap-2">
                    <Chip onClick={() => botSay({ text: "Avec plaisir ! Autre chose ?", actions: "questions" }, 400)}><Check className="w-3.5 h-3.5" /> Oui, merci</Chip>
                    <Chip strong onClick={talkToTeam}><Headphones className="w-3.5 h-3.5" /> Parler à l’équipe</Chip>
                  </div>
                )}
                {item.sender === "BOT" && item.actions === "login" && !user && (
                  <div className="pl-10 pt-1 pb-3 flex flex-wrap gap-2">
                    <Chip strong onClick={() => openAuth("signin")}><Lock className="w-3.5 h-3.5" /> Me connecter</Chip>
                    {wa && (
                      <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] text-white px-3.5 py-2 text-[13px] font-bold hover:brightness-95">
                        <WhatsAppIcon className="w-4 h-4" /> WhatsApp
                      </a>
                    )}
                  </div>
                )}
                {item.state === "failed" && (
                  <div className="flex justify-end -mt-1 mb-2">
                    <button onClick={() => send(item)} className="inline-flex items-center gap-1 text-[12px] font-semibold text-orange-600 hover:underline">
                      <RotateCcw className="w-3 h-3" /> Non envoyé · toucher pour réessayer
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {typing && (
            <div className="flex items-end gap-2 mt-1">
              <BotAvatar />
              <div className="bg-white rounded-2xl rounded-bl-md px-4 py-3 shadow-sm flex gap-1">
                {[0, 1, 2].map((d) => (
                  <span key={d} className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: `${d * 120}ms` }} />
                ))}
              </div>
            </div>
          )}

          {isActive && !agent && (
            <p className="text-center text-[12px] text-slate-500 mt-4 inline-flex w-full justify-center items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" /> Message transmis : un conseiller va vous répondre ici.
            </p>
          )}
        </div>

        {showDown && (
          <button onClick={() => { scrollDown(); setShowDown(false); }} className="absolute left-1/2 -translate-x-1/2 bottom-24 bg-white shadow-lg border border-black/5 rounded-full p-2" aria-label="Aller aux derniers messages">
            <ChevronDown className="w-5 h-5 text-slate-700" />
          </button>
        )}

        {/* Bas du chat */}
        <footer className="bg-white border-t border-black/5 px-3 pt-2 pb-[max(10px,env(safe-area-inset-bottom))] shrink-0">
          {error && (
            <p className="flex items-start gap-1.5 text-[12px] text-orange-700 mb-2"><AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />{error}</p>
          )}
          {isResolved ? (
            <div className="flex flex-col items-center gap-2 py-1.5">
              <p className="text-[13px] text-slate-600">Cette conversation est clôturée.</p>
              <button onClick={newConversation} className="rounded-full bg-black text-white px-5 py-2.5 text-sm font-bold hover:bg-slate-800">Nouvelle conversation</button>
            </div>
          ) : !config.chatEnabled ? (
            <div className="flex items-center justify-between gap-3 py-1.5">
              <p className="text-[13px] text-slate-600">Le chat avec l’équipe est fermé pour le moment.</p>
              {wa && <WaButton href={wa} />}
            </div>
          ) : ready && !user ? (
            <div className="flex items-center justify-between gap-2 py-1.5">
              <p className="text-[13px] text-slate-600 leading-snug">Connectez-vous pour écrire à l’équipe.</p>
              <div className="flex gap-2 shrink-0">
                <button onClick={() => openAuth("signin")} className="rounded-full bg-black text-white px-4 py-2.5 text-sm font-bold hover:bg-slate-800">Se connecter</button>
                {wa && <WaButton href={wa} compact />}
              </div>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
              className="flex items-end gap-2"
            >
              <textarea
                ref={inputRef}
                value={text}
                onChange={(e) => setText(e.target.value.slice(0, TEXT_MAX))}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && window.innerWidth >= 640) {
                    e.preventDefault();
                    submit();
                  }
                }}
                rows={1}
                placeholder={isActive ? "Votre message…" : "Écrivez à l’équipe Talen…"}
                aria-label="Votre message"
                className="flex-1 resize-none max-h-32 min-h-[44px] rounded-3xl bg-slate-100 px-4 py-[11px] text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-webtoon-green/40"
                style={{ height: Math.min(128, 44 + (text.split("\n").length - 1) * 22) }}
              />
              <button type="submit" disabled={!text.trim()} className="w-11 h-11 shrink-0 rounded-full bg-webtoon-green text-black flex items-center justify-center disabled:bg-slate-200 disabled:text-slate-400 transition-colors" aria-label="Envoyer">
                <ArrowUp className="w-5 h-5" strokeWidth={2.5} />
              </button>
            </form>
          )}
        </footer>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Petits éléments

function BotAvatar() {
  return (
    <div className="w-8 h-8 shrink-0 rounded-full bg-black flex items-center justify-center">
      <span className="font-logo text-white text-[11px] font-black">T<span className="text-webtoon-green">.</span></span>
    </div>
  );
}

function Chip({ children, onClick, strong }: { children: React.ReactNode; onClick: () => void; strong?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-semibold text-left transition-colors ${
        strong ? "bg-black text-white hover:bg-slate-800" : "bg-white text-slate-800 border border-webtoon-green/40 hover:bg-webtoon-green/10"
      }`}
    >
      {children}
    </button>
  );
}

function WaButton({ href, compact }: { href: string; compact?: boolean }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-1.5 rounded-full bg-[#25D366] text-white font-bold hover:brightness-95 ${compact ? "p-2.5" : "px-4 py-2.5 text-sm"}`} aria-label="Écrire sur WhatsApp">
      <WhatsAppIcon className="w-5 h-5" />
      {!compact && "WhatsApp"}
    </a>
  );
}

function Bubble({ item, first, last, botName }: { item: Item; first: boolean; last: boolean; botName: string }) {
  if (item.sender === "SYSTEME") {
    return (
      <div className="flex justify-center my-3 px-6">
        <p className="inline-flex items-start gap-1.5 text-center text-[12px] text-slate-600 bg-white/70 border border-black/5 rounded-xl px-3 py-1.5">
          <Info className="w-3.5 h-3.5 mt-px shrink-0 text-webtoon-green-dark" />
          {item.text}
        </p>
      </div>
    );
  }
  const mine = item.sender === "LECTEUR";
  const name = item.sender === "EQUIPE" ? item.agentName || "Équipe Talen" : item.sender === "BOT" ? botName : "";
  return (
    <div className={`flex items-end gap-2 ${mine ? "justify-end" : ""} ${last ? "mb-2.5" : "mb-0.5"}`}>
      {!mine && (last ? item.sender === "BOT" ? <BotAvatar /> : (
        <div className="w-8 h-8 shrink-0 rounded-full bg-slate-900 text-white flex items-center justify-center text-sm font-bold">{name.charAt(0).toUpperCase()}</div>
      ) : <div className="w-8 shrink-0" />)}
      <div className={`max-w-[78%] ${mine ? "items-end" : "items-start"} flex flex-col`}>
        {!mine && first && <span className="text-[11px] font-bold text-slate-500 mb-0.5 ml-1">{name}{item.sender === "EQUIPE" && <span className="font-medium"> · Talen</span>}</span>}
        <div
          className={`px-3.5 py-2 text-[15px] leading-snug whitespace-pre-wrap break-words shadow-sm ${
            mine
              ? `bg-webtoon-green text-black rounded-2xl ${last ? "rounded-br-md" : ""} ${item.state === "failed" ? "opacity-60" : ""}`
              : `bg-white text-slate-900 rounded-2xl ${last ? "rounded-bl-md" : ""}`
          }`}
        >
          {item.text}
          <span className={`float-right ml-2 mt-1.5 text-[10px] leading-none inline-flex items-center gap-0.5 ${mine ? "text-black/55" : "text-slate-400"}`}>
            {time(item.at)}
            {mine && item.state === "sending" && <Clock className="w-3 h-3" />}
            {mine && item.state === "failed" && <AlertCircle className="w-3 h-3 text-orange-700" />}
            {mine && item.state === "sent" && <CheckCheck className="w-3 h-3" />}
          </span>
        </div>
      </div>
    </div>
  );
}
