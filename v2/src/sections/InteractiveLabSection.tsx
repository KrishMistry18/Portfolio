import { lazy, Suspense, useEffect, useState, type ComponentType } from 'react';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { SectionHeader } from '../components/ui/SectionHeader';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { AssistantBoundary } from '../features/assistant/AssistantBoundary';
import type { ChessGameState } from '../features/three/chess/chessEngine';
import type { CubeLogicalState } from '../features/three/cube/cubeState';

const LazyGameHost = lazy(() => import('../features/three/InteractiveLabFallback'));

const defaultChessLoader = () =>
  import('../features/three/chess/ChessLabGame');
const defaultCubeLoader = () =>
  import('../features/three/cube/CubeLabGame');

interface InteractiveLabSectionProps {
  chessLoader?: () => Promise<{
    default: ComponentType<{
      gameState: ChessGameState | null;
      onGameStateChange: (next: ChessGameState) => void;
      onDeactivate: () => void;
      reducedMotion: boolean;
    }>;
  }>;
  cubeLoader?: () => Promise<{
    default: ComponentType<{
      cubeState: CubeLogicalState | null;
      onCubeStateChange: (next: CubeLogicalState) => void;
      onDeactivate: () => void;
      reducedMotion: boolean;
    }>;
  }>;
}

interface InactiveGamePreviewProps {
  eyebrow: string;
  title: string;
  summary: string;
  imgSrc: string;
  imgAlt: string;
  hasProgress: boolean;
  ctaLabel: string;
  resumeLabel: string;
  testId: string;
  tags: readonly string[];
  onActivate: () => void;
}

function InactiveGameCard(p: InactiveGamePreviewProps) {
  return (
    <Card elevated className="v2-lab-card">
      <div className="v2-card-top">
        <div>
          <p className="v2-eyebrow" style={{ marginBottom: '0.35rem' }}>
            {p.eyebrow}
          </p>
          <h3 className="v2-card-title">{p.title}</h3>
        </div>
        <Badge tone={p.hasProgress ? 'primary' : 'neutral'}>
          {p.hasProgress ? 'Paused Session' : 'On Demand'}
        </Badge>
      </div>

      <p className="v2-muted">{p.summary}</p>

      <div className="v2-lab-preview-frame">
        <img
          src={p.imgSrc}
          alt={p.imgAlt}
          width={640}
          height={360}
          loading="lazy"
          decoding="async"
          className="v2-lab-preview-img"
        />
        <div className="v2-lab-preview-cta">
          <button
            type="button"
            className="v2-btn v2-btn-primary"
            onClick={p.onActivate}
            data-testid={p.testId}
          >
            {p.hasProgress ? p.resumeLabel : p.ctaLabel}
          </button>
        </div>
      </div>

      <div className="v2-tag-row">
        {p.tags.map((tag, idx) => (
          <Badge key={tag} tone={idx === 0 ? 'primary' : 'neutral'}>
            {tag}
          </Badge>
        ))}
      </div>
    </Card>
  );
}

