import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { AppShell } from '../components/layout/AppShell';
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

  const openCredentialViewer = useCallback(
    (
      credentialId: string,
      triggerEl: HTMLElement,
      collectionIds?: readonly string[]
    ) => {
      returnFocusElRef.current = triggerEl;
      setViewerState({ credentialId, collectionIds });
    },
    []
  );

  const closeCredentialViewer = useCallback(() => {
    setViewerState(null);
    const el = returnFocusElRef.current;
    returnFocusElRef.current = null;
    if (el) {
      window.requestAnimationFrame(() => el.focus());
    }
  }, []);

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

  const modalOverlay = viewerState ? (
    <Suspense
      fallback={
        <div className="v2-cert-modal-backdrop" role="status">
          <div className="v2-cert-modal v2-cert-modal-loading">
            Loading redacted certificate preview…
          </div>
        </div>
      }
    >
      <LazyViewerWithData
        activeId={viewerState.credentialId}
        collectionIds={viewerState.collectionIds}
        onSelectId={(id) =>
          setViewerState((prev) => (prev ? { ...prev, credentialId: id } : null))
        }
        onClose={closeCredentialViewer}
      />
    </Suspense>
  ) : null;

  return (
    <AppShell
      profile={profileData.profile}
      contact={profileData.contact}
      theme={theme}
      onToggleTheme={toggleTheme}
      forceActiveId={activeProject ? 'work' : undefined}
      modalOpen={Boolean(viewerState) || (assistantOpen && isMobileSheet)}
      floatingOverlay={
        <AssistantLauncher
          open={assistantOpen && !viewerState}
          hasActivated={assistantActivated}
          isMobileSheet={isMobileSheet}
          hiddenBehindModal={Boolean(viewerState)}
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
          <ExperienceSection onOpenCredential={openCredentialViewer} />
          <SkillsSection />
          <InteractiveLabSection />
          <LeadershipSection onOpenCredential={openCredentialViewer} />
          <TrophyRoomSection onOpenViewer={openCredentialViewer} />
          <ActivityBoundary />
          <ContactSection />
        </>
      )}
    </AppShell>
  );
}
