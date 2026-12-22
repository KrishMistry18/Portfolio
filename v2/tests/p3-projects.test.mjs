import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const esbuild = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const v2Root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = path.resolve(v2Root, '..');
const rawCanonical = JSON.parse(readFileSync(path.join(repoRoot, 'data/profile.json'), 'utf8'));
const internalEvidence = JSON.parse(readFileSync(path.join(repoRoot, 'data/internal-evidence.json'), 'utf8'));
const publicGenerated = JSON.parse(readFileSync(path.join(v2Root, 'src/data/public-profile.generated.json'), 'utf8'));

test('build-time public sanitizer strips synthetic sentinels, internal keys, suppressed repos, and unavailable demos', async () => {
  const { buildSanitizedPublicProfile } = await import('../scripts/generate-public-data.mjs');

  const sentinelPayload = structuredClone(rawCanonical);
  sentinelPayload.internalEvidenceNotes = ['SYNTHETIC_INTERNAL_SENTINEL_987654'];
  sentinelPayload._privateAuditMeta = 'SYNTHETIC_PRIVATE_MARKER_321';
  sentinelPayload.projects[0].internalOnly = 'SYNTHETIC_PROJECT_SECRET_777';

  const sanitized = buildSanitizedPublicProfile(sentinelPayload, internalEvidence);
  const serialized = JSON.stringify(sanitized);

  assert.equal(serialized.includes('SYNTHETIC_INTERNAL_SENTINEL_987654'), false);
  assert.equal(serialized.includes('SYNTHETIC_PRIVATE_MARKER_321'), false);
  assert.equal(serialized.includes('SYNTHETIC_PROJECT_SECRET_777'), false);
  assert.equal(serialized.includes('internalEvidenceNotes'), false);
  assert.equal(serialized.includes('ownerReportedCapabilities'), false);
  assert.equal(serialized.includes('reported in owner résumé'), false);
  assert.equal(serialized.includes('https://github.com/KrishMistry18/DigiPlus'), false);
  assert.equal(serialized.includes('https://github.com/KrishMistry18/Hemisphere'), false);

  const nw = sanitized.projects.find((p) => p.slug === 'nightwatch');
  assert.equal(nw.repoAccess, 'suppressed');
  assert.equal(nw.repoUrl, undefined);
  assert.equal(nw.demoStatus, 'degraded');
  assert.equal(nw.liveUrl, undefined);

  const hemi = sanitized.projects.find((p) => p.slug === 'hemisphere');
  assert.equal(hemi.repoAccess, 'suppressed');
  assert.equal(hemi.repoUrl, undefined);
  assert.equal(hemi.demoStatus, 'live');
  assert.ok(hemi.liveUrl);

  const edu = sanitized.projects.find((p) => p.slug === 'educycle');
  assert.equal(edu.demoStatus, 'unavailable');
  assert.equal(edu.liveUrl, undefined);

  const crowd = sanitized.projects.find((p) => p.slug === 'crowdpulse');
  assert.equal(crowd.demoStatus, 'auth-gated');
  assert.equal(crowd.liveUrl, undefined);

  const wp = sanitized.projects.find((p) => p.slug === 'watchparty');
  assert.equal(wp.demoStatus, 'unconfirmed');
  assert.equal(wp.liveUrl, undefined);
});

test('project catalog preserves 12 unique slugs, 4 flagships in exact order, and 8 additional default projects', async () => {
  const {
    getFeaturedProjects,
    getAdditionalProjects,
    getProjectsByCategory,
    getProjectCategoryCounts,
    getProjectBySlug,
  } = await import('../src/data/selectors.ts');

  assert.equal(publicGenerated.projects.length, 12);
  assert.equal(new Set(publicGenerated.projects.map((p) => p.slug)).size, 12);

  const featured = getFeaturedProjects(publicGenerated);
  assert.deepEqual(
    featured.map((p) => p.name),
    ['Symphonix', 'ImpactGlobe', 'HemiSphere', 'HeritageGuide']
  );
  assert.equal(featured[0].status, 'in-development');
  assert.equal(featured[3].status, 'completed');

  const additional = getAdditionalProjects(publicGenerated);
  assert.equal(additional.length, 8);
  assert.equal(additional.some((p) => p.featured), false);

  const counts = getProjectCategoryCounts(publicGenerated);
  assert.equal(counts.all, 8);
  assert.equal(counts['data-engineering'], 1);
  assert.equal(counts.mobile, 1);
  assert.equal(counts['ai-ml'] + counts['full-stack'] + counts['other-engineering'] + counts['data-engineering'] + counts.mobile, 12);

  // Category filter includes matching flagship items
  const aiMl = getProjectsByCategory('ai-ml', publicGenerated);
  assert.ok(aiMl.some((p) => p.slug === 'impactglobe' && p.featured));
  assert.ok(aiMl.some((p) => p.slug === 'symphonix' && p.featured));
  assert.ok(aiMl.some((p) => p.slug === 'crowdpulse' && !p.featured));

  const nw = getProjectBySlug('nightwatch', publicGenerated);
  assert.ok(nw?.caseStudy?.architecture?.layers.length >= 4);
  assert.ok(nw?.caseStudy?.metrics?.length >= 4);
});

