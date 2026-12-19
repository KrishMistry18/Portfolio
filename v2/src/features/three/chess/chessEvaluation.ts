import { Chess, type PieceSymbol } from 'chess.js';
import { rehydrateChess } from './chessEngine';

const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 10,
  n: 30,
  b: 30,
  r: 50,
  q: 90,
  k: 900,
};

/**
 * Legacy positional + material board evaluation.
 * Positive values favor White; negative values favor Black.
 */
export function evaluateBoard(game: Chess): number {
  let score = 0;
  const board = game.board();
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const piece = board[r][c];
      if (!piece) continue;
      const val = PIECE_VALUES[piece.type];
      const centerBonus =
        piece.type === 'p' || piece.type === 'n'
          ? (3.5 - Math.abs(3.5 - r)) * (3.5 - Math.abs(3.5 - c)) * 0.1
          : 0;
      score += piece.color === 'w' ? val + centerBonus : -(val + centerBonus);
    }
  }
  return score;
}

/**
 * Depth-2 alpha-beta minimax matching legacy search behavior, extended with
 * explicit checkmate terminal scoring so mates are always preferred over material.
 */
export function minimax(
  game: Chess,
  depth: number,
  alpha: number,
  beta: number,
  isMaximizingPlayer: boolean
): number {
  if (game.isCheckmate()) {
    return game.turn() === 'w' ? -100000 - depth : 100000 + depth;
  }
  if (game.isDraw() || game.isStalemate()) {
    return 0;
  }
  if (depth === 0 || game.isGameOver()) {
    return evaluateBoard(game);
  }

  const moves = game.moves();
  if (isMaximizingPlayer) {
    let maxEval = -Infinity;
    for (let i = 0; i < moves.length; i += 1) {
      game.move(moves[i]);
      const ev = minimax(game, depth - 1, alpha, beta, false);
      game.undo();
      if (ev > maxEval) maxEval = ev;
      if (ev > alpha) alpha = ev;
      if (beta <= alpha) break;
    }
    return maxEval;
  }

  let minEval = Infinity;
  for (let i = 0; i < moves.length; i += 1) {
    game.move(moves[i]);
    const ev = minimax(game, depth - 1, alpha, beta, true);
    game.undo();
    if (ev < minEval) minEval = ev;
    if (ev < beta) beta = ev;
    if (beta <= alpha) break;
  }
  return minEval;
}

export interface SearchMoveResult {
  moveSan: string;
  score: number;
}

export function selectBestBlackMove(
  initialFen: string,
  moveHistorySan: readonly string[],
  expectedFen?: string,
  randomFn: () => number = Math.random
): SearchMoveResult {
  const game = rehydrateChess(initialFen, moveHistorySan);
  if (expectedFen && game.fen() !== expectedFen) {
    throw new Error('FEN mismatch after replaying chess move history.');
  }
  if (game.isGameOver()) {
    throw new Error('Cannot compute AI move on finished game.');
  }
  if (game.turn() !== 'b') {
    throw new Error('AI minimax only searches when it is Black turn.');
  }

  const moves = game.moves();
  if (moves.length === 0) {
    throw new Error('No legal moves available for Black.');
  }

  let bestMoves: string[] = [];
  let bestValue = Infinity;

  for (let i = 0; i < moves.length; i += 1) {
    game.move(moves[i]);
    const boardValue = minimax(game, 2, -Infinity, Infinity, true);
    game.undo();
    if (boardValue < bestValue) {
      bestValue = boardValue;
      bestMoves = [moves[i]];
    } else if (boardValue === bestValue) {
      bestMoves.push(moves[i]);
    }
  }

  const pickIdx = Math.min(
    bestMoves.length - 1,
    Math.floor(randomFn() * bestMoves.length)
  );
  return {
    moveSan: bestMoves[pickIdx],
    score: bestValue,
  };
}

/**
 * Bounded cooperative fallback when Web Workers are unavailable.
 * Yields to the browser event loop between root moves and aborts immediately if cancelled.
 */
export async function selectBestBlackMoveCooperative(
  initialFen: string,
  moveHistorySan: readonly string[],
  expectedFen: string,
  isCancelled: () => boolean,
  randomFn: () => number = Math.random
): Promise<SearchMoveResult | null> {
  const game = rehydrateChess(initialFen, moveHistorySan);
  if (game.fen() !== expectedFen || game.isGameOver() || game.turn() !== 'b') {
    return null;
  }

  const moves = game.moves();
  if (moves.length === 0) return null;

  let bestMoves: string[] = [];
  let bestValue = Infinity;

  for (let i = 0; i < moves.length; i += 1) {
    if (isCancelled()) return null;
    game.move(moves[i]);
    const boardValue = minimax(game, 2, -Infinity, Infinity, true);
    game.undo();
    if (boardValue < bestValue) {
      bestValue = boardValue;
      bestMoves = [moves[i]];
    } else if (boardValue === bestValue) {
      bestMoves.push(moves[i]);
    }
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
  }

  if (isCancelled()) return null;
  const pickIdx = Math.min(
    bestMoves.length - 1,
    Math.floor(randomFn() * bestMoves.length)
  );
  return { moveSan: bestMoves[pickIdx], score: bestValue };
}
