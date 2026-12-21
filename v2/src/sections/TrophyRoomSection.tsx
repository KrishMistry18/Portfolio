import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { CredentialEntry } from '../types/profile';
import { SectionHeader } from '../components/ui/SectionHeader';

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
  const [galleryEnabled, setGalleryEnabled] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (galleryEnabled) return;
    if (typeof window !== 'undefined' && window.location.hash === '#trophy-room') {
      setGalleryEnabled(true);
      return;
    }
    const target = sectionRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') {
      setGalleryEnabled(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setGalleryEnabled(true);
          observer.disconnect();
        }
      },
      { rootMargin: '900px 0px' }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [galleryEnabled]);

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
            <Suspense
              fallback={
                <div className="v2-cred-directory-loading" role="status">
                  Loading Trophy Room &amp; certificate gallery…
                </div>
              }
            >
              <LazyTrophyRoomGallery onOpenViewer={onOpenViewer} />
            </Suspense>
          ) : (
            <div className="v2-cred-directory-loading">
              <button
                type="button"
                className="v2-btn v2-btn-secondary"
                onClick={() => setGalleryEnabled(true)}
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
