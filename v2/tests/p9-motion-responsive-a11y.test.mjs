import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { evaluateCorsOrigin } from '../src/features/assistant/server/security.mjs';
import { processChatRequest } from '../src/features/assistant/server/chatHandler.mjs';
import { loadSanitizedAssistantKnowledge } from '../src/features/assistant/server/knowledgeBuilder.mjs';

const require = createRequire(import.meta.url);
const esbuild = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const v2Root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = path.resolve(v2Root, '..');
const stylesCss = readFileSync(path.join(v2Root, 'src/styles.css'), 'utf8');
const pkgJson = JSON.parse(readFileSync(path.join(v2Root, 'package.json'), 'utf8'));
const rawProfile = JSON.parse(readFileSync(path.join(repoRoot, 'data/profile.json'), 'utf8'));

async function loadTsModule(entryRel) {
  const res = await esbuild.build({
    entryPoints: [path.join(v2Root, entryRel)],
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
  return mod.exports;
}

test('P9 CORS preview origin policy scopes HTTPS Vercel previews strictly and rejects wildcards/ports/credentials', () => {
  // Approved production and team preview origins
  assert.equal(evaluateCorsOrigin({ origin: 'https://portfolio-eta-pied-17.vercel.app' }).allowed, true);
  assert.equal(
    evaluateCorsOrigin({
      origin: 'https://portfolio-qpmv87p55-mistrykrish2005-1876s-projects.vercel.app',
    }).allowed,
    true
  );
  assert.equal(
    evaluateCorsOrigin({
      origin: 'https://portfolio-git-feat-portfolio-v2-krishmistry18-projects.vercel.app',
    }).allowed,
    true
  );

  // Disallowed origins: arbitrary vercel.app, lookalikes, suffixes, HTTP, port, credentials, paths, null, malformed
  assert.equal(evaluateCorsOrigin({ origin: 'https://attacker-portfolio.vercel.app' }).allowed, false);
  assert.equal(evaluateCorsOrigin({ origin: 'https://portfolio-eta-pied-17.vercel.app.evil.com' }).allowed, false);
  assert.equal(evaluateCorsOrigin({ origin: 'https://fake-portfolio-krishmistry18-projects.vercel.app' }).allowed, false);
  assert.equal(evaluateCorsOrigin({ origin: 'https://portfolio-krishmistry18-projects.vercel.app.evil' }).allowed, false);
  assert.equal(evaluateCorsOrigin({ origin: 'http://portfolio-eta-pied-17.vercel.app' }).allowed, false);
  assert.equal(evaluateCorsOrigin({ origin: 'https://portfolio-eta-pied-17.vercel.app:8443' }).allowed, false);
  assert.equal(evaluateCorsOrigin({ origin: 'https://user:pass@portfolio-eta-pied-17.vercel.app' }).allowed, false);
  assert.equal(evaluateCorsOrigin({ origin: 'https://portfolio-eta-pied-17.vercel.app/api/evil' }).allowed, false);
  assert.equal(evaluateCorsOrigin({ origin: 'null' }).allowed, false);
  assert.equal(evaluateCorsOrigin({ origin: 'not a valid origin' }).allowed, false);
});

test('P9 chatHandler reports liveAiConfigured and geminiAttempted truthfully including Gemini fallback', async () => {
  const knowledge = loadSanitizedAssistantKnowledge(repoRoot);

  // Case 1: Live disabled -> liveAiConfigured: false, geminiAttempted: false
  const disabledRes = await processChatRequest({
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    rawBodyText: JSON.stringify({ messages: [{ role: 'user', content: 'Tell me about NIGHTWATCH' }] }),
    dataset: knowledge,
    env: { ASSISTANT_LIVE_ENABLED: 'false' },
    rateLimiter: { check: () => ({ allowed: true, remaining: 9, resetAt: Date.now() + 60000 }) },
  });
  assert.equal(disabledRes.status, 200);
  assert.equal(disabledRes.body?.source, 'fallback');
  assert.equal(disabledRes.body?.liveAiConfigured, false);
  assert.equal(disabledRes.body?.geminiAttempted, false);

  // Case 2: Live enabled, Gemini HTTP 500 -> fallback reply MUST still report geminiAttempted: true
  const liveFallbackRes = await processChatRequest({
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    rawBodyText: JSON.stringify({ messages: [{ role: 'user', content: 'Tell me about NIGHTWATCH' }] }),
    dataset: knowledge,
    env: { ASSISTANT_LIVE_ENABLED: 'true', GEMINI_API_KEY: 'test-key-redacted' },
    fetcher: async () => ({ ok: false, status: 500, json: async () => ({}) }),
    rateLimiter: { check: () => ({ allowed: true, remaining: 9, resetAt: Date.now() + 60000 }) },
  });
  assert.equal(liveFallbackRes.status, 200);
  assert.equal(liveFallbackRes.body?.source, 'fallback');
  assert.equal(liveFallbackRes.body?.liveAiConfigured, true);
  assert.equal(liveFallbackRes.body?.geminiAttempted, true);
});

test('P9 design system enforces zero animation libs, >=12px base labels, overlay z-index hierarchy, and forced-colors/reduced-motion CSS', () => {
  // No banned heavy animation libraries in package.json
  const allDeps = { ...(pkgJson.dependencies || {}), ...(pkgJson.devDependencies || {}) };
  for (const banned of ['framer-motion', 'gsap', 'aos', 'lenis', 'locomotive-scroll']) {
    assert.equal(banned in allDeps, false);
  }

  // Centralized motion tokens present
  assert.match(stylesCss, /--ease-standard:\s*cubic-bezier\(0\.22,\s*1,\s*0\.36,\s*1\)/);
  assert.match(stylesCss, /scroll-padding-top:\s*5\.5rem/);
  assert.match(stylesCss, /\.v2-assistant-shell\.is-desktop-drawer\s*\{[^}]*height:\s*min\(600px/);
  assert.match(stylesCss, /@media\s*\(forced-colors:\s*active\)/);
  assert.match(stylesCss, /\.v2-filter-btn\.is-active\s+\.v2-filter-count\s*\{[^}]*background:\s*var\(--surface\)/);

  // Confirm no sub-0.75rem font sizes remain in styles.css
  const sub12Matches = stylesCss.match(/font-size:\s*0\.(6\d|7[0-4])rem/g) || [];
  assert.deepEqual(sub12Matches, []);

  // Verify strict z-index escalation: drawer (900) < assistant shell (910) < mobile sheet (940) < cert modal (950)
  const extractZ = (sel) => {
    const m = stylesCss.match(new RegExp(`${sel}[^}]*z-index:\\s*(\\d+)`));
    return m ? Number(m[1]) : -1;
  };
  assert.ok(extractZ('\\.v2-navbar') < extractZ('\\.v2-assistant-fab-wrap'));
  assert.ok(extractZ('\\.v2-assistant-fab-wrap') < extractZ('\\.v2-drawer-backdrop'));
  assert.ok(extractZ('\\.v2-drawer-backdrop') < extractZ('\\.v2-assistant-shell'));
  assert.ok(extractZ('\\.v2-assistant-shell\\.is-mobile-sheet') > extractZ('\\.v2-assistant-shell'));
  assert.ok(extractZ('\\.v2-cert-modal-backdrop') >= extractZ('\\.v2-assistant-shell\\.is-mobile-sheet'));
});

test('P9 SSR components pass semantic dl, scrollable tabIndex, and close-button accessible name checks', async () => {
  const { CaseStudyView } = await loadTsModule('src/components/projects/CaseStudyView.tsx');
  const { ResumePreviewModal } = await loadTsModule('src/components/resume/ResumePreviewModal.tsx');
  const { ChessLabGame } = await loadTsModule('src/features/three/chess/ChessLabGame.tsx');
  const { CubeLabGame } = await loadTsModule('src/features/three/cube/CubeLabGame.tsx');
  const { AssistantPanel } = await loadTsModule('src/features/assistant/AssistantPanel.tsx');

  const nightwatch = rawProfile.projects.find((p) => p.slug === 'nightwatch');
  const caseHtml = renderToStaticMarkup(
    React.createElement(CaseStudyView, { project: nightwatch, onBack: () => {} })
  );
  // Ensure no <article> directly wraps inside <dl>
  assert.equal(/<dl[^>]*class="v2-case-metrics-grid"/.test(caseHtml), false);
  assert.match(caseHtml, /class="v2-case-metrics-grid"/);

  const resumeHtml = renderToStaticMarkup(
    React.createElement(ResumePreviewModal, { resume: rawProfile.resume, onClose: () => {} })
  );
  assert.match(resumeHtml, /class="v2-resume-modal-body"[^>]*tabindex="0"/);

  const chessHtml = renderToStaticMarkup(
    React.createElement(ChessLabGame, {
      onDeactivate: () => {},
      reducedMotion: true,
    })
  );
  assert.match(chessHtml, /aria-label="Close Game — 3D Chess"/);

  const cubeHtml = renderToStaticMarkup(
    React.createElement(CubeLabGame, {
      cubeState: null,
      onCubeStateChange: () => {},
      onDeactivate: () => {},
      reducedMotion: true,
    })
  );
  assert.match(cubeHtml, /aria-label="Close Game — 3D Rubik&#x27;s Cube"/);

  const knowledge = loadSanitizedAssistantKnowledge(repoRoot);
  const assistantHtml = renderToStaticMarkup(
    React.createElement(AssistantPanel, {
      open: true,
      isMobileSheet: false,
      onClose: () => {},
      knowledge,
    })
  );
  // Pre-submission unknown notice never claims processing is entirely local or skips portfolio service
  assert.match(assistantHtml, /Questions are processed by the portfolio service/);
  assert.match(assistantHtml, /tabindex="0" role="log"/);
});

test('P9 closure enforces 5-state assistant privacy disclosure, roving-tabindex heatmap, and matching Hero DOM order', async () => {
  const { deriveAssistantPrivacyNotice, nextServerAiStateOnSuccess } = await loadTsModule(
    'src/features/assistant/useAssistant.ts'
  );
  const { HeroSection } = await loadTsModule('src/sections/HeroSection.tsx');
  const codeActivitySrc = readFileSync(path.join(v2Root, 'src/sections/CodeActivitySection.tsx'), 'utf8');
  const useAssistantSrc = readFileSync(path.join(v2Root, 'src/features/assistant/useAssistant.ts'), 'utf8');

  // 1) Unknown before first submission
  assert.match(deriveAssistantPrivacyNotice('unknown', false, 'ready'), /if live AI is enabled on the server, prompts may be sent to Google Gemini/);
  // 2) Confirmed disabled
  assert.equal(nextServerAiStateOnSuccess({ source: 'fallback', liveAiConfigured: false, geminiAttempted: false }), 'disabled');
  assert.match(deriveAssistantPrivacyNotice('disabled', false, 'fallback'), /live Google Gemini processing is disabled for this response/);
  // 3) Enabled
  assert.equal(nextServerAiStateOnSuccess({ source: 'gemini', liveAiConfigured: true, geminiAttempted: true }), 'enabled');
  assert.match(deriveAssistantPrivacyNotice('enabled', true, 'gemini'), /Live AI is enabled on the portfolio service/);
  // 4) Gemini attempted -> deterministic fallback still discloses Gemini
  assert.equal(nextServerAiStateOnSuccess({ source: 'fallback', liveAiConfigured: true, geminiAttempted: true }), 'enabled');
  assert.match(deriveAssistantPrivacyNotice('enabled', true, 'fallback'), /even when a fallback answer appears/);
  // 5) Missing authoritative flag or catch failure reverts to conservative unknown wording
  assert.equal(nextServerAiStateOnSuccess({ source: 'fallback' }), 'unknown');
  assert.match(useAssistantSrc, /catch \(err\)[\s\S]*setServerAiState\('unknown'\)/);

  // Roving tabindex heatmap + single group without 366 tab stops
  assert.match(codeActivitySrc, /role="group"/);
  assert.match(codeActivitySrc, /tabIndex=\{isSelected \? 0 : -1\}/);
  assert.match(codeActivitySrc, /aria-pressed=\{isSelected\}/);

  // Hero DOM order places intro -> portrait -> actions so visual order matches reading/focus order on mobile
  const heroHtml = renderToStaticMarkup(React.createElement(HeroSection, {}));
  const introIdx = heroHtml.indexOf('class="v2-hero-intro"');
  const portraitIdx = heroHtml.indexOf('class="v2-hero-portrait-col"');
  const actionsIdx = heroHtml.indexOf('class="v2-hero-actions-block"');
  assert.ok(introIdx >= 0 && portraitIdx > introIdx && actionsIdx > portraitIdx);
});
