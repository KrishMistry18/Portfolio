import { lazy, Suspense } from 'react';
import type { CredentialEntry } from '../types/profile';
import { ChunkErrorBoundary } from '../components/ui/ChunkErrorBoundary';
import { SectionHeader } from '../components/ui/SectionHeader';
import { useLazyMount } from '../hooks/useReveal';

const LazyTrophyRoomGallery = lazy(async () => {
  const [{ TrophyRoomGallery }, credsModule] = await Promise.all([
    import('../components/credentials/TrophyRoomGallery'),
    import('../data/public-credentials.generated.json'),
  ]);
  const list = credsModule.default as CredentialEntry[];
  return {
    default: function LoadedGallery({
      onOpenViewer,
    }: {
      onOpenViewer: (
        credentialId: string,
        triggerEl: HTMLElement,
        collectionIds?: readonly string[]
      ) => void;
    }) {
      return <TrophyRoomGallery credentials={list} onOpenViewer={onOpenViewer} />;
    },
  };
});

interface TrophyRoomSectionProps {
  onOpenViewer: (
    credentialId: string,
    triggerEl: HTMLElement,
    collectionIds?: readonly string[]
  ) => void;
}

export function TrophyRoomSection({ onOpenViewer }: TrophyRoomSectionProps) {
  const { ref: sectionRef, loaded: galleryEnabled, activate } = useLazyMount<HTMLElement>('#trophy-room');

  return (
    <section
      id="trophy-room"
      ref={sectionRef}
      aria-labelledby="trophy-room-heading"
      className="v2-section"
    >
      <div className="v2-container">
        <SectionHeader
          headingId="trophy-room-heading"
          eyebrow="/ ACHIEVEMENTS & CERTIFICATIONS"
          title="Achievements & Certifications"
          subtitle="Competition awards, campus leadership recognitions, and selected course and internship certificates."
        />

        <div className="v2-trophy-tier">
          {galleryEnabled ? (
            <ChunkErrorBoundary label="Achievements & Certifications gallery">
              <Suspense
                fallback={
                  <div className="v2-cred-directory-loading" role="status">
                    Loading certificates…
                  </div>
                }
              >
                <LazyTrophyRoomGallery onOpenViewer={onOpenViewer} />
              </Suspense>
            </ChunkErrorBoundary>
          ) : (
            <div className="v2-cred-directory-loading">
              <button
                type="button"
                className="v2-btn v2-btn-secondary"
                onClick={activate}
                data-testid="load-credential-directory"
              >
                Load Achievements &amp; Certifications
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
