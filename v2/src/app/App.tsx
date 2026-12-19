import { lazy, Suspense, useEffect, useRef } from 'react';
import { AppShell } from '../components/layout/AppShell';
import { profileData } from '../data/profile';
import { useDocumentMetadata } from '../hooks/useDocumentMetadata';
import { useProjectRouter } from '../hooks/useProjectRouter';
import { useTheme } from '../hooks/useTheme';
import { AboutSection } from '../sections/AboutSection';
import { ActivityBoundary } from '../sections/ActivityBoundary';
import { ContactSection } from '../sections/ContactSection';
import { CredentialsSummary } from '../sections/CredentialsSummary';
import { CurrentFocusSection } from '../sections/CurrentFocusSection';
import { ExperienceFoundation } from '../sections/ExperienceFoundation';
import { HeroSection } from '../sections/HeroSection';
import { InteractiveLabSection } from '../sections/InteractiveLabSection';
import { JourneyTimeline } from '../sections/JourneyTimeline';
import { LeadershipSection } from '../sections/LeadershipSection';
import { ProjectsSection } from '../sections/ProjectsSection';
import { SkillsSection } from '../sections/SkillsSection';

const CaseStudyView = lazy(
  () => import('../components/projects/CaseStudyView')
);

export function App() {
  const {
    activeProject,
    isInvalidSlug,
    requestedSlug,
    closeCaseStudy,
  } = useProjectRouter();
  useDocumentMetadata(activeProject);
  const { theme, toggleTheme } = useTheme();
  const prevInCaseStudyRef = useRef(false);

  useEffect(() => {
    const wasInCaseStudy = prevInCaseStudyRef.current;
    prevInCaseStudyRef.current = Boolean(activeProject);

    if (!activeProject && (wasInCaseStudy || isInvalidSlug)) {
      const hash = window.location.hash;
      const targetId = isInvalidSlug
        ? 'work'
        : hash.startsWith('#') && !hash.startsWith('#/')
          ? hash.slice(1)
          : null;
      if (targetId) {
        window.requestAnimationFrame(() => {
          document.getElementById(targetId)?.scrollIntoView({ behavior: 'auto' });
        });
      }
    }
  }, [activeProject, isInvalidSlug]);

  return (
    <AppShell
      profile={profileData.profile}
      contact={profileData.contact}
      theme={theme}
      onToggleTheme={toggleTheme}
      forceActiveId={activeProject ? 'work' : undefined}
    >
      {activeProject ? (
        <Suspense
          fallback={
            <section className="v2-section">
              <div className="v2-container">
                <p className="v2-muted">Loading case study…</p>
              </div>
            </section>
          }
        >
          <CaseStudyView
            project={activeProject}
            onBackToWork={closeCaseStudy}
          />
        </Suspense>
      ) : (
        <>
          <HeroSection />
          <AboutSection />
          <CurrentFocusSection />
          <JourneyTimeline />
          <ProjectsSection
            invalidSlug={isInvalidSlug ? requestedSlug : null}
            onDismissInvalidRoute={() => closeCaseStudy()}
          />
          <ExperienceFoundation />
          <SkillsSection />
          <InteractiveLabSection />
          <LeadershipSection />
          <CredentialsSummary />
          <ActivityBoundary />
          <ContactSection />
        </>
      )}
    </AppShell>
  );
}
