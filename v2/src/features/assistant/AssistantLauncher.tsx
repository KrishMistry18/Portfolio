import { lazy, Suspense, useEffect, useRef } from 'react';
import { ChunkErrorBoundary } from '../../components/ui/ChunkErrorBoundary';
import type { AssistantKnowledgeDataset } from './server/knowledgeBuilder.mjs';

const LazyAssistantPanelWithData = lazy(async () => {
  const [{ AssistantPanel }, knowledgeMod] = await Promise.all([
    import('./AssistantPanel'),
    import('../../data/assistant-knowledge.generated.json'),
  ]);
  const knowledge = knowledgeMod.default as unknown as AssistantKnowledgeDataset;
  return {
    default: function LoadedAssistantPanel(props: {
      open: boolean;
      isMobileSheet: boolean;
      onClose: () => void;
    }) {
      return <AssistantPanel {...props} knowledge={knowledge} />;
    },
  };
});

interface AssistantLauncherProps {
  open: boolean;
  hasActivated: boolean;
  isMobileSheet: boolean;
  hiddenBehindModal: boolean;
  onOpen: () => void;
  onClose: () => void;
}

export function AssistantLauncher({
  open,
  hasActivated,
  isMobileSheet,
  hiddenBehindModal,
  onOpen,
  onClose,
}: AssistantLauncherProps) {
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (wasOpenRef.current && !open) {
      window.requestAnimationFrame(() => triggerRef.current?.focus());
    }
    wasOpenRef.current = open;
  }, [open]);

  return (
    <>
      {hasActivated ? (
        <ChunkErrorBoundary label="Ask Krish AI assistant">
          <Suspense
            fallback={
              open ? (
                <div className="v2-assistant-shell is-desktop-drawer" role="status">
                  <div className="v2-assistant-panel v2-assistant-loading-panel">
                    Loading Ask Krish AI…
                  </div>
                </div>
              ) : null
            }
          >
            <LazyAssistantPanelWithData
              open={open}
              isMobileSheet={isMobileSheet}
              onClose={onClose}
            />
          </Suspense>
        </ChunkErrorBoundary>
      ) : null}

      {!(hiddenBehindModal || (open && isMobileSheet)) ? (
        <div className="v2-assistant-fab-wrap">
          <button
            ref={triggerRef}
            type="button"
            className="v2-assistant-fab"
            aria-expanded={open}
            aria-controls="v2-assistant-dialog"
            aria-label={open ? 'Close Ask Krish AI assistant' : 'Open Ask Krish AI assistant'}
            data-testid="assistant-launcher-btn"
            onClick={() => (open ? onClose() : onOpen())}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            <span>Ask Krish AI</span>
          </button>
        </div>
      ) : null}
    </>
  );
}
