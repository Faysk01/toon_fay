import { ArrowDown, ArrowUp, ExternalLink, Eye, EyeOff, Loader2, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';

import { ImagePicker, type PickedImage } from '../components/ImagePicker';
import { Badge, ConfirmDialog, EmptyState, ErrorState, Loading, Modal, PageHead } from '../components/ui';
import { useApi } from '../hooks/use-api';
import { api, errorMessage } from '../services/api';
import type { CollectionTheme, Options, Product, ShopCollection } from '../services/types';
import { fcfa, siteAsset } from '../utils/format';

/* =================================================================
   UNIVERS DE LA BOUTIQUE
   Les grandes cartes sous le carrousel (Beauté & Soins, Cadeaux…) :
   image, texte, couleurs, fond des produits, et les produits rangés dedans.
   ================================================================= */

const THEMES: { value: CollectionTheme; label: string; swatch: string }[] = [
  { value: 'SOMBRE', label: 'Sombre (bleu nuit)', swatch: '#0f172a' },
  { value: 'ORANGE', label: 'Orange', swatch: '#f97316' },
  { value: 'VERT', label: 'Vert Talen', swatch: '#10b981' },
  { value: 'CLAIR', label: 'Clair (texte foncé)', swatch: '#f1f5f9' },
];

export function CollectionsPage() {
  const { data, setData, loading, error, reload } = useApi(() => api.get<ShopCollection[]>('/collections'), []);
  const { data: products } = useApi(() => api.get<Product[]>('/products'), []);
  const { data: options } = useApi(() => api.get<Options>('/options'), []);
  const [editing, setEditing] = useState<ShopCollection | 'new' | null>(null);
  const [deleting, setDeleting] = useState<ShopCollection | null>(null);
  const [busy, setBusy] = useState(false);

  const items = data ?? [];
  const move = async (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    setData(next);
    await api.post('/collections/reorder', { ids: next.map((c) => c.id) }).catch(() => reload());
  };
  const togglePublish = async (c: ShopCollection) => {
    const u = await api.put<ShopCollection>(`/collections/${c.id}`, { status: c.status === 'PUBLIE' ? 'BROUILLON' : 'PUBLIE' });
    setData((d) => (d ? d.map((x) => (x.id === u.id ? u : x)) : d));
  };
  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    await api.delete(`/collections/${deleting.id}`).catch(() => undefined);
    setBusy(false);
    setDeleting(null);
    reload();
  };

  return (
    <div>
      <PageHead
        docRef="Talen Shop"
        title="Univers de la boutique"
        subtitle="Les grandes cartes affichées sous le carrousel. Chaque univers a son image, son texte, le fond de ses produits, et la liste des produits qu’on voit en cliquant sur « Découvrir »."
        actions={<button className="btn btn-primary" onClick={() => setEditing('new')}><Plus size={16} /> Nouvel univers</button>}
      />
      <div style={{ marginTop: 18 }}>
        {loading && !data ? <Loading /> : error ? <ErrorState message={error} onRetry={reload} /> : items.length === 0 ? (
          <div className="card"><EmptyState text="Aucun univers. Cliquez sur « Nouvel univers » pour créer le premier." /></div>
        ) : (
          <div className="photo-grid">
            {items.map((c, i) => (
              <div key={c.id} className={`photo-card ${c.status === 'PUBLIE' ? '' : 'is-hidden'}`}>
                <div className="photo-thumb">
                  <img src={siteAsset(c.imageUrl, options?.siteUrl)} alt="" loading="lazy" />
                  {c.status !== 'PUBLIE' && <Badge>Masqué</Badge>}
                </div>
                <div className="photo-body">
                  <strong>{c.title}</strong>
                  <span className="small muted">{c.productIds.length} produit{c.productIds.length > 1 ? 's' : ''} · {THEMES.find((t) => t.value === c.theme)?.label}</span>
                  {c.description && <span className="small muted">{c.description}</span>}
                </div>
                <div className="photo-actions">
                  <button className="icon-btn" onClick={() => void move(i, -1)} disabled={i === 0} aria-label="Avancer"><ArrowUp size={14} /></button>
                  <button className="icon-btn" onClick={() => void move(i, 1)} disabled={i === items.length - 1} aria-label="Reculer"><ArrowDown size={14} /></button>
                  <button className="icon-btn" onClick={() => void togglePublish(c)} title={c.status === 'PUBLIE' ? 'Masquer' : 'Afficher'}>{c.status === 'PUBLIE' ? <EyeOff size={14} /> : <Eye size={14} />}</button>
                  <button className="icon-btn" onClick={() => setEditing(c)} aria-label="Modifier"><Pencil size={14} /></button>
                  {options?.siteUrl && c.status === 'PUBLIE' && (
                    <a className="icon-btn" href={`${options.siteUrl}/shop/univers/${c.slug}`} target="_blank" rel="noopener noreferrer" aria-label="Voir sur le site"><ExternalLink size={14} /></a>
                  )}
                  <button className="icon-btn" style={{ marginLeft: 'auto', color: 'var(--red)' }} onClick={() => setDeleting(c)} aria-label="Supprimer"><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {editing && options && (
        <CollectionForm
          collection={editing === 'new' ? null : editing}
          products={products ?? []}
          options={options}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); }}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Supprimer l’univers ?"
          message={`« ${deleting.title} » sera retiré de la boutique. Ses produits ne sont pas supprimés.`}
          confirmLabel="Supprimer"
          danger
          busy={busy}
          onConfirm={() => void remove()}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
}

/** Choix d'une image : aperçu + bouton « Changer », ou le sélecteur */
function ImageField({ label, help, value, onChange, options, optional }: {
  label: string; help: string; value: PickedImage | null; onChange: (v: PickedImage | null) => void; options: Options; optional?: boolean;
}) {
  const [changing, setChanging] = useState(!value);
  return (
    <div className="field full">
      <span>{label}</span>
      <p className="small muted" style={{ margin: '0 0 8px' }}>{help}</p>
      {value && !changing ? (
        <div className="row" style={{ alignItems: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
          <img className="preview-img" style={{ maxWidth: 220 }} src={siteAsset(value.url, options.siteUrl)} alt="" />
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setChanging(true)}>Changer</button>
          {optional && <button type="button" className="btn btn-secondary btn-sm" onClick={() => { onChange(null); setChanging(true); }}><X size={13} /> Retirer</button>}
        </div>
      ) : (
        <div>
          <ImagePicker folder="collections" cloudinary={options.cloudinary} onPicked={(img) => { onChange(img); setChanging(false); }} />
          {value && <button type="button" className="btn btn-secondary btn-sm" style={{ marginTop: 8 }} onClick={() => setChanging(false)}>Annuler</button>}
        </div>
      )}
    </div>
  );
}

function CollectionForm({ collection, products, options, onClose, onSaved }: {
  collection: ShopCollection | null; products: Product[]; options: Options; onClose: () => void; onSaved: () => void;
}) {
  const [img, setImg] = useState<PickedImage | null>(collection ? { url: collection.imageUrl, publicId: collection.imagePublicId } : null);
  const [bg, setBg] = useState<PickedImage | null>(collection?.productBgUrl ? { url: collection.productBgUrl, publicId: collection.productBgPublicId } : null);
  const [f, setF] = useState({
    title: collection?.title ?? '',
    description: collection?.description ?? '',
    buttonText: collection?.buttonText ?? 'Découvrir',
    theme: collection?.theme ?? ('SOMBRE' as CollectionTheme),
    status: collection?.status ?? 'PUBLIE',
  });
  const [selected, setSelected] = useState<string[]>(collection?.productIds ?? []);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const available = products.filter((p) => !selected.includes(p.id) && (!q.trim() || `${p.name} ${p.brand ?? ''} ${p.category}`.toLowerCase().includes(q.trim().toLowerCase())));

  const moveSel = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= selected.length) return;
    const next = [...selected];
    [next[i], next[j]] = [next[j], next[i]];
    setSelected(next);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!img) return setError('Choisissez l’image de la carte.');
    setBusy(true);
    setError(null);
    const body = {
      ...f,
      description: f.description.trim() || null,
      buttonText: f.buttonText.trim() || 'Découvrir',
      imageUrl: img.url,
      imagePublicId: img.publicId,
      productBgUrl: bg?.url ?? null,
      productBgPublicId: bg?.publicId ?? null,
      productIds: selected,
    };
    try {
      if (collection) await api.put(`/collections/${collection.id}`, body);
      else await api.post('/collections', body);
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <Modal
      wide
      title={collection ? `Modifier « ${collection.title} »` : 'Nouvel univers'}
      onClose={onClose}
      footer={<><button className="btn btn-secondary" onClick={onClose}>Annuler</button><button className="btn btn-primary" form="collection-form" disabled={busy}>{busy && <Loader2 className="spin" size={15} />} Enregistrer</button></>}
    >
      <form id="collection-form" onSubmit={submit} className="form-grid">
        <label className="field"><span>Titre *</span><input required maxLength={60} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Ex. Accessoires" /></label>
        <label className="field"><span>Statut</span>
          <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as ShopCollection['status'] })}>
            <option value="PUBLIE">Visible dans la boutique</option>
            <option value="BROUILLON">Masqué (brouillon)</option>
          </select>
        </label>
        <label className="field full"><span>Description</span><textarea maxLength={300} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} placeholder="Ex. Sacs, bijoux et accessoires pour compléter votre style." /></label>
        <label className="field"><span>Texte du bouton</span><input maxLength={30} value={f.buttonText} onChange={(e) => setF({ ...f, buttonText: e.target.value })} placeholder="Découvrir" /></label>
        <div className="field">
          <span>Couleurs de la carte</span>
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            {THEMES.map((t) => (
              <label key={t.value} className="check" style={{ marginBottom: 0 }}>
                <input type="radio" name="theme" checked={f.theme === t.value} onChange={() => setF({ ...f, theme: t.value })} />
                <span style={{ width: 14, height: 14, borderRadius: 4, background: t.swatch, border: '1px solid #cbd5e1', display: 'inline-block' }} />
                {t.label}
              </label>
            ))}
          </div>
        </div>

        <ImageField
          label="Image de la carte *"
          help="La grande photo de la carte (format portrait conseillé). Elle sert aussi de bannière en haut de la page de l’univers."
          value={img}
          onChange={setImg}
          options={options}
        />
        <ImageField
          label="Fond des produits de cet univers"
          help="L’image placée derrière chaque produit sur la page de l’univers. Sans image, le fond habituel des produits est utilisé."
          value={bg}
          onChange={setBg}
          options={options}
          optional
        />

        {/* --- PRODUITS DE L'UNIVERS --- */}
        <div className="field full">
          <span>Produits de l’univers ({selected.length})</span>
          <p className="small muted" style={{ margin: '0 0 8px' }}>Ils s’affichent dans cet ordre quand on clique sur « {f.buttonText || 'Découvrir'} ». Un produit peut être dans plusieurs univers.</p>
          {selected.length > 0 && (
            <div className="list-editor" style={{ marginBottom: 10 }}>
              {selected.map((id, i) => {
                const p = byId.get(id);
                if (!p) return null;
                return (
                  <div key={id} className="row" style={{ gap: 10, padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
                    <img className="thumb" style={{ width: 40, height: 40, objectFit: 'contain' }} src={siteAsset(p.imageUrl, options.siteUrl)} alt="" />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="cell-main">{p.name}</div>
                      <div className="cell-sub">{fcfa(p.price)}{!p.isPublished && ' · masqué'}</div>
                    </div>
                    <button type="button" className="icon-btn" onClick={() => moveSel(i, -1)} disabled={i === 0} aria-label="Monter"><ArrowUp size={14} /></button>
                    <button type="button" className="icon-btn" onClick={() => moveSel(i, 1)} disabled={i === selected.length - 1} aria-label="Descendre"><ArrowDown size={14} /></button>
                    <button type="button" className="icon-btn" style={{ color: 'var(--red)' }} onClick={() => setSelected(selected.filter((x) => x !== id))} aria-label="Retirer de l’univers"><X size={14} /></button>
                  </div>
                );
              })}
            </div>
          )}
          <div className="row" style={{ gap: 8, marginBottom: 8 }}>
            <Search size={15} className="muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chercher un produit à ajouter…" style={{ flex: 1 }} />
          </div>
          <div style={{ maxHeight: 220, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 10 }}>
            {available.length === 0 ? (
              <p className="small muted" style={{ padding: 12, margin: 0 }}>{products.length === 0 ? 'Aucun produit. Ajoutez-en d’abord dans « Produits ».' : 'Aucun autre produit.'}</p>
            ) : available.map((p) => (
              <button
                type="button"
                key={p.id}
                onClick={() => setSelected([...selected, p.id])}
                className="row"
                style={{ gap: 10, width: '100%', padding: '8px 12px', background: 'none', border: 0, borderBottom: '1px solid var(--border)', textAlign: 'left', cursor: 'pointer' }}
              >
                <img className="thumb" style={{ width: 36, height: 36, objectFit: 'contain' }} src={siteAsset(p.imageUrl, options.siteUrl)} alt="" />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span className="cell-main">{p.name}</span>
                  <span className="cell-sub" style={{ display: 'block' }}>{p.category} · {fcfa(p.price)}</span>
                </span>
                <Plus size={15} />
              </button>
            ))}
          </div>
        </div>
      </form>
      {error && <div className="alert" style={{ marginTop: 12 }}>{error}</div>}
    </Modal>
  );
}
