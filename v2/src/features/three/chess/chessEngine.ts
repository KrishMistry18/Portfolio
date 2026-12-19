import {
  Chess,
  type Color,
  type Move,
  type PieceSymbol,
  type Square,
} from 'chess.js';

export type PromotionPiece = 'q' | 'r' | 'b' | 'n';

export interface ChessSquareDescriptor {
  square: Square;
  pieceType: PieceSymbol;
  color: Color;
  label: string;
}

export interface ChessLegalTarget {
  to: Square;
  isCapture: boolean;
  isCastle: boolean;
  isPromotion: boolean;
  label: string;
}

export interface ChessBoardCell {
  square: Square;
  row: number;
  col: number;
  type: PieceSymbol;
  color: Color;
}

export interface ChessGameState {
  initialFen: string;
  moveHistorySan: string[];
  fen: string;
  turn: Color;
  lastMove: { from: Square; to: Square } | null;
  isCheck: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;
  isThreefoldRepetition: boolean;
  isInsufficientMaterial: boolean;
  isFiftyMoveDraw: boolean;
  isDraw: boolean;
  isGameOver: boolean;
  statusText: string;
}

export const PIECE_NAMES: Record<PieceSymbol, string> = {
  p: 'Pawn',
  n: 'Knight',
  b: 'Bishop',
  r: 'Rook',
  q: 'Queen',
  k: 'King',
};

export const PROMOTION_OPTIONS: readonly {
  piece: PromotionPiece;
  label: string;
}[] = [
  { piece: 'q', label: 'Queen' },
  { piece: 'r', label: 'Rook' },
  { piece: 'b', label: 'Bishop' },
  { piece: 'n', label: 'Knight' },
];

export const DEFAULT_STARTING_FEN = new Chess().fen();

/**
 * Note on rules vs. tournament adjudication:
 * chess.js evaluates checkmate, stalemate, threefold repetition, insufficient
 * material, and the 50-move rule automatically inside isDraw()/isGameOver().
 * Under formal FIDE tournament rules, threefold repetition and 50-move draws
 * must be claimed by a player until 5-fold/75-move limits apply.
 */
export function rehydrateChess(
  initialFen: string,
  moveHistorySan: readonly string[]
): Chess {
  const game = new Chess(initialFen);
  for (const san of moveHistorySan) {
    const moved = game.move(san);
    if (!moved) {
      throw new Error(`Invalid SAN move in serialized history: ${san}`);
    }
  }
  return game;
}

export function deriveStatusText(game: Chess, aiThinking = false): string {
  if (game.isCheckmate()) {
    return `${game.turn() === 'w' ? 'Black' : 'White'} wins by checkmate`;
  }
  if (game.isStalemate()) {
    return 'Draw by stalemate';
  }
  if (game.isThreefoldRepetition()) {
    return 'Draw by threefold repetition';
  }
  if (game.isInsufficientMaterial()) {
    return 'Draw by insufficient material';
  }
  if (game.isDraw()) {
    return 'Draw (50-move or repetition rule)';
  }
  if (game.isCheck()) {
    return game.turn() === 'w'
      ? 'White is in check — Your move'
      : aiThinking
        ? 'Black is in check — Thinking…'
        : 'Black is in check';
  }
  if (game.turn() === 'b') {
    return aiThinking ? 'Black is thinking…' : "Black's turn";
  }
  return 'Your move (White)';
}

function buildSnapshotFromGame(
  game: Chess,
  initialFen: string,
  moveHistorySan: string[]
): ChessGameState {
  const verboseHistory = game.history({ verbose: true });
  const last = verboseHistory.length
    ? verboseHistory[verboseHistory.length - 1]
    : null;
  const isFiftyMoveDraw =
    game.isDraw() &&
    !game.isStalemate() &&
    !game.isThreefoldRepetition() &&
    !game.isInsufficientMaterial();

  return {
    initialFen,
    moveHistorySan: [...moveHistorySan],
    fen: game.fen(),
    turn: game.turn(),
    lastMove: last ? { from: last.from, to: last.to } : null,
    isCheck: game.isCheck(),
    isCheckmate: game.isCheckmate(),
    isStalemate: game.isStalemate(),
    isThreefoldRepetition: game.isThreefoldRepetition(),
    isInsufficientMaterial: game.isInsufficientMaterial(),
    isFiftyMoveDraw,
    isDraw: game.isDraw(),
    isGameOver: game.isGameOver(),
    statusText: deriveStatusText(game, false),
  };
}

export function createChessState(
  initialFen = DEFAULT_STARTING_FEN,
  moveHistorySan: readonly string[] = []
): ChessGameState {
  const game = rehydrateChess(initialFen, moveHistorySan);
  return buildSnapshotFromGame(game, initialFen, [...moveHistorySan]);
}

