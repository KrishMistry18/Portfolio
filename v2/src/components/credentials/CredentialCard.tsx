import type { CredentialEntry } from '../../types/profile';
import { resolvePublicAsset } from '../../utils/format';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { getCredentialTypeLabel, getCredentialTypeTone } from './credentialMeta';

interface CredentialCardProps {
  item: CredentialEntry;
  variant?: 'featured' | 'directory';
  onOpenViewer: (credentialId: string, triggerEl: HTMLElement) => void;
}

export function CredentialCard({
  item,
  variant = 'directory',
  onOpenViewer,
}: CredentialCardProps) {
  const hasPreview =
    item.redactionStatus !== 'metadata-only' && Boolean(item.previewImagePath);
  const typeTone = getCredentialTypeTone(item.credentialType);
  const typeLabel = getCredentialTypeLabel(item.credentialType);

  return (
    <Card
      elevated={variant === 'featured'}
      className={`v2-cred-card ${variant === 'featured' ? 'is-featured' : ''}`}
      data-testid={`credential-card-${item.id}`}
    >
      {hasPreview && item.previewImagePath ? (
        <div className="v2-cred-thumb-frame">
          <img
            src={resolvePublicAsset(item.previewImagePath)}
            alt={item.altText}
            width={item.width ?? 800}
            height={item.height ?? 560}
            loading="lazy"
            decoding="async"
            className="v2-cred-thumb-img"
          />
        </div>
      ) : (
        <div className="v2-cred-thumb-placeholder" aria-hidden="true">
          <span className="v2-mono-label">Certificate Record</span>
        </div>
      )}

      <div className="v2-cred-body">
        <div className="v2-tag-row">
          <Badge tone={typeTone}>{typeLabel}</Badge>
          {item.groupedVariantCount > 1 ? (
            <Badge tone="neutral">{item.groupedVariantCount} variants</Badge>
          ) : null}
        </div>

        <h3 className="v2-card-title">{item.title}</h3>
        <p className="v2-card-sub">
          {item.issuer} · {item.dateLabel}
        </p>

        {variant === 'directory' ? (
          <p className="v2-cred-summary">{item.summary}</p>
        ) : item.projectName ? (
          <p className="v2-cred-summary">
            Project: <strong>{item.projectName === 'HistoryGate' ? 'HistoryGate (now HeritageGuide)' : item.projectName}</strong>
          </p>
        ) : null}

        <div className="v2-cred-actions">
          {hasPreview ? (
            <button
              type="button"
              className="v2-btn v2-btn-secondary v2-cred-inspect-btn"
              data-testid={`inspect-credential-${item.id}`}
              onClick={(e) => onOpenViewer(item.id, e.currentTarget)}
            >
              {item.groupedVariantCount > 1
                ? `View (${item.groupedVariantCount} Variants)`
                : 'View Certificate'}
            </button>
          ) : (
            <span className="v2-cred-metadata-only">
              Preview unavailable
            </span>
          )}
        </div>
      </div>
    </Card>
  );
}
