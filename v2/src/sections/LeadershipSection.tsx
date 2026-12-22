import { lazy, Suspense } from 'react';
import { ChunkErrorBoundary } from '../components/ui/ChunkErrorBoundary';
import { SectionHeader } from '../components/ui/SectionHeader';
import { useLazyMount } from '../hooks/useReveal';

const LazyLeadershipGrid = lazy(
  () => import('../components/leadership/LeadershipGrid')
);

interface LeadershipSectionProps {
  onOpenCredential: (credentialId: string, triggerEl: HTMLElement) => void;
}

export function LeadershipSection({ onOpenCredential }: LeadershipSectionProps) {
  const { ref: sectionRef, loaded, activate } = useLazyMount<HTMLElement>('#leadership');

  return (
    <section
      id="leadership"
      ref={sectionRef}
      aria-labelledby="leadership-heading"
      className="v2-section"
    >
      <div className="v2-container">
        <SectionHeader
          headingId="leadership-heading"
          eyebrow="/ LEADERSHIP & COMMUNITY IMPACT"
          title="Student Engineering Leadership & Civic Impact"
          subtitle="Leadership and community service roles across technical teams, campus ambassadorship, and University of Mumbai NSS."
        />

        {loaded ? (
          <ChunkErrorBoundary label="leadership records">
            <Suspense
              fallback={
                <div className="v2-cred-directory-loading" role="status">
                  Loading leadership records…
                </div>
              }
            >
              <LazyLeadershipGrid onOpenCredential={onOpenCredential} />
            </Suspense>
          </ChunkErrorBoundary>
        ) : (
          <div className="v2-cred-directory-loading">
            <button
              type="button"
              className="v2-btn v2-btn-secondary"
              onClick={activate}
            >
              Load Leadership Roles
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
