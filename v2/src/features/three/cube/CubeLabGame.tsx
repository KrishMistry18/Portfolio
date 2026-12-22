import '../shared/labActive.css';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Badge } from '../../../components/ui/Badge';
import { Card } from '../../../components/ui/Card';
import { detectWebGL2Support } from '../shared/webglCapabilities';
import {
  formatMoveNotation,
  generateShuffleMoves,
  MAX_CUBE_QUEUE_LENGTH,
} from './cubeMoves';
import {
  createCubeScene,
  type CubeSceneController,
} from './cubeScene';
import {
  applyCubeTurn,
  createSolvedCubeState,
  CUBE_FACE_ORDER,
  CUBE_LAYERS,
  isCubeSolved,
  type CubeFace,
  type CubeLogicalState,
} from './cubeState';

interface CubeLabGameProps {
  cubeState: CubeLogicalState | null;
  onCubeStateChange: (next: CubeLogicalState) => void;
  onDeactivate: () => void;
  reducedMotion: boolean;
}

export function CubeLabGame({
  cubeState: externalCubeState,
  onCubeStateChange,
  onDeactivate,
  reducedMotion,
}: CubeLabGameProps) {
  const [fallbackSolvedState] = useState<CubeLogicalState>(() =>
    createSolvedCubeState()
  );
  const cubeState = externalCubeState ?? fallbackSolvedState;

  useEffect(() => {
    if (!externalCubeState) {
      onCubeStateChange(fallbackSolvedState);
    }
  }, [externalCubeState, fallbackSolvedState, onCubeStateChange]);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneCtrlRef = useRef<CubeSceneController | null>(null);

  const [reverseDirection, setReverseDirection] = useState(false);
  const [rendererEpoch, setRendererEpoch] = useState(0);
  const [statusMessage, setStatusMessage] = useState(
    'Solved · Drag background to orbit or swipe a face to rotate.'
  );
  const [webglStatus, setWebglStatus] = useState<{
    ready: boolean;
    error: string | null;
    contextLost: boolean;
  }>(() => {
    const cap = detectWebGL2Support();
    return {
      ready: cap.supported,
      error: cap.supported ? null : (cap.reason ?? 'WebGL 2 unavailable.'),
      contextLost: false,
    };
  });

  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;
  const cubeStateRef = useRef(cubeState);
  cubeStateRef.current = cubeState;

  const handleStateCommitted = useCallback(
    (next: CubeLogicalState) => {
      onCubeStateChange(next);
      setStatusMessage(
        isCubeSolved(next)
          ? `Solved (${next.moveCount} turns applied in session)`
          : `${next.moveCount} turns applied`
      );
    },
    [onCubeStateChange]
  );

  const handleStateCommittedRef = useRef(handleStateCommitted);
  handleStateCommittedRef.current = handleStateCommitted;

  useEffect(() => {
    if (!webglStatus.ready) return;
    const container = containerRef.current;
    if (!container) return;

    let ctrl: CubeSceneController | null = null;
    try {
      ctrl = createCubeScene(container, cubeStateRef.current, {
        getReducedMotion: () => reducedMotionRef.current,
        onStateCommitted: (next) => handleStateCommittedRef.current(next),
        onQueueBusy: (_queued, capacity) => {
          setStatusMessage(
            `Rotation queue full (${capacity} max pending turns). Wait for current turn to finish.`
          );
        },
        onContextLost: () => {
          setWebglStatus((prev) => ({ ...prev, contextLost: true }));
        },
        onContextRestored: () => {
          setWebglStatus((prev) => ({ ...prev, contextLost: false }));
          sceneCtrlRef.current?.resetToState(cubeStateRef.current);
        },
      });
      sceneCtrlRef.current = ctrl;
    } catch (err) {
      setWebglStatus({
        ready: false,
        error:
          err instanceof Error
            ? err.message
            : 'Unable to initialize 3D Rubik’s Cube WebGL renderer.',
        contextLost: false,
      });
      return;
    }

    return () => {
      ctrl?.dispose();
      if (sceneCtrlRef.current === ctrl) {
        sceneCtrlRef.current = null;
      }
    };
  }, [webglStatus.ready, rendererEpoch]);

  const triggerLayerMove = (face: CubeFace) => {
    const notation = formatMoveNotation({ face, reverse: reverseDirection });
    if (sceneCtrlRef.current) {
      const ok = sceneCtrlRef.current.enqueueMove(face, reverseDirection);
      if (ok) {
        setStatusMessage(
          `Queued ${notation} (${CUBE_LAYERS[face].description})`
        );
      }
      return;
    }
    const next = applyCubeTurn(cubeState, face, reverseDirection);
    handleStateCommitted(next);
  };

  const handleShuffle = () => {
    const moves = generateShuffleMoves(14);
    if (sceneCtrlRef.current) {
      const { enqueued, dropped } = sceneCtrlRef.current.enqueueMoves(moves);
      setStatusMessage(
        dropped > 0
          ? `Queue capacity (${MAX_CUBE_QUEUE_LENGTH}) reached: queued ${enqueued} shuffle moves.`
          : `Shuffling (${enqueued} legal layer turns queued)…`
      );
      return;
    }
    let next = cubeState;
    for (const m of moves) {
      next = applyCubeTurn(next, m.face, m.reverse);
    }
    handleStateCommitted(next);
  };

  const handleReset = () => {
    const solved = createSolvedCubeState();
    sceneCtrlRef.current?.resetToState(solved);
    onCubeStateChange(solved);
    setStatusMessage('Reset to solved state.');
  };

  const solved = isCubeSolved(cubeState);

  const cubeSignature = cubeState.cubelets
    .map((c) => `${c.id}@${c.pos.join(',')}#${c.orient.join(',')}`)
    .join('|');

  return (
    <Card
      elevated
      className="v2-lab-card v2-lab-card-active"
      data-testid="cube-lab-active"
      data-cube-signature={cubeSignature}
      data-cube-moves={String(cubeState.moveCount)}
    >
      <div className="v2-card-top">
        <div>
          <p className="v2-eyebrow" style={{ marginBottom: '0.25rem' }}>
            3D RUBIK&apos;S CUBE · 27 CUBELETS
          </p>
          <h3 className="v2-card-title">Interactive 3D Rubik&apos;s Cube</h3>
        </div>
        <div className="v2-tag-row">
          <Badge tone={solved ? 'success' : 'primary'}>
            {solved ? 'Solved' : `${cubeState.moveCount} Moves`}
          </Badge>
          <button
            type="button"
            className="v2-btn v2-btn-secondary v2-lab-close-btn"
            onClick={onDeactivate}
            aria-label="Close Game — 3D Rubik's Cube"
          >
            Close Game
          </button>
        </div>
      </div>

      {webglStatus.ready ? (
        <div
          ref={containerRef}
          role="region"
          className="v2-lab-canvas-wrap"
          aria-label="Interactive 3D Rubik's Cube. Drag background to orbit, swipe a cube face to rotate that layer, or use the layer buttons below."
        >
          <span className="v2-lab-canvas-hint" aria-hidden="true">
            Swipe face to turn · Drag background to orbit
          </span>
          {webglStatus.contextLost ? (
            <div className="v2-lab-canvas-overlay" role="alert">
              <div className="v2-lab-overlay-inner">
                <p className="v2-muted">
                  WebGL graphics context paused or lost. Cube coordinates are preserved.
                </p>
                <button
                  type="button"
                  className="v2-btn v2-btn-primary"
                  onClick={() => {
                    setWebglStatus({ ready: true, error: null, contextLost: false });
                    setRendererEpoch((n) => n + 1);
                  }}
                >
                  Recreate 3D View
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="v2-lab-fallback-box" role="status">
          <strong>Discrete Cube State Mode (WebGL Unavailable)</strong>
          <p className="v2-muted" style={{ fontSize: '0.84rem' }}>
            {webglStatus.error} No 3D canvas is rendered; all 27 cubelets and
            orientation matrices remain tracked logically via the layer controls
            below.
          </p>
          <p className="v2-mono-label" style={{ marginTop: '0.25rem' }}>
            State: {solved ? 'Solved' : `${cubeState.moveCount} turns applied`}
          </p>
        </div>
      )}

      <div className="v2-lab-status-bar">
        <span
          id="cube-status-text"
          className="v2-lab-status-text"
          role="status"
          aria-live="polite"
        >
          {statusMessage}
        </span>

        <div className="v2-tag-row">
          <button
            type="button"
            className="v2-btn v2-btn-secondary"
            onClick={handleShuffle}
          >
            Shuffle (14)
          </button>
          <button
            type="button"
            className="v2-btn v2-btn-secondary"
            onClick={handleReset}
          >
            ↺ Reset
          </button>
        </div>
      </div>

      <div
        className="v2-cube-controls-panel"
        role="group"
        aria-label="Rubik's Cube layer and slice controls"
      >
        <div className="v2-cube-dir-row">
          <span className="v2-meta-label">Rotation Direction:</span>
          <button
            type="button"
            className={`v2-filter-btn ${reverseDirection ? 'is-active' : ''}`}
            aria-pressed={reverseDirection}
            onClick={() => setReverseDirection((prev) => !prev)}
          >
            {reverseDirection
              ? "Counter-Clockwise (Prime ')"
              : 'Clockwise (Standard)'}
          </button>
        </div>

        <div className="v2-cube-moves-grid">
          {CUBE_FACE_ORDER.map((face) => {
            const def = CUBE_LAYERS[face];
            const notation = formatMoveNotation({
              face,
              reverse: reverseDirection,
            });
            return (
              <button
                key={face}
                type="button"
                className="v2-btn v2-btn-secondary v2-cube-face-btn"
                aria-label={`Rotate ${def.description} ${reverseDirection ? 'counter-clockwise' : 'clockwise'}`}
                title={`${def.description} (${notation})`}
                onClick={() => triggerLayerMove(face)}
              >
                {notation}
              </button>
            );
          })}
        </div>
      </div>
    </Card>
  );
}

export default CubeLabGame;
