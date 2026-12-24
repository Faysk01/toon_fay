import { ArrowLeft, BookOpen, ExternalLink, Eye, EyeOff, Loader2, Pencil, Plus, Heart, Trash2 } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';

import { ImagePicker, type PickedImage } from '../components/ImagePicker';
import { ACCESS, Badge, ConfirmDialog, EmptyState, ErrorState, Loading, Modal, PageHead, PUBLISH_STATUS, SearchInput, StatusBadge, Tabs } from '../components/ui';
import { useApi } from '../hooks/use-api';
import { api, errorMessage } from '../services/api';
import type { Options, Series, SeriesDetail } from '../services/types';
import { badgeOf, SERIES_BADGES } from '../utils/badges';
import { fmtDate, siteAsset, SITE_URL, slugify } from '../utils/format';

/* =================================================================
   Liste des séries
   ================================================================= */

type Filter = 'all' | 'PUBLIE' | 'BROUILLON';

export function SeriesListPage() {
  const { data, loading, error, reload } = useApi(() => api.get<Series[]>('/series'), []);
  const { data: options } = useApi(() => api.get<Options>('/options'), []);
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  const creating = params.get('nouvelle') === '1';

  const items = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (data ?? []).filter(
      (s) => (filter === 'all' || s.status === filter) && (!needle || `${s.title} ${s.author} ${s.genres.join(' ')}`.toLowerCase().includes(needle)),
    );
  }, [data, filter, q]);
  const count = (f: Filter) => (data ?? []).filter((s) => f === 'all' || s.status === f).length;

  return (
    <div>
      <PageHead
        docRef="Toons"
        title="Séries et épisodes"
        subtitle="Créez une série, ajoutez ses épisodes (les pages en images), puis publiez-les : ils apparaissent sur le site en moins d’une minute."
        actions={<button className="btn btn-primary" onClick={() => setParams({ nouvelle: '1' })}><Plus size={16} /> Nouvelle série</button>}
      />
      <div className="toolbar" style={{ marginTop: 18 }}>
        <Tabs<Filter>
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'Toutes', count: count('all') },
            { value: 'PUBLIE', label: 'Publiées', count: count('PUBLIE') },
            { value: 'BROUILLON', label: 'Brouillons', count: count('BROUILLON') },
          ]}
        />
        <SearchInput value={q} onChange={setQ} placeholder="Titre, auteur, genre…" />
      </div>
      <div style={{ marginTop: 16 }}>
        {loading && !data ? (
          <Loading />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : items.length === 0 ? (
          <div className="card"><EmptyState text={q ? 'Aucune série ne correspond à la recherche.' : 'Aucune série pour l’instant.'} /></div>
        ) : (
          <div className="series-grid">
            {items.map((s) => (
              <button key={s.id} className={`series-card ${s.status === 'BROUILLON' ? 'is-draft' : ''}`} onClick={() => navigate(`/series/${s.id}`)}>
                <div className="series-cover">
                  <img src={siteAsset(s.coverUrl, options?.siteUrl)} alt="" loading="lazy" />
                  {s.status === 'BROUILLON' && <Badge>Brouillon</Badge>}
                  {badgeOf(s.tag) && (
                    <span style={{ position: 'absolute', left: 6, bottom: 6, background: badgeOf(s.tag)!.bg, color: badgeOf(s.tag)!.fg, fontSize: 10, fontWeight: 800, padding: '3px 6px', borderRadius: 3 }}>
                      {badgeOf(s.tag)!.label}
                    </span>
                  )}
                </div>
                <div className="series-body">
                  <strong>{s.title}</strong>
                  <span className="small muted">{s.author}</span>
                  <span className="small muted">
                    {s.publishedEpisodes ?? 0} épisode{(s.publishedEpisodes ?? 0) > 1 ? 's' : ''} en ligne
                    {(s.episodeCount ?? 0) > (s.publishedEpisodes ?? 0) && ` · ${(s.episodeCount ?? 0) - (s.publishedEpisodes ?? 0)} brouillon(s)`}
                  </span>
                  <span className="small" style={{ color: '#059669', fontWeight: 600 }}>
                    <Heart size={12} style={{ display: 'inline', verticalAlign: '-1px', fill: 'currentColor' }} /> {(s.likesCount ?? 0).toLocaleString('fr-FR')} j’aime
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
      {creating && options && (
        <SeriesForm
          series={null}
          options={options}
          onClose={() => setParams({})}
          onSaved={(s) => navigate(`/series/${s.id}`)}
        />
      )}
    </div>
  );
}

/* =================================================================
   Formulaire d'une série (création / modification)
   ================================================================= */


export function SeriesForm({ series, options, onClose, onSaved }: { series: Series | null; options: Options; onClose: () => void; onSaved: (s: Series) => void }) {
  const [cover, setCover] = useState<PickedImage | null>(series ? { url: series.coverUrl, publicId: series.coverPublicId } : null);
  const [changingCover, setChangingCover] = useState(false);
  const [f, setF] = useState({
    title: series?.title ?? '',
    slug: series?.slug ?? '',
    author: series?.author ?? '',
    synopsis: series?.synopsis ?? '',
    genres: series?.genres ?? [],
    tag: series?.tag ?? '',
    isFeatured: series?.isFeatured ?? false,
    isNew: series?.isNew ?? !series,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const autoSlug = slugify(f.title);

  const toggleGenre = (g: string) => setF((x) => ({ ...x, genres: x.genres.includes(g) ? x.genres.filter((y) => y !== g) : [...x.genres, g] }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!cover) return setError('Choisissez une couverture.');
    setBusy(true);
    setError(null);
    const body = {
      ...f,
      slug: f.slug.trim() || undefined,
      synopsis: f.synopsis.trim() || null,
      tag: f.tag || null,
      coverUrl: cover.url,
      coverPublicId: cover.publicId,
    };
    try {
      const saved = series ? await api.put<Series>(`/series/${series.id}`, body) : await api.post<Series>('/series', { ...body, status: 'BROUILLON' });
      onSaved(saved);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <Modal
      wide
      title={series ? `Modifier « ${series.title} »` : 'Nouvelle série'}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>Annuler</button>
          <button className="btn btn-primary" form="series-form" disabled={busy}>{busy && <Loader2 className="spin" size={15} />} {series ? 'Enregistrer' : 'Créer la série'}</button>
        </>
      }
    >
      <div className="row" style={{ alignItems: 'flex-start', gap: 18, marginBottom: 16, flexWrap: 'nowrap' }}>
        {cover && !changingCover ? (
          <div>
            <img className="cover-preview" src={siteAsset(cover.url, options.siteUrl)} alt="" />
            <button type="button" className="btn btn-secondary btn-sm" style={{ marginTop: 8 }} onClick={() => setChangingCover(true)}>Changer la couverture</button>
          </div>
        ) : (
          <div style={{ flex: 1 }}>
            <div className="field-hint" style={{ marginBottom: 8 }}>Couverture (format portrait, 3:4 conseillé)</div>
            <ImagePicker folder="series" cloudinary={options.cloudinary} onPicked={(img) => { setCover(img); setChangingCover(false); }} />
          </div>
        )}
      </div>
      <form id="series-form" onSubmit={submit} className="form-grid">
        <label className="field full"><span>Titre *</span><input required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Ex. Une belle rencontre" /></label>
        <label className="field"><span>Auteur *</span><input required value={f.author} onChange={(e) => setF({ ...f, author: e.target.value })} placeholder="Ex. K. Fayssal" /></label>
        <label className="field">
          <span>Adresse sur le site</span>
          <input value={f.slug} onChange={(e) => setF({ ...f, slug: e.target.value })} placeholder={autoSlug || 'une-belle-rencontre'} />
          <span className="field-hint">/series/{f.slug.trim() || autoSlug || '…'}{series ? ' — la changer casse les anciens liens' : ''}</span>
        </label>
        <label className="field full"><span>Résumé</span><textarea value={f.synopsis} onChange={(e) => setF({ ...f, synopsis: e.target.value })} placeholder="De quoi parle la série ? (affiché sur la page de la série)" /></label>
        <div className="field full">
          <span>Genres</span>
          <div className="row">
            {options.genres.map((g) => (
              <label key={g} className="check"><input type="checkbox" checked={f.genres.includes(g)} onChange={() => toggleGenre(g)} /> {g}</label>
            ))}
          </div>
        </div>
        <div className="field full">
          <span>Badge sur la couverture</span>
          <p className="small muted" style={{ margin: '0 0 8px' }}>Affiché en haut à gauche de l’affiche. « UP » s’ajoute tout seul quand un épisode sort.</p>
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            <button type="button" onClick={() => setF({ ...f, tag: '' })} className="btn btn-secondary btn-sm" style={!f.tag ? { outline: '2px solid var(--text, #0f172a)' } : undefined}>Aucun</button>
            {SERIES_BADGES.map((b) => (
              <button
                key={b.value}
                type="button"
                title={b.help}
                onClick={() => setF({ ...f, tag: b.value })}
                style={{
                  background: b.bg, color: b.fg, border: b.bg === '#ffffff' ? '1px solid #cbd5e1' : '1px solid transparent',
                  borderRadius: 4, padding: '5px 9px', fontSize: 11, fontWeight: 800, letterSpacing: '0.02em', cursor: 'pointer',
                  outline: f.tag === b.value ? '2px solid #0f172a' : 'none', outlineOffset: 2,
                }}
              >
                {b.label}
              </button>
            ))}
          </div>
          {badgeOf(f.tag) && <p className="small muted" style={{ margin: '6px 0 0' }}>{badgeOf(f.tag)?.help}</p>}
        </div>
        <div className="field"><span>Mise en avant</span>
          <label className="check"><input type="checkbox" checked={f.isFeatured} onChange={(e) => setF({ ...f, isFeatured: e.target.checked })} /> « Top Séries » et bannière de l’accueil</label>
          <label className="check"><input type="checkbox" checked={f.isNew} onChange={(e) => setF({ ...f, isNew: e.target.checked })} /> « Fraîchement sortis »</label>
        </div>
      </form>
      {!series && <p className="small muted" style={{ marginTop: 12 }}>La série est créée en <strong>brouillon</strong> : ajoutez ses épisodes, puis publiez-la.</p>}
      {error && <div className="alert" style={{ marginTop: 12 }}>{error}</div>}
    </Modal>
  );
}

/* =================================================================
   Une série : infos + liste de ses épisodes
   ================================================================= */

export function SeriesDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { data, setData, loading, error, reload } = useApi(() => api.get<SeriesDetail>(`/series/${id}`), [id]);
  const { data: options } = useApi(() => api.get<Options>('/options'), []);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);


  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error ?? 'Série introuvable'} onRetry={reload} />;

  const siteUrl = options?.siteUrl || SITE_URL;
  const published = data.status === 'PUBLIE';
  const publishedEpisodes = data.episodes.filter((e) => e.status === 'PUBLIE').length;
  const totalLikes = data.episodes.filter((e) => e.status === 'PUBLIE').reduce((sum, e) => sum + e.likesCount, 0);

  const togglePublish = async () => {
    setBusy(true);
    setActionError(null);
    try {
      const s = await api.put<SeriesDetail>(`/series/${data.id}`, { status: published ? 'BROUILLON' : 'PUBLIE' });
      setData({ ...data, status: s.status });
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/series/${data.id}`);
      navigate('/series', { replace: true });
    } catch (e) {
      setActionError(errorMessage(e));
      setBusy(false);
      setDeleting(false);
    }
  };

  return (
    <div className="stack">
      <Link to="/series" className="link row" style={{ gap: 6 }}><ArrowLeft size={15} /> Toutes les séries</Link>

      <div className="card">
        <div className="row" style={{ alignItems: 'flex-start', gap: 22, flexWrap: 'wrap' }}>
          <img className="cover-preview" src={siteAsset(data.coverUrl, siteUrl)} alt="" />
          <div style={{ flex: 1, minWidth: 240 }}>
            <div className="row" style={{ gap: 6 }}>
              <StatusBadge map={PUBLISH_STATUS} value={data.status} />
              {data.isFeatured && <Badge tone="gold">Top Séries</Badge>}
              {data.isNew && <Badge tone="blue">Fraîchement sortie</Badge>}
              {data.tag && <Badge>{data.tag}</Badge>}
            </div>
            <h2 className="serif" style={{ fontSize: 28, marginTop: 8 }}>{data.title}</h2>
            <p className="muted">par <strong>{data.author}</strong> · <Heart size={13} style={{ display: 'inline', verticalAlign: '-2px', color: '#10b981' }} /> {totalLikes.toLocaleString('fr-FR')} j’aime · {data.genres.join(', ') || 'aucun genre'}</p>
            {data.synopsis && <p style={{ marginTop: 10, maxWidth: 680 }}>{data.synopsis}</p>}
            <p className="small muted" style={{ marginTop: 10 }}>Adresse : <span className="mono">/series/{data.slug}</span> · créée le {fmtDate(data.createdAt)}</p>
            <div className="row" style={{ marginTop: 14 }}>
              <button className="btn btn-secondary" onClick={() => setEditing(true)}><Pencil size={15} /> Modifier</button>
              <button className={`btn ${published ? 'btn-secondary' : 'btn-primary'}`} onClick={() => void togglePublish()} disabled={busy}>
                {published ? <><EyeOff size={15} /> Dépublier</> : <><Eye size={15} /> Publier la série</>}
              </button>
              {published && siteUrl && (
                <a className="btn btn-secondary" href={`${siteUrl}/series/${data.slug}`} target="_blank" rel="noopener noreferrer"><ExternalLink size={15} /> Voir sur le site</a>
              )}
              <button className="btn btn-danger" onClick={() => setDeleting(true)}><Trash2 size={15} /> Supprimer</button>
            </div>
            {!published && <div className="notice" style={{ marginTop: 12 }}>Cette série est un brouillon : elle n’est pas visible sur le site, même si ses épisodes sont publiés.</div>}
            {actionError && <div className="alert" style={{ marginTop: 12 }}>{actionError}</div>}
          </div>
        </div>
      </div>

      <div className="card card-flush">
        <div className="card-head">
          <div className="card-title"><BookOpen size={16} /> Épisodes <span className="muted small">({publishedEpisodes} en ligne sur {data.episodes.length})</span></div>
          <Link className="btn btn-primary btn-sm" to={`/series/${data.id}/episodes/nouveau`}><Plus size={15} /> Nouvel épisode</Link>
        </div>
        {data.episodes.length === 0 ? (
          <EmptyState text="Aucun épisode. Cliquez sur « Nouvel épisode » pour ajouter les pages du premier." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th style={{ width: 60 }} /><th>Épisode</th><th>Pages</th><th>J’aime</th><th>Accès</th><th>Statut</th><th>Publié le</th></tr>
              </thead>
              <tbody>
                {data.episodes.map((e) => (
                  <tr key={e.id} className="clickable" onClick={() => navigate(`/series/${data.id}/episodes/${e.id}`)}>
                    <td>{e.thumbnailUrl || e.firstPage ? <img className="thumb thumb-tall" src={siteAsset(e.thumbnailUrl || e.firstPage || '', siteUrl)} alt="" /> : <div className="thumb thumb-tall" />}</td>
                    <td><div className="cell-main">Ép. {e.number}</div><div className="cell-sub">{e.title}</div></td>
                    <td>{e.pageCount}</td>
                    <td className="nowrap"><Heart size={12} style={{ display: 'inline', verticalAlign: '-1px', color: '#10b981' }} /> {e.likesCount.toLocaleString('fr-FR')}</td>
                    <td><StatusBadge map={ACCESS} value={e.access} /></td>
                    <td><StatusBadge map={PUBLISH_STATUS} value={e.status} /></td>
                    <td className="nowrap">{fmtDate(e.publishedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && options && (
        <SeriesForm
          series={data}
          options={options}
          onClose={() => setEditing(false)}
          onSaved={(s) => {
            setData({ ...data, ...s });
            setEditing(false);
          }}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Supprimer la série ?"
          message={`« ${data.title} » et ses ${data.episodes.length} épisode(s) seront supprimés définitivement, avec leurs images sur Cloudinary.`}
          confirmLabel="Supprimer définitivement"
          danger
          busy={busy}
          onConfirm={() => void remove()}
          onCancel={() => setDeleting(false)}
        />
      )}
    </div>
  );
}
