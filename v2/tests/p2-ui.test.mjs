import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const esbuild = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const v2Root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const stylesCss = readFileSync(path.join(v2Root, 'src/styles.css'), 'utf8');
const navbarSrc = readFileSync(path.join(v2Root, 'src/components/layout/Navbar.tsx'), 'utf8');
const appShellSrc = readFileSync(path.join(v2Root, 'src/components/layout/AppShell.tsx'), 'utf8');
const useRevealSrc = readFileSync(path.join(v2Root, 'src/hooks/useReveal.ts'), 'utf8');
const rawProfile = JSON.parse(
  readFileSync(path.resolve(v2Root, '../data/profile.json'), 'utf8')
);

async function renderAppToHtml() {
  const result = await esbuild.build({
    entryPoints: [path.join(v2Root, 'src/app/App.tsx')],
    bundle: true,
    write: false,
    platform: 'node',
    format: 'cjs',
    jsx: 'automatic',
    loader: { '.css': 'empty' },
    external: ['react', 'react-dom', 'react-dom/server'],
  });
  const code = result.outputFiles[0].text;
  const mod = { exports: {} };
  const fn = new Function('require', 'module', 'exports', code);
  fn(require, mod, mod.exports);
  return renderToStaticMarkup(React.createElement(mod.exports.App));
}

test('rendered P2 App preserves dynamic stats, Symphonix headings without audit jargon, and valid nav targets', async () => {
  const html = await renderAppToHtml();

  // Single primary H1 & original profile portrait
  const h1Matches = html.match(/<h1\b/g) ?? [];
  assert.equal(h1Matches.length, 1);
  assert.match(html, /Krish Hitendra Mistry/);
  assert.match(html, /assets\/profile\/My_profile_picture\.jpeg/);

  // Dynamic canonical counts rendered in Hero
  assert.match(html, /9\.2\/10 CGPA/);
  assert.match(html, /3 Internships/);
  assert.match(html, /11 Completed/);
  assert.match(html, /Class of 2027/);

  // Symphonix professional headings & clean omission of internal audit phrasing
  assert.match(html, /id="engineering-focus-heading"[^>]*>Symphonix<\/h2>/);
  assert.match(html, /Single-GPU inference scheduling, policy gates, and tamper-evident audit/);
  assert.equal(html.includes('Symphonix — Symphonix'), false);
  assert.match(html, /Prototype Architecture/);
  assert.match(html, /Current Development Focus/);
  assert.match(html, /Planned Capabilities/);
  assert.equal(html.includes('Owner-Reported Prototype'), false);
  assert.equal(html.toLowerCase().includes('public source verification pending'), false);
  assert.equal(html.toLowerCase().includes('reported in owner résumé'), false);

  // Journey milestones rendered
  for (const milestone of rawProfile.journey) {
    const escapedTitle = milestone.title.replace(/&/g, '&amp;');
    assert.ok(
      html.includes(milestone.title) || html.includes(escapedTitle),
      `Missing journey title: ${milestone.title}`
    );
  }

  // Every navigation anchor href="#..." resolves to an id="..." in rendered sections
  const sectionIds = new Set([...html.matchAll(/<section[^>]+id="([^"]+)"/g)].map((m) => m[1]));
  const navHrefs = [...navbarSrc.matchAll(/id:\s*'([a-z-]+)'/g)].map((m) => m[1]);
  navHrefs.push('contact');
  for (const target of navHrefs) {
    assert.ok(sectionIds.has(target), `Navigation destination #${target} missing rendered section`);
  }
});

test('dynamic hero statistics recalculate from profile entries rather than hardcoding', async () => {
  const { getHeroStats } = await import('../src/data/selectors.ts');
  const cloned = structuredClone(rawProfile);
  const baseStats = getHeroStats(cloned);
  assert.equal(baseStats.completedInternships, 3);
  assert.equal(baseStats.completedTrainings, 1);
  assert.equal(baseStats.completedProjects, 11);
  assert.equal(baseStats.inDevelopmentProjects, 1);

  cloned.experience.push({
    ...cloned.experience[0],
    company: 'Synthetic Check Lab',
    programType: 'internship',
    status: 'completed',
  });
  cloned.projects.push({
    ...cloned.projects[0],
    name: 'Synthetic Check App',
    status: 'in-development',
  });
  const updated = getHeroStats(cloned);
  assert.equal(updated.completedInternships, 4);
  assert.equal(updated.inDevelopmentProjects, 2);
});

test('Navbar & AppShell enforce desktop More dropdown keyboard nav and modal mobile drawer focus trap', () => {
  // Desktop More dropdown accessibility attributes & keyboard handlers
  assert.match(navbarSrc, /aria-haspopup="menu"/);
  assert.match(navbarSrc, /aria-expanded=\{moreOpen\}/);
  assert.match(navbarSrc, /role="menu"/);
  assert.match(navbarSrc, /role="menuitem"/);
  assert.match(navbarSrc, /event\.key === 'ArrowDown'/);
  assert.match(navbarSrc, /event\.key === 'ArrowUp'/);
  assert.match(navbarSrc, /event\.key === 'Home'/);
  assert.match(navbarSrc, /event\.key === 'End'/);
  assert.match(navbarSrc, /event\.key === 'Escape'[\s\S]*?moreBtnRef\.current\?\.focus\(\)/);

  // Mobile modal drawer dialog, Escape focus restore, and Tab trap
  assert.match(navbarSrc, /role="dialog"/);
  assert.match(navbarSrc, /aria-modal="true"/);
  assert.match(navbarSrc, /event\.key === 'Tab'/);
  assert.match(navbarSrc, /event\.shiftKey/);
  assert.match(navbarSrc, /menuBtnRef\.current\?\.focus\(\)/);

  // Background inertia on <main> and footer wrapper while mobile drawer is open
  assert.match(appShellSrc, /mainEl\.setAttribute\('inert', ''\)/);
  assert.match(appShellSrc, /mainEl\.setAttribute\('aria-hidden', 'true'\)/);
  assert.match(appShellSrc, /footerEl\.setAttribute\('inert', ''\)/);
  assert.match(appShellSrc, /mainEl\.removeAttribute\('inert'\)/);
});

test('reduced-motion rules disable motion transforms, keep reveal content visible, and reset scroll-behavior', () => {
  assert.match(useRevealSrc, /useReducedMotion/);
  assert.match(useRevealSrc, /if \(reducedMotion\)\s*\{\s*setRevealed\(true\);/);
  assert.match(useRevealSrc, /typeof IntersectionObserver === 'undefined'/);
  assert.match(stylesCss, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(stylesCss, /scroll-behavior:\s*auto/);
  assert.match(stylesCss, /\.v2-reveal\s*\{[\s\S]*?opacity:\s*1\s*!important;[\s\S]*?transform:\s*none\s*!important;/);
});

test('journey milestone validation enforces unique ids and valid categories & statuses', async () => {
  const { validateProfile, ProfileValidationError } = await import('../src/schemas/profileSchema.ts');
  const dupId = structuredClone(rawProfile);
  dupId.journey.push(structuredClone(dupId.journey[0]));
  assert.throws(
    () => validateProfile(dupId),
    (err) => err instanceof ProfileValidationError && err.issues.some((i) => i.includes('journey') && i.includes('duplicated'))
  );

  const badStatus = structuredClone(rawProfile);
  badStatus.journey[0].status = 'unknown';
  assert.throws(
    () => validateProfile(badStatus),
    (err) => err instanceof ProfileValidationError && err.issues.some((i) => i.includes('journey[0].status'))
  );
});
