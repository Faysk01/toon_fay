import { AlertTriangle, ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Maximize2, Minimize2, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

/* =================================================================
   VISIONNEUSE DES PAGES D'UN ÉPISODE (espace admin)
   Clic sur une page → elle s'affiche en grand pour bien la contrôler.
   - « Ajusté » : la page entière tient à l'écran (les longues bandes défilent)
   - « Taille réelle » : pixel pour pixel, pour vérifier la netteté
   - Flèches ← → (clavier, boutons ou glissé du doigt), Échap pour fermer
   - Dimensions affichées, avec un avertissement si l'image est trop étroite
     ou trop haute pour une lecture confortable (format Webtoon : 800 px de large)
   ================================================================= */

export type ViewerPage = { url: string };

const IDEAL_WIDTH = 800;
const MIN_WIDTH = 690;
const MAX_HEIGHT = 1600;

export function PageViewer({ pages, index, src, onIndex, onClose, onMove, onRemove }: {
  pages: ViewerPage[];
  index: number;
  /** Adresse affichable d'une page (ex. siteAsset) */
  src: (url: string) => string;
  onIndex: (i: number) => void;
  onClose: () => void;
  onMove?: (from: number, to: number) => void;
  onRemove?: (i: number) => void;
}) {
  const [real, setReal] = useState(false);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const stage = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const page = pages[index];
  const count = pages.length;

  const go = (i: number) => {
    if (i >= 0 && i < count) onIndex(i);
  };

  // Nouvelle page : on remonte en haut et on recalcule ses dimensions
  useEffect(() => {
    setSize(null);
    setLoading(true);
    stage.current?.scrollTo({ top: 0, left: 0 });
  }, [page?.url]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') go(index + 1);
      else if (e.key === 'ArrowLeft') go(index - 1);
      else if (e.key.toLowerCase() === 'z') setReal((r) => !r);
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  });

  // Précharge les pages voisines pour passer de l'une à l'autre sans attente
  useEffect(() => {
    [index - 1, index + 1].forEach((i) => {
      if (pages[i]) new Image().src = src(pages[i].url);
    });
  }, [index, pages, src]);

  // La vignette de la page affichée reste visible dans la bande du bas
  useEffect(() => {
    document.querySelector('.viewer-strip .is-active')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [index]);

  if (!page) return null;

  const warnings: string[] = [];
  if (size) {
    if (size.w < MIN_WIDTH) warnings.push(`Image étroite (${size.w} px) : elle sera floue sur les grands écrans. Idéal : ${IDEAL_WIDTH} px de large.`);
    if (size.h > MAX_HEIGHT * 2) warnings.push(`Page très haute (${size.h} px) : découpez-la en morceaux d’environ 1 280 px pour un chargement plus rapide.`);
  }

  return (
    <div className="viewer" role="dialog" aria-modal="true" aria-label={`Page ${index + 1} sur ${count}`}>
      <div className="viewer-bar">
        <strong>Page {index + 1} <span className="viewer-muted">/ {count}</span></strong>
        {size && <span className="viewer-muted viewer-size">{size.w} × {size.h} px</span>}
        <div className="viewer-tools">
          <button className="viewer-btn" onClick={() => setReal((r) => !r)} title="Raccourci : Z">
            {real ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            <span>{real ? 'Ajuster à l’écran' : 'Taille réelle'}</span>
          </button>
          {onMove && (
            <>
              <button className="viewer-btn" onClick={() => { onMove(index, index - 1); go(index - 1); }} disabled={index === 0} title="Déplacer avant">
                <ArrowLeft size={16} /><span>Avant</span>
              </button>
              <button className="viewer-btn" onClick={() => { onMove(index, index + 1); go(index + 1); }} disabled={index === count - 1} title="Déplacer après">
                <ArrowRight size={16} /><span>Après</span>
              </button>
            </>
          )}
          {onRemove && (
            <button
              className="viewer-btn viewer-danger"
              onClick={() => {
                onRemove(index);
                if (count <= 1) onClose();
                else if (index === count - 1) onIndex(index - 1);
              }}
              title="Retirer cette page"
            >
              <Trash2 size={16} /><span>Retirer</span>
            </button>
          )}
          <button className="viewer-btn viewer-close" onClick={onClose} aria-label="Fermer (Échap)"><X size={18} /></button>
        </div>
      </div>

      {warnings.length > 0 && (
        <div className="viewer-warn">
          {warnings.map((w) => <span key={w}><AlertTriangle size={14} /> {w}</span>)}
        </div>
      )}

      <div
        ref={stage}
        className={`viewer-stage ${real ? 'is-real' : ''}`}
        onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
        onTouchEnd={(e) => {
          const t = touch.current;
          touch.current = null;
          if (!t || real) return;
          const dx = e.changedTouches[0].clientX - t.x;
          const dy = e.changedTouches[0].clientY - t.y;
          if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? index + 1 : index - 1);
        }}
      >
        {loading && <div className="viewer-loading">Chargement…</div>}
        <img
          key={page.url}
          src={src(page.url)}
          alt={`Page ${index + 1}`}
          onLoad={(e) => { setSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight }); setLoading(false); }}
          onError={() => setLoading(false)}
          onDoubleClick={() => setReal((r) => !r)}
          draggable={false}
        />
      </div>

      {index > 0 && <button className="viewer-nav viewer-prev" onClick={() => go(index - 1)} aria-label="Page précédente"><ChevronLeft size={28} /></button>}
      {index < count - 1 && <button className="viewer-nav viewer-next" onClick={() => go(index + 1)} aria-label="Page suivante"><ChevronRight size={28} /></button>}

      <div className="viewer-strip">
        {pages.map((p, i) => (
          <button key={`${p.url}-${i}`} className={i === index ? 'is-active' : ''} onClick={() => go(i)} aria-label={`Page ${i + 1}`}>
            <img src={src(p.url)} alt="" loading="lazy" />
            <span>{i + 1}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
