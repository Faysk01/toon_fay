import { BookOpen, Plus, ShoppingBag } from 'lucide-react';
import { Link, useNavigate } from 'react-router';

import { EmptyState, ErrorState, Loading, ORDER_STATUS, PageHead, PUBLISH_STATUS, StatusBadge } from '../components/ui';
import { useApi } from '../hooks/use-api';
import { api } from '../services/api';
import type { Stats } from '../services/types';
import { ago, fcfa, siteAsset } from '../utils/format';

export function DashboardPage() {
  const { data, loading, error, reload } = useApi(() => api.get<Stats>('/stats'), []);
  const navigate = useNavigate();

  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error ?? 'Erreur'} onRetry={reload} />;

  return (
    <div className="stack">
      <PageHead
        docRef="Vue d’ensemble"
        title="Bonjour 👋"
        subtitle="Ce qui se passe sur Talen et dans la boutique."
        actions={
          <>
            <Link className="btn btn-secondary" to="/series"><BookOpen size={16} /> Mes séries</Link>
            <Link className="btn btn-primary" to="/series?nouvelle=1"><Plus size={16} /> Nouvelle série</Link>
          </>
        }
      />

      <div className="stats-grid">
        <div className="stat-card tone-bordeaux">
          <div className="stat-label">Commandes à traiter</div>
          <div className="stat-value">{data.newOrders}</div>
          <div className="stat-hint"><Link className="link" to="/commandes">Voir les commandes</Link></div>
        </div>
        <div className="stat-card tone-gold">
          <div className="stat-label">Ventes du mois</div>
          <div className="stat-value" style={{ fontSize: 26 }}>{fcfa(data.monthRevenue)}</div>
          <div className="stat-hint">{data.monthOrders} commande{data.monthOrders > 1 ? 's' : ''} ce mois-ci</div>
        </div>
        <div className="stat-card tone-green">
          <div className="stat-label">Séries publiées</div>
          <div className="stat-value">{data.publishedSeries}<span className="small muted"> / {data.series}</span></div>
          <div className="stat-hint">{data.episodes} épisode{data.episodes > 1 ? 's' : ''} en ligne · {data.draftEpisodes} brouillon{data.draftEpisodes > 1 ? 's' : ''}</div>
        </div>
        <div className="stat-card tone-blue">
          <div className="stat-label">Lecteurs inscrits</div>
          <div className="stat-value">{data.users}</div>
          <div className="stat-hint"><Link className="link" to="/lecteurs">Voir les lecteurs</Link></div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card card-flush">
          <div className="card-head">
            <div className="card-title"><ShoppingBag size={16} /> Dernières commandes</div>
            <Link className="link" to="/commandes">Tout voir</Link>
          </div>
          {data.recentOrders.length === 0 ? (
            <EmptyState text="Aucune commande pour l’instant." />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <tbody>
                  {data.recentOrders.map((o) => (
                    <tr key={o.id} className="clickable" onClick={() => navigate(`/commandes?id=${o.id}`)}>
                      <td>
                        <div className="cell-main mono">{o.reference}</div>
                        <div className="cell-sub">{o.customerName} · {o.city}</div>
                      </td>
                      <td className="money right">{fcfa(o.total)}</td>
                      <td className="right"><StatusBadge map={ORDER_STATUS} value={o.status} /><div className="cell-sub">{ago(o.createdAt)}</div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card card-flush">
          <div className="card-head">
            <div className="card-title"><BookOpen size={16} /> Épisodes récemment modifiés</div>
            <Link className="link" to="/series">Séries</Link>
          </div>
          {data.recentEpisodes.length === 0 ? (
            <EmptyState text="Aucun épisode pour l’instant." />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <tbody>
                  {data.recentEpisodes.map((e) => (
                    <tr key={e.id} className="clickable" onClick={() => navigate(`/series/${e.series.id}/episodes/${e.id}`)}>
                      <td style={{ width: 52 }}><img className="thumb thumb-tall" src={siteAsset(e.series.coverUrl)} alt="" /></td>
                      <td>
                        <div className="cell-main">{e.series.title}</div>
                        <div className="cell-sub">Ép. {e.number} — {e.title}</div>
                      </td>
                      <td className="right"><StatusBadge map={PUBLISH_STATUS} value={e.status} /><div className="cell-sub">{ago(e.updatedAt)}</div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
