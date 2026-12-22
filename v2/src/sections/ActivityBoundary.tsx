import { lazy, Suspense } from 'react';
import type { ThemeMode } from '../hooks/useTheme';
import { Card } from '../components/ui/Card';
import { ChunkErrorBoundary } from '../components/ui/ChunkErrorBoundary';
import { SectionHeader } from '../components/ui/SectionHeader';
import { useLazyMount } from '../hooks/useReveal';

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
  const { ref: sectionRef, loaded: activated, activate } = useLazyMount<HTMLElement>(
    '#activity',
    '550px 0px',
    false
  );

  return (
    <section
      id="activity"
      ref={sectionRef}
      aria-labelledby="activity-heading"
      className="v2-section v2-activity-section"
    >
      {activated ? (
        <ChunkErrorBoundary label="Developer Activity dashboard">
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
        </ChunkErrorBoundary>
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
              onClick={activate}
            >
              Load Developer Activity Dashboard
            </button>
          </Card>
        </div>
      )}
    </section>
  );
}
