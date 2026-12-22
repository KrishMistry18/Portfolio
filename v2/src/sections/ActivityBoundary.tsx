import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { ThemeMode } from '../hooks/useTheme';
import { Card } from '../components/ui/Card';
import { SectionHeader } from '../components/ui/SectionHeader';

const LazyCodeActivitySection = lazy(
  () => import('./CodeActivitySection')
);

interface ActivityBoundaryProps {
  theme?: ThemeMode;
  githubProfileUrl?: string;
}

export function ActivityBoundary({
  theme = 'dark',
  githubProfileUrl = 'https://github.com/KrishMistry18',
}: ActivityBoundaryProps) {
  const [activated, setActivated] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (activated) return;
    if (typeof window !== 'undefined' && window.location.hash === '#activity') {
      setActivated(true);
      return;
    }
    const target = sectionRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setActivated(true);
          observer.disconnect();
        }
      },
      { rootMargin: '550px 0px' }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [activated]);

  return (
    <section
      id="activity"
      ref={sectionRef}
      aria-labelledby="activity-heading"
      className="v2-section v2-activity-section"
    >
      {activated ? (
        <Suspense
          fallback={
            <div className="v2-container">
              <SectionHeader
                headingId="activity-heading"
                eyebrow="/ DEVELOPER ACTIVITY"
                title="GitHub & LeetCode Activity"
              />
              <Card elevated>
                <p className="v2-muted" role="status">
                  Loading Developer Activity dashboard…
                </p>
              </Card>
            </div>
          }
        >
          <LazyCodeActivitySection
            theme={theme}
            githubProfileUrl={githubProfileUrl}
          />
        </Suspense>
      ) : (
        <div className="v2-container">
          <SectionHeader
            headingId="activity-heading"
            eyebrow="/ DEVELOPER ACTIVITY"
            title="GitHub & LeetCode Activity"
            subtitle="Deferred until scroll proximity or explicit request to keep initial homepage load lean."
          />
          <Card elevated className="v2-activity-deferred-card">
            <button
              type="button"
              className="v2-btn v2-btn-secondary"
              data-testid="load-activity-btn"
              onClick={() => setActivated(true)}
            >
              Load Developer Activity Dashboard
            </button>
          </Card>
        </div>
      )}
    </section>
  );
}
