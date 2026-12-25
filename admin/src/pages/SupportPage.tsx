import { ArrowDown, ArrowLeft, ArrowUp, CheckCircle2, Eye, EyeOff, Headphones, Info, Loader2, Mail, Package, Phone, Plus, Send, Settings, Trash2, UserCheck } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';

import { useCounts } from '../components/Layout';
import { Badge, EmptyState, ErrorState, Loading, PageHead, SearchInput, Tabs } from '../components/ui';
import { useAuth } from '../context/auth';
import { api, errorMessage } from '../services/api';

/* =================================================================
   SUPPORT
   - Conversations : les lecteurs écrivent depuis le chat de la page Aide.
     L'agent prend la conversation en charge (nom affiché au lecteur), répond, puis clôture.
   - Réglages : assistant (nom, message d'accueil), questions fréquentes (boutons du chat
     + FAQ de la page Aide), numéro WhatsApp et email de contact.
   Rafraîchissement automatique toutes les 5 s (pas besoin de recharger la page).
   ================================================================= */

type Filter = 'A_TRAITER' | 'EN_COURS' | 'MIENNES' | 'RESOLUES' | 'TOUTES';
type Status = 'OUVERT' | 'EN_COURS' | 'RESOLU';
type Sender = 'LECTEUR' | 'EQUIPE' | 'SYSTEME';

interface TicketUser { id: string; name: string; email: string; phone: string | null; ordersCount?: number }
interface TicketRow {
  id: string;
  status: Status;
  agentName: string | null;
  assignedAdminId: string | null;
  unreadForAgent: number;
  lastMessageAt: string;
  createdAt: string;
  resolvedAt: string | null;
  user: TicketUser;
  lastMessage: { sender: Sender; preview: string } | null;
}
interface Message { id: string; sender: Sender; agentName: string | null; text: string; createdAt: string }
interface TicketDetail extends Omit<TicketRow, 'lastMessage'> { messages: Message[] }
interface Question { id?: string; question: string; answer: string; isActive: boolean }
interface Config {
  botName: string;
  welcomeMessage: string;
  whatsappNumber: string;
  whatsappMessage: string;
  contactEmail: string;
  chatEnabled: boolean;
  questions: Question[];
}

const STATUS: Record<Status, { label: string; tone: 'amber' | 'blue' | 'green' }> = {
  OUVERT: { label: 'À traiter', tone: 'amber' },
  EN_COURS: { label: 'En cours', tone: 'blue' },
  RESOLU: { label: 'Clôturée', tone: 'green' },
};

const newId = () => (crypto.randomUUID?.() ?? `${Date.now()}${Math.random()}`).replace(/[^A-Za-z0-9]/g, '').slice(0, 32);
function ago(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'à l’instant';
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}
const clock = (iso: string) => new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export function SupportPage() {
  const [view, setView] = useState<'conversations' | 'reglages'>('conversations');
  return (
    <div>
      <PageHead
        docRef="Communauté"
        title="Support"
        subtitle="Les messages envoyés depuis le chat de la page Aide du site, et les réglages de l’assistant, des questions fréquentes et de WhatsApp."
        actions={
          <Tabs value={view} onChange={setView} options={[{ value: 'conversations', label: 'Conversations' }, { value: 'reglages', label: 'Réglages' }]} />
        }
      />
      {view === 'conversations' ? <Inbox /> : <SettingsForm />}
    </div>
  );
}

// ---------------------------------------------------------------- Conversations