export function InteractiveLabSection({
  chessLoader = defaultChessLoader,
  cubeLoader = defaultCubeLoader,
}: InteractiveLabSectionProps) {
  const reducedMotion = useReducedMotion();

  const [isDesktopMulti, setIsDesktopMulti] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return window.matchMedia('(min-width: 880px)').matches;
  });
  const [chessActive, setChessActive] = useState(false);
  const [cubeActive, setCubeActive] = useState(false);
  const [lastActivated, setLastActivated] = useState<'chess' | 'cube' | null>(
    null
  );

  // Session-scoped logical state preserved across single-game mobile switches
  const [savedChessState, setSavedChessState] = useState<ChessGameState | null>(
    null
  );
  const [savedCubeState, setSavedCubeState] = useState<CubeLogicalState | null>(
    null
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 880px)');
    const handleChange = (e?: MediaQueryListEvent) => {
      setIsDesktopMulti(e ? e.matches : mq.matches);
    };
    handleChange();
    mq.addEventListener?.('change', handleChange);
    return () => {
      mq.removeEventListener?.('change', handleChange);
    };
  }, []);

  useEffect(() => {
    if (!isDesktopMulti && chessActive && cubeActive) {
      if (lastActivated === 'cube') {
        setChessActive(false);
      } else {
        setCubeActive(false);
      }
    }
  }, [isDesktopMulti, chessActive, cubeActive, lastActivated]);

  const activateChess = () => {
    setLastActivated('chess');
    setChessActive(true);
    if (!isDesktopMulti) {
      setCubeActive(false);
    }
  };

  const activateCube = () => {
    setLastActivated('cube');
    setCubeActive(true);
    if (!isDesktopMulti) {
      setChessActive(false);
    }
  };

  const chessHasProgress = Boolean(
    savedChessState && savedChessState.moveHistorySan.length > 0
  );
  const cubeHasProgress = Boolean(
    savedCubeState && savedCubeState.moveCount > 0
  );

  return (
    <section id="lab" aria-labelledby="lab-heading" className="v2-section">
      <div className="v2-container">
        <SectionHeader
          headingId="lab-heading"
          eyebrow="/ INTERACTIVE LAB"
          title="Interactive Engineering Lab"
          subtitle="Explore interactive experiments in computer graphics, game algorithms, and problem-solving."
        />

        {!isDesktopMulti && (chessActive || cubeActive) ? (
          <p className="v2-muted" style={{ fontSize: '0.84rem', marginBottom: '1rem' }}>
            One game can be active at a time on mobile. Your progress is preserved when switching.
          </p>
        ) : null}

        <div className="v2-lab-grid">
          {chessActive ? (
            <Suspense fallback={<div className="v2-card v2-lab-card" role="status">Loading interactive lab host…</div>}>
              <LazyGameHost
                gameTitle="Playable 3D Chess + Minimax AI"
                loader={chessLoader as () => Promise<{ default: ComponentType<object> }>}
                onClose={() => setChessActive(false)}
                componentProps={{
                  gameState: savedChessState,
                  onGameStateChange: setSavedChessState,
                  onDeactivate: () => setChessActive(false),
                  reducedMotion,
                }}
              />
            </Suspense>
          ) : (
            <InactiveGameCard
              eyebrow="INTERACTIVE 3D · WORKER AI"
              title="Playable 3D Chess + Minimax AI"
              summary="Challenge a minimax-powered opponent on a fully interactive 3D chessboard."
              imgSrc="/assets/lab/chess-preview.webp"
              imgAlt="Interactive 3D chessboard featuring procedural White and Black pieces ready for play"
              hasProgress={chessHasProgress}
              ctaLabel="Play Chess"
              resumeLabel="Resume Chess"
              testId="activate-chess-btn"
              tags={['Three.js', 'chess.js', 'Web Worker Minimax', 'Keyboard & 2D Fallback']}
              onActivate={activateChess}
            />
          )}

          {cubeActive ? (
            <Suspense fallback={<div className="v2-card v2-lab-card" role="status">Loading interactive lab host…</div>}>
              <LazyGameHost
                gameTitle="Interactive 3D Rubik's Cube"
                loader={cubeLoader as () => Promise<{ default: ComponentType<object> }>}
                onClose={() => setCubeActive(false)}
                componentProps={{
                  cubeState: savedCubeState,
                  onCubeStateChange: setSavedCubeState,
                  onDeactivate: () => setCubeActive(false),
                  reducedMotion,
                }}
              />
            </Suspense>
          ) : (
            <InactiveGameCard
              eyebrow="INTERACTIVE 3D · DISCRETE STATE"
              title="Interactive 3D Rubik's Cube"
              summary="Explore three-dimensional rotation mathematics through an interactive Rubik's Cube."
              imgSrc="/assets/lab/cube-preview.webp"
              imgAlt="Interactive 3D Rubik's Cube showing three colored glossy cube faces"
              hasProgress={cubeHasProgress}
              ctaLabel="Explore Cube"
              resumeLabel="Resume Cube"
              testId="activate-cube-btn"
              tags={['Three.js', 'Discrete Matrix Math', '9 Layer & Slice Controls', 'Swipe & Orbit']}
              onActivate={activateCube}
            />
          )}
        </div>

        <div className="v2-lab-assistant-slot">
          <AssistantBoundary />
        </div>
      </div>
    </section>
  );
}
