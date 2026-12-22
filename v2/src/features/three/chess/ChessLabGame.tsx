import '../shared/labActive.css';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Color, PieceSymbol, Square } from 'chess.js';
import { Badge } from '../../../components/ui/Badge';
import { Card } from '../../../components/ui/Card';
import { detectWebGL2Support } from '../shared/webglCapabilities';
import {
  applyPlayerMove,
  applySanMove,
  createChessState,
  getBoardPieces,
  getLegalTargetsForSquare,
  getMovableSourceSquares,
  PIECE_NAMES,
  PROMOTION_OPTIONS,
  requiresPromotion,
  type ChessGameState,
  type PromotionPiece,
} from './chessEngine';

const PIECE_UNICODE: Record<Color, Record<PieceSymbol, string>> = {
  w: { p: '♙', n: '♘', b: '♗', r: '♖', q: '♕', k: '♔' },
  b: { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' },
};

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;
import {
  createChessScene,
  type ChessSceneController,
} from './chessScene';
import { useChessAiWorker } from './useChessAiWorker';

interface ChessLabGameProps {
  gameState: ChessGameState | null;
  onGameStateChange: (next: ChessGameState) => void;
  onDeactivate: () => void;
  reducedMotion: boolean;
}

export function ChessLabGame({
  gameState: externalGameState,
  onGameStateChange,
  onDeactivate,
  reducedMotion,
}: ChessLabGameProps) {
  const [fallbackInitialState] = useState<ChessGameState>(() =>
    createChessState()
  );
  const gameState = externalGameState ?? fallbackInitialState;

  useEffect(() => {
    if (!externalGameState) {
      onGameStateChange(fallbackInitialState);
    }
  }, [externalGameState, fallbackInitialState, onGameStateChange]);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneCtrlRef = useRef<ChessSceneController | null>(null);

  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [fromSquareInput, setFromSquareInput] = useState<Square | ''>('');
  const [toSquareInput, setToSquareInput] = useState<Square | ''>('');
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: Square;
    to: Square;
  } | null>(null);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const [rendererEpoch, setRendererEpoch] = useState(0);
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

  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;
  const selectedSquareRef = useRef(selectedSquare);
  selectedSquareRef.current = selectedSquare;
  const pendingPromoRef = useRef(pendingPromotion);
  pendingPromoRef.current = pendingPromotion;

  const handleAiMove = useCallback(
    (moveSan: string) => {
      const current = gameStateRef.current;
      const attempt = applySanMove(current, moveSan);
      if (!attempt.ok) {
        setFeedbackNotice(attempt.error);
        return;
      }
      setFeedbackNotice(null);
      onGameStateChange(attempt.nextState);
    },
    [onGameStateChange]
  );

  const { thinking, aiError, requestAiMove, cancelPending } = useChessAiWorker({
    onAiMove: handleAiMove,
  });

  const thinkingRef = useRef(thinking);
  thinkingRef.current = thinking;

  // Resume pending AI response cleanly if mounted while already Black's turn
  useEffect(() => {
    if (!gameState.isGameOver && gameState.turn === 'b' && !thinking && !aiError) {
      requestAiMove(gameState);
    }
  }, [aiError, gameState, requestAiMove, thinking]);

  const pieces = useMemo(() => getBoardPieces(gameState), [gameState]);
  const movableSources = useMemo(
    () => getMovableSourceSquares(gameState, 'w'),
    [gameState]
  );

  const effectiveFromSquare: Square | '' = useMemo(() => {
    if (
      fromSquareInput &&
      movableSources.some((s) => s.square === fromSquareInput)
    ) {
      return fromSquareInput;
    }
    if (
      selectedSquare &&
      movableSources.some((s) => s.square === selectedSquare)
    ) {
      return selectedSquare;
    }
    return movableSources[0]?.square ?? '';
  }, [fromSquareInput, movableSources, selectedSquare]);

  const keyboardTargets = useMemo(
    () =>
      effectiveFromSquare
        ? getLegalTargetsForSquare(gameState, effectiveFromSquare)
        : [],
    [effectiveFromSquare, gameState]
  );

  const effectiveToSquare: Square | '' = useMemo(() => {
    if (toSquareInput && keyboardTargets.some((t) => t.to === toSquareInput)) {
      return toSquareInput;
    }
    return keyboardTargets[0]?.to ?? '';
  }, [keyboardTargets, toSquareInput]);

  const boardLegalTargets = useMemo(
    () =>
      selectedSquare ? getLegalTargetsForSquare(gameState, selectedSquare) : [],
    [gameState, selectedSquare]
  );

  const executeWhiteMove = useCallback(
    (from: Square, to: Square, promotion?: PromotionPiece) => {
      const current = gameStateRef.current;
      if (current.isGameOver || current.turn !== 'w' || thinkingRef.current) {
        return;
      }
      if (!promotion && requiresPromotion(current, from, to)) {
        setPendingPromotion({ from, to });
        setFeedbackNotice(`Choose a promotion piece for pawn moving ${from} → ${to}.`);
        return;
      }

      const attempt = applyPlayerMove(current, from, to, promotion);
      if (!attempt.ok) {
        setFeedbackNotice(attempt.error);
        return;
      }

      setPendingPromotion(null);
      setSelectedSquare(null);
      setFeedbackNotice(null);
      onGameStateChange(attempt.nextState);
      if (!attempt.nextState.isGameOver && attempt.nextState.turn === 'b') {
        requestAiMove(attempt.nextState);
      }
    },
    [onGameStateChange, requestAiMove]
  );

  const handleCanvasSquareSelect = useCallback(
    (square: Square) => {
      const current = gameStateRef.current;
      if (
        current.isGameOver ||
        current.turn !== 'w' ||
        thinkingRef.current ||
        pendingPromoRef.current
      ) {
        return;
      }

      const currentSel = selectedSquareRef.current;
      if (currentSel) {
        const targets = getLegalTargetsForSquare(current, currentSel);
        if (targets.some((t) => t.to === square)) {
          executeWhiteMove(currentSel, square);
          return;
        }
      }

      const legalFromClicked = getLegalTargetsForSquare(current, square);
      if (legalFromClicked.length > 0) {
        setSelectedSquare(square);
        setFromSquareInput(square);
        setFeedbackNotice(null);
      } else {
        setSelectedSquare(null);
        if (currentSel) {
          setFeedbackNotice(
            `Square ${square} is not a legal move from ${currentSel}.`
          );
        }
      }
    },
    [executeWhiteMove]
  );

  const handleCanvasSquareSelectRef = useRef(handleCanvasSquareSelect);
  handleCanvasSquareSelectRef.current = handleCanvasSquareSelect;

  // Mount Three.js scene strictly on client when WebGL 2 is available
  useEffect(() => {
    if (!webglStatus.ready) return;
    const container = containerRef.current;
    if (!container) return;

    let ctrl: ChessSceneController | null = null;
    try {
      ctrl = createChessScene(container, {
        onSquareSelect: (sq) => handleCanvasSquareSelectRef.current(sq),
        onContextLost: () => {
          setWebglStatus((prev) => ({ ...prev, contextLost: true }));
        },
        onContextRestored: () => {
          setWebglStatus((prev) => ({ ...prev, contextLost: false }));
          sceneCtrlRef.current?.syncState(
            getBoardPieces(gameStateRef.current),
            selectedSquareRef.current,
            selectedSquareRef.current
              ? getLegalTargetsForSquare(
                  gameStateRef.current,
                  selectedSquareRef.current
                ).map((t) => t.to)
              : [],
            gameStateRef.current.lastMove
          );
        },
      });
      sceneCtrlRef.current = ctrl;
    } catch (err) {
      setWebglStatus({
        ready: false,
        error:
          err instanceof Error
            ? err.message
            : 'Unable to initialize 3D Chess WebGL renderer.',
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

  // Keep 3D scene synchronized with logical chess state & selection
  useEffect(() => {
    sceneCtrlRef.current?.syncState(
      pieces,
      selectedSquare,
      boardLegalTargets.map((t) => t.to),
      gameState.lastMove
    );
  }, [boardLegalTargets, gameState.lastMove, pieces, selectedSquare]);

  const piecesBySquare = useMemo(() => {
    const map = new Map<Square, { type: PieceSymbol; color: Color }>();
    for (const p of pieces) {
      map.set(p.square, { type: p.type, color: p.color });
    }
    return map;
  }, [pieces]);

  const legalTargetSet = useMemo(
    () => new Set<Square>(boardLegalTargets.map((t) => t.to)),
    [boardLegalTargets]
  );

  const handleResetGame = () => {
    cancelPending();
    setSelectedSquare(null);
    setPendingPromotion(null);
    setFeedbackNotice(null);
    setFromSquareInput('');
    setToSquareInput('');
    onGameStateChange(createChessState());
  };

  const handleCloseGame = () => {
    cancelPending();
    onDeactivate();
  };

  const statusHeadline = thinking ? 'Black is thinking…' : gameState.statusText;
  const controlsDisabled =
    thinking || gameState.isGameOver || gameState.turn !== 'w' || Boolean(pendingPromotion);

  return (
    <Card
      elevated
      className="v2-lab-card v2-lab-card-active"
      data-testid="chess-lab-active"
      data-fen={gameState.fen}
      data-turn={gameState.turn}
      data-san-history={gameState.moveHistorySan.join(',')}
      data-last-move={
        gameState.lastMove
          ? `${gameState.lastMove.from}-${gameState.lastMove.to}`
          : ''
      }
      data-gameover={String(gameState.isGameOver)}
    >
      <div className="v2-card-top">
        <div>
          <p className="v2-eyebrow" style={{ marginBottom: '0.25rem' }}>
            3D CHESS · WEBGL 2 + WORKER AI
          </p>
          <h3 className="v2-card-title">Playable 3D Chess + Minimax AI</h3>
        </div>
        <div className="v2-tag-row">
          <Badge tone={reducedMotion ? 'secondary' : 'success'}>
            {webglStatus.ready ? 'Active 3D' : '2D Accessible Board'}
          </Badge>
          <button
            type="button"
            className="v2-btn v2-btn-secondary v2-lab-close-btn"
            onClick={handleCloseGame}
            aria-label="Close Game — 3D Chess"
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
          aria-label="Interactive 3D Chess board. Click a White piece, then a highlighted legal destination square, or drag to orbit the camera."
        >
          <span className="v2-lab-canvas-hint" aria-hidden="true">
            Click piece → square · Drag to orbit
          </span>
          {webglStatus.contextLost ? (
            <div className="v2-lab-canvas-overlay" role="alert">
              <div className="v2-lab-overlay-inner">
                <p className="v2-muted">
                  WebGL graphics context paused or lost. Game state is preserved; use
                  keyboard controls below or recreate the 3D view.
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
        <div className="v2-lab-fallback-box" role="region" aria-label="2D Chess fallback board">
          <div className="v2-lab-fallback-head">
            <strong>2D Accessible Chessboard (WebGL Unavailable)</strong>
            <span className="v2-muted" style={{ fontSize: '0.8rem' }}>
              {webglStatus.error}
            </span>
          </div>

          <div
            className="v2-chess-2d-board"
            role="grid"
            aria-label="8 by 8 interactive chessboard"
          >
            {RANKS.map((rank, rIdx) =>
              FILES.map((file, fIdx) => {
                const sq = `${file}${rank}` as Square;
                const piece = piecesBySquare.get(sq);
                const isLight = (rIdx + fIdx) % 2 === 0;
                const isSelected = selectedSquare === sq;
                const isTarget = legalTargetSet.has(sq);
                const isLast =
                  gameState.lastMove?.from === sq ||
                  gameState.lastMove?.to === sq;
                const desc = piece
                  ? `${sq}: ${piece.color === 'w' ? 'White' : 'Black'} ${PIECE_NAMES[piece.type]}`
                  : `${sq}: empty square`;
                return (
                  <div
                    key={sq}
                    role="gridcell"
                    tabIndex={controlsDisabled ? -1 : 0}
                    aria-disabled={controlsDisabled}
                    className={[
                      'v2-chess-2d-sq',
                      isLight ? 'is-light' : 'is-dark',
                      isSelected ? 'is-selected' : '',
                      isTarget ? 'is-legal' : '',
                      isLast ? 'is-last' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    aria-label={`${desc}${isTarget ? ' (legal move)' : ''}`}
                    aria-selected={isSelected}
                    onClick={() => {
                      if (!controlsDisabled) handleCanvasSquareSelect(sq);
                    }}
                    onKeyDown={(e) => {
                      if (
                        !controlsDisabled &&
                        (e.key === 'Enter' || e.key === ' ')
                      ) {
                        e.preventDefault();
                        handleCanvasSquareSelect(sq);
                      }
                    }}
                  >
                    {piece ? (
                      <span
                        aria-hidden="true"
                        className={
                          piece.color === 'w'
                            ? 'v2-chess-2d-piece is-white'
                            : 'v2-chess-2d-piece is-black'
                        }
                      >
                        {PIECE_UNICODE[piece.color][piece.type]}
                      </span>
                    ) : isTarget ? (
                      <span aria-hidden="true" className="v2-chess-2d-dot" />
                    ) : null}
                  </div>
                );
              })
            )}
          </div>

          <details className="v2-chess-fen-details">
            <summary>Technical FEN State</summary>
            <code>{gameState.fen}</code>
          </details>
        </div>
      )}

      <div className="v2-lab-status-bar">
        <span
          id="chess-status-text"
          className="v2-lab-status-text"
          role="status"
          aria-live="polite"
        >
          {statusHeadline}
        </span>

        <div className="v2-tag-row">
          {aiError ? (
            <button
              type="button"
              className="v2-btn v2-btn-secondary"
              onClick={() => requestAiMove(gameState)}
            >
              Retry AI Move
            </button>
          ) : null}
          <button
            type="button"
            className="v2-btn v2-btn-secondary"
            onClick={handleResetGame}
          >
            ↺ New Game
          </button>
        </div>
      </div>

      {aiError ? (
        <p className="v2-case-notice" role="alert">
          AI Worker notice: {aiError}
        </p>
      ) : null}

      {feedbackNotice ? (
        <p className="v2-case-notice" role="status" aria-live="polite">
          {feedbackNotice}
        </p>
      ) : null}

      {pendingPromotion ? (
        <div
          className="v2-lab-promotion-box"
          role="region"
          aria-label="Choose pawn promotion piece"
        >
          <p className="v2-mono-label" style={{ margin: '0 0 0.5rem' }}>
            Promote Pawn ({pendingPromotion.from} → {pendingPromotion.to}):
          </p>
          <div className="v2-tag-row">
            {PROMOTION_OPTIONS.map((opt) => (
              <button
                key={opt.piece}
                type="button"
                className="v2-btn v2-btn-primary"
                onClick={() =>
                  executeWhiteMove(
                    pendingPromotion.from,
                    pendingPromotion.to,
                    opt.piece
                  )
                }
              >
                {opt.label}
              </button>
            ))}
            <button
              type="button"
              className="v2-btn v2-btn-secondary"
              onClick={() => {
                setPendingPromotion(null);
                setFeedbackNotice(null);
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      <fieldset
        className="v2-chess-kbd-fieldset"
        disabled={controlsDisabled}
        aria-label="Accessible keyboard chess move controls"
      >
        <legend className="v2-meta-label">
          Accessible Move Controls (From Square → To Square → Play Move)
        </legend>

        <div className="v2-chess-kbd-grid">
          <label className="v2-chess-field">
            <span className="v2-meta-label">From Square</span>
            <select
              aria-label="From Square"
              className="v2-select"
              value={effectiveFromSquare}
              onChange={(e) => {
                const sq = e.target.value as Square;
                setFromSquareInput(sq);
                setSelectedSquare(sq || null);
                setToSquareInput('');
              }}
            >
              {movableSources.length === 0 ? (
                <option value="">No legal moves</option>
              ) : (
                movableSources.map((src) => (
                  <option key={src.square} value={src.square}>
                    {src.label}
                  </option>
                ))
              )}
            </select>
          </label>

          <label className="v2-chess-field">
            <span className="v2-meta-label">To Square</span>
            <select
              aria-label="To Square"
              className="v2-select"
              value={effectiveToSquare}
              onChange={(e) => setToSquareInput(e.target.value as Square)}
            >
              {keyboardTargets.length === 0 ? (
                <option value="">Select piece first</option>
              ) : (
                keyboardTargets.map((target) => (
                  <option key={target.to} value={target.to}>
                    {target.label}
                  </option>
                ))
              )}
            </select>
          </label>

          <button
            type="button"
            className="v2-btn v2-btn-primary"
            disabled={
              controlsDisabled || !effectiveFromSquare || !effectiveToSquare
            }
            onClick={() => {
              if (effectiveFromSquare && effectiveToSquare) {
                executeWhiteMove(effectiveFromSquare, effectiveToSquare);
              }
            }}
          >
            Play Move
          </button>
        </div>
      </fieldset>
    </Card>
  );
}

export default ChessLabGame;
