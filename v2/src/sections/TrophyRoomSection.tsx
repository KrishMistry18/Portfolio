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
          eyebrow="/ TROPHY ROOM & CERTIFICATIONS"
          title="Honors, Competitions & Credentials"
          subtitle="Selected competition awards, campus leadership recognitions, and redacted certificate previews organized without duplicate counting."
        />

        <div className="v2-trophy-tier">
          {galleryEnabled ? (
            <ChunkErrorBoundary label="Trophy Room & certificate gallery">
              <Suspense
                fallback={
                  <div className="v2-cred-directory-loading" role="status">
                    Loading Trophy Room &amp; certificate gallery…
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
                Explore Verified Credentials
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
