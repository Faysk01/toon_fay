"use client";

import React, { useEffect, useState } from "react";
import { X, User, Mail, Phone, Lock, Eye, EyeOff, CheckCircle2, BookOpen } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

// ==============================================================================
// MODAL CRÉER UN COMPTE / SE CONNECTER
// Le site reste lisible sans compte. Le compte servira plus tard pour les
// toons payants, la bibliothèque et l'historique des commandes.
// ==============================================================================
export default function AuthModal() {
  const { isAuthOpen, authMode, closeAuth, openAuth, signUp, signIn } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const isSignup = authMode === "signup";

  // Réinitialise le formulaire à chaque ouverture / changement d'onglet
  const formKey = `${isAuthOpen}-${authMode}`;
  const [prevFormKey, setPrevFormKey] = useState(formKey);
  if (formKey !== prevFormKey) {
    setPrevFormKey(formKey);
    setError(null);
    setSuccess(null);
    setPassword("");
  }

  // Bloque le scroll + touche Échap
  useEffect(() => {
    if (!isAuthOpen) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeAuth();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", onKey);
    };
  }, [isAuthOpen, closeAuth]);

  if (!isAuthOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);

    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Entrez une adresse email valide.");
    if (password.length < 6) return setError("Le mot de passe doit contenir au moins 6 caractères.");

    if (isSignup && name.trim().length < 2) return setError("Entrez votre nom complet.");
    setBusy(true);
    const res = isSignup ? await signUp({ name, email, phone, password }) : await signIn(email, password);
    setBusy(false);
    if (!res.ok) return setError(res.error ?? "Erreur");
    setSuccess(isSignup ? `Bienvenue sur Talen, ${name.trim().split(" ")[0]} !` : "Connexion réussie !");
    setTimeout(() => closeAuth(), 1200);
  };

  const inputWrap =
    "flex items-center gap-3 px-4 h-12 rounded-xl border border-slate-200 bg-slate-50 focus-within:border-emerald-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-emerald-500/10 transition-all";
  const inputCls = "flex-1 bg-transparent outline-none text-[16px] sm:text-sm text-slate-900 placeholder-slate-400";

  return (
    <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={closeAuth} />

      <div
        role="dialog"
        aria-modal="true"
        className="relative w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92vh] overflow-y-auto animate-fade-in-up"
      >
        {/* EN-TÊTE */}
        <div className="flex items-center justify-between px-6 pt-6">
          <span className="font-logo text-xl font-black tracking-tight text-slate-900">
            TALEN<span className="text-emerald-500">.</span>
          </span>
          <button
            onClick={closeAuth}
            aria-label="Fermer"
            className="w-9 h-9 flex items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-red-50 hover:text-red-500 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 pb-8 pt-4">
          {success ? (
            <div className="flex flex-col items-center text-center py-10">
              <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mb-4">
                <CheckCircle2 className="w-8 h-8 text-emerald-500" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">{success}</h3>
              <p className="text-sm text-slate-500 mt-2">Bonne lecture sur Talen.</p>
            </div>
          ) : (
            <>
              <h2 className="text-2xl font-bold text-slate-900">
                {isSignup ? "Créer un compte" : "Se connecter"}
              </h2>
              <p className="text-sm text-slate-500 mt-1 mb-5 flex items-start gap-2">
                <BookOpen className="w-4 h-4 mt-0.5 text-emerald-500 shrink-0" />
                {isSignup
                  ? "Sauvegardez vos lectures, débloquez les toons premium et suivez vos commandes."
                  : "Content de vous revoir ! Reprenez votre lecture là où vous l'avez laissée."}
              </p>

              {/* ONGLETS */}
              <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl mb-5 text-sm font-bold">
                <button
                  type="button"
                  onClick={() => openAuth("signup")}
                  className={`py-2 rounded-lg transition-all ${isSignup ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}
                >
                  Inscription
                </button>
                <button
                  type="button"
                  onClick={() => openAuth("signin")}
                  className={`py-2 rounded-lg transition-all ${!isSignup ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}
                >
                  Connexion
                </button>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                {isSignup && (
                  <label className={inputWrap}>
                    <User className="w-4 h-4 text-slate-400" />
                    <input className={inputCls} placeholder="Nom complet" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
                  </label>
                )}
                <label className={inputWrap}>
                  <Mail className="w-4 h-4 text-slate-400" />
                  <input className={inputCls} type="email" placeholder="Adresse email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
                </label>
                {isSignup && (
                  <label className={inputWrap}>
                    <Phone className="w-4 h-4 text-slate-400" />
                    <input className={inputCls} type="tel" placeholder="Téléphone (optionnel)" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" />
                  </label>
                )}
                <label className={inputWrap}>
                  <Lock className="w-4 h-4 text-slate-400" />
                  <input
                    className={inputCls}
                    type={showPassword ? "text" : "password"}
                    placeholder="Mot de passe"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete={isSignup ? "new-password" : "current-password"}
                  />
                  <button type="button" onClick={() => setShowPassword((v) => !v)} className="text-slate-400 hover:text-slate-600" aria-label="Afficher le mot de passe">
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </label>

                {error && <p className="text-sm font-medium text-red-500 bg-red-50 border border-red-100 rounded-xl px-4 py-2.5">{error}</p>}

                <button
                  type="submit"
                  className="mt-2 h-12 rounded-xl bg-slate-900 text-white font-bold text-sm hover:bg-emerald-600 active:scale-[0.98] transition-all shadow-lg shadow-slate-900/10"
                >
                  {busy ? "Un instant…" : isSignup ? "Créer mon compte" : "Se connecter"}
                </button>
              </form>

              <p className="text-center text-xs text-slate-500 mt-5">
                {isSignup ? "Déjà membre ?" : "Pas encore de compte ?"}{" "}
                <button onClick={() => openAuth(isSignup ? "signin" : "signup")} className="font-bold text-emerald-600 hover:underline">
                  {isSignup ? "Se connecter" : "Créer un compte"}
                </button>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
