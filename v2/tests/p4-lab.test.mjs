import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const esbuild = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const v2Root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(v2Root, 'dist');

async function renderInteractiveLabHtml() {
  const res = await esbuild.build({
    entryPoints: [path.join(v2Root, 'src/sections/InteractiveLabSection.tsx')],
    bundle: true,
    write: false,
    platform: 'node',
    format: 'cjs',
    jsx: 'automatic',
    loader: { '.css': 'empty' },
    external: ['react', 'react-dom', 'react-dom/server'],
  });
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', res.outputFiles[0].text)(
    require,
    mod,
    mod.exports
  );
  return renderToStaticMarkup(React.createElement(mod.exports.InteractiveLabSection));
}

test('InteractiveLabSection renders explicit activation cards cleanly without placeholder text or WebGL on load', async () => {
  const html = await renderInteractiveLabHtml();
  assert.match(html, /Interactive Engineering Lab/);
  assert.match(html, /Play Chess/);
  assert.match(html, /Explore Cube/);
  assert.match(html, /\/assets\/lab\/chess-preview\.webp/);
  assert.match(html, /\/assets\/lab\/cube-preview\.webp/);
  assert.equal(html.includes('Scheduled for P4'), false);
  assert.equal(html.includes('3D WebGL Canvas Slot'), false);
  assert.equal(html.includes('<canvas'), false);
  assert.match(html, /Ask Krish AI/);

  const chessPreviewPath = path.join(v2Root, 'public/assets/lab/chess-preview.webp');
  const cubePreviewPath = path.join(v2Root, 'public/assets/lab/cube-preview.webp');
  assert.equal(existsSync(chessPreviewPath), true);
  assert.equal(existsSync(cubePreviewPath), true);
  const combinedPreviewBytes =
    readFileSync(chessPreviewPath).byteLength +
    readFileSync(cubePreviewPath).byteLength;
  assert.ok(
    combinedPreviewBytes < 100 * 1024,
    `Expected combined Lab previews < 100KB, got ${combinedPreviewBytes}`
  );

  const chessUiSrc = readFileSync(
    path.join(v2Root, 'src/features/three/chess/ChessLabGame.tsx'),
    'utf8'
  );
  assert.match(chessUiSrc, /v2-chess-2d-board/);
  assert.match(chessUiSrc, /Recreate 3D View/);
  assert.match(chessUiSrc, /Close Game/);

  const labSrc = readFileSync(
    path.join(v2Root, 'src/sections/InteractiveLabSection.tsx'),
    'utf8'
  );
  // Ensure no eager runtime imports or new global window hooks
  assert.equal(/from ['"]three['"]/.test(labSrc), false);
  assert.equal(/from ['"]chess\.js['"]/.test(labSrc), false);
  assert.equal(labSrc.includes('window.__'), false);
  assert.match(labSrc, /\(min-width:\s*880px\)/);

  const fallbackSrc = readFileSync(
    path.join(v2Root, 'src/features/three/InteractiveLabFallback.tsx'),
    'utf8'
  );
  assert.match(fallbackSrc, /lazy\(loader\)/);
  assert.match(fallbackSrc, /Retry/);

  const hostSrc = readFileSync(
    path.join(v2Root, 'src/features/three/shared/threeSceneHost.ts'),
    'utf8'
  );
  assert.match(hostSrc, /ResizeObserver/);
  assert.match(hostSrc, /webglcontextlost/);
  assert.match(hostSrc, /webglcontextrestored/);
  assert.match(hostSrc, /disposeObject3D/);
  assert.match(hostSrc, /renderer\.dispose\(\)/);
});

test('production v2/dist isolates Three.js, chess.js, and Worker from homepage entry bundle', () => {
  if (!existsSync(distDir)) {
    // Allow running npm test before npm run build in fresh CI environments
    return;
  }
  const indexHtml = readFileSync(path.join(distDir, 'index.html'), 'utf8');
  assert.equal(indexHtml.includes('three-vendor'), false);
  assert.equal(indexHtml.includes('chess-rules'), false);
  assert.equal(indexHtml.includes('ChessLabGame'), false);
  assert.equal(indexHtml.includes('CubeLabGame'), false);
  assert.equal(indexHtml.includes('chessAi.worker'), false);

  const assetsDir = path.join(distDir, 'assets');
  const files = readdirSync(assetsDir);

  const mainJsFile = files.find((f) => /^index-.*\.js$/.test(f));
  assert.ok(mainJsFile, 'Expected main index-*.js chunk');
  const mainJs = readFileSync(path.join(assetsDir, mainJsFile), 'utf8');
  assert.equal(mainJs.includes('WebGLRenderer'), false);
  assert.equal(mainJs.includes('Chess('), false);
  assert.equal(mainJs.includes('ThreeBoundary'), false);

  const threeChunk = files.find((f) => /^three-vendor-.*\.js$/.test(f));
  const chessRulesChunk = files.find((f) => /^chess-rules-.*\.js$/.test(f));
  const chessLabChunk = files.find((f) => /^ChessLabGame-.*\.js$/.test(f));
  const cubeLabChunk = files.find((f) => /^CubeLabGame-.*\.js$/.test(f));
  const workerChunk = files.find((f) => /^chessAi\.worker-.*\.js$/.test(f));

  assert.ok(threeChunk, 'Expected shared lazy three-vendor chunk');
  assert.ok(chessRulesChunk, 'Expected lazy chess-rules chunk');
  assert.ok(chessLabChunk, 'Expected separate lazy ChessLabGame chunk');
  assert.ok(cubeLabChunk, 'Expected separate lazy CubeLabGame chunk');
  assert.ok(workerChunk, 'Expected dedicated chessAi worker chunk');

  // Verify Cube chunk does NOT statically import chess rules chunk
  const cubeJs = readFileSync(path.join(assetsDir, cubeLabChunk), 'utf8');
  assert.equal(cubeJs.includes('chess-rules'), false);
  assert.equal(cubeJs.includes('chessAi.worker'), false);
});

test('orbitPointerController & visibilityController symmetrically release listeners and observers on cleanup', async () => {
  const buildModule = async (relPath) => {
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
  };

  const { attachOrbitPointerController } = await buildModule(
    'src/features/three/shared/orbitPointerController.ts'
  );
  const { createVisibilityController } = await buildModule(
    'src/features/three/shared/visibilityController.ts'
  );

  // Instrument pointer DOM event target
  const activeDomListeners = new Map();
  const fakeDom = {
    style: { cursor: '' },
    addEventListener(type, fn) {
      if (!activeDomListeners.has(type)) activeDomListeners.set(type, new Set());
      activeDomListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      activeDomListeners.get(type)?.delete(fn);
    },
  };
  const detachOrbit = attachOrbitPointerController(fakeDom, {});
  assert.equal(activeDomListeners.get('pointerdown').size, 1);
  assert.equal(activeDomListeners.get('pointermove').size, 1);
  assert.equal(activeDomListeners.get('pointerup').size, 1);
  assert.equal(activeDomListeners.get('pointercancel').size, 1);
  assert.equal(activeDomListeners.get('lostpointercapture').size, 1);
  detachOrbit();
  for (const [, set] of activeDomListeners) {
    assert.equal(set.size, 0);
  }

  // Instrument IntersectionObserver & document visibilitychange listener
  let ioObserved = 0;
  let ioDisconnected = 0;
  const docListeners = new Set();
  const origIO = globalThis.IntersectionObserver;
  const origDoc = globalThis.document;
  globalThis.IntersectionObserver = class {
    observe() {
      ioObserved += 1;
    }
    disconnect() {
      ioDisconnected += 1;
    }
  };
  globalThis.document = {
    visibilityState: 'visible',
    addEventListener(type, fn) {
      if (type === 'visibilitychange') docListeners.add(fn);
    },
    removeEventListener(type, fn) {
      if (type === 'visibilitychange') docListeners.delete(fn);
    },
  };
  try {
    const visCtrl = createVisibilityController(fakeDom, () => {});
    assert.equal(ioObserved, 1);
    assert.equal(docListeners.size, 1);
    visCtrl.destroy();
    assert.equal(ioDisconnected, 1);
    assert.equal(docListeners.size, 0);
  } finally {
    globalThis.IntersectionObserver = origIO;
    globalThis.document = origDoc;
  }
});
