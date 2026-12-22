import './CertificateViewerModal.css';
import { useEffect, useId, useRef, useState } from 'react';
import type { CredentialEntry } from '../../types/profile';
import { resolvePublicAsset } from '../../utils/format';
import { Badge } from '../ui/Badge';
import {
  getCredentialCategoryLabel,
  getCredentialTypeLabel,
  getCredentialTypeTone,
  getEvidenceStatusLabel,
} from './credentialMeta';

interface CertificateViewerModalProps {
  credentials: readonly CredentialEntry[];
  activeId: string;
  collectionIds?: readonly string[];
  onSelectId: (id: string) => void;
  onClose: () => void;
}

const ZOOM_STEPS = [1, 1.5, 2.2] as const;

export function CertificateViewerModal({
  credentials,
  activeId,
  collectionIds,
  onSelectId,
  onClose,
}: CertificateViewerModalProps) {
  const titleId = useId();
  const descId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    dragging: boolean;
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
  }>({ dragging: false, startX: 0, startY: 0, scrollLeft: 0, scrollTop: 0 });

  const [variantIndex, setVariantIndex] = useState(0);
  const [zoomIndex, setZoomIndex] = useState(0);
  const [imgStatus, setImgStatus] = useState<'loading' | 'loaded' | 'error'>('loading');

  const activeCollection =
    collectionIds && collectionIds.length > 0
      ? collectionIds
          .map((id) => credentials.find((c) => c.id === id))
          .filter((c): c is CredentialEntry => Boolean(c))
      : credentials.filter(
          (c) => c.redactionStatus !== 'metadata-only' && Boolean(c.previewImagePath)
        );

  const currentIdx = Math.max(
    0,
    activeCollection.findIndex((c) => c.id === activeId)
  );
  const activeItem = activeCollection[currentIdx] ?? credentials.find((c) => c.id === activeId);
  const variants = activeItem?.variants ?? [];
  const activeVariant = variants[variantIndex] ?? null;

  const displayImageRel =
    activeVariant?.viewerImagePath ??
    activeVariant?.previewImagePath ??
    activeItem?.viewerImagePath ??
    activeItem?.previewImagePath;

  const displayWidth = activeVariant?.width ?? activeItem?.width ?? 1200;
  const displayHeight = activeVariant?.height ?? activeItem?.height ?? 850;
  const zoomScale = ZOOM_STEPS[zoomIndex];

  useEffect(() => {
    setVariantIndex(0);
    setZoomIndex(0);
    setImgStatus('loading');
    if (viewportRef.current) {
      viewportRef.current.scrollTop = 0;
      viewportRef.current.scrollLeft = 0;
    }
  }, [activeId]);

  useEffect(() => {
    setImgStatus('loading');
  }, [displayImageRel]);

  useEffect(() => {
    closeBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === 'ArrowLeft' && activeCollection.length > 1) {
        const targetTag = (event.target as HTMLElement | null)?.tagName;
        if (targetTag !== 'DIV') {
          event.preventDefault();
          const prevIdx =
            (currentIdx - 1 + activeCollection.length) % activeCollection.length;
          onSelectId(activeCollection[prevIdx].id);
        }
        return;
      }

      if (event.key === 'ArrowRight' && activeCollection.length > 1) {
        const targetTag = (event.target as HTMLElement | null)?.tagName;
        if (targetTag !== 'DIV') {
          event.preventDefault();
          const nextIdx = (currentIdx + 1) % activeCollection.length;
          onSelectId(activeCollection[nextIdx].id);
        }
        return;
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [activeCollection, currentIdx, onClose, onSelectId]);

  if (!activeItem) return null;

  const hasPrevNext = activeCollection.length > 1;
  const goPrev = () => {
    const prevIdx = (currentIdx - 1 + activeCollection.length) % activeCollection.length;
    onSelectId(activeCollection[prevIdx].id);
  };
  const goNext = () => {
    const nextIdx = (currentIdx + 1) % activeCollection.length;
    onSelectId(activeCollection[nextIdx].id);
  };

  return (
    <div
      className="v2-cert-modal-backdrop"
      data-testid="certificate-viewer-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className="v2-cert-modal"
        data-testid="certificate-viewer-modal"
      >
        <div className="v2-cert-modal-head">
          <div className="v2-cert-modal-title-wrap">
            <div className="v2-tag-row">
              <Badge tone={getCredentialTypeTone(activeItem.credentialType)}>
                {getCredentialTypeLabel(activeItem.credentialType)}
              </Badge>
              <Badge tone="neutral">{getCredentialCategoryLabel(activeItem.category)}</Badge>
              {hasPrevNext ? (
                <span className="v2-mono-label">
                  {currentIdx + 1} / {activeCollection.length}
                </span>
              ) : null}
            </div>
            <h2 id={titleId} className="v2-cert-modal-title">
              {activeItem.title}
            </h2>
            <p className="v2-card-sub" style={{ margin: 0 }}>
              {activeVariant ? activeVariant.coIssuer : activeItem.issuer} ·{' '}
              {activeItem.dateLabel}
            </p>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            className="v2-btn v2-btn-secondary v2-cert-close-btn"
            onClick={onClose}
            aria-label="Close certificate viewer"
            data-testid="certificate-viewer-close"
          >
            ✕ Close
          </button>
        </div>

        <div className="v2-cert-toolbar" role="group" aria-label="Certificate viewer controls">
          <div className="v2-cert-toolbar-group">
            <button
              type="button"
              className="v2-btn v2-btn-secondary v2-cert-ctrl-btn"
              onClick={goPrev}
              disabled={!hasPrevNext}
              data-testid="certificate-viewer-prev"
            >
              ← Prev
            </button>
            <button
              type="button"
              className="v2-btn v2-btn-secondary v2-cert-ctrl-btn"
              onClick={goNext}
              disabled={!hasPrevNext}
              data-testid="certificate-viewer-next"
            >
              Next →
            </button>
          </div>

          <div className="v2-cert-toolbar-group">
            <button
              type="button"
              className="v2-btn v2-btn-secondary v2-cert-ctrl-btn"
              data-testid="certificate-viewer-zoom-out"
              onClick={() => setZoomIndex((z) => Math.max(0, z - 1))}
              disabled={zoomIndex === 0}
              aria-label="Zoom out certificate"
            >
              −
            </button>
            <span className="v2-mono-label" data-testid="certificate-viewer-zoom-label">
              {Math.round(zoomScale * 100)}%
            </span>
            <button
              type="button"
              className="v2-btn v2-btn-secondary v2-cert-ctrl-btn"
              data-testid="certificate-viewer-zoom-in"
              onClick={() => setZoomIndex((z) => Math.min(ZOOM_STEPS.length - 1, z + 1))}
              disabled={zoomIndex === ZOOM_STEPS.length - 1}
              aria-label="Zoom in certificate"
            >
              +
            </button>
            {zoomIndex > 0 ? (
              <button
                type="button"
                className="v2-btn v2-btn-secondary v2-cert-ctrl-btn"
                onClick={() => setZoomIndex(0)}
                data-testid="certificate-viewer-zoom-reset"
              >
                Reset Fit
              </button>
            ) : null}
          </div>
        </div>

        {variants.length > 1 ? (
          <div
            className="v2-cert-variant-bar"
            role="tablist"
            aria-label="Co-issuer certificate variants"
          >
            {variants.map((v, idx) => (
              <button
                key={v.id}
                type="button"
                role="tab"
                aria-selected={idx === variantIndex}
                data-testid={`variant-tab-${v.id}`}
                className={`v2-filter-btn ${idx === variantIndex ? 'is-active' : ''}`}
                onClick={() => {
                  setVariantIndex(idx);
                  setZoomIndex(0);
                }}
              >
                {v.coIssuer}
              </button>
            ))}
          </div>
        ) : null}

        <div
          ref={viewportRef}
          role="region"
          tabIndex={0}
          aria-label={
            zoomScale > 1
              ? 'Zoomed certificate preview — drag or scroll to pan'
              : 'Certificate preview image'
          }
          className={`v2-cert-viewport ${zoomScale > 1 ? 'is-zoomed' : ''}`}
          onPointerDown={(e) => {
            if (zoomScale <= 1 || !viewportRef.current) return;
            dragStateRef.current = {
              dragging: true,
              startX: e.clientX,
              startY: e.clientY,
              scrollLeft: viewportRef.current.scrollLeft,
              scrollTop: viewportRef.current.scrollTop,
            };
          }}
          onPointerMove={(e) => {
            if (!dragStateRef.current.dragging || !viewportRef.current) return;
            const dx = e.clientX - dragStateRef.current.startX;
            const dy = e.clientY - dragStateRef.current.startY;
            viewportRef.current.scrollLeft = dragStateRef.current.scrollLeft - dx;
            viewportRef.current.scrollTop = dragStateRef.current.scrollTop - dy;
          }}
          onPointerUp={() => {
            dragStateRef.current.dragging = false;
          }}
          onPointerCancel={() => {
            dragStateRef.current.dragging = false;
          }}
        >
          {displayImageRel ? (
            <>
              {imgStatus === 'loading' ? (
                <p className="v2-muted" role="status" style={{ padding: '2rem' }}>
                  Loading redacted certificate preview…
                </p>
              ) : null}
              {imgStatus === 'error' ? (
                <div className="v2-cert-error" role="alert">
                  <p>Unable to load certificate preview image.</p>
                </div>
              ) : null}
              <img
                src={resolvePublicAsset(displayImageRel)}
                alt={activeItem.altText}
                width={displayWidth}
                height={displayHeight}
                onLoad={() => setImgStatus('loaded')}
                onError={() => setImgStatus('error')}
                className="v2-cert-viewer-img"
                style={{
                  width: zoomScale > 1 ? `${Math.round(zoomScale * 100)}%` : undefined,
                  maxWidth: zoomScale > 1 ? 'none' : undefined,
                  display: imgStatus === 'error' ? 'none' : 'block',
                }}
              />
            </>
          ) : (
            <div className="v2-cert-error">
              <p>Metadata-only credential record — public image preview unavailable.</p>
            </div>
          )}
        </div>

        <div
          id={descId}
          role="region"
          tabIndex={0}
          aria-label="Certificate details and redaction notes"
          className="v2-cert-modal-meta"
        >
          <p className="v2-cert-summary" style={{ margin: 0 }}>
            {activeItem.summary}
          </p>
          <div className="v2-cert-meta-grid">
            <span>
              <strong>Evidence:</strong>{' '}
              {getEvidenceStatusLabel(activeItem.evidenceStatus)}
            </span>
            {activeItem.relatedEvent ? (
              <span>
                <strong>Program / Event:</strong> {activeItem.relatedEvent}
              </span>
            ) : null}
            {activeItem.projectName ? (
              <span>
                <strong>Entry Project:</strong> {activeItem.projectName}
              </span>
            ) : null}
            {activeItem.eventDateLabel ? (
              <span>
                <strong>Camp / Field Details:</strong> {activeItem.eventDateLabel}
              </span>
            ) : null}
          </div>
          {activeItem.redactionNote ? (
            <p className="v2-cred-note" style={{ margin: 0 }}>
              <strong>Privacy Redaction:</strong> {activeItem.redactionNote}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default CertificateViewerModal;