function Inbox() {
  const [filter, setFilter] = useState<Filter>('A_TRAITER');
  const [q, setQ] = useState('');
  const [list, setList] = useState<{ items: TicketRow[]; counts: { aTraiter: number; enCours: number; miennes: number } } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setList(await api.get('/support/tickets', { filter, q }));
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [filter, q]);

  useEffect(() => {
    void load();
    const t = setInterval(() => document.visibilityState === 'visible' && void load(), 5000);
    return () => clearInterval(t);
  }, [load]);

  return (
    <div className={`support-layout ${selected ? 'has-selection' : ''}`}>
      <div className="support-list card card-flush">
        <div className="support-list-head">
          <Tabs
            value={filter}
            onChange={(f) => setFilter(f)}
            options={[
              { value: 'A_TRAITER', label: 'À traiter', count: list?.counts.aTraiter },
              { value: 'MIENNES', label: 'Les miennes', count: list?.counts.miennes },
              { value: 'EN_COURS', label: 'En cours', count: list?.counts.enCours },
              { value: 'RESOLUES', label: 'Clôturées' },
              { value: 'TOUTES', label: 'Toutes' },
            ]}
          />
          <SearchInput value={q} onChange={setQ} placeholder="Nom, email ou téléphone" />
        </div>
        {!list && !error ? <Loading /> : error && !list ? <ErrorState message={error} onRetry={() => void load()} /> : list!.items.length === 0 ? (
          <EmptyState text={filter === 'A_TRAITER' ? 'Aucune conversation à traiter. 🎉' : 'Aucune conversation.'} />
        ) : (
          <ul className="ticket-list">
            {list!.items.map((t) => (
              <li key={t.id}>
                <button className={`ticket-item ${selected === t.id ? 'is-active' : ''}`} onClick={() => setSelected(t.id)}>
                  <div className="ticket-avatar">{t.user.name.charAt(0).toUpperCase()}</div>
                  <div className="ticket-main">
                    <div className="row-between" style={{ gap: 8 }}>
                      <strong className="ticket-name">{t.user.name}</strong>
                      <span className="small muted nowrap">{ago(t.lastMessageAt)}</span>
                    </div>
                    <div className="ticket-preview">
                      {t.lastMessage ? (t.lastMessage.sender === 'EQUIPE' ? 'Vous : ' : '') + t.lastMessage.preview : '—'}
                    </div>
                    <div className="row" style={{ gap: 6, marginTop: 4 }}>
                      <Badge tone={STATUS[t.status].tone}>{STATUS[t.status].label}</Badge>
                      {t.agentName && <span className="small muted">· {t.agentName}</span>}
                      {t.unreadForAgent > 0 && <span className="nav-count" style={{ marginLeft: 'auto' }}>{t.unreadForAgent}</span>}
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="support-thread card card-flush">
        {selected ? <Thread id={selected} onBack={() => setSelected(null)} onChanged={() => void load()} /> : (
          <div className="state" style={{ height: '100%' }}><Headphones size={20} /> Choisissez une conversation à gauche.</div>
        )}
      </div>
    </div>
  );
}

function Thread({ id, onBack, onChanged }: { id: string; onBack: () => void; onChanged: () => void }) {
  const { admin } = useAuth();
  const { refresh: refreshCounts } = useCounts();
  const [t, setT] = useState<TicketDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [agentName, setAgentName] = useState(() => localStorage.getItem('talen_agent_name') ?? admin?.firstName ?? '');
  const [actionError, setActionError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const lastCount = useRef(0);

  const load = useCallback(async () => {
    try {
      const d = await api.get<TicketDetail>(`/support/tickets/${id}`);
      setT(d);
      setError(null);
      if (d.unreadForAgent > 0) {
        await api.post(`/support/tickets/${id}/read`).catch(() => undefined);
        refreshCounts();
      }
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [id, refreshCounts]);

  useEffect(() => {
    setT(null);
    lastCount.current = 0;
    void load();
    const timer = setInterval(() => document.visibilityState === 'visible' && void load(), 5000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (t && t.messages.length !== lastCount.current) {
      lastCount.current = t.messages.length;
      endRef.current?.scrollIntoView({ block: 'end' });
    }
  }, [t]);

  const act = async (fn: () => Promise<unknown>) => {
    setActionError('');
    try {
      await fn();
      await load();
      onChanged();
      refreshCounts();
    } catch (e) {
      setActionError(errorMessage(e));
    }
  };

  const assign = (e: FormEvent) => {
    e.preventDefault();
    localStorage.setItem('talen_agent_name', agentName.trim());
    void act(() => api.post(`/support/tickets/${id}/assign`, { agentName: agentName.trim() }));
  };

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    const body = { clientMessageId: newId(), text: text.trim() };
    await act(async () => {
      await api.post(`/support/tickets/${id}/messages`, body);
      setText('');
    });
    setSending(false);
  };

  if (error && !t) return <ErrorState message={error} onRetry={() => void load()} />;
  if (!t) return <Loading />;

  const mine = t.assignedAdminId === admin?.id;
  return (
    <div className="thread">
      <div className="thread-head">
        <button className="icon-btn thread-back" onClick={onBack} aria-label="Retour à la liste"><ArrowLeft size={16} /></button>
        <div className="ticket-avatar">{t.user.name.charAt(0).toUpperCase()}</div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div className="row" style={{ gap: 8 }}>
            <strong>{t.user.name}</strong>
            <Badge tone={STATUS[t.status].tone}>{STATUS[t.status].label}</Badge>
          </div>
          <div className="small muted row" style={{ gap: 12, marginTop: 2 }}>
            <span className="row" style={{ gap: 4 }}><Mail size={12} /> {t.user.email}</span>
            {t.user.phone && <span className="row" style={{ gap: 4 }}><Phone size={12} /> {t.user.phone}</span>}
            <span className="row" style={{ gap: 4 }}><Package size={12} /> {t.user.ordersCount ?? 0} commande{(t.user.ordersCount ?? 0) > 1 ? 's' : ''}</span>
          </div>
        </div>
        {t.status !== 'RESOLU' && (
          <button className="btn btn-secondary btn-sm" onClick={() => void act(() => api.post(`/support/tickets/${id}/resolve`))}>
            <CheckCircle2 size={14} /> Clôturer
          </button>
        )}
      </div>

      <div className="thread-body">
        {t.messages.map((m) =>
          m.sender === 'SYSTEME' ? (
            <div key={m.id} className="msg-system"><Info size={12} style={{ verticalAlign: '-2px', marginRight: 5 }} />{m.text} <span className="muted nowrap">· {clock(m.createdAt)}</span></div>
          ) : (
            <div key={m.id} className={`msg ${m.sender === 'EQUIPE' ? 'msg-agent' : 'msg-user'}`}>
              <div className="msg-meta">{m.sender === 'EQUIPE' ? m.agentName ?? 'Équipe' : t.user.name} · {clock(m.createdAt)}</div>
              <div className="msg-bubble">{m.text}</div>
            </div>
          ),
        )}
        <div ref={endRef} />
      </div>

      <div className="thread-foot">
        {actionError && <div className="alert">{actionError}</div>}
        {t.status === 'RESOLU' ? (
          <p className="small muted" style={{ textAlign: 'center', margin: 0 }}>Conversation clôturée {t.resolvedAt ? `le ${clock(t.resolvedAt)}` : ''}. Si le lecteur réécrit, une nouvelle conversation s’ouvre.</p>
        ) : t.status === 'OUVERT' ? (
          <form onSubmit={assign} className="row" style={{ alignItems: 'flex-end' }}>
            <label className="field" style={{ flex: 1, margin: 0 }}>
              <span>Nom affiché au lecteur</span>
              <input value={agentName} onChange={(e) => setAgentName(e.target.value)} maxLength={30} placeholder="Ex. Mariam" required />
            </label>
            <button className="btn btn-primary" type="submit"><UserCheck size={16} /> Prendre en charge</button>
          </form>
        ) : (
          <form onSubmit={(e) => void send(e)} className="composer">
            {!mine && <p className="small muted" style={{ margin: '0 0 6px' }}>Pris en charge par {t.agentName}. Vos réponses apparaîtront sous ce nom.</p>}
            <div className="row" style={{ alignItems: 'flex-end', flexWrap: 'nowrap' }}>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value.slice(0, 2000))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void send();
                  }
                }}
                rows={2}
                placeholder={`Répondre en tant que ${t.agentName}… (Entrée pour envoyer, Maj+Entrée pour aller à la ligne)`}
              />
              <button className="btn btn-primary" type="submit" disabled={!text.trim() || sending} aria-label="Envoyer">
                {sending ? <Loader2 size={16} className="spin" /> : <Send size={16} />}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Réglages

function SettingsForm() {
  const [f, setF] = useState<Config | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');

  const load = useCallback(() => {
    api.get<Config>('/support/config').then(setF).catch((e) => setError(errorMessage(e)));
  }, []);
  useEffect(load, [load]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!f) return <Loading />;

  const setQ = (i: number, patch: Partial<Question>) => setF({ ...f, questions: f.questions.map((q, j) => (j === i ? { ...q, ...patch } : q)) });
  const moveQ = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= f.questions.length) return;
    const next = [...f.questions];
    [next[i], next[j]] = [next[j], next[i]];
    setF({ ...f, questions: next });
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setSaveError('');
    try {
      await api.put('/support/config', { ...f, questions: f.questions.map(({ question, answer, isActive }) => ({ question, answer, isActive })) });
      setSaved(true);
      load();
    } catch (err) {
      setSaveError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const digits = f.whatsappNumber.replace(/[\s+()-]/g, '');
  return (
    <form onSubmit={(e) => void save(e)} className="stack" style={{ marginTop: 18, maxWidth: 900 }}>
      <div className="card">
        <div className="card-head"><span className="card-title"><Phone size={16} /> WhatsApp et contact</span></div>
        <div className="form-grid">
          <label className="field">
            <span>Numéro WhatsApp</span>
            <input value={f.whatsappNumber} onChange={(e) => setF({ ...f, whatsappNumber: e.target.value })} placeholder="Ex. +226 70 00 00 00" inputMode="tel" />
            <small className="field-hint">Avec l’indicatif du pays (226 pour le Burkina). Vide = pas de bouton WhatsApp sur le site.</small>
          </label>
          <label className="field">
            <span>Email de contact (facultatif)</span>
            <input type="email" value={f.contactEmail} onChange={(e) => setF({ ...f, contactEmail: e.target.value })} placeholder="Ex. support@talen.bf" />
          </label>
          <label className="field full" style={{ gridColumn: '1 / -1' }}>
            <span>Message déjà écrit quand le lecteur ouvre WhatsApp</span>
            <input value={f.whatsappMessage} onChange={(e) => setF({ ...f, whatsappMessage: e.target.value })} maxLength={300} />
          </label>
        </div>
        {/^\d{8,15}$/.test(digits) && (
          <a className="btn btn-whatsapp btn-sm" href={`https://wa.me/${digits}?text=${encodeURIComponent(f.whatsappMessage)}`} target="_blank" rel="noopener noreferrer">
            Tester le lien WhatsApp
          </a>
        )}
      </div>

      <div className="card">
        <div className="card-head"><span className="card-title"><Settings size={16} /> Assistant du chat</span></div>
        <div className="form-grid">
          <label className="field">
            <span>Nom de l’assistant</span>
            <input value={f.botName} onChange={(e) => setF({ ...f, botName: e.target.value })} maxLength={40} required />
          </label>
          <label className="check" style={{ alignSelf: 'center' }}>
            <input type="checkbox" checked={f.chatEnabled} onChange={(e) => setF({ ...f, chatEnabled: e.target.checked })} />
            Les lecteurs peuvent écrire à l’équipe dans le chat
          </label>
          <label className="field" style={{ gridColumn: '1 / -1' }}>
            <span>Message d’accueil</span>
            <textarea value={f.welcomeMessage} onChange={(e) => setF({ ...f, welcomeMessage: e.target.value })} maxLength={1000} rows={3} required />
            <small className="field-hint">Premier message affiché à l’ouverture du chat, au-dessus des questions fréquentes.</small>
          </label>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <span className="card-title">Questions fréquentes ({f.questions.length}/20)</span>
          <button type="button" className="btn btn-secondary btn-sm" disabled={f.questions.length >= 20} onClick={() => setF({ ...f, questions: [...f.questions, { question: '', answer: '', isActive: true }] })}>
            <Plus size={14} /> Ajouter
          </button>
        </div>
        <p className="small muted" style={{ marginTop: -6 }}>
          Elles apparaissent comme boutons dans le chat (l’assistant répond tout seul) et dans la FAQ de la page Aide, dans cet ordre.
        </p>
        {f.questions.length === 0 && <EmptyState text="Aucune question. Cliquez sur « Ajouter »." />}
        {f.questions.map((q, i) => (
          <div key={q.id ?? `new-${i}`} className={`faq-row ${q.isActive ? '' : 'is-hidden'}`}>
            <div className="faq-fields">
              <input value={q.question} onChange={(e) => setQ(i, { question: e.target.value })} placeholder="Question (ex. Combien coûte la livraison ?)" maxLength={120} required />
              <textarea value={q.answer} onChange={(e) => setQ(i, { answer: e.target.value })} placeholder="Réponse de l’assistant" maxLength={1500} rows={2} required />
            </div>
            <div className="faq-actions">
              <button type="button" className="icon-btn" onClick={() => moveQ(i, -1)} disabled={i === 0} aria-label="Monter"><ArrowUp size={14} /></button>
              <button type="button" className="icon-btn" onClick={() => moveQ(i, 1)} disabled={i === f.questions.length - 1} aria-label="Descendre"><ArrowDown size={14} /></button>
              <button type="button" className="icon-btn" onClick={() => setQ(i, { isActive: !q.isActive })} title={q.isActive ? 'Masquer' : 'Afficher'}>{q.isActive ? <EyeOff size={14} /> : <Eye size={14} />}</button>
              <button type="button" className="icon-btn" style={{ color: 'var(--red)' }} onClick={() => setF({ ...f, questions: f.questions.filter((_, j) => j !== i) })} aria-label="Supprimer"><Trash2 size={14} /></button>
            </div>
          </div>
        ))}
      </div>

      <div className="row" style={{ position: 'sticky', bottom: 0, background: 'var(--paper)', padding: '12px 0', borderTop: '1px solid var(--border)' }}>
        <button className="btn btn-primary" type="submit" disabled={saving}>{saving ? <Loader2 size={16} className="spin" /> : null} Enregistrer</button>
        {saved && <span className="success" style={{ padding: '6px 10px' }}>Enregistré : le site est mis à jour.</span>}
        {saveError && <span className="alert" style={{ margin: 0, padding: '6px 10px' }}>{saveError}</span>}
      </div>
    </form>
  );
}