test('project hash router parses valid slugs, rejects non-work hashes, and handles invalid slugs safely', async () => {
  const { parseProjectRouteHash, parseProjectRouteLocation, getProjectRoutePath } = await import('../src/utils/projectRoute.ts');
  const { getProjectBySlug } = await import('../src/data/selectors.ts');
  assert.equal(getProjectRoutePath('NIGHTWATCH'), '/work/nightwatch');
  assert.deepEqual(parseProjectRouteLocation('/work/nightwatch', ''), {
    isCaseStudyRoute: true,
    slug: 'nightwatch',
  });
  assert.deepEqual(parseProjectRouteLocation('/', '#/work/nightwatch'), {
    isCaseStudyRoute: true,
    slug: 'nightwatch',
  });
  assert.deepEqual(parseProjectRouteHash('#/work/nightwatch'), {
    isCaseStudyRoute: true,
    slug: 'nightwatch',
  });
  assert.deepEqual(parseProjectRouteHash('#/work/unknown-project/'), {
    isCaseStudyRoute: true,
    slug: 'unknown-project',
  });
  assert.equal(getProjectBySlug('unknown-project', publicGenerated), undefined);
  assert.deepEqual(parseProjectRouteHash('#about'), {
    isCaseStudyRoute: false,
    slug: null,
  });
  assert.deepEqual(parseProjectRouteHash('#work'), {
    isCaseStudyRoute: false,
    slug: null,
  });
});

test('rendered ProjectsSection & CaseStudyView enforce demo/repo safeguards and aria-pressed filters', async () => {
  const bundleAndRender = async (entryRel, exportName, props = {}) => {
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
    new Function('require', 'module', 'exports', res.outputFiles[0].text)(require, mod, mod.exports);
    return renderToStaticMarkup(React.createElement(mod.exports[exportName], props));
  };

  const sectionHtml = await bundleAndRender('src/sections/ProjectsSection.tsx', 'ProjectsSection', {
    invalidSlug: 'bad-slug',
  });
  assert.match(sectionHtml, /Additional Engineering Projects/);
  assert.match(sectionHtml, /8 additional projects · 12 total including featured work/);
  assert.match(sectionHtml, /aria-pressed="true"/);
  assert.match(sectionHtml, /bad-slug/);
  assert.equal(sectionHtml.includes('role="tablist"'), false);
  assert.equal(sectionHtml.includes('KrishMistry18/DigiPlus'), false);
  assert.equal(sectionHtml.includes('KrishMistry18/Hemisphere'), false);

  const nightwatchProj = publicGenerated.projects.find((p) => p.slug === 'nightwatch');
  assert.ok(nightwatchProj);
  const nwHtml = await bundleAndRender('src/components/projects/CaseStudyView.tsx', 'CaseStudyView', {
    project: nightwatchProj,
    onBackToWork: () => {},
  });
  assert.match(nwHtml, /Back to Work/);
  assert.match(nwHtml, /System Architecture/);
  assert.match(nwHtml, /~273K/);
  assert.match(nwHtml, /Source code currently unavailable\./);
  assert.match(nwHtml, /Live demo temporarily unavailable\./);
  assert.equal(nwHtml.includes('https://nightwatch-5cpu.onrender.com/'), false);
  assert.equal(nwHtml.includes('KrishMistry18/DigiPlus'), false);

  const crowdProj = publicGenerated.projects.find((p) => p.slug === 'crowdpulse');
  const crowdHtml = await bundleAndRender('src/components/projects/CaseStudyView.tsx', 'CaseStudyView', {
    project: crowdProj,
    onBackToWork: () => {},
  });
  assert.match(crowdHtml, /Passkey-protected demo \(public preview unavailable\)\./);
  assert.equal(crowdHtml.includes('krishmistry18-crowdpulse.hf.space'), false);

  const symProj = publicGenerated.projects.find((p) => p.slug === 'symphonix');
  assert.ok(symProj);
  const symHtml = await bundleAndRender('src/components/projects/CaseStudyView.tsx', 'CaseStudyView', {
    project: symProj,
    onBackToWork: () => {},
  });
  assert.equal(symHtml.includes('Symphonix — Symphonix'), false);
});

test('AI assistant context and compiled v2/dist contain zero internal evidence or suppressed repo links', async () => {
  const { buildAssistantSystemContext } = await import('../src/features/assistant/knowledgeAdapter.ts');
  const ctx = buildAssistantSystemContext(publicGenerated);
  assert.equal(ctx.includes('KrishMistry18/DigiPlus'), false);
  assert.equal(ctx.includes('KrishMistry18/Hemisphere'), false);
  assert.equal(ctx.includes('internalEvidenceNotes'), false);
  assert.equal(ctx.includes('DGP1.'), false);
  assert.equal(ctx.includes('MH3007-2'), false);

  const distDir = path.join(v2Root, 'dist');
  if (existsSync(distDir)) {
    const walk = (dir) => {
      const files = [];
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) files.push(...walk(full));
        else if (/\.(js|css|html|json|map)$/i.test(entry.name)) files.push(full);
      }
      return files;
    };
    for (const f of walk(distDir)) {
      const content = readFileSync(f, 'utf8');
      assert.equal(content.includes('KrishMistry18/DigiPlus'), false, `Leaked suppressed repo in ${f}`);
      assert.equal(content.includes('KrishMistry18/Hemisphere'), false, `Leaked suppressed repo in ${f}`);
      assert.equal(content.includes('internalEvidenceNotes'), false, `Leaked internal field in ${f}`);
      assert.equal(content.includes('DGP1.'), false, `Leaked receipt token in ${f}`);
      assert.equal(content.includes('MH3007-2'), false, `Leaked cell ID in ${f}`);
    }
  }
});
