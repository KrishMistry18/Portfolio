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
import { CredentialCard } from './CredentialCard';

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
  const directoryRef = useRef<HTMLDivElement | null>(null);
  const toggleButtonRef = useRef<HTMLButtonElement | null>(null);

  const featuredHonors = credentials
    .filter((c) => c.featuredHonor)
    .sort((a, b) => (a.honorRank ?? 99) - (b.honorRank ?? 99))
    .slice(0, 4);

  const honorIds = featuredHonors.map((h) => h.id);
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
        className="v2-cred-summary-line"
        role="region"
        aria-label="Achievements and certifications summary"
      >
        <span>
          <strong>{summary.uniqueCredentials}</strong> Unique Credentials
        </span>
        <span aria-hidden="true" className="v2-cred-summary-sep">·</span>
        <span>
          <strong>{summary.courseCompletions}</strong> AI &amp; Cloud Courses
        </span>
        <span aria-hidden="true" className="v2-cred-summary-sep">·</span>
        <span>
          <strong>{summary.professionalCompletionCredentials}</strong> Experience Completions
        </span>
      </div>

      {/* Featured Achievements (4 highlighted honors) */}
      <div className="v2-trophy-tier" data-testid="featured-honors-tier">
        <h3 className="v2-subsection-title">Featured Achievements</h3>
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

      {/* Complete Certificate Gallery with progressive disclosure */}
      <div className="v2-trophy-tier">
        <div
          ref={directoryRef}
          className="v2-cred-directory-wrap"
          data-testid="credential-directory"
        >
          <div className="v2-cred-dir-head">
            <div>
              <h3 className="v2-subsection-title">Certificate Gallery</h3>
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
