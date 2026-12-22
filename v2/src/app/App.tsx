import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { AppShell } from '../components/layout/AppShell';
import { ChunkErrorBoundary } from '../components/ui/ChunkErrorBoundary';
import { profileData } from '../data/profile';
import { AssistantLauncher } from '../features/assistant/AssistantLauncher';
import { useDocumentMetadata } from '../hooks/useDocumentMetadata';
import { useProjectRouter } from '../hooks/useProjectRouter';
import { useTheme } from '../hooks/useTheme';
import { AboutSection } from '../sections/AboutSection';
import { ActivityBoundary } from '../sections/ActivityBoundary';
import { ContactSection } from '../sections/ContactSection';
import { CurrentFocusSection } from '../sections/CurrentFocusSection';
import { ExperienceSection } from '../sections/ExperienceSection';
import { HeroSection } from '../sections/HeroSection';
import { InteractiveLabSection } from '../sections/InteractiveLabSection';
import { JourneyTimeline } from '../sections/JourneyTimeline';
import { LeadershipSection } from '../sections/LeadershipSection';
import { ProjectsSection } from '../sections/ProjectsSection';
import { SkillsSection } from '../sections/SkillsSection';
import { TrophyRoomSection } from '../sections/TrophyRoomSection';
import type { CredentialEntry } from '../types/profile';

const CaseStudyView = lazy(
  () => import('../components/projects/CaseStudyView')
);

const LazyResumePreviewModal = lazy(
  () => import('../components/resume/ResumePreviewModal')
);

const LazyViewerWithData = lazy(async () => {
  const [{ CertificateViewerModal }, credsModule] = await Promise.all([
    import('../components/credentials/CertificateViewerModal'),
    import('../data/public-credentials.generated.json'),
  ]);
  const allCredentials = credsModule.default as CredentialEntry[];
  return {
    default: function LoadedViewer({
      activeId,
      collectionIds,
      onSelectId,
      onClose,
    }: {
      activeId: string;
      collectionIds?: readonly string[];
      onSelectId: (id: string) => void;
      onClose: () => void;
    }) {
      return (
        <CertificateViewerModal
          credentials={allCredentials}
          activeId={activeId}
          collectionIds={collectionIds}
          onSelectId={onSelectId}
          onClose={onClose}
        />
      );
    },
  };
});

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

  const [viewerState, setViewerState] = useState<{
    credentialId: string;
    collectionIds?: readonly string[];
  } | null>(null);
  const [resumeOpen, setResumeOpen] = useState(false);
  const returnFocusElRef = useRef<HTMLElement | null>(null);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantActivated, setAssistantActivated] = useState(false);
  const [isMobileSheet, setIsMobileSheet] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width: 639px)').matches
      : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 639px)');
    const sync = () => setIsMobileSheet(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    const onOpenAssistant = () => {
      setAssistantActivated(true);
      setAssistantOpen(true);
    };
    window.addEventListener('v2:open-assistant', onOpenAssistant);
    return () => {
      mq.removeEventListener('change', sync);
      window.removeEventListener('v2:open-assistant', onOpenAssistant);
    };
  }, []);

  const [routeDismissTick, setRouteDismissTick] = useState(0);

  // Dismiss incompatible overlays when route/hash changes
  useEffect(() => {
    const dismissOnRouteChange = () => {
      setViewerState(null);
      setResumeOpen(false);
      setRouteDismissTick((t) => t + 1);
      if (isMobileSheet) {
        setAssistantOpen(false);
      }
    };
    window.addEventListener('hashchange', dismissOnRouteChange);
    window.addEventListener('popstate', dismissOnRouteChange);
    return () => {
      window.removeEventListener('hashchange', dismissOnRouteChange);
      window.removeEventListener('popstate', dismissOnRouteChange);
    };
  }, [isMobileSheet]);

  const openCredentialViewer = useCallback(
    (
      credentialId: string,
      triggerEl: HTMLElement,
      collectionIds?: readonly string[]
    ) => {
      returnFocusElRef.current = triggerEl;
      setResumeOpen(false);
      setViewerState({ credentialId, collectionIds });
    },
    []
  );

  const openResumeModal = useCallback((triggerEl: HTMLElement) => {
    returnFocusElRef.current = triggerEl;
    setViewerState(null);
    setResumeOpen(true);
  }, []);

  const restoreModalFocus = useCallback(() => {
    const el = returnFocusElRef.current;
    returnFocusElRef.current = null;
    if (el) window.requestAnimationFrame(() => el.focus());
  }, []);

  const closeResumeModal = useCallback(() => {
    setResumeOpen(false);
    restoreModalFocus();
  }, [restoreModalFocus]);

  const closeCredentialViewer = useCallback(() => {
    setViewerState(null);
    restoreModalFocus();
  }, [restoreModalFocus]);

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

  const modalFallback = (label: string) => (
    <div className="v2-cert-modal-backdrop" role="status">
      <div className="v2-cert-modal v2-cert-modal-loading">Loading {label}…</div>
    </div>
  );

  const modalOverlay = viewerState ? (
    <ChunkErrorBoundary label="redacted certificate preview">
      <Suspense fallback={modalFallback('redacted certificate preview')}>
        <LazyViewerWithData
          activeId={viewerState.credentialId}
          collectionIds={viewerState.collectionIds}
          onSelectId={(id) =>
            setViewerState((prev) => (prev ? { ...prev, credentialId: id } : null))
          }
          onClose={closeCredentialViewer}
        />
      </Suspense>
    </ChunkErrorBoundary>
  ) : resumeOpen ? (
    <ChunkErrorBoundary label="résumé preview">
      <Suspense fallback={modalFallback('résumé preview')}>
        <LazyResumePreviewModal
          resume={profileData.resume}
          onClose={closeResumeModal}
        />
      </Suspense>
    </ChunkErrorBoundary>
  ) : null;

  return (
    <AppShell
      profile={profileData.profile}
      contact={profileData.contact}
      theme={theme}
      onToggleTheme={toggleTheme}
      forceActiveId={activeProject ? 'work' : undefined}
      routeDismissKey={routeDismissTick}
      modalOpen={Boolean(viewerState) || resumeOpen || (assistantOpen && isMobileSheet)}
      floatingOverlay={
        <AssistantLauncher
          open={assistantOpen && !viewerState && !resumeOpen}
          hasActivated={assistantActivated}
          isMobileSheet={isMobileSheet}
          hiddenBehindModal={Boolean(viewerState) || resumeOpen}
          onOpen={() => {
            setAssistantActivated(true);
            setAssistantOpen(true);
          }}
          onClose={() => setAssistantOpen(false)}
        />
      }
      modalOverlay={modalOverlay}
    >
      {activeProject ? (
        <ChunkErrorBoundary label="project case study">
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
        </ChunkErrorBoundary>
      ) : (
        <>
          <HeroSection onOpenResume={openResumeModal} />
          <AboutSection />
          <CurrentFocusSection />
          <JourneyTimeline />
          <ProjectsSection
            invalidSlug={isInvalidSlug ? requestedSlug : null}
            onDismissInvalidRoute={() => closeCaseStudy()}
          />
          <ExperienceSection onOpenCredential={openCredentialViewer} />
          <SkillsSection />
          <InteractiveLabSection />
          <LeadershipSection onOpenCredential={openCredentialViewer} />
          <TrophyRoomSection onOpenViewer={openCredentialViewer} />
          <ActivityBoundary
            theme={theme}
            githubProfileUrl={profileData.contact.github}
          />
          <ContactSection onOpenResume={openResumeModal} />
        </>
      )}
    </AppShell>
  );
}