export function getBoardPieces(state: ChessGameState): ChessBoardCell[] {
  const game = rehydrateChess(state.initialFen, state.moveHistorySan);
  const board = game.board();
  const cells: ChessBoardCell[] = [];
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const piece = board[r][c];
      if (!piece) continue;
      const square = `${'abcdefgh'[c]}${8 - r}` as Square;
      cells.push({
        square,
        row: r,
        col: c,
        type: piece.type,
        color: piece.color,
      });
    }
  }
  return cells;
}

export function getMovableSourceSquares(
  state: ChessGameState,
  playerColor: Color = 'w'
): ChessSquareDescriptor[] {
  if (state.isGameOver || state.turn !== playerColor) return [];
  const game = rehydrateChess(state.initialFen, state.moveHistorySan);
  const board = game.board();
  const results: ChessSquareDescriptor[] = [];

  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const piece = board[r][c];
      if (!piece || piece.color !== playerColor) continue;
      const square = `${'abcdefgh'[c]}${8 - r}` as Square;
      const legal = game.moves({ square, verbose: true });
      if (legal.length === 0) continue;
      results.push({
        square,
        pieceType: piece.type,
        color: piece.color,
        label: `${square} — ${piece.color === 'w' ? 'White' : 'Black'} ${PIECE_NAMES[piece.type]}`,
      });
    }
  }

  return results;
}

export function getLegalTargetsForSquare(
  state: ChessGameState,
  square: Square
): ChessLegalTarget[] {
  if (state.isGameOver) return [];
  const game = rehydrateChess(state.initialFen, state.moveHistorySan);
  const piece = game.get(square);
  if (!piece || piece.color !== game.turn()) return [];

  const verboseMoves = game.moves({ square, verbose: true });
  const seen = new Map<Square, ChessLegalTarget>();

  for (const m of verboseMoves) {
    if (seen.has(m.to)) continue;
    const isCapture = m.isCapture() || m.isEnPassant();
    const isCastle = m.isKingsideCastle() || m.isQueensideCastle();
    const isPromotion = m.isPromotion();
    const tags: string[] = [];
    if (isCastle) tags.push(m.isKingsideCastle() ? 'castle O-O' : 'castle O-O-O');
    if (m.isEnPassant()) tags.push('en passant');
    else if (isCapture) tags.push('capture');
    if (isPromotion) tags.push('promotion');
    const suffix = tags.length ? ` (${tags.join(', ')})` : '';
    seen.set(m.to, {
      to: m.to,
      isCapture,
      isCastle,
      isPromotion,
      label: `${m.to}${suffix}`,
    });
  }

  return Array.from(seen.values());
}

export function requiresPromotion(
  state: ChessGameState,
  from: Square,
  to: Square
): boolean {
  const targets = getLegalTargetsForSquare(state, from);
  return targets.some((t) => t.to === to && t.isPromotion);
}

export type MoveAttemptResult =
  | { ok: true; move: Move; nextState: ChessGameState }
  | { ok: false; error: string };

export function applyPlayerMove(
  state: ChessGameState,
  from: Square,
  to: Square,
  promotion?: PromotionPiece
): MoveAttemptResult {
  if (state.isGameOver) {
    return { ok: false, error: 'Game is already over. Start a new game to play.' };
  }
  const game = rehydrateChess(state.initialFen, state.moveHistorySan);
  try {
    const needsPromo = requiresPromotion(state, from, to);
    const move = game.move({
      from,
      to,
      ...(needsPromo ? { promotion: promotion ?? 'q' } : {}),
    });
    if (!move) {
      return { ok: false, error: `Illegal move ${from} to ${to}.` };
    }
    return {
      ok: true,
      move,
      nextState: buildSnapshotFromGame(game, state.initialFen, [
        ...state.moveHistorySan,
        move.san,
      ]),
    };
  } catch {
    return { ok: false, error: `Illegal move ${from} to ${to}.` };
  }
}

export function applySanMove(
  state: ChessGameState,
  san: string
): MoveAttemptResult {
  if (state.isGameOver) {
    return { ok: false, error: 'Game is already over.' };
  }
  const game = rehydrateChess(state.initialFen, state.moveHistorySan);
  try {
    const move = game.move(san);
    if (!move) {
      return { ok: false, error: `Illegal SAN move: ${san}` };
    }
    return {
      ok: true,
      move,
      nextState: buildSnapshotFromGame(game, state.initialFen, [
        ...state.moveHistorySan,
        move.san,
      ]),
    };
  } catch {
    return { ok: false, error: `Illegal SAN move: ${san}` };
  }
}
