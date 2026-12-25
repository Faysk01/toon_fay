"use client";

import React, { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { User, Mail, Phone, LogOut, Package, ShoppingBag, CalendarDays, Pencil, KeyRound, Download, Trash2, ShieldCheck, Loader2 } from "lucide-react";
import { useAuth, type ToonOrder, type ToonUser } from "@/context/AuthContext";
import { apiFetch, errorMessage } from "@/lib/client-api";
import { clearLocalHistory } from "@/lib/library";
import { formatPrice } from "@/data/productsData";

// ==============================================================================
// PAGE "MON COMPTE" : profil, commandes, et vos droits sur vos données
// (modifier, changer le mot de passe, télécharger une copie, supprimer le compte)
// ==============================================================================
export default function ComptePage() {
  const { user, ready, openAuth, signOut, fetchOrders, setCurrentUser } = useAuth();
  const [orders, setOrders] = useState<ToonOrder[]>([]);

  // Commandes du lecteur (enregistrées dans le backend)
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    fetchOrders()
      .then((o) => !cancelled && setOrders(o))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [user, fetchOrders]);

  if (!ready) return <main className="min-h-[60vh]" />;

  if (!user) {
    return (
      <main className="min-h-[70vh] flex items-center justify-center px-6 py-20">
        <div className="max-w-sm text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-5">
            <User className="w-7 h-7 text-emerald-500" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Vous n&rsquo;êtes pas connecté</h1>
          <p className="text-sm text-slate-500 mt-2 mb-6">Créez un compte gratuit pour sauvegarder vos lectures et suivre vos commandes.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button onClick={() => openAuth("signup")} className="h-11 px-6 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-emerald-600 transition-colors">
              Créer un compte
            </button>
            <button onClick={() => openAuth("signin")} className="h-11 px-6 rounded-xl border border-slate-200 text-sm font-bold text-slate-700 hover:border-emerald-500 hover:text-emerald-600 transition-colors">
              Se connecter
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-4xl mx-auto w-full px-4 sm:px-6 py-10 md:py-14">
      {/* PROFIL */}
      <section className="bg-slate-50 border border-slate-200 rounded-3xl p-6 md:p-8 flex flex-col sm:flex-row sm:items-center gap-6">
        <div className="w-20 h-20 rounded-full bg-emerald-500 text-white flex items-center justify-center text-2xl font-bold shrink-0">
          {user.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold text-slate-900 truncate">{user.name}</h1>
          <div className="mt-2 flex flex-col gap-1 text-sm text-slate-600">
            <span className="flex items-center gap-2"><Mail className="w-4 h-4 text-slate-400" /> {user.email}</span>
            {user.phone && <span className="flex items-center gap-2"><Phone className="w-4 h-4 text-slate-400" /> {user.phone}</span>}
            <span className="flex items-center gap-2"><CalendarDays className="w-4 h-4 text-slate-400" /> Membre depuis le {new Date(user.createdAt).toLocaleDateString("fr-FR")}</span>
          </div>
        </div>
        <button onClick={() => void signOut()} className="flex items-center justify-center gap-2 h-10 px-4 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-600 hover:text-red-500 hover:border-red-200 hover:bg-red-50 transition-colors">
          <LogOut className="w-4 h-4" /> Se déconnecter
        </button>
      </section>

      {/* COMMANDES */}
      <section className="mt-10">
        <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
          <Package className="w-5 h-5 text-emerald-500" /> Mes commandes
        </h2>

        {orders.length === 0 ? (
          <div className="border border-dashed border-slate-300 rounded-2xl p-10 text-center">
            <p className="font-bold text-slate-900">Aucune commande pour le moment</p>
            <p className="text-sm text-slate-500 mt-1 mb-5">Découvrez nos éditions physiques et nos produits.</p>
            <Link href="/shop" className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-slate-900 text-white text-sm font-bold hover:bg-emerald-600 transition-colors">
              <ShoppingBag className="w-4 h-4" /> Aller à la boutique
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {orders.map((o) => (
              <div key={o.id} className="border border-slate-200 rounded-2xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <p className="font-bold text-slate-900">Commande {o.id}</p>
                    <p className="text-xs text-slate-500">{new Date(o.date).toLocaleString("fr-FR")}</p>
                  </div>
                  <span
                    className={`text-[11px] font-bold uppercase tracking-wide px-3 py-1 rounded-full ${
                      o.status === "livrée" || o.status === "payée"
                        ? "bg-emerald-50 text-emerald-700"
                        : o.status === "annulée"
                          ? "bg-red-50 text-red-600"
                          : o.status === "en préparation" || o.status === "expédiée"
                            ? "bg-blue-50 text-blue-700"
                            : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {o.status}
                  </span>
                </div>
                <ul className="text-sm text-slate-600 space-y-1">
                  {o.items.map((i) => (
                    <li key={i.id} className="flex justify-between gap-4">
                      <span className="truncate">{i.quantity} × {i.name}</span>
                      <span className="shrink-0">{formatPrice(i.price * i.quantity)}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 pt-3 border-t border-slate-100 flex justify-between text-sm">
                  <span className="text-slate-500">{o.paymentDetail}</span>
                  <span className="font-bold text-slate-900">{formatPrice(o.total)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* VOS DONNÉES */}
      <MyData user={user} onUser={setCurrentUser} />
    </main>
  );
}

// ==============================================================================
// MES INFORMATIONS ET MES DONNÉES (droits d'accès, de rectification et d'effacement)
// ==============================================================================
const input = "w-full h-11 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:border-emerald-500 focus:outline-none";
const btnDark = "inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-emerald-600 transition-colors disabled:opacity-60";
const btnLight = "inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:border-emerald-500 hover:text-emerald-600 transition-colors disabled:opacity-60";

function Feedback({ ok, error }: { ok?: string | null; error?: string | null }) {
  if (error) return <p className="text-sm font-semibold text-red-600" role="alert">{error}</p>;
  if (ok) return <p className="text-sm font-semibold text-emerald-700" role="status">{ok}</p>;
  return null;
}

function MyData({ user, onUser }: { user: ToonUser; onUser: (u: ToonUser | null) => void }) {
  // --- Profil ---
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [profileMsg, setProfileMsg] = useState<{ ok?: string; error?: string }>({});
  const [savingProfile, setSavingProfile] = useState(false);

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg({});
    try {
      const u = await apiFetch<ToonUser>("/users/me", { method: "PUT", body: { name: name.trim(), phone: phone.trim() || null } });
      onUser(u);
      setEditing(false);
      setProfileMsg({ ok: "Vos informations ont été mises à jour." });
    } catch (err) {
      setProfileMsg({ error: errorMessage(err) });
    } finally {
      setSavingProfile(false);
    }
  };

  // --- Mot de passe ---
  const [pw, setPw] = useState({ current: "", next: "" });
  const [pwMsg, setPwMsg] = useState<{ ok?: string; error?: string }>({});
  const [savingPw, setSavingPw] = useState(false);
  const changePassword = async (e: FormEvent) => {
    e.preventDefault();
    setSavingPw(true);
    setPwMsg({});
    try {
      await apiFetch("/users/me/password", { method: "POST", body: { currentPassword: pw.current, newPassword: pw.next } });
      setPw({ current: "", next: "" });
      setPwMsg({ ok: "Mot de passe changé. Vos autres appareils ont été déconnectés." });
    } catch (err) {
      setPwMsg({ error: errorMessage(err) });
    } finally {
      setSavingPw(false);
    }
  };

  // --- Copie des données ---
  const [exporting, setExporting] = useState(false);
  const [exportMsg, setExportMsg] = useState<{ ok?: string; error?: string }>({});
  const downloadData = async () => {
    setExporting(true);
    setExportMsg({});
    try {
      const data = await apiFetch<unknown>("/users/me/export");
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `talen-mes-donnees-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setExportMsg({ ok: "Fichier téléchargé." });
    } catch (err) {
      setExportMsg({ error: errorMessage(err) });
    } finally {
      setExporting(false);
    }
  };

  // --- Suppression du compte ---
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePw, setDeletePw] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const deleteAccount = async (e: FormEvent) => {
    e.preventDefault();
    setDeleting(true);
    setDeleteError(null);
    try {
      await apiFetch("/users/me", { method: "DELETE", body: { password: deletePw } });
      clearLocalHistory();
      onUser(null);
    } catch (err) {
      setDeleteError(errorMessage(err));
      setDeleting(false);
    }
  };

  return (
    <section className="mt-12">
      <h2 className="text-xl font-bold text-slate-900 mb-1 flex items-center gap-2">
        <ShieldCheck className="w-5 h-5 text-emerald-500" /> Mes informations et mes données
      </h2>
      <p className="text-sm text-slate-500 mb-5">
        Vous gardez la main sur vos données.{" "}
        <Link href="/support/privacy" className="font-semibold text-emerald-700 hover:underline">Politique de confidentialité</Link>
      </p>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Profil */}
        <div className="border border-slate-200 rounded-2xl p-5">
          <h3 className="font-bold text-slate-900 flex items-center gap-2"><Pencil className="w-4 h-4 text-slate-400" /> Mes informations</h3>
          {editing ? (
            <form onSubmit={saveProfile} className="mt-4 space-y-3">
              <label className="block text-xs font-semibold text-slate-500">Nom ou pseudo
                <input className={`${input} mt-1`} value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={80} />
              </label>
              <label className="block text-xs font-semibold text-slate-500">Téléphone (facultatif)
                <input className={`${input} mt-1`} value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={30} inputMode="tel" placeholder="+226 70 00 00 00" />
              </label>
              <p className="text-xs text-slate-400">L’email ne peut pas être changé ici : écrivez-nous depuis la page Aide.</p>
              <div className="flex gap-2">
                <button className={btnDark} disabled={savingProfile}>{savingProfile && <Loader2 className="w-4 h-4 animate-spin" />} Enregistrer</button>
                <button type="button" className={btnLight} onClick={() => { setEditing(false); setName(user.name); setPhone(user.phone ?? ""); }}>Annuler</button>
              </div>
            </form>
          ) : (
            <div className="mt-3 space-y-3">
              <p className="text-sm text-slate-600">Nom, pseudo et numéro de téléphone.</p>
              <button className={btnLight} onClick={() => setEditing(true)}><Pencil className="w-4 h-4" /> Modifier</button>
            </div>
          )}
          <div className="mt-3"><Feedback {...profileMsg} /></div>
        </div>

        {/* Mot de passe */}
        <form onSubmit={changePassword} className="border border-slate-200 rounded-2xl p-5 space-y-3">
          <h3 className="font-bold text-slate-900 flex items-center gap-2"><KeyRound className="w-4 h-4 text-slate-400" /> Mot de passe</h3>
          <input className={input} type="password" autoComplete="current-password" placeholder="Mot de passe actuel" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} required />
          <input className={input} type="password" autoComplete="new-password" placeholder="Nouveau mot de passe (6 caractères min.)" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} required minLength={6} />
          <button className={btnDark} disabled={savingPw}>{savingPw && <Loader2 className="w-4 h-4 animate-spin" />} Changer le mot de passe</button>
          <Feedback {...pwMsg} />
        </form>

        {/* Copie des données */}
        <div className="border border-slate-200 rounded-2xl p-5 space-y-3">
          <h3 className="font-bold text-slate-900 flex items-center gap-2"><Download className="w-4 h-4 text-slate-400" /> Télécharger mes données</h3>
          <p className="text-sm text-slate-600">Une copie de tout ce que Talen garde sur vous : compte, commandes, « J’aime », abonnements et historique de lecture (fichier JSON).</p>
          <button className={btnLight} onClick={() => void downloadData()} disabled={exporting}>
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} Télécharger
          </button>
          <Feedback {...exportMsg} />
        </div>

        {/* Suppression */}
        <div className="border border-red-200 bg-red-50/40 rounded-2xl p-5 space-y-3">
          <h3 className="font-bold text-red-700 flex items-center gap-2"><Trash2 className="w-4 h-4" /> Supprimer mon compte</h3>
          <p className="text-sm text-slate-600">
            Définitif : votre compte, vos « J’aime », abonnements et historique sont effacés. Les commandes terminées sont anonymisées ; une commande en cours garde seulement ce qu’il faut pour vous livrer.
          </p>
          {!deleteOpen ? (
            <button className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-red-300 bg-white text-sm font-bold text-red-600 hover:bg-red-600 hover:text-white transition-colors" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="w-4 h-4" /> Supprimer mon compte
            </button>
          ) : (
            <form onSubmit={deleteAccount} className="space-y-3">
              <input className={input} type="password" autoComplete="current-password" placeholder="Votre mot de passe" value={deletePw} onChange={(e) => setDeletePw(e.target.value)} required />
              <label className="block text-xs font-semibold text-slate-500">
                Pour confirmer, écrivez <strong>SUPPRIMER</strong>
                <input className={`${input} mt-1`} value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />
              </label>
              <div className="flex gap-2">
                <button className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-red-600 text-white text-sm font-bold hover:bg-red-700 disabled:opacity-50" disabled={deleting || confirmText.trim().toUpperCase() !== "SUPPRIMER"}>
                  {deleting && <Loader2 className="w-4 h-4 animate-spin" />} Supprimer définitivement
                </button>
                <button type="button" className={btnLight} onClick={() => { setDeleteOpen(false); setDeletePw(""); setConfirmText(""); setDeleteError(null); }}>Annuler</button>
              </div>
              <Feedback error={deleteError} />
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
