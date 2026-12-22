import './TrophyRoomGallery.css';
import { useId, useRef, useState } from 'react';
import {
  CREDENTIAL_CATEGORY_OPTIONS,
  getCredentialCategoryCounts,
  getCredentialSummaryStats,
  getProgressiveCredentialDirectoryState,
} from '../../data/credentialSelectors';
import { profileData } from '../../data/profile';
import type { CredentialCategory, CredentialEntry } from '../../types/profile';
import { resolvePublicAsset } from '../../utils/format';
import { Badge } from '../ui/Badge';
import { CredentialCard } from './CredentialCard';
import { getCredentialTypeLabel, getCredentialTypeTone } from './credentialMeta';

interface TrophyRoomGalleryProps {
  credentials: readonly CredentialEntry[];
  onOpenViewer: (
    credentialId: string,
    triggerEl: HTMLElement,
    collectionIds?: readonly string[]
  ) => void;
}

const INITIAL_VISIBLE_COUNT = 6;

export function TrophyRoomGallery({
  credentials,
  onOpenViewer,
}: TrophyRoomGalleryProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | CredentialCategory>(
    'all'
  );
  const [showAllDirectory, setShowAllDirectory] = useState(false);
  const credGridId = useId();
  const filterButtonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const showcaseRef = useRef<HTMLDivElement | null>(null);
  const directoryRef = useRef<HTMLDivElement | null>(null);
  const toggleButtonRef = useRef<HTMLButtonElement | null>(null);

  const featuredHonors = credentials
    .filter((c) => c.featuredHonor)
    .sort((a, b) => (a.honorRank ?? 99) - (b.honorRank ?? 99));
  const showcaseItems = credentials
    .filter((c) => (c.featuredHonor || c.featuredHighlight) && Boolean(c.previewImagePath))
    .sort((a, b) => (a.honorRank ?? 99) - (b.honorRank ?? 99));

  const honorIds = featuredHonors.map((h) => h.id);
  const showcaseIds = showcaseItems.map((s) => s.id);

  const counts = getCredentialCategoryCounts(credentials);
  const summary = getCredentialSummaryStats(profileData, credentials);
  const {
    filtered,
    displayed: displayedCredentials,
    hasMore: hasMoreCredentials,
  } = getProgressiveCredentialDirectoryState(
    selectedCategory,
    showAllDirectory,
    credentials,
    INITIAL_VISIBLE_COUNT
  );
  const visibleIds = filtered
    .filter((c) => c.redactionStatus !== 'metadata-only' && Boolean(c.previewImagePath))
    .map((c) => c.id);

  const handleSelectCategory = (category: 'all' | CredentialCategory) => {
    setSelectedCategory(category);
    setShowAllDirectory(false);
  };

  const handleToggleDirectory = () => {
    setShowAllDirectory((prev) => {
      const next = !prev;
      if (!next && typeof window !== 'undefined') {
        requestAnimationFrame(() => {
          directoryRef.current?.scrollIntoView({ behavior: 'auto', block: 'start' });
          toggleButtonRef.current?.focus();
        });
      }
      return next;
    });
  };

  const scrollShowcase = (direction: -1 | 1) => {
    const track = showcaseRef.current;
    if (!track) return;
    const step = Math.max(260, Math.round(track.clientWidth * 0.72));
    track.scrollBy({ left: direction * step, behavior: 'auto' });
  };

  const handleTabKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    const count = CREDENTIAL_CATEGORY_OPTIONS.length;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      filterButtonRefs.current[(index + 1) % count]?.focus();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      filterButtonRefs.current[(index - 1 + count) % count]?.focus();
    }
  };

  return (
    <>
      <div
        className="v2-exp-summary-strip"
        role="region"
        aria-label="Credential inventory summary"
      >
        <div className="v2-exp-summary-pill">
          <strong>{summary.uniqueCredentials}</strong> Unique Credentials
        </div>
        <div className="v2-exp-summary-pill">
          <strong>{summary.verifiedCompetitionAwards}</strong> Competition Award
        </div>
        <div className="v2-exp-summary-pill">
          <strong>{summary.courseCompletions}</strong> AI &amp; Cloud Courses
        </div>
        <div className="v2-exp-summary-pill">
          <strong>{summary.professionalCompletionCredentials}</strong> Experience Completions
        </div>
        <div className="v2-exp-summary-pill">
          <strong>{summary.leadershipRecognitions}</strong> Leadership &amp; Service Records
        </div>
      </div>

      {/* Tier 1: Featured Honors */}
      <div className="v2-trophy-tier" data-testid="featured-honors-tier">
        <h3 className="v2-subsection-title">Featured Honors</h3>
        <div className="v2-cred-featured-grid">
          {featuredHonors.map((honor) => (
            <CredentialCard
              key={honor.id}
              item={honor}
              variant="featured"
              onOpenViewer={(id, trigger) => onOpenViewer(id, trigger, honorIds)}
            />
          ))}
        </div>
      </div>

      {/* Tier 2: Compact Manual Horizontal Showcase */}
      <div className="v2-trophy-tier" data-testid="certificate-showcase-tier">
        <div className="v2-showcase-head">
          <div>
            <h3 className="v2-subsection-title">Certificate Showcase</h3>
            <p className="v2-muted" style={{ margin: '0.2rem 0 0', fontSize: '0.88rem' }}>
              Highlighted certificate previews — scroll or step across items.
            </p>
          </div>
          <div className="v2-showcase-controls" role="group" aria-label="Showcase scroll controls">
            <button
              type="button"
              className="v2-btn v2-btn-secondary v2-showcase-btn"
              onClick={() => scrollShowcase(-1)}
              aria-label="Scroll showcase backward"
              data-testid="showcase-prev"
            >
              ←
            </button>
            <button
              type="button"
              className="v2-btn v2-btn-secondary v2-showcase-btn"
              onClick={() => scrollShowcase(1)}
              aria-label="Scroll showcase forward"
              data-testid="showcase-next"
            >
              →
            </button>
          </div>
        </div>

        <div
          ref={showcaseRef}
          tabIndex={0}
          aria-label="Highlighted certificates horizontal exhibition"
          className="v2-showcase-track"
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') {
              e.preventDefault();
              scrollShowcase(1);
            } else if (e.key === 'ArrowLeft') {
              e.preventDefault();
              scrollShowcase(-1);
            }
          }}
        >
          {showcaseItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className="v2-showcase-item"
              data-testid={`showcase-item-${item.id}`}
              onClick={(e) => onOpenViewer(item.id, e.currentTarget, showcaseIds)}
            >
              {item.previewImagePath ? (
                <img
                  src={resolvePublicAsset(item.previewImagePath)}
                  alt={item.altText}
                  width={item.width ?? 600}
                  height={item.height ?? 420}
                  loading="lazy"
                  decoding="async"
                  className="v2-showcase-img"
                />
              ) : null}
              <div className="v2-showcase-caption">
                <Badge tone={getCredentialTypeTone(item.credentialType)}>
                  {getCredentialTypeLabel(item.credentialType)}
                </Badge>
                <span className="v2-showcase-title">{item.title}</span>
                <span className="v2-mono-label">{item.dateLabel}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Tier 3: Certifications & Credentials Directory */}
      <div className="v2-trophy-tier">
        <div
          ref={directoryRef}
          className="v2-cred-directory-wrap"
          data-testid="credential-directory"
        >
          <div className="v2-cred-dir-head">
            <div>
              <h3 className="v2-subsection-title">Certifications &amp; Credentials</h3>
              <p className="v2-muted" style={{ margin: '0.25rem 0 0' }}>
                Co-issued bootcamp certificates are grouped per program; Anthropic Academy courses
                and FlyRank coursework are tracked without double counting.
              </p>
            </div>
            <p
              className="v2-cred-count-summary"
              aria-live="polite"
              data-testid="cred-visible-summary"
            >
              Showing {displayedCredentials.length} of {filtered.length} credentials
            </p>
          </div>

          <div
            className="v2-filter-bar"
            role="tablist"
            aria-label="Filter credentials by category"
          >
            {CREDENTIAL_CATEGORY_OPTIONS.map((option, idx) => {
              const isActive = selectedCategory === option.id;
              return (
                <button
                  key={option.id}
                  ref={(el) => {
                    filterButtonRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  data-testid={`cred-filter-${option.id}`}
                  className={`v2-filter-btn ${isActive ? 'is-active' : ''}`}
                  onClick={() => handleSelectCategory(option.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                >
                  <span>{option.label}</span>
                  <span className="v2-filter-count">{counts[option.id]}</span>
                </button>
              );
            })}
          </div>

          {displayedCredentials.length === 0 ? (
            <div className="v2-cred-empty">
              <p>No credentials match this category.</p>
            </div>
          ) : (
            <>
              <div id={credGridId} className="v2-cred-grid">
                {displayedCredentials.map((item) => (
                  <CredentialCard
                    key={item.id}
                    item={item}
                    onOpenViewer={(id, trigger) => onOpenViewer(id, trigger, visibleIds)}
                  />
                ))}
              </div>
              {hasMoreCredentials ? (
                <div className="v2-cred-toggle-wrap">
                  <button
                    ref={toggleButtonRef}
                    type="button"
                    className="v2-btn v2-btn-secondary v2-cred-toggle-btn"
                    aria-expanded={showAllDirectory}
                    aria-controls={credGridId}
                    data-testid="cred-toggle-all"
                    onClick={handleToggleDirectory}
                  >
                    {showAllDirectory
                      ? 'Show Fewer'
                      : `Show All Credentials (${filtered.length})`}
                  </button>
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </>
  );
}

export default TrophyRoomGallery;
