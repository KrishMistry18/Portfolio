import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { Chess } from 'chess.js';

const require = createRequire(import.meta.url);
const esbuild = require('esbuild');
const v2Root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function loadTsModule(relPath) {
  const res = await esbuild.build({
    entryPoints: [path.join(v2Root, relPath)],
    bundle: true,
    write: false,
    platform: 'node',
    format: 'cjs',
    external: ['chess.js'],
  });
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', res.outputFiles[0].text)(
    require,
    mod,
    mod.exports
  );
  return mod.exports;
}

const {
  applyPlayerMove,
  applySanMove,
  createChessState,
  DEFAULT_STARTING_FEN,
  getBoardPieces,
  getLegalTargetsForSquare,
  getMovableSourceSquares,
  requiresPromotion,
} = await loadTsModule('src/features/three/chess/chessEngine.ts');

const {
  evaluateBoard,
  selectBestBlackMove,
  selectBestBlackMoveCooperative,
} = await loadTsModule('src/features/three/chess/chessEvaluation.ts');

test('chessEngine enforces legal moves, rejects illegal moves, and updates pieces & lastMove', () => {
  const s0 = createChessState();
  assert.equal(s0.turn, 'w');
  assert.equal(s0.statusText, 'Your move (White)');
  assert.equal(getBoardPieces(s0).length, 32);

  const movable = getMovableSourceSquares(s0, 'w');
  assert.equal(movable.length, 10); // 8 pawns + 2 knights

  const e2Targets = getLegalTargetsForSquare(s0, 'e2').map((t) => t.to);
  assert.deepEqual(e2Targets.sort(), ['e3', 'e4']);

  const bad = applyPlayerMove(s0, 'e2', 'e5');
  assert.equal(bad.ok, false);

  const good = applyPlayerMove(s0, 'e2', 'e4');
  assert.equal(good.ok, true);
  assert.equal(good.nextState.turn, 'b');
  assert.deepEqual(good.nextState.lastMove, { from: 'e2', to: 'e4' });
  assert.deepEqual(good.nextState.moveHistorySan, ['e4']);
});

test('chessEngine handles kingside/queenside castling, en passant, and all 4 promotions', () => {
  // Castling both sides available
  const castleFen = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';
  const sCastle = createChessState(castleFen);
  const kTargets = getLegalTargetsForSquare(sCastle, 'e1');
  assert.ok(kTargets.some((t) => t.to === 'g1' && t.isCastle));
  assert.ok(kTargets.some((t) => t.to === 'c1' && t.isCastle));

  const oo = applyPlayerMove(sCastle, 'e1', 'g1');
  assert.equal(oo.ok, true);
  const piecesAfterOo = getBoardPieces(oo.nextState);
  assert.ok(piecesAfterOo.some((p) => p.square === 'g1' && p.type === 'k'));
  assert.ok(piecesAfterOo.some((p) => p.square === 'f1' && p.type === 'r'));

  const ooo = applyPlayerMove(sCastle, 'e1', 'c1');
  assert.equal(ooo.ok, true);
  const piecesAfterOoo = getBoardPieces(ooo.nextState);
  assert.ok(piecesAfterOoo.some((p) => p.square === 'c1' && p.type === 'k'));
  assert.ok(piecesAfterOoo.some((p) => p.square === 'd1' && p.type === 'r'));

  // En passant
  const epFen = '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1';
  const sEp = createChessState(epFen);
  const epTargets = getLegalTargetsForSquare(sEp, 'e5');
  assert.ok(epTargets.some((t) => t.to === 'd6' && t.isCapture));
  const epRes = applyPlayerMove(sEp, 'e5', 'd6');
  assert.equal(epRes.ok, true);
  const epBoard = getBoardPieces(epRes.nextState);
  assert.equal(epBoard.some((p) => p.square === 'd5'), false); // captured pawn removed
  assert.ok(epBoard.some((p) => p.square === 'd6' && p.color === 'w' && p.type === 'p'));

  // Promotion choices q, r, b, n
  const promoFen = '4k3/P7/8/8/8/8/8/4K3 w - - 0 1';
  const sPromo = createChessState(promoFen);
  assert.equal(requiresPromotion(sPromo, 'a7', 'a8'), true);
  const a7Targets = getLegalTargetsForSquare(sPromo, 'a7');
  assert.equal(a7Targets.filter((t) => t.to === 'a8').length, 1); // deduplicated target
  assert.equal(a7Targets.find((t) => t.to === 'a8')?.isPromotion, true);

  for (const promoPiece of ['q', 'r', 'b', 'n']) {
    const res = applyPlayerMove(sPromo, 'a7', 'a8', promoPiece);
    assert.equal(res.ok, true);
    const promoted = getBoardPieces(res.nextState).find((p) => p.square === 'a8');
    assert.equal(promoted?.type, promoPiece);
    assert.equal(promoted?.color, 'w');
  }
});

