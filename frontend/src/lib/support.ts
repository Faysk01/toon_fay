// ==============================================================================
// SUPPORT : réglages venant de l'admin (assistant, questions fréquentes, WhatsApp, email)
// Utilisable côté serveur (page Aide) et côté navigateur (types + liens).
// ==============================================================================

export interface SupportQuestion {
  id: string;
  question: string;
  answer: string;
}

export interface SupportConfig {
  botName: string;
  welcomeMessage: string;
  /** Chiffres seulement, indicatif compris (ex. 22670000000). Vide = pas de bouton WhatsApp */
  whatsappNumber: string;
  whatsappMessage: string;
  contactEmail: string;
  /** Chat avec l'équipe ouvert */
  chatEnabled: boolean;
  questions: SupportQuestion[];
}

export type SupportSender = "LECTEUR" | "EQUIPE" | "SYSTEME";

export interface SupportMessage {
  id: string;
  sender: SupportSender;
  agentName: string | null;
  text: string;
  clientMessageId: string | null;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  status: "OUVERT" | "EN_COURS" | "RESOLU";
  agentName: string | null;
  unread: number;
  createdAt: string;
  resolvedAt: string | null;
}

/** Utilisé quand le site tourne sans backend (aperçu local) */
export const FALLBACK_SUPPORT: SupportConfig = {
  botName: "Assistant Talen",
  welcomeMessage: "Bonjour ! Je suis l'assistant Talen. Choisissez une question ci-dessous, ou écrivez-nous : un membre de l'équipe vous répondra.",
  whatsappNumber: "",
  whatsappMessage: "Bonjour Talen, j'ai besoin d'aide.",
  contactEmail: "",
  chatEnabled: true,
  questions: [
    { id: "q1", question: "Comment lire un épisode réservé aux membres ?", answer: "Les épisodes marqués « Membres » sont gratuits : il suffit de créer un compte Talen (ou de vous connecter). Ils s'ouvrent alors automatiquement." },
    { id: "q2", question: "La lecture est-elle payante ?", answer: "Non : la lecture sur Talen est gratuite. Seuls les produits de Talen Shop sont payants." },
    { id: "q3", question: "Comment suivre ma commande ?", answer: "Ouvrez Mon compte : chaque commande y apparaît avec sa référence et son état." },
  ],
};

/** Lien WhatsApp (wa.me) avec un message déjà écrit */
export function whatsappLink(config: Pick<SupportConfig, "whatsappNumber" | "whatsappMessage">, extra?: string) {
  if (!config.whatsappNumber) return "";
  const text = [config.whatsappMessage, extra].filter(Boolean).join("\n");
  return `https://wa.me/${config.whatsappNumber}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/** Numéro lisible : 22670000000 → +226 70 00 00 00 (format Burkina, sinon groupes de 2) */
export function formatPhone(digits: string) {
  if (!digits) return "";
  const m = digits.match(/^(226|225|223|227|228|229|221|33|39)(\d+)$/);
  const [cc, rest] = m ? [m[1], m[2]] : ["", digits];
  return `+${cc ? `${cc} ` : ""}${rest.replace(/(\d{2})(?=\d)/g, "$1 ")}`.trim();
}

/** Réglages du support pour la page Aide (serveur), mis à jour dès qu'on enregistre dans l'admin */
export async function getSupportConfig(): Promise<SupportConfig> {
  const api = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");
  if (!api) return FALLBACK_SUPPORT;
  try {
    const res = await fetch(`${api}/api/public/support`, {
      next: { revalidate: 300, tags: ["support"] },
      signal: AbortSignal.timeout(process.env.NEXT_PHASE === "phase-production-build" ? 8000 : 70000),
    });
    if (!res.ok) throw new Error(`API ${res.status}`);
    return ((await res.json()) as { data: SupportConfig }).data;
  } catch {
    return FALLBACK_SUPPORT;
  }
}
