import { ArrowDown, ArrowUp, ExternalLink, Eye, EyeOff, Loader2, MapPin, MessageCircle, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router';

import { ImagePicker, type PickedImage } from '../components/ImagePicker';
import { useCounts } from '../components/Layout';
import {
  Badge, ConfirmDialog, DL, Drawer, EmptyState, ErrorState, Loading, Modal, ORDER_STATUS, PageHead, Pagination, SearchInput, StatusBadge, Tabs,
} from '../components/ui';
import { useApi, useDebounced } from '../hooks/use-api';
import { api, errorMessage } from '../services/api';
import type { Options, Order, OrderStatus, Paged, Post, PostKind, Product, Reader } from '../services/types';
import { ago, fcfa, fmtDate, fmtDateTime, mapsUrl, siteAsset, SITE_URL, waTo } from '../utils/format';

/* =================================================================
   ANNONCES (« À la une » et « À savoir » de la boutique)
   ================================================================= */

const KIND_LABEL: Record<PostKind, string> = { A_LA_UNE: 'À la une', A_SAVOIR: 'À savoir' };

export function PostsPage() {
  const { data, setData, loading, error, reload } = useApi(() => api.get<Post[]>('/posts'), []);
  const { data: options } = useApi(() => api.get<Options>('/options'), []);
  const [kind, setKind] = useState<PostKind>('A_LA_UNE');
  const [editing, setEditing] = useState<Post | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Post | null>(null);
  const [busy, setBusy] = useState(false);

  const items = (data ?? []).filter((p) => p.kind === kind);
  const move = async (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    setData((d) => (d ? [...d.filter((p) => p.kind !== kind), ...next] : d));
    await api.post('/posts/reorder', { ids: next.map((p) => p.id) }).catch(() => reload());
  };
  const togglePublish = async (p: Post) => {
    const u = await api.put<Post>(`/posts/${p.id}`, { status: p.status === 'PUBLIE' ? 'BROUILLON' : 'PUBLIE' });
    setData((d) => (d ? d.map((x) => (x.id === u.id ? u : x)) : d));
  };
  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    await api.delete(`/posts/${deleting.id}`).catch(() => undefined);
    setBusy(false);
    setDeleting(null);
    reload();
  };

  return (
    <div>
      <PageHead
        docRef="Talen Shop · Communication"
        title="Annonces"
        subtitle="Les événements « À la une » et les informations « À savoir » de la boutique. Chaque annonce a sa propre page de lecture : écrivez le texte complet, choisissez la photo, ajoutez la date, le lieu et la source."
        actions={<button className="btn btn-primary" onClick={() => setEditing('new')}><Plus size={16} /> Nouvelle annonce</button>}
      />
      <div className="toolbar" style={{ marginTop: 18 }}>
        <Tabs<PostKind>
          value={kind}
          onChange={setKind}
          options={[
            { value: 'A_LA_UNE', label: 'À la une', count: (data ?? []).filter((p) => p.kind === 'A_LA_UNE').length },
            { value: 'A_SAVOIR', label: 'À savoir', count: (data ?? []).filter((p) => p.kind === 'A_SAVOIR').length },
          ]}
        />
      </div>
      <div style={{ marginTop: 16 }}>
        {loading && !data ? <Loading /> : error ? <ErrorState message={error} onRetry={reload} /> : items.length === 0 ? (
          <div className="card"><EmptyState text={`Aucune annonce « ${KIND_LABEL[kind]} ».`} /></div>
        ) : (
          <div className="photo-grid">
            {items.map((p, i) => (
              <div key={p.id} className={`photo-card ${p.status === 'PUBLIE' ? '' : 'is-hidden'}`}>
                <div className="photo-thumb">
                  <img src={siteAsset(p.imageUrl, options?.siteUrl)} alt="" loading="lazy" />
                  {p.status !== 'PUBLIE' && <Badge>Masquée</Badge>}
                </div>
                <div className="photo-body">
                  <span className="small muted">{[p.category, p.kind === 'A_LA_UNE' && p.eventDate ? fmtDate(p.eventDate) : null, p.location].filter(Boolean).join(' · ')}</span>
                  <strong>{p.title}</strong>
                  <span className="small muted">{p.description}</span>
                  {!p.body && <span className="small" style={{ color: 'var(--red)' }}>Pas encore de texte complet</span>}
                </div>
                <div className="photo-actions">
                  <button className="icon-btn" onClick={() => void move(i, -1)} disabled={i === 0} aria-label="Avancer"><ArrowUp size={14} /></button>
                  <button className="icon-btn" onClick={() => void move(i, 1)} disabled={i === items.length - 1} aria-label="Reculer"><ArrowDown size={14} /></button>
                  <button className="icon-btn" onClick={() => void togglePublish(p)} title={p.status === 'PUBLIE' ? 'Masquer' : 'Afficher'}>{p.status === 'PUBLIE' ? <EyeOff size={14} /> : <Eye size={14} />}</button>
                  <button className="icon-btn" onClick={() => setEditing(p)} aria-label="Modifier"><Pencil size={14} /></button>
                  {p.slug && p.status === 'PUBLIE' && <a className="icon-btn" href={`${options?.siteUrl ?? SITE_URL}/shop/actualites/${p.slug}`} target="_blank" rel="noreferrer" title="Voir la page sur le site"><ExternalLink size={14} /></a>}
                  <button className="icon-btn" style={{ marginLeft: 'auto', color: 'var(--red)' }} onClick={() => setDeleting(p)} aria-label="Supprimer"><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {editing && options && (
        <PostForm post={editing === 'new' ? null : editing} defaultKind={kind} options={options} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />
      )}
      {deleting && <ConfirmDialog title="Supprimer l’annonce ?" message={`« ${deleting.title} » sera retirée de la boutique.`} confirmLabel="Supprimer" danger busy={busy} onConfirm={() => void remove()} onCancel={() => setDeleting(null)} />}
    </div>
  );
}

const day = (v: string | null | undefined) => (v ? v.slice(0, 10) : '');

function PostForm({ post, defaultKind, options, onClose, onSaved }: { post: Post | null; defaultKind: PostKind; options: Options; onClose: () => void; onSaved: () => void }) {
  const [img, setImg] = useState<PickedImage | null>(post ? { url: post.imageUrl, publicId: post.imagePublicId } : null);
  const [changing, setChanging] = useState(false);
  const [f, setF] = useState({
    kind: post?.kind ?? defaultKind,
    title: post?.title ?? '',
    category: post?.category ?? '',
    description: post?.description ?? '',
    body: post?.body ?? '',
    eventDate: day(post?.eventDate),
    eventEndDate: day(post?.eventEndDate),
    eventTime: post?.eventTime ?? '',
    location: post?.location ?? '',
    sourceName: post?.sourceName ?? '',
    sourceUrl: post?.sourceUrl ?? '',
    publishedAt: day(post?.publishedAt) || new Date().toISOString().slice(0, 10),
    slug: post?.slug ?? '',
    buttonText: post?.buttonText ?? '',
    linkUrl: post?.linkUrl ?? '',
    status: post?.status ?? 'PUBLIE',
  });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isEvent = f.kind === 'A_LA_UNE';
  const words = f.body.trim() ? f.body.trim().split(/\s+/).length : 0;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!img) return setError('Choisissez une photo.');
    setBusy(true);
    setError(null);
    const t = (v: string) => v.trim() || null;
    const body = {
      kind: f.kind, status: f.status, title: f.title, imageUrl: img.url, imagePublicId: img.publicId,
      category: t(f.category), description: t(f.description), body: t(f.body),
      eventDate: isEvent ? t(f.eventDate) : null, eventEndDate: isEvent ? t(f.eventEndDate) : null, eventTime: isEvent ? t(f.eventTime) : null,
      location: t(f.location), sourceName: t(f.sourceName), sourceUrl: t(f.sourceUrl), publishedAt: t(f.publishedAt),
      buttonText: t(f.buttonText), linkUrl: t(f.linkUrl), ...(f.slug.trim() && { slug: f.slug.trim() }),
    };
    try {
      if (post) await api.put(`/posts/${post.id}`, body);
      else await api.post('/posts', body);
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  const section = (title: string) => <div className="field full" style={{ marginTop: 6 }}><strong style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: '.06em', color: 'var(--muted)' }}>{title}</strong></div>;

  return (
    <Modal
      wide
      title={post ? 'Modifier l’annonce' : 'Nouvelle annonce'}
      onClose={onClose}
      footer={<><button className="btn btn-secondary" onClick={onClose}>Annuler</button><button className="btn btn-primary" form="post-form" disabled={busy}>{busy && <Loader2 className="spin" size={15} />} Enregistrer</button></>}
    >
      {img && !changing ? (
        <div style={{ marginBottom: 14 }}>
          <img className="preview-img" src={siteAsset(img.url, options.siteUrl)} alt="" />
          <button className="btn btn-secondary btn-sm" style={{ marginTop: 8 }} onClick={() => setChanging(true)}>Changer la photo</button>
        </div>
      ) : (
        <div style={{ marginBottom: 14 }}>
          <ImagePicker folder="posts" cloudinary={options.cloudinary} onPicked={(i) => { setImg(i); setChanging(false); }} />
          <small className="field-hint">Photo en format paysage de préférence (au moins 1200 px de large). Elle sert pour la carte et en grand en haut de la page de lecture. Utilisez vos propres photos ou des photos libres de droits.</small>
        </div>
      )}
      <form id="post-form" onSubmit={submit} className="form-grid">
        <label className="field"><span>Rubrique</span>
          <select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as PostKind })}>
            <option value="A_LA_UNE">À la une (événement)</option>
            <option value="A_SAVOIR">À savoir (information)</option>
          </select>
        </label>
        <label className="field"><span>Statut</span>
          <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as Post['status'] })}>
            <option value="PUBLIE">Visible dans la boutique</option>
            <option value="BROUILLON">Masquée (brouillon)</option>
          </select>
        </label>

        {section('Carte')}
        <label className="field full"><span>Titre *</span><input required maxLength={140} value={f.title} onChange={set('title')} placeholder={isEvent ? 'Ex. FESPACO 2027 : la 30e édition se prépare' : 'Ex. Le BBDA fête ses 40 ans'} /></label>
        <label className="field"><span>Étiquette</span><input maxLength={40} value={f.category} onChange={set('category')} placeholder="Ex. Cinéma, Musique, Sport, Culture…" list="post-categories" />
          <datalist id="post-categories">{['Cinéma', 'Musique', 'Fête', 'Sport', 'Culture', 'Mémoire & culture', 'Humour', 'Économie', 'Éducation', 'Numérique'].map((c) => <option key={c} value={c} />)}</datalist>
        </label>
        <label className="field"><span>Date de publication</span><input type="date" value={f.publishedAt} onChange={set('publishedAt')} /></label>
        <label className="field full"><span>Résumé (sur la carte)</span><textarea value={f.description} maxLength={400} rows={2} onChange={set('description')} placeholder="Une ou deux phrases qui donnent envie de lire la suite." /></label>

        {isEvent && <>
          {section('Événement')}
          <label className="field"><span>Date de début</span><input type="date" value={f.eventDate} onChange={set('eventDate')} /></label>
          <label className="field"><span>Date de fin (si plusieurs jours)</span><input type="date" value={f.eventEndDate} min={f.eventDate || undefined} onChange={set('eventEndDate')} /></label>
          <label className="field"><span>Horaire</span><input maxLength={60} value={f.eventTime} onChange={set('eventTime')} placeholder="Ex. À partir de 20 h" /></label>
          <label className="field"><span>Lieu</span><input maxLength={120} value={f.location} onChange={set('location')} placeholder="Ex. SIAO, Ouagadougou" /></label>
        </>}

        {section('Page de lecture')}
        <label className="field full"><span>Texte complet de l’article</span>
          <textarea value={f.body} maxLength={20000} rows={14} onChange={set('body')} placeholder={'Écrivez l’article ici.\n\nLaissez une ligne vide entre deux paragraphes.\n\n## Commencez une ligne par ## pour un intertitre'} style={{ fontFamily: 'inherit', lineHeight: 1.55 }} />
          <small className="field-hint">{words} mot{words > 1 ? 's' : ''} · environ {Math.max(1, Math.round(words / 200))} min de lecture. Une ligne vide sépare deux paragraphes ; « ## Titre » crée un intertitre.</small>
        </label>
        {!isEvent && <label className="field full"><span>Lieu (facultatif)</span><input maxLength={120} value={f.location} onChange={set('location')} placeholder="Ex. Ouagadougou" /></label>}
        <label className="field"><span>Source (nom du média)</span><input maxLength={80} value={f.sourceName} onChange={set('sourceName')} placeholder="Ex. Lefaso.net" /></label>
        <label className="field"><span>Lien de la source</span><input value={f.sourceUrl} onChange={set('sourceUrl')} placeholder="https://…" /></label>
        <label className="field"><span>Bouton en bas de l’article (facultatif)</span><input value={f.buttonText} maxLength={40} onChange={set('buttonText')} placeholder="Ex. Acheter un billet" /></label>
        <label className="field"><span>Lien du bouton</span><input value={f.linkUrl} onChange={set('linkUrl')} placeholder="https://… ou /shop/catalogue" /></label>
        <label className="field full"><span>Adresse de la page</span><input value={f.slug} onChange={set('slug')} placeholder="Créée automatiquement à partir du titre" />
          <small className="field-hint">La page sera visible sur {(options.siteUrl ?? SITE_URL).replace(/^https?:\/\//, '')}/shop/actualites/{f.slug || '…'}</small>
        </label>
      </form>
      {error && <div className="alert" style={{ marginTop: 12 }}>{error}</div>}
    </Modal>
  );
}