test('chessEngine handles check, checkmate, stalemate, threefold repetition via history, insufficient material, and 50-move draw', () => {
  // Fool's mate -> Checkmate
  let s = createChessState();
  for (const san of ['f3', 'e5', 'g4', 'Qh4#']) {
    const step = applySanMove(s, san);
    assert.equal(step.ok, true);
    s = step.nextState;
  }
  assert.equal(s.isCheckmate, true);
  assert.equal(s.isGameOver, true);
  assert.match(s.statusText, /Black wins by checkmate/);

  // Stalemate
  const staleFen = '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1';
  const sStale = createChessState(staleFen);
  assert.equal(sStale.isStalemate, true);
  assert.equal(sStale.isDraw, true);
  assert.equal(sStale.isGameOver, true);
  assert.equal(sStale.statusText, 'Draw by stalemate');

  // Threefold repetition reconstructed from ordered move history
  let sRep = createChessState();
  for (const san of ['Nf3', 'Nf6', 'Ng1', 'Ng8', 'Nf3', 'Nf6', 'Ng1', 'Ng8']) {
    const step = applySanMove(sRep, san);
    assert.equal(step.ok, true);
    sRep = step.nextState;
  }
  assert.equal(sRep.isThreefoldRepetition, true);
  assert.equal(sRep.isDraw, true);
  assert.equal(sRep.statusText, 'Draw by threefold repetition');

  // Insufficient material (K + N vs K)
  const insuffFen = '4k3/8/8/8/8/8/5N2/4K3 w - - 0 1';
  const sInsuff = createChessState(insuffFen);
  assert.equal(sInsuff.isInsufficientMaterial, true);
  assert.equal(sInsuff.isDraw, true);
  assert.equal(sInsuff.statusText, 'Draw by insufficient material');

  // 50-move draw (halfmove clock >= 100)
  const fiftyFen = '4k3/8/8/8/8/8/7R/4K3 w - - 100 60';
  const sFifty = createChessState(fiftyFen);
  assert.equal(sFifty.isFiftyMoveDraw, true);
  assert.equal(sFifty.isDraw, true);
  assert.equal(sFifty.isGameOver, true);
});

test('chessEvaluation favors Black with negative scores, captures hanging material, validates FEN, and supports cooperative cancellation', async () => {
  // White ahead by a Queen -> positive score
  const whiteUpGame = new Chess('4k3/8/8/8/8/8/3Q4/4K3 w - - 0 1');
  assert.ok(evaluateBoard(whiteUpGame) > 80);

  // Black ahead by a Queen -> negative score
  const blackUpGame = new Chess('4k3/3q4/8/8/8/8/8/4K3 w - - 0 1');
  assert.ok(evaluateBoard(blackUpGame) < -80);

  // Undefended White Queen on e4 can be captured by Black Rook on e8
  const hangingQueenFen = '4r1k1/8/8/8/4Q3/8/8/6K1 b - - 0 1';
  const best = selectBestBlackMove(hangingQueenFen, [], hangingQueenFen, () => 0);
  assert.equal(best.moveSan, 'Rxe4');

  // Mismatched FEN rejected cleanly
  assert.throws(() =>
    selectBestBlackMove(DEFAULT_STARTING_FEN, ['e4'], DEFAULT_STARTING_FEN)
  );

  // Cancelled cooperative search aborts cleanly and returns null
  const afterE4 = applySanMove(createChessState(), 'e4');
  assert.equal(afterE4.ok, true);
  const cancelled = await selectBestBlackMoveCooperative(
    afterE4.nextState.initialFen,
    afterE4.nextState.moveHistorySan,
    afterE4.nextState.fen,
    () => true
  );
  assert.equal(cancelled, null);
});
