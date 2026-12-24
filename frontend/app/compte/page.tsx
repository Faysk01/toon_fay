"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { User, Mail, Phone, LogOut, Package, ShoppingBag, CalendarDays } from "lucide-react";
import { useAuth, type ToonOrder } from "@/context/AuthContext";
import { formatPrice } from "@/data/productsData";

// ==============================================================================
// PAGE "MON COMPTE" : infos du profil + historique des commandes
// ==============================================================================
export default function ComptePage() {
  const { user, ready, openAuth, signOut, fetchOrders } = useAuth();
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
    </main>
  );
}
