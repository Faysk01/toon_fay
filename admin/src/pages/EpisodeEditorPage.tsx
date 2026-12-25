import { ArrowDownUp, ArrowLeft, ArrowRight, BookOpenCheck, ExternalLink, Eye, EyeOff, ImagePlus, Link2, Loader2, Save, Trash2, X, ZoomIn } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';

import { PageViewer } from '../components/PageViewer';
import { checkImage, getSignature, ImagePicker, uploadToCloudinary, type PickedImage } from '../components/ImagePicker';
import { ConfirmDialog, ErrorState, Loading, Modal, PageHead, PUBLISH_STATUS, StatusBadge } from '../components/ui';
import { useApi } from '../hooks/use-api';
import { api, ApiError, errorMessage } from '../services/api';
import type { Episode, EpisodeAccess, EpisodePage, Options, SeriesDetail } from '../services/types';
import { siteAsset, SITE_URL } from '../utils/format';

/* =================================================================
   Créer / modifier un épisode : ses pages (images) dans l'ordre de lecture
   ================================================================= */

type Upload = { name: string; progress: number; error?: string };

/** Trie « 1.jpg, 2.jpg, 10.jpg » dans le bon ordre (et pas 1, 10, 2) */
const naturalSort = (a: File, b: File) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });

export function EpisodeEditorPage() {
  const { seriesId = '', episodeId = '' } = useParams();
  const isNew = episodeId === 'nouveau';
  const navigate = useNavigate();

  const series = useApi(() => api.get<SeriesDetail>(`/series/${seriesId}`), [seriesId]);
  const episode = useApi(() => (isNew ? Promise.resolve(null) : api.get<Episode>(`/episodes/${episodeId}`)), [episodeId, isNew]);
  const { data: options } = useApi(() => api.get<Options>('/options'), []);
  const siteUrl = options?.siteUrl || SITE_URL;

  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [number, setNumber] = useState(1);
  const [title, setTitle] = useState('');
  const [access, setAccess] = useState<EpisodeAccess>('LIBRE');
  const [pages, setPages] = useState<EpisodePage[]>([]);
  /** Page ouverte en grand (visionneuse) */
  const [viewing, setViewing] = useState<number | null>(null);
  /** Vignette de la liste des épisodes (facultative : sinon la 1re page) */
  const [thumbnail, setThumbnail] = useState<PickedImage | null>(null);
  const [changingThumb, setChangingThumb] = useState(false);
  const [dirty, setDirty] = useState(false);

  const [uploads, setUploads] = useState<Upload[]>([]);
  const [busy, setBusy] = useState<null | 'save' | 'publish' | 'unpublish' | 'delete'>(null);
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [preview, setPreview] = useState(false);
  const [urlMode, setUrlMode] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  // Remplit le formulaire une fois les données arrivées
  const key = isNew ? `new-${seriesId}-${series.data?.episodes.length ?? 'x'}` : episode.data?.id ?? null;
  if (key && key !== loadedFor && (isNew ? series.data : episode.data)) {
    setLoadedFor(key);
    if (isNew && series.data) {
      const next = Math.max(0, ...series.data.episodes.map((e) => e.number)) + 1;
      setNumber(next);
      setTitle(`Épisode ${next}`);
      setAccess('LIBRE');
      setPages([]);
      setThumbnail(null);
    } else if (episode.data) {
      setNumber(episode.data.number);
      setTitle(episode.data.title);
      setAccess(episode.data.access);
      setPages(episode.data.pages);
      setThumbnail(episode.data.thumbnailUrl ? { url: episode.data.thumbnailUrl, publicId: episode.data.thumbnailPublicId } : null);
    }
    setDirty(false);
  }

  // Prévient avant de quitter la page avec des modifications non enregistrées
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const change = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    setDirty(true);
    setMessage(null);
  };
  const updatePages = (next: EpisodePage[]) => {
    setPages(next);
    setDirty(true);
    setMessage(null);
  };

  if ((series.loading && !series.data) || (!isNew && episode.loading && !episode.data)) return <Loading />;
  if (series.error || !series.data) return <ErrorState message={series.error ?? 'Série introuvable'} onRetry={series.reload} />;
  if (!isNew && (episode.error || !episode.data)) return <ErrorState message={episode.error ?? 'Épisode introuvable'} onRetry={episode.reload} />;

  const current = episode.data;
  const status = current?.status ?? 'BROUILLON';
  const uploading = uploads.some((u) => u.progress < 100 && !u.error);

  // ---------- Ajout de pages ----------
  const addFiles = async (list: FileList | File[]) => {
    const files = [...list].sort(naturalSort);
    const problems = files.map(checkImage).filter(Boolean) as string[];
    const valid = files.filter((f) => !checkImage(f));
    setMessage(problems.length ? { tone: 'error', text: problems.join(' ') } : null);
    if (!valid.length) return;

    let sig;
    try {
      sig = await getSignature('episodes');
    } catch (e) {
      if (e instanceof ApiError && e.code === 'CLOUDINARY_DISABLED') setUrlMode(true);
      setMessage({ tone: 'error', text: errorMessage(e) });
      return;
    }
    const start = uploads.length;
    setUploads((u) => [...u, ...valid.map((f) => ({ name: f.name, progress: 0 }))]);
    // Envoi 3 par 3, en gardant l'ordre des fichiers
    const results: (EpisodePage | null)[] = new Array(valid.length).fill(null);
    let cursor = 0;
    const worker = async () => {
      while (cursor < valid.length) {
        const i = cursor++;
        try {
          results[i] = await uploadToCloudinary(valid[i], sig, (p) =>
            setUploads((u) => u.map((x, k) => (k === start + i ? { ...x, progress: p } : x))),
          );
          setUploads((u) => u.map((x, k) => (k === start + i ? { ...x, progress: 100 } : x)));
        } catch (e) {
          setUploads((u) => u.map((x, k) => (k === start + i ? { ...x, error: (e as Error).message } : x)));
        }
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    const added = results.filter(Boolean) as EpisodePage[];
    setPages((p) => [...p, ...added]);
    setDirty(true);
    setUploads((u) => u.filter((x) => x.error)); // on ne garde que les envois en erreur
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= pages.length || from === to) return;
    const next = [...pages];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    updatePages(next);
  };

  // ---------- Enregistrement ----------
  const save = async (nextStatus: 'BROUILLON' | 'PUBLIE', kind: 'save' | 'publish' | 'unpublish') => {
    if (!title.trim()) return setMessage({ tone: 'error', text: 'Donnez un titre à l’épisode.' });
    if (nextStatus === 'PUBLIE' && pages.length === 0) return setMessage({ tone: 'error', text: 'Ajoutez au moins une page avant de publier.' });
    setBusy(kind);
    setMessage(null);
    const body = { number, title: title.trim(), access, pages, status: nextStatus, thumbnailUrl: thumbnail?.url ?? null, thumbnailPublicId: thumbnail?.publicId ?? null };
    try {
      const saved = isNew ? await api.post<Episode>(`/series/${seriesId}/episodes`, body) : await api.put<Episode>(`/episodes/${episodeId}`, body);
      setDirty(false);
      if (isNew) {
        navigate(`/series/${seriesId}/episodes/${saved.id}`, { replace: true });
      } else {
        episode.setData({ ...(current as Episode), ...saved, series: (current as Episode).series });
      }
      setMessage({
        tone: 'ok',
        text: kind === 'publish' ? 'Épisode publié : il sera visible sur le site d’ici une minute.' : kind === 'unpublish' ? 'Épisode retiré du site (brouillon).' : 'Modifications enregistrées.',
      });
      void series.reload();
    } catch (e) {
      setMessage({ tone: 'error', text: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    setBusy('delete');
    try {
      await api.delete(`/episodes/${episodeId}`);
      setDirty(false);
      navigate(`/series/${seriesId}`, { replace: true });
    } catch (e) {
      setMessage({ tone: 'error', text: errorMessage(e) });
      setBusy(null);
      setDeleting(false);
    }
  };

  const liveUrl = siteUrl && series.data.status === 'PUBLIE' && status === 'PUBLIE' ? `${siteUrl}/read/${series.data.slug}/ep-${current?.number}` : null;

  return (
    <div>
      <Link to={`/series/${seriesId}`} className="link row" style={{ gap: 6 }}><ArrowLeft size={15} /> {series.data.title}</Link>
      <div style={{ marginTop: 12 }}>
        <PageHead
          docRef={series.data.title}
          title={isNew ? 'Nouvel épisode' : `Épisode ${current?.number}`}
          subtitle={
            <>
              {!isNew && <StatusBadge map={PUBLISH_STATUS} value={status} />}{' '}
              Ajoutez les pages dans l’ordre de lecture (de haut en bas). Glissez-les pour changer l’ordre, cliquez sur une page pour la voir en grand.
            </>
          }
          actions={
            <>
              {pages.length > 0 && <button className="btn btn-secondary" onClick={() => setPreview(true)}><BookOpenCheck size={15} /> Aperçu lecture</button>}
              {liveUrl && <a className="btn btn-secondary" href={liveUrl} target="_blank" rel="noopener noreferrer"><ExternalLink size={15} /> Voir sur le site</a>}
            </>
          }
        />
      </div>

      <div className="card" style={{ marginTop: 18 }}>
        <div className="form-grid">
          <label className="field"><span>Numéro</span><input type="number" min={1} value={number} onChange={(e) => change(setNumber)(Math.max(1, Number(e.target.value) || 1))} /></label>
          <label className="field"><span>Titre *</span><input value={title} maxLength={120} onChange={(e) => change(setTitle)(e.target.value)} placeholder="Ex. Une alliance inattendue" /></label>
          <div className="field full">
            <span>Qui peut le lire ?</span>
            <div className="row">
              <label className="check"><input type="radio" name="access" checked={access === 'LIBRE'} onChange={() => change(setAccess)('LIBRE')} /> Tout le monde (sans compte)</label>
              <label className="check"><input type="radio" name="access" checked={access === 'MEMBRES'} onChange={() => change(setAccess)('MEMBRES')} /> Lecteurs inscrits uniquement (compte gratuit)</label>
            </div>
          </div>
          <div className="field full">
            <span>Vignette dans la liste des épisodes <span className="muted">(facultatif — sinon la 1re page est utilisée)</span></span>
            <div className="row" style={{ alignItems: 'flex-start', gap: 14, flexWrap: 'wrap' }}>
              {(thumbnail?.url || pages[0]?.url) && (
                <img className="thumb" style={{ width: 84, height: 80, objectFit: 'cover', opacity: thumbnail ? 1 : 0.55 }} src={siteAsset(thumbnail?.url || pages[0].url, siteUrl)} alt="" />
              )}
              {changingThumb ? (
                <div style={{ flex: 1, minWidth: 260 }}>
                  <ImagePicker folder="episodes" cloudinary={!!options?.cloudinary} onPicked={(img) => { change(setThumbnail)(img); setChangingThumb(false); }} />
                  <button type="button" className="btn btn-secondary btn-sm" style={{ marginTop: 8 }} onClick={() => setChangingThumb(false)}>Annuler</button>
                </div>
              ) : (
                <div className="row">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setChangingThumb(true)}><ImagePlus size={14} /> {thumbnail ? 'Changer' : 'Choisir une vignette'}</button>
                  {thumbnail && <button type="button" className="btn btn-secondary btn-sm" onClick={() => change(setThumbnail)(null)}><X size={14} /> Retirer</button>}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 18 }}>
        <div className="row-between" style={{ marginBottom: 14 }}>
          <div className="card-title">Pages <span className="muted small">({pages.length})</span></div>
          <div className="row">
            {pages.length > 1 && <button className="btn btn-secondary btn-sm" onClick={() => updatePages([...pages].reverse())}><ArrowDownUp size={14} /> Inverser l’ordre</button>}
            <button className="btn btn-secondary btn-sm" onClick={() => setUrlMode((v) => !v)}><Link2 size={14} /> Ajouter par adresse (URL)</button>
            <button className="btn btn-primary btn-sm" onClick={() => fileInput.current?.click()} disabled={uploading}>
              {uploading ? <Loader2 className="spin" size={14} /> : <ImagePlus size={14} />} Ajouter des pages
            </button>
            <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={(e) => { if (e.target.files?.length) void addFiles(e.target.files); e.target.value = ''; }} />
          </div>
        </div>

        {!options?.cloudinary && (
          <div className="notice" style={{ marginBottom: 12 }}>
            Cloudinary n’est pas encore configuré sur le serveur : l’envoi depuis l’ordinateur ne marchera qu’après sa configuration. En attendant, ajoutez les pages par adresse (URL).
          </div>
        )}
        {urlMode && <UrlAdder onAdd={(urls) => { updatePages([...pages, ...urls.map((url) => ({ url, publicId: null }))]); setUrlMode(false); }} />}

        {uploads.length > 0 && (
          <div className="upload-list">
            {uploads.map((u, i) => (
              <div key={`${u.name}-${i}`} className="upload-line">
                <span style={{ width: 170 }} className="nowrap">{u.name}</span>
                {u.error ? <span style={{ color: 'var(--red)' }}>{u.error}</span> : <div className="progress"><span style={{ width: `${u.progress}%` }} /></div>}
              </div>
            ))}
            {uploads.some((u) => u.error) && <button className="btn btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setUploads([])}>Effacer les erreurs</button>}
          </div>
        )}

        {pages.length === 0 ? (
          <div
            className="dropzone"
            style={{ marginTop: 10, padding: 40 }}
            onClick={() => fileInput.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); if (e.dataTransfer.files.length) void addFiles(e.dataTransfer.files); }}
          >
            <ImagePlus size={30} />
            <div style={{ marginTop: 8, fontWeight: 600 }}>Cliquez ou déposez toutes les pages de l’épisode ici</div>
            <div className="small">Plusieurs images à la fois · elles sont rangées par nom de fichier (1.jpg, 2.jpg, 3.jpg…)</div>
            <div className="small" style={{ marginTop: 4 }}>Format conseillé (comme Webtoon) : 800 px de large, morceaux de 1 280 px de haut maximum, en JPG.</div>
          </div>
        ) : (
          <div
            className="page-grid"
            style={{ marginTop: 10 }}
            onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) e.preventDefault(); }}
            onDrop={(e) => { if (e.dataTransfer.files.length) { e.preventDefault(); void addFiles(e.dataTransfer.files); } }}
          >
            {pages.map((p, i) => (
              <div
                key={`${p.url}-${i}`}
                className={`page-item ${dragIndex === i ? 'is-dragging' : ''} ${overIndex === i && dragIndex !== i ? 'is-over' : ''}`}
                draggable
                onDragStart={(e) => { setDragIndex(i); e.dataTransfer.effectAllowed = 'move'; }}
                onDragOver={(e) => { if (dragIndex !== null) { e.preventDefault(); setOverIndex(i); } }}
                onDragEnd={() => { setDragIndex(null); setOverIndex(null); }}
                onDrop={(e) => { if (dragIndex !== null) { e.preventDefault(); e.stopPropagation(); move(dragIndex, i); setDragIndex(null); setOverIndex(null); } }}
              >
                <div className="page-thumb" onClick={() => setViewing(i)} title="Voir en grand">
                  <img src={siteAsset(p.url, siteUrl)} alt={`Page ${i + 1}`} loading="lazy" />
                  <span className="page-zoom"><ZoomIn size={18} /></span>
                </div>
                <span className="page-num">{i + 1}</span>
                <div className="page-actions">
                  <button className="icon-btn" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label="Avant"><ArrowLeft size={13} /></button>
                  <button className="icon-btn" onClick={() => move(i, i + 1)} disabled={i === pages.length - 1} aria-label="Après"><ArrowRight size={13} /></button>
                  <button className="icon-btn" style={{ color: 'var(--red)' }} onClick={() => updatePages(pages.filter((_, k) => k !== i))} aria-label="Retirer la page"><X size={13} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {viewing !== null && pages[viewing] && (
        <PageViewer
          pages={pages}
          index={viewing}
          src={(url) => siteAsset(url, siteUrl)}
          onIndex={setViewing}
          onClose={() => setViewing(null)}
          onMove={move}
          onRemove={(i) => updatePages(pages.filter((_, k) => k !== i))}
        />
      )}

      {message && <div className={message.tone === 'ok' ? 'success' : 'alert'} style={{ marginTop: 16 }}>{message.text}</div>}

      <div className="sticky-bar">
        {!isNew && <button className="btn btn-danger" style={{ marginRight: 'auto' }} onClick={() => setDeleting(true)} disabled={!!busy}><Trash2 size={15} /> Supprimer</button>}
        {status === 'PUBLIE' ? (
          <>
            <button className="btn btn-secondary" onClick={() => void save('BROUILLON', 'unpublish')} disabled={!!busy || uploading}>
              {busy === 'unpublish' ? <Loader2 className="spin" size={15} /> : <EyeOff size={15} />} Retirer du site
            </button>
            <button className="btn btn-primary" onClick={() => void save('PUBLIE', 'save')} disabled={!!busy || uploading || !dirty}>
              {busy === 'save' ? <Loader2 className="spin" size={15} /> : <Save size={15} />} Enregistrer
            </button>
          </>
        ) : (
          <>
            <button className="btn btn-secondary" onClick={() => void save('BROUILLON', 'save')} disabled={!!busy || uploading || (!dirty && !isNew)}>
              {busy === 'save' ? <Loader2 className="spin" size={15} /> : <Save size={15} />} Enregistrer le brouillon
            </button>
            <button className="btn btn-primary" onClick={() => void save('PUBLIE', 'publish')} disabled={!!busy || uploading || pages.length === 0}>
              {busy === 'publish' ? <Loader2 className="spin" size={15} /> : <Eye size={15} />} Publier l’épisode
            </button>
          </>
        )}
      </div>
      {series.data.status !== 'PUBLIE' && <p className="small muted right">La série est encore un brouillon : publiez-la aussi pour que l’épisode soit visible.</p>}

      {preview && (
        <Modal title={`Aperçu — ${title}`} onClose={() => setPreview(false)} wide>
          <div style={{ maxHeight: '70vh', overflowY: 'auto', background: '#0f172a', borderRadius: 8 }}>
            {pages.map((p, i) => <img key={`${p.url}-${i}`} src={siteAsset(p.url, siteUrl)} alt={`Page ${i + 1}`} style={{ width: '100%', display: 'block' }} loading="lazy" />)}
          </div>
        </Modal>
      )}
      {deleting && (
        <ConfirmDialog
          title="Supprimer l’épisode ?"
          message={`L’épisode ${current?.number} et ses ${pages.length} page(s) seront supprimés définitivement.`}
          confirmLabel="Supprimer"
          danger
          busy={busy === 'delete'}
          onConfirm={() => void remove()}
          onCancel={() => setDeleting(false)}
        />
      )}
    </div>
  );
}

/** Ajout de pages par adresses (une par ligne) */
function UrlAdder({ onAdd }: { onAdd: (urls: string[]) => void }) {
  const [text, setText] = useState('');
  const urls = text.split('\n').map((l) => l.trim()).filter((l) => /^(https:\/\/|\/)/.test(l));
  return (
    <div className="card" style={{ background: 'var(--paper)', marginBottom: 12 }}>
      <label className="field">
        <span>Adresses des pages (une par ligne, dans l’ordre)</span>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} placeholder={'https://res.cloudinary.com/…/page1.jpg\nhttps://res.cloudinary.com/…/page2.jpg'} />
      </label>
      <button className="btn btn-primary btn-sm" disabled={!urls.length} onClick={() => onAdd(urls)}>Ajouter {urls.length || ''} page(s)</button>
    </div>
  );
}
