import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { SectionHeader } from '../components/ui/SectionHeader';

const LazyLeadershipGrid = lazy(
  () => import('../components/leadership/LeadershipGrid')
);

interface LeadershipSectionProps {
  onOpenCredential: (credentialId: string, triggerEl: HTMLElement) => void;
}

export function LeadershipSection({ onOpenCredential }: LeadershipSectionProps) {
  const [loaded, setLoaded] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (loaded) return;
    if (typeof window !== 'undefined' && window.location.hash === '#leadership') {
      setLoaded(true);
      return;
    }
    const target = sectionRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') {
      setLoaded(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setLoaded(true);
          observer.disconnect();
        }
      },
      { rootMargin: '900px 0px' }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [loaded]);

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
          <Suspense
            fallback={
              <div className="v2-cred-directory-loading" role="status">
                Loading leadership records…
              </div>
            }
          >
            <LazyLeadershipGrid onOpenCredential={onOpenCredential} />
          </Suspense>
        ) : (
          <div className="v2-cred-directory-loading">
            <button
              type="button"
              className="v2-btn v2-btn-secondary"
              onClick={() => setLoaded(true)}
            >
              Load Leadership Roles
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
