import {
  BookOpen, ExternalLink, Headphones, LayoutDashboard, LayoutGrid, LogOut, Megaphone, Menu, Package, ScrollText, ShieldCheck, ShoppingBag, UserCog, UsersRound, X,
} from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Navigate, NavLink, Outlet, useLocation } from 'react-router';

import { useAuth } from '../context/auth';
import { api } from '../services/api';
import type { Stats } from '../services/types';
import { fmtLong, initials, SITE_URL } from '../utils/format';

type Counts = { orders: number; support: number };
const CountsContext = createContext<{ counts: Counts; refresh: () => void }>({ counts: { orders: 0, support: 0 }, refresh: () => {} });
/** Les pages appellent refresh() après une action pour mettre à jour les pastilles du menu */
export const useCounts = () => useContext(CountsContext);

const TITLES: [RegExp, string][] = [
  [/^\/$/, 'Tableau de bord'],
  [/^\/series\/[^/]+\/episodes/, 'Épisode'],
  [/^\/series\/./, 'Série'],
  [/^\/series$/, 'Séries'],
  [/^\/annonces/, 'Annonces'],
  [/^\/produits/, 'Produits'],
  [/^\/univers/, 'Univers de la boutique'],
  [/^\/commandes/, 'Commandes'],
  [/^\/lecteurs/, 'Lecteurs'],
  [/^\/support/, 'Support'],
  [/^\/administrateurs/, 'Administrateurs'],
  [/^\/journal/, 'Journal d’audit'],
  [/^\/mot-de-passe/, 'Mon mot de passe'],
];

export function BrandLogo() {
  return <div className="brand-logo">T<span>.</span></div>;
}

const navClass = ({ isActive }: { isActive: boolean }) => `nav-item ${isActive ? 'is-active' : ''}`;

function Item({ to, icon: Icon, label, count, end, onClick }: { to: string; icon: typeof BookOpen; label: string; count?: number; end?: boolean; onClick: () => void }) {
  return (
    <NavLink to={to} end={end} className={navClass} onClick={onClick}>
      <Icon size={17} /> {label}
      {!!count && <span className="nav-count">{count}</span>}
    </NavLink>
  );
}

function Sidebar({ open, onClose, counts }: { open: boolean; onClose: () => void; counts: Counts }) {
  const { admin, signOut } = useAuth();
  const isSuper = admin?.role === 'SUPER_ADMIN';
  return (
    <>
      {open && <div className="sidebar-overlay" onClick={onClose} />}
      <aside className={`sidebar ${open ? 'is-open' : ''}`}>
        <div className="brand">
          <BrandLogo />
          <div>
            <div className="brand-name">TALEN</div>
            <div className="brand-sub">Administration</div>
          </div>
          <button className="icon-btn sidebar-close" onClick={onClose} aria-label="Fermer le menu"><X size={16} /></button>
        </div>
        <nav className="sidebar-nav">
          <Item to="/" end icon={LayoutDashboard} label="Tableau de bord" onClick={onClose} />
          <span className="sidebar-section">Toons</span>
          <Item to="/series" icon={BookOpen} label="Séries et épisodes" onClick={onClose} />
          <span className="sidebar-section">Talen Shop</span>
          <Item to="/commandes" icon={ShoppingBag} label="Commandes" count={counts.orders} onClick={onClose} />
          <Item to="/produits" icon={Package} label="Produits" onClick={onClose} />
          <Item to="/univers" icon={LayoutGrid} label="Univers de la boutique" onClick={onClose} />
          <Item to="/annonces" icon={Megaphone} label="Annonces" onClick={onClose} />
          <span className="sidebar-section">Communauté</span>
          <Item to="/lecteurs" icon={UsersRound} label="Lecteurs" onClick={onClose} />
          <Item to="/support" icon={Headphones} label="Support" count={counts.support} onClick={onClose} />
          <span className="sidebar-section">Sécurité</span>
          {isSuper && <Item to="/administrateurs" icon={UserCog} label="Administrateurs" onClick={onClose} />}
          {isSuper && <Item to="/journal" icon={ScrollText} label="Journal d’audit" onClick={onClose} />}
          <Item to="/mot-de-passe" icon={ShieldCheck} label="Mon mot de passe" onClick={onClose} />
          {SITE_URL && (
            <a className="site-link" href={SITE_URL} target="_blank" rel="noopener noreferrer"><ExternalLink size={14} /> Voir le site public</a>
          )}
        </nav>
        <button className="nav-item nav-logout" onClick={() => void signOut()}><LogOut size={17} /> Déconnexion</button>
      </aside>
    </>
  );
}

export function Layout() {
  const { admin, checking } = useAuth();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [counts, setCounts] = useState<Counts>({ orders: 0, support: 0 });

  const refresh = useCallback(() => {
    api.get<Stats>('/stats').then((s) => setCounts((c) => ({ ...c, orders: s.newOrders }))).catch(() => undefined);
    // Support : conversations à traiter + messages non lus
    api.get<{ aTraiter: number; unread: number }>('/support/counts').then((s) => setCounts((c) => ({ ...c, support: Math.max(s.aTraiter, s.unread) }))).catch(() => undefined);
  }, []);

  const ready = !!admin && !admin.mustChangePassword;
  useEffect(() => {
    if (!ready) return;
    refresh();
    const t = setInterval(refresh, 30_000); // nouvelles commandes et messages : vérification toutes les 30 s
    return () => clearInterval(t);
  }, [ready, refresh]);

  if (checking) return <div className="splash"><div className="spinner" /></div>;
  if (!admin) return <Navigate to="/connexion" replace state={{ from: pathname }} />;
  if (admin.mustChangePassword) return <Navigate to="/mot-de-passe" replace />;

  const title = TITLES.find(([re]) => re.test(pathname))?.[1] ?? 'Talen';

  return (
    <CountsContext.Provider value={{ counts, refresh }}>
      <div className="shell">
        <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} counts={counts} />
        <div className="main">
          <header className="topbar">
            <button className="icon-btn menu-btn" onClick={() => setMenuOpen(true)} aria-label="Ouvrir le menu"><Menu size={18} /></button>
            <div>
              <h1 className="topbar-title">{title}</h1>
              <div className="topbar-date">{fmtLong(new Date())}</div>
            </div>
            <div className="topbar-user">
              <div className="topbar-user-text">
                <strong>{admin.firstName} {admin.lastName}</strong>
                <span>{admin.role === 'SUPER_ADMIN' ? 'Super administrateur' : 'Administrateur'}</span>
              </div>
              <div className="avatar">{initials(admin.firstName, admin.lastName)}</div>
            </div>
          </header>
          <main className="content">
            <Outlet />
          </main>
        </div>
      </div>
    </CountsContext.Provider>
  );
}

export function SuperAdminOnly({ children }: { children: ReactNode }) {
  const { admin } = useAuth();
  return admin?.role === 'SUPER_ADMIN' ? <>{children}</> : <Navigate to="/" replace />;
}
