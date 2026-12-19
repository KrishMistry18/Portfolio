import { useEffect, useState, type ComponentType } from 'react';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { SectionHeader } from '../components/ui/SectionHeader';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { AssistantBoundary } from '../features/assistant/AssistantBoundary';
import { LazyGameHost } from '../features/three/InteractiveLabFallback';
import type { ChessGameState } from '../features/three/chess/chessEngine';
import type { CubeLogicalState } from '../features/three/cube/cubeState';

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
            <LazyGameHost
              gameTitle="Playable 3D Chess + Minimax AI"
              loader={chessLoader}
              onClose={() => setChessActive(false)}
              componentProps={{
                gameState: savedChessState,
                onGameStateChange: setSavedChessState,
                onDeactivate: () => setChessActive(false),
                reducedMotion,
              }}
            />
          ) : (
            <Card elevated className="v2-lab-card">
              <div className="v2-card-top">
                <div>
                  <p className="v2-eyebrow" style={{ marginBottom: '0.35rem' }}>
                    INTERACTIVE 3D · WORKER AI
                  </p>
                  <h3 className="v2-card-title">
                    Playable 3D Chess + Minimax AI
                  </h3>
                </div>
                <Badge tone={chessHasProgress ? 'primary' : 'neutral'}>
                  {chessHasProgress ? 'Paused Session' : 'On Demand'}
                </Badge>
              </div>

              <p className="v2-muted">
                Challenge a minimax-powered opponent on a fully interactive 3D
                chessboard.
              </p>

              <div className="v2-lab-preview-frame">
                <img
                  src="/assets/lab/chess-preview.webp"
                  alt="Interactive 3D chessboard featuring procedural White and Black pieces ready for play"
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
                    onClick={activateChess}
                    data-testid="activate-chess-btn"
                  >
                    {chessHasProgress ? 'Resume Chess' : 'Play Chess'}
                  </button>
                </div>
              </div>

              <div className="v2-tag-row">
                <Badge tone="primary">Three.js</Badge>
                <Badge tone="neutral">chess.js</Badge>
                <Badge tone="neutral">Web Worker Minimax</Badge>
                <Badge tone="neutral">Keyboard &amp; 2D Fallback</Badge>
              </div>
            </Card>
          )}

          {cubeActive ? (
            <LazyGameHost
              gameTitle="Interactive 3D Rubik's Cube"
              loader={cubeLoader}
              onClose={() => setCubeActive(false)}
              componentProps={{
                cubeState: savedCubeState,
                onCubeStateChange: setSavedCubeState,
                onDeactivate: () => setCubeActive(false),
                reducedMotion,
              }}
            />
          ) : (
            <Card elevated className="v2-lab-card">
              <div className="v2-card-top">
                <div>
                  <p className="v2-eyebrow" style={{ marginBottom: '0.35rem' }}>
                    INTERACTIVE 3D · DISCRETE STATE
                  </p>
                  <h3 className="v2-card-title">Interactive 3D Rubik&apos;s Cube</h3>
                </div>
                <Badge tone={cubeHasProgress ? 'primary' : 'neutral'}>
                  {cubeHasProgress ? 'Paused Session' : 'On Demand'}
                </Badge>
              </div>

              <p className="v2-muted">
                Explore three-dimensional rotation mathematics through an
                interactive Rubik&apos;s Cube.
              </p>

              <div className="v2-lab-preview-frame">
                <img
                  src="/assets/lab/cube-preview.webp"
                  alt="Interactive 3D Rubik's Cube showing three colored glossy cube faces"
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
                    onClick={activateCube}
                    data-testid="activate-cube-btn"
                  >
                    {cubeHasProgress ? 'Resume Cube' : 'Explore Cube'}
                  </button>
                </div>
              </div>

              <div className="v2-tag-row">
                <Badge tone="primary">Three.js</Badge>
                <Badge tone="neutral">Discrete Matrix Math</Badge>
                <Badge tone="neutral">9 Layer &amp; Slice Controls</Badge>
                <Badge tone="neutral">Swipe &amp; Orbit</Badge>
              </div>
            </Card>
          )}
        </div>

        <div className="v2-lab-assistant-slot">
          <AssistantBoundary />
        </div>
      </div>
    </section>
  );
}
