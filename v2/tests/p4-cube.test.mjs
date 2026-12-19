import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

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
  applyCubeTurn,
  createSolvedCubeState,
  CUBE_FACE_ORDER,
  isCubeSolved,
  isOrthogonalMatrix,
  matrixDet3,
  validateCubeState,
} = await loadTsModule('src/features/three/cube/cubeState.ts');

const {
  BoundedCubeMoveQueue,
  createSeededPrng,
  generateShuffleMoves,
  invertMove,
} = await loadTsModule('src/features/three/cube/cubeMoves.ts');

test('solved cube invariants hold cleanly (27 unique cubelets, integer grid, orthogonal det +1)', () => {
  const solved = createSolvedCubeState();
  assert.equal(solved.cubelets.length, 27);
  assert.equal(isCubeSolved(solved), true);
  assert.equal(validateCubeState(solved).valid, true);
  for (const c of solved.cubelets) {
    assert.equal(isOrthogonalMatrix(c.orient), true);
    assert.equal(matrixDet3(c.orient), 1);
  }
});

test('all 9 cube layer/slice moves satisfy inverse identity and 4-turn identity', () => {
  const solved = createSolvedCubeState();

  for (const face of CUBE_FACE_ORDER) {
    // Move then inverse restores solved state
    const once = applyCubeTurn(solved, face, false);
    assert.equal(isCubeSolved(once), false);
    assert.equal(validateCubeState(once).valid, true);

    const undone = applyCubeTurn(once, face, true);
    assert.equal(isCubeSolved(undone), true);
    assert.equal(validateCubeState(undone).valid, true);

    // Inverse first then forward restores solved state
    const revOnce = applyCubeTurn(solved, face, true);
    assert.equal(isCubeSolved(revOnce), false);
    const revUndone = applyCubeTurn(revOnce, face, false);
    assert.equal(isCubeSolved(revUndone), true);

    // 4 identical quarter turns restore solved state
    let cur = solved;
    for (let i = 0; i < 4; i += 1) {
      cur = applyCubeTurn(cur, face, false);
      assert.equal(validateCubeState(cur).valid, true);
    }
    assert.equal(isCubeSolved(cur), true);
  }
});

test('long seeded legal move sequences preserve invariants and reverse back to solved state cleanly', () => {
  const rng = createSeededPrng(20261219);
  const sequence = generateShuffleMoves(60, rng);
  let state = createSolvedCubeState();

  for (const move of sequence) {
    state = applyCubeTurn(state, move.face, move.reverse);
    const check = validateCubeState(state);
    assert.equal(check.valid, true, check.error);
  }
  assert.equal(state.moveCount, 60);

  for (let i = sequence.length - 1; i >= 0; i -= 1) {
    const inv = invertMove(sequence[i]);
    state = applyCubeTurn(state, inv.face, inv.reverse);
  }
  assert.equal(isCubeSolved(state), true);
  assert.equal(state.moveCount, 120);
});

test('14-move shuffle is legal and deterministic per PRNG, and BoundedCubeMoveQueue handles capacity & reset', () => {
  const m1 = generateShuffleMoves(14, createSeededPrng(777));
  const m2 = generateShuffleMoves(14, createSeededPrng(777));
  assert.equal(m1.length, 14);
  assert.deepEqual(m1, m2);

  let s = createSolvedCubeState();
  for (const mv of m1) {
    assert.ok(CUBE_FACE_ORDER.includes(mv.face));
    s = applyCubeTurn(s, mv.face, mv.reverse);
  }
  assert.equal(validateCubeState(s).valid, true);
  assert.equal(isCubeSolved(s), false);

  const q = new BoundedCubeMoveQueue(10);
  const batch1 = q.enqueueMany(m1);
  assert.equal(batch1.enqueued, 10);
  assert.equal(batch1.dropped, 4);
  assert.equal(q.enqueue({ face: 'U', reverse: false }), false);
  assert.equal(q.length, 10);
  q.clear();
  assert.equal(q.length, 0);
});