/* =================================================================
   PRODUITS
   ================================================================= */

export function ProductsPage() {
  const [q, setQ] = useState('');
  const search = useDebounced(q);
  const { data, setData, loading, error, reload } = useApi(() => api.get<Product[]>('/products', { q: search }), [search]);
  const { data: options } = useApi(() => api.get<Options>('/options'), []);
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);
  const [busy, setBusy] = useState(false);
  const items = data ?? [];

  const patch = async (p: Product, body: Partial<Product>) => {
    const u = await api.put<Product>(`/products/${p.id}`, body);
    setData((d) => (d ? d.map((x) => (x.id === u.id ? u : x)) : d));
  };
  const move = async (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (search || j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    setData(next);
    await api.post('/products/reorder', { ids: next.map((p) => p.id) }).catch(() => reload());
  };
  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    await api.delete(`/products/${deleting.id}`).catch(() => undefined);
    setBusy(false);
    setDeleting(null);
    reload();
  };

  return (
    <div>
      <PageHead
        docRef="Talen Shop"
        title="Produits"
        subtitle="Les articles vendus dans la boutique. « Tendances » et « Sélection » décident dans quelle section de l’accueil boutique ils apparaissent."
        actions={<button className="btn btn-primary" onClick={() => setEditing('new')}><Plus size={16} /> Nouveau produit</button>}
      />
      <div className="toolbar" style={{ marginTop: 18 }}>
        <SearchInput value={q} onChange={setQ} placeholder="Nom, marque, catégorie…" />
      </div>
      <div className="card card-flush" style={{ marginTop: 16 }}>
        {loading && !data ? <Loading /> : error ? <ErrorState message={error} onRetry={reload} /> : items.length === 0 ? (
          <EmptyState text="Aucun produit." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th style={{ width: 56 }} /><th>Produit</th><th>Prix</th><th>Sections</th><th>Stock</th><th>Boutique</th><th style={{ width: 150 }} /></tr></thead>
              <tbody>
                {items.map((p, i) => (
                  <tr key={p.id}>
                    <td><img className="thumb thumb-contain" src={siteAsset(p.imageUrl, options?.siteUrl)} alt="" /></td>
                    <td><div className="cell-main">{p.name}</div><div className="cell-sub">{[p.brand, p.category].filter(Boolean).join(' · ')}</div></td>
                    <td className="money">{fcfa(p.price)}</td>
                    <td>
                      <div className="row" style={{ gap: 4 }}>
                        {p.inTrending && <Badge tone="blue">Tendances</Badge>}
                        {p.inSelection && <Badge tone="gold">Sélection</Badge>}
                        {!p.inTrending && !p.inSelection && <span className="muted small">Catalogue</span>}
                      </div>
                    </td>
                    <td>
                      <button className="btn btn-secondary btn-sm" onClick={() => void patch(p, { inStock: !p.inStock })}>{p.inStock ? <Badge tone="green">En stock</Badge> : <Badge tone="red">Épuisé</Badge>}</button>
                    </td>
                    <td>
                      <button className="btn btn-secondary btn-sm" onClick={() => void patch(p, { isPublished: !p.isPublished })} title="Afficher / masquer dans la boutique">
                        {p.isPublished ? <><Eye size={13} /> Visible</> : <><EyeOff size={13} /> Masqué</>}
                      </button>
                    </td>
                    <td className="right nowrap">
                      {!search && <button className="icon-btn" onClick={() => void move(i, -1)} disabled={i === 0} aria-label="Monter"><ArrowUp size={14} /></button>}
                      {!search && <button className="icon-btn" onClick={() => void move(i, 1)} disabled={i === items.length - 1} aria-label="Descendre"><ArrowDown size={14} /></button>}
                      <button className="icon-btn" onClick={() => setEditing(p)} aria-label="Modifier"><Pencil size={14} /></button>
                      <button className="icon-btn" style={{ color: 'var(--red)' }} onClick={() => setDeleting(p)} aria-label="Supprimer"><Trash2 size={14} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {editing && options && <ProductForm product={editing === 'new' ? null : editing} options={options} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
      {deleting && <ConfirmDialog title="Supprimer le produit ?" message={`« ${deleting.name} » sera retiré de la boutique. Les commandes passées gardent leur copie du produit.`} confirmLabel="Supprimer" danger busy={busy} onConfirm={() => void remove()} onCancel={() => setDeleting(null)} />}
    </div>
  );
}

function ListEditor({ items, onChange, placeholder }: { items: string[]; onChange: (v: string[]) => void; placeholder: string }) {
  return (
    <div className="list-editor">
      {items.map((v, i) => (
        <div key={i} className="row">
          <input value={v} onChange={(e) => onChange(items.map((x, k) => (k === i ? e.target.value : x)))} placeholder={placeholder} />
          <button type="button" className="icon-btn" onClick={() => onChange(items.filter((_, k) => k !== i))} aria-label="Retirer"><X size={14} /></button>
        </div>
      ))}
      <button type="button" className="btn btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => onChange([...items, ''])}><Plus size={13} /> Ajouter</button>
    </div>
  );
}

function SpecsEditor({ specs, onChange }: { specs: [string, string][]; onChange: (v: [string, string][]) => void }) {
  return (
    <div className="list-editor">
      {specs.map(([k, v], i) => (
        <div key={i} className="row">
          <input value={k} onChange={(e) => onChange(specs.map((s, j) => (j === i ? [e.target.value, s[1]] : s)))} placeholder="Ex. Stockage" style={{ maxWidth: 180 }} />
          <input value={v} onChange={(e) => onChange(specs.map((s, j) => (j === i ? [s[0], e.target.value] : s)))} placeholder="Ex. SSD 825 Go" />
          <button type="button" className="icon-btn" onClick={() => onChange(specs.filter((_, j) => j !== i))} aria-label="Retirer"><X size={14} /></button>
        </div>
      ))}
      <button type="button" className="btn btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => onChange([...specs, ['', '']])}><Plus size={13} /> Ajouter une caractéristique</button>
    </div>
  );
}

function ProductForm({ product, options, onClose, onSaved }: { product: Product | null; options: Options; onClose: () => void; onSaved: () => void }) {
  const [img, setImg] = useState<PickedImage | null>(product ? { url: product.imageUrl, publicId: product.imagePublicId } : null);
  const [changing, setChanging] = useState(false);
  const [f, setF] = useState({
    name: product?.name ?? '',
    description: product?.description ?? '',
    price: product?.price ?? 0,
    category: product?.category ?? options.productCategories[0],
    brand: product?.brand ?? '',
    tag: product?.tag ?? '',
    warranty: product?.warranty ?? 'Garantie 12 mois',
    highlights: product?.highlights ?? [],
    specs: product?.specs ?? [],
    inStock: product?.inStock ?? true,
    isPublished: product?.isPublished ?? true,
    inTrending: product?.inTrending ?? false,
    inSelection: product?.inSelection ?? false,
    sellerName: product?.sellerName ?? '',
    sellerWhatsapp: product?.sellerWhatsapp ?? '',
    unit: product?.unit ?? '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const categories = useMemo(() => (options.productCategories.includes(f.category) ? options.productCategories : [...options.productCategories, f.category]), [options, f.category]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!img) return setError('Choisissez une image du produit.');
    setBusy(true);
    setError(null);
    const body = {
      ...f,
      brand: f.brand.trim() || null,
      tag: f.tag.trim() || null,
      warranty: f.warranty.trim() || null,
      sellerName: f.sellerName.trim() || null,
      sellerWhatsapp: f.sellerWhatsapp.trim() || null,
      unit: f.unit.trim() || null,
      highlights: f.highlights.map((h) => h.trim()).filter(Boolean),
      specs: f.specs.map(([k, v]) => [k.trim(), v.trim()]).filter(([k, v]) => k && v),
      imageUrl: img.url,
      imagePublicId: img.publicId,
    };
    try {
      if (product) await api.put(`/products/${product.id}`, body);
      else await api.post('/products', body);
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <Modal
      wide
      title={product ? `Modifier « ${product.name} »` : 'Nouveau produit'}
      onClose={onClose}
      footer={<><button className="btn btn-secondary" onClick={onClose}>Annuler</button><button className="btn btn-primary" form="product-form" disabled={busy}>{busy && <Loader2 className="spin" size={15} />} Enregistrer</button></>}
    >
      {img && !changing ? (
        <div className="row" style={{ marginBottom: 14 }}>
          <img className="thumb thumb-contain" style={{ width: 110, height: 110 }} src={siteAsset(img.url, options.siteUrl)} alt="" />
          <button className="btn btn-secondary btn-sm" onClick={() => setChanging(true)}>Changer l’image</button>
          <span className="small muted">Conseil : image PNG sur fond transparent, format carré.</span>
        </div>
      ) : (
        <div style={{ marginBottom: 14 }}><ImagePicker folder="products" cloudinary={options.cloudinary} onPicked={(i) => { setImg(i); setChanging(false); }} /></div>
      )}
      <form id="product-form" onSubmit={submit} className="form-grid">
        <label className="field full"><span>Nom *</span><input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Ex. Sony PlayStation 5" /></label>
        <label className="field"><span>Prix (FCFA) *</span><input type="number" min={0} step={500} required value={f.price} onChange={(e) => setF({ ...f, price: Math.round(Number(e.target.value) || 0) })} /></label>
        <label className="field"><span>Catégorie</span>
          <select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{categories.map((c) => <option key={c}>{c}</option>)}</select>
        </label>
        <label className="field"><span>Marque</span><input value={f.brand} onChange={(e) => setF({ ...f, brand: e.target.value })} placeholder="Ex. Sony" /></label>
        <label className="field"><span>Étiquette</span><input value={f.tag} maxLength={20} onChange={(e) => setF({ ...f, tag: e.target.value })} placeholder="Ex. Nouveau, Promo (facultatif)" /></label>
        <label className="field full"><span>Description *</span><textarea required value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
        <div className="field full"><span>Points forts (affichés près du prix)</span><ListEditor items={f.highlights} onChange={(highlights) => setF({ ...f, highlights })} placeholder="Ex. Jeux en 4K avec ray tracing" /></div>
        <div className="field full"><span>Caractéristiques</span><SpecsEditor specs={f.specs} onChange={(specs) => setF({ ...f, specs })} /></div>
        <label className="field"><span>Garantie</span><input value={f.warranty} onChange={(e) => setF({ ...f, warranty: e.target.value })} /></label>
        <label className="field"><span>Unité vendue</span><input value={f.unit} maxLength={40} onChange={(e) => setF({ ...f, unit: e.target.value })} placeholder="Ex. le lot de 4, la bouteille de 50 cl" /></label>
        <div className="field full">
          <span>Vente par WhatsApp (snacks, boissons, fait maison)</span>
          <div className="form-grid" style={{ marginTop: 4 }}>
            <label className="field"><span>Prénom de la vendeuse</span><input value={f.sellerName} maxLength={60} onChange={(e) => setF({ ...f, sellerName: e.target.value })} placeholder="Ex. Awa" /></label>
            <label className="field"><span>Son numéro WhatsApp</span><input value={f.sellerWhatsapp} inputMode="tel" onChange={(e) => setF({ ...f, sellerWhatsapp: e.target.value })} placeholder="Ex. +226 70 00 00 00" /></label>
          </div>
          <small className="field-hint">Avec un numéro, le produit ne passe pas par le panier : le client touche « Commander » et écrit directement à la vendeuse, avec sa commande déjà écrite. Laissez vide pour un produit normal.</small>
        </div>
        <div className="field"><span>Affichage</span>
          <label className="check"><input type="checkbox" checked={f.isPublished} onChange={(e) => setF({ ...f, isPublished: e.target.checked })} /> Visible dans la boutique</label>
          <label className="check"><input type="checkbox" checked={f.inStock} onChange={(e) => setF({ ...f, inStock: e.target.checked })} /> En stock</label>
          <label className="check"><input type="checkbox" checked={f.inTrending} onChange={(e) => setF({ ...f, inTrending: e.target.checked })} /> Section « Nouveautés &amp; Tendances »</label>
          <label className="check"><input type="checkbox" checked={f.inSelection} onChange={(e) => setF({ ...f, inSelection: e.target.checked })} /> Section « Notre Sélection »</label>
        </div>
      </form>
      {error && <div className="alert" style={{ marginTop: 12 }}>{error}</div>}
    </Modal>
  );
}

/* =================================================================
   COMMANDES
   ================================================================= */

type OrderFilter = 'all' | 'todo' | OrderStatus;

export function OrdersPage() {
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState<OrderFilter>('all');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const search = useDebounced(q);
  const { refresh } = useCounts();
  const { data, loading, error, reload } = useApi(
    () => api.get<Paged<Order>>('/orders', { page, q: search, status: filter === 'all' ? undefined : filter }),
    [page, search, filter],
  );
  const openId = params.get('id');

  const rows = data?.items ?? [];

  return (
    <div>
      <PageHead docRef="Talen Shop" title="Commandes" subtitle="Les commandes passées sur la boutique. Cliquez sur une commande pour voir l’adresse, la position GPS et changer son statut." />
      <div className="toolbar" style={{ marginTop: 18 }}>
        <Tabs<OrderFilter>
          value={filter}
          onChange={(f) => { setFilter(f); setPage(1); }}
          options={[
            { value: 'all', label: 'Toutes' },
            { value: 'todo', label: 'À traiter' },
            { value: 'EN_PREPARATION', label: 'En préparation' },
            { value: 'EXPEDIEE', label: 'Expédiées' },
            { value: 'LIVREE', label: 'Livrées' },
            { value: 'ANNULEE', label: 'Annulées' },
          ]}
        />
        <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Référence, nom, téléphone…" />
      </div>
      <div className="card card-flush" style={{ marginTop: 16 }}>
        {loading && !data ? <Loading /> : error ? <ErrorState message={error} onRetry={reload} /> : rows.length === 0 ? (
          <EmptyState text="Aucune commande." />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Commande</th><th>Client</th><th>Articles</th><th>Total</th><th>Paiement</th><th>Statut</th></tr></thead>
                <tbody>
                  {rows.map((o) => (
                    <tr key={o.id} className="clickable" onClick={() => setParams({ id: o.id })}>
                      <td><div className="cell-main mono">{o.reference}</div><div className="cell-sub">{ago(o.createdAt)}</div></td>
                      <td><div className="cell-main">{o.customerName}</div><div className="cell-sub">{o.city}{o.district ? ` · ${o.district}` : ''}</div></td>
                      <td>{o.items.reduce((n, i) => n + i.quantity, 0)}</td>
                      <td className="money">{fcfa(o.total)}</td>
                      <td className="small">{o.paymentDetail}</td>
                      <td><StatusBadge map={ORDER_STATUS} value={o.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data && <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} />}
          </>
        )}
      </div>
      {openId && <OrderDrawer id={openId} onClose={() => setParams({})} onChanged={() => { reload(); refresh(); }} />}
    </div>
  );
}

function OrderDrawer({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const { data, setData, loading, error } = useApi(() => api.get<Order>(`/orders/${id}`), [id]);
  const { data: options } = useApi(() => api.get<Options>('/options'), []);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const update = async (body: Partial<Pick<Order, 'status' | 'adminNote'>>) => {
    setBusy(true);
    setMsg(null);
    try {
      const o = await api.patch<Order>(`/orders/${id}`, body);
      setData((d) => (d ? { ...d, ...o } : d));
      onChanged();
      setMsg('Enregistré.');
    } catch (e) {
      setMsg(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const o = data;
  const gps = o && o.latitude != null && o.longitude != null ? { lat: o.latitude, lng: o.longitude } : null;
  const waText = o ? `Bonjour ${o.customerName}, ici Talen Shop à propos de votre commande ${o.reference}.` : '';

  return (
    <Drawer
      docRef={o?.reference}
      title={o ? o.customerName : 'Commande'}
      onClose={onClose}
      footer={
        o && (
          <>
            <a className="btn btn-whatsapp" href={waTo(o.phone, waText)} target="_blank" rel="noopener noreferrer"><MessageCircle size={15} /> WhatsApp</a>
            <a className="btn btn-secondary" href={`tel:${o.phone}`}>Appeler</a>
          </>
        )
      }
    >
      {loading && !o ? <Loading /> : error || !o ? <ErrorState message={error ?? 'Commande introuvable'} /> : (
        <div className="stack">
          <div className="row">
            <StatusBadge map={ORDER_STATUS} value={o.status} />
            <span className="small muted">passée le {fmtDateTime(o.createdAt)}</span>
          </div>
          <label className="field">
            <span>Changer le statut</span>
            <select value={o.status} disabled={busy} onChange={(e) => void update({ status: e.target.value as OrderStatus })}>
              {(Object.keys(ORDER_STATUS) as OrderStatus[]).map((s) => <option key={s} value={s}>{ORDER_STATUS[s].label}</option>)}
            </select>
          </label>

          <div>
            <div className="card-title" style={{ marginBottom: 8 }}>Articles</div>
            <div className="order-items">
              {o.items.map((i) => (
                <div key={i.slug} className="order-item">
                  <img className="thumb thumb-contain" src={siteAsset(i.imageUrl, options?.siteUrl)} alt="" />
                  <div className="grow"><div className="cell-main">{i.name}</div><div className="cell-sub">{i.quantity} × {fcfa(i.price)}</div></div>
                  <span className="money">{fcfa(i.price * i.quantity)}</span>
                </div>
              ))}
            </div>
            <DL rows={[['Sous-total', fcfa(o.subtotal)], ['Livraison', o.delivery ? fcfa(o.delivery) : 'Offerte'], ['Total', <strong key="t">{fcfa(o.total)}</strong>], ['Paiement', o.paymentDetail]]} />
          </div>

          <div>
            <div className="card-title" style={{ marginBottom: 8 }}><MapPin size={15} /> Livraison</div>
            <DL
              rows={[
                ['Destinataire', `${o.customerName}${o.addressLabel ? ` (${o.addressLabel})` : ''}`],
                ['Téléphone', o.phone],
                ['Email', o.email],
                ['Ville', o.city],
                ['Quartier', o.district],
                ['Adresse', o.street],
                ['Repères', o.landmark],
                ['Compte lecteur', o.user ? `${o.user.name} (${o.user.email})` : 'Sans compte'],
              ]}
            />
            {gps && (
              <div style={{ marginTop: 10 }}>
                <iframe
                  className="mini-map"
                  title="Position de livraison"
                  loading="lazy"
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${gps.lng - 0.004},${gps.lat - 0.003},${gps.lng + 0.004},${gps.lat + 0.003}&layer=mapnik&marker=${gps.lat},${gps.lng}`}
                />
                <a className="link row" style={{ gap: 6, marginTop: 6 }} href={mapsUrl(gps.lat, gps.lng)} target="_blank" rel="noopener noreferrer"><ExternalLink size={14} /> Ouvrir dans Google Maps (itinéraire pour le livreur)</a>
              </div>
            )}
          </div>

          <label className="field">
            <span>Note interne (jamais visible par le client)</span>
            <textarea value={note ?? o.adminNote ?? ''} onChange={(e) => setNote(e.target.value)} placeholder="Ex. livré par Ibrahim, payé en espèces" />
          </label>
          <button className="btn btn-secondary" style={{ alignSelf: 'flex-start' }} disabled={busy || note === null} onClick={() => void update({ adminNote: (note ?? '').trim() || null })}>Enregistrer la note</button>
          {msg && <div className="small muted">{msg}</div>}
        </div>
      )}
    </Drawer>
  );
}

/* =================================================================
   LECTEURS (comptes du site)
   ================================================================= */

export function ReadersPage() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const search = useDebounced(q);
  const { data, setData, loading, error, reload } = useApi(() => api.get<Paged<Reader>>('/users', { page, q: search }), [page, search]);
  const [pending, setPending] = useState<Reader | null>(null);
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      const u = await api.patch<Reader>(`/users/${pending.id}/status`, { isActive: !pending.isActive });
      setData((d) => (d ? { ...d, items: d.items.map((x) => (x.id === u.id ? { ...x, isActive: u.isActive } : x)) } : d));
    } finally {
      setBusy(false);
      setPending(null);
    }
  };

  return (
    <div>
      <PageHead docRef="Communauté" title="Lecteurs" subtitle="Les personnes inscrites sur le site. Elles peuvent lire les épisodes « Membres » et suivre leurs commandes." />
      <div className="toolbar" style={{ marginTop: 18 }}>
        <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Nom ou email…" />
        {SITE_URL && <a className="btn btn-secondary btn-sm" href={SITE_URL} target="_blank" rel="noopener noreferrer"><ExternalLink size={14} /> Site public</a>}
      </div>
      <div className="card card-flush" style={{ marginTop: 16 }}>
        {loading && !data ? <Loading /> : error ? <ErrorState message={error} onRetry={reload} /> : !data?.items.length ? (
          <EmptyState text="Aucun lecteur inscrit pour l’instant." />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Lecteur</th><th>Téléphone</th><th>Inscrit le</th><th>Dernière connexion</th><th>Commandes</th><th>Compte</th></tr></thead>
                <tbody>
                  {data.items.map((u) => (
                    <tr key={u.id}>
                      <td><div className="cell-main">{u.name}</div><div className="cell-sub">{u.email}</div></td>
                      <td>{u.phone ?? '—'}</td>
                      <td className="nowrap">{fmtDate(u.createdAt)}</td>
                      <td className="nowrap">{u.lastLoginAt ? ago(u.lastLoginAt) : '—'}</td>
                      <td>{u._count.orders}</td>
                      <td>
                        <button className="btn btn-secondary btn-sm" onClick={() => setPending(u)}>
                          {u.isActive ? <StatusBadge map={{ A: { label: 'Actif', tone: 'green' } }} value="A" /> : <StatusBadge map={{ S: { label: 'Suspendu', tone: 'red' } }} value="S" />}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} />
          </>
        )}
      </div>
      {pending && (
        <ConfirmDialog
          title={pending.isActive ? 'Suspendre ce compte ?' : 'Réactiver ce compte ?'}
          message={pending.isActive ? `${pending.name} sera déconnecté et ne pourra plus se connecter.` : `${pending.name} pourra de nouveau se connecter.`}
          confirmLabel={pending.isActive ? 'Suspendre' : 'Réactiver'}
          danger={pending.isActive}
          busy={busy}
          onConfirm={() => void toggle()}
          onCancel={() => setPending(null)}
        />
      )}
    </div>
  );
}

