import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const require = createRequire(import.meta.url);
const esbuild = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const v2Root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = path.resolve(v2Root, '..');
const distDir = path.join(v2Root, 'dist');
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

test('P10 dependency budget preserves exact 4 runtime dependencies and ChunkErrorBoundary resilience', () => {
  const pkg = JSON.parse(readFileSync(path.join(v2Root, 'package.json'), 'utf8'));
  assert.deepEqual(Object.keys(pkg.dependencies).sort(), [
    'chess.js',
    'react',
    'react-dom',
    'three',
  ]);

  const appSrc = readFileSync(path.join(v2Root, 'src/app/App.tsx'), 'utf8');
  const trophySrc = readFileSync(path.join(v2Root, 'src/sections/TrophyRoomSection.tsx'), 'utf8');
  const leadSrc = readFileSync(path.join(v2Root, 'src/sections/LeadershipSection.tsx'), 'utf8');
  const actSrc = readFileSync(path.join(v2Root, 'src/sections/ActivityBoundary.tsx'), 'utf8');
  const asstSrc = readFileSync(path.join(v2Root, 'src/features/assistant/AssistantLauncher.tsx'), 'utf8');
  for (const s of [appSrc, trophySrc, leadSrc, actSrc, asstSrc]) {
    assert.match(s, /ChunkErrorBoundary/);
  }
});

test('P10 clean /work/<slug> routes, legacy hash fallback, and SEO metadata contract hold', async () => {
  const {
    getProjectRoutePath,
    parseProjectRouteHash,
    parseProjectRouteLocation,
  } = await import('../src/utils/projectRoute.ts');
  const { buildSeoMetadata, CANONICAL_ORIGIN } = await import('../src/data/selectors.ts');
  const { sanitizePortfolioHref } = await loadTsModule(
    'src/features/assistant/responseRenderer.tsx'
  );

  assert.equal(CANONICAL_ORIGIN, 'https://portfolio-eta-pied-17.vercel.app');
  assert.equal(getProjectRoutePath('NIGHTWATCH'), '/work/nightwatch');
  assert.deepEqual(parseProjectRouteLocation('/work/nightwatch/', ''), {
    isCaseStudyRoute: true,
    slug: 'nightwatch',
  });
  assert.deepEqual(parseProjectRouteLocation('/', '#/work/impactglobe'), {
    isCaseStudyRoute: true,
    slug: 'impactglobe',
  });
  assert.deepEqual(parseProjectRouteHash('#/work/hemisphere'), {
    isCaseStudyRoute: true,
    slug: 'hemisphere',
  });

  assert.equal(sanitizePortfolioHref('/work/nightwatch'), '/work/nightwatch');
  assert.equal(sanitizePortfolioHref('#/work/nightwatch'), '#/work/nightwatch');
  assert.equal(sanitizePortfolioHref('/work/../secret'), null);

  const pubProfile = JSON.parse(
    readFileSync(path.join(v2Root, 'src/data/public-profile.generated.json'), 'utf8')
  );
  const homeSeo = buildSeoMetadata(pubProfile);
  assert.equal(homeSeo.canonicalUrl, 'https://portfolio-eta-pied-17.vercel.app/');
  const nw = pubProfile.projects.find((p) => p.slug === 'nightwatch');
  const nwSeo = buildSeoMetadata(pubProfile, nw);
  assert.equal(nwSeo.canonicalUrl, 'https://portfolio-eta-pied-17.vercel.app/work/nightwatch');
});

test('P10 strict Gemini safety-refusal preservation blocks weaker fallback bypass & preserves truthful telemetry', async () => {
  const { processChatRequest } = await import(
    '../src/features/assistant/server/chatHandler.mjs'
  );
  const { loadSanitizedAssistantKnowledge } = await import(
    '../src/features/assistant/server/knowledgeBuilder.mjs'
  );
  const dataset = loadSanitizedAssistantKnowledge(repoRoot);

  for (const payload of [
    { candidates: [{ finishReason: 'SAFETY' }] },
    { candidates: [{ finishReason: 'PROHIBITED_CONTENT' }] },
    { promptFeedback: { blockReason: 'SAFETY' } },
  ]) {
    const res = await processChatRequest({
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      rawBodyText: JSON.stringify({ messages: [{ role: 'user', content: 'Tell me about NIGHTWATCH' }] }),
      clientIp: '127.0.0.91',
      dataset,
      env: { ASSISTANT_LIVE_ENABLED: 'true', GEMINI_API_KEY: 'mock-key' },
      fetcher: async () => ({
        ok: true,
        status: 200,
        json: async () => payload,
      }),
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.safetyFiltered, true);
    assert.equal(res.body.geminiAttempted, true);
    assert.deepEqual(res.body.sourceIds, []);
    assert.equal(res.body.reply.includes('NIGHTWATCH'), false);
    assert.equal(res.body.reply.includes('SQLite'), false);
  }

  // Timeout error still reports geminiAttempted === true truthfully
  const timeoutRes = await processChatRequest({
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    rawBodyText: JSON.stringify({ messages: [{ role: 'user', content: 'Tell me about HemiSphere' }] }),
    clientIp: '127.0.0.92',
    dataset,
    env: { ASSISTANT_LIVE_ENABLED: 'true', GEMINI_API_KEY: 'mock-key' },
    fetcher: async () => {
      const err = new Error('timed out');
      err.name = 'AbortError';
      throw err;
    },
  });
  assert.equal(timeoutRes.status, 200);
  assert.equal(timeoutRes.body.geminiAttempted, true);
  assert.match(timeoutRes.body.reply, /HemiSphere/);
});

test('P10 security 12-case CORS, content-type, method, and payload enforcement checks pass', async () => {
  const { processChatRequest } = await import(
    '../src/features/assistant/server/chatHandler.mjs'
  );
  const { evaluateCorsOrigin } = await import(
    '../src/features/assistant/server/security.mjs'
  );
  const { loadSanitizedAssistantKnowledge } = await import(
    '../src/features/assistant/server/knowledgeBuilder.mjs'
  );
  const dataset = loadSanitizedAssistantKnowledge(repoRoot);

  const corsCases = [
    ['https://evil.example', false],
    ['https://portfolio-attacker.vercel.app', false],
    ['https://portfolio-eta-pied-17.vercel.app.evil.com', false],
    ['https://fake-portfolio-krishmistry18-projects.vercel.app', false],
    ['http://portfolio-eta-pied-17.vercel.app', false],
    ['https://portfolio-eta-pied-17.vercel.app:8443', false],
    ['https://user:pass@portfolio-eta-pied-17.vercel.app', false],
    ['https://portfolio-eta-pied-17.vercel.app/evil', false],
    ['null', false],
    ['not-a-valid-origin', false],
    ['https://portfolio-eta-pied-17.vercel.app', true],
    ['https://portfolio-krishmistry18.vercel.app', true],
    ['http://localhost:4173', true],
    ['http://127.0.0.1:5173', true],
  ];
  for (const [origin, expectedAllowed] of corsCases) {
    assert.equal(
      evaluateCorsOrigin({ origin, host: 'portfolio-eta-pied-17.vercel.app' }, {}).allowed,
      expectedAllowed,
      `CORS mismatch for ${origin}`
    );
  }
  assert.equal(
    evaluateCorsOrigin(
      { origin: 'https://preview-123.vercel.app' },
      { VERCEL_BRANCH_URL: 'preview-123.vercel.app' }
    ).allowed,
    true
  );
  assert.equal(evaluateCorsOrigin({ host: 'portfolio-eta-pied-17.vercel.app' }, {}).allowed, true);

  // Case 12: OPTIONS preflight + unsupported Content-Type
  const optRes = await processChatRequest({
    method: 'OPTIONS',
    headers: { origin: 'https://portfolio-eta-pied-17.vercel.app' },
    dataset,
  });
  assert.equal(optRes.status, 204);
  assert.equal(
    optRes.headers['Access-Control-Allow-Origin'],
    'https://portfolio-eta-pied-17.vercel.app'
  );

  const mediaRes = await processChatRequest({
    method: 'POST',
    headers: { 'content-type': 'text/plain' },
    rawBodyText: '{"messages":[{"role":"user","content":"Hi"}]}',
    dataset,
  });
  assert.equal(mediaRes.status, 415);
});

test('P10 vercel.json configuration enforces cleanUrls, cache segmentation, and security headers', () => {
  const vercelCfg = JSON.parse(readFileSync(path.join(repoRoot, 'vercel.json'), 'utf8'));
  assert.equal(vercelCfg.outputDirectory, 'v2/dist');
  assert.equal(vercelCfg.cleanUrls, true);
  assert.equal(vercelCfg.trailingSlash, false);
  assert.equal(Array.isArray(vercelCfg.rewrites), false, 'Must not use wildcard SPA rewrite breaking HTTP 404');

  const headerMap = new Map(vercelCfg.headers.map((h) => [h.source, h.headers]));
  const assetHeaders = headerMap.get('/assets/:file') ?? [];
  assert.ok(assetHeaders.some((x) => x.key === 'Cache-Control' && x.value.includes('immutable')));

  const fontHeaders = headerMap.get('/fonts/(.*)') ?? [];
  assert.ok(fontHeaders.some((x) => x.key === 'Cache-Control' && x.value.includes('must-revalidate') && !x.value.includes('immutable')));

  const imgAssetHeaders = headerMap.get('/assets/(profile|projects|certificates|experience|lab)/(.*)') ?? [];
  assert.ok(imgAssetHeaders.some((x) => x.key === 'Cache-Control' && x.value.includes('must-revalidate') && !x.value.includes('immutable')));

  const pdfHeaders = headerMap.get('/assets/docs/(.*)') ?? [];
  assert.ok(pdfHeaders.some((x) => x.key === 'Cache-Control' && x.value.includes('must-revalidate')));
  assert.ok(pdfHeaders.some((x) => x.key === 'X-Robots-Tag' && x.value.includes('noindex')));

  const apiHeaders = headerMap.get('/api/(.*)') ?? [];
  assert.ok(apiHeaders.some((x) => x.key === 'Cache-Control' && x.value.includes('no-store')));

  const globalHeaders = headerMap.get('/(.*)') ?? [];
  const cspHeader = globalHeaders.find((x) => x.key === 'Content-Security-Policy');
  assert.ok(cspHeader, 'Enforced Content-Security-Policy required in vercel.json');
  assert.match(cspHeader.value, /script-src 'self'/);
  assert.equal(cspHeader.value.includes('unsafe-eval'), false);
  assert.match(cspHeader.value, /worker-src 'self'/);
});

test('P10 built dist enforces bundle budgets, clean prerendered SEO HTML, JSON-LD, sitemap, robots, and privacy', () => {
  if (!existsSync(distDir)) {
    return;
  }

  const assetsDir = path.join(distDir, 'assets');
  const assetFiles = readdirSync(assetsDir);
  const indexJsName = assetFiles.find((f) => /^index-.*\.js$/.test(f));
  const indexCssName = assetFiles.find((f) => /^index-.*\.css$/.test(f));
  assert.ok(indexJsName && indexCssName);

  const jsGz9 = zlib.gzipSync(readFileSync(path.join(assetsDir, indexJsName)), { level: 9 }).length;
  const cssGz9 = zlib.gzipSync(readFileSync(path.join(assetsDir, indexCssName)), { level: 9 }).length;
  assert.ok(jsGz9 <= 105_000, `Initial JS gzip9 ${jsGz9} exceeded 105,000B budget`);
  assert.ok(cssGz9 <= 11_500, `Initial CSS gzip9 ${cssGz9} did not meaningfully reduce from 13,387B`);

  // Verify self-hosted fonts present and zero Google Font CDN references in index.html
  const indexHtml = readFileSync(path.join(distDir, 'index.html'), 'utf8');
  assert.equal(/fonts\.g(oogleapis|static)\.com/i.test(indexHtml), false);
  assert.match(indexHtml, /data-ssr-route="home"/);
  assert.match(indexHtml, /<link rel="canonical" href="https:\/\/portfolio-eta-pied-17\.vercel\.app\/"/);
  assert.match(indexHtml, /<script type="application\/ld\+json">[\s\S]*"@type":"Person"[\s\S]*"@type":"ProfilePage"/);

  // Verify robots.txt, sitemap.xml, and 404.html
  const robotsTxt = readFileSync(path.join(distDir, 'robots.txt'), 'utf8');
  assert.match(robotsTxt, /Sitemap: https:\/\/portfolio-eta-pied-17\.vercel\.app\/sitemap\.xml/);

  const sitemapXml = readFileSync(path.join(distDir, 'sitemap.xml'), 'utf8');
  assert.equal(/<lastmod>/i.test(sitemapXml), false, 'Must not include fabricated <lastmod> dates');

  const notFoundHtml = readFileSync(path.join(distDir, '404.html'), 'utf8');
  assert.match(notFoundHtml, /Page Not Found/);
  assert.match(notFoundHtml, /noindex/);
  assert.equal(/<script/i.test(notFoundHtml), false);

  // Verify all 12 /work/<slug>/index.html pages exist, carry project content + JSON-LD, and have zero leaks
  for (const project of rawProfile.projects) {
    assert.ok(sitemapXml.includes(`https://portfolio-eta-pied-17.vercel.app/work/${project.slug}`));
    const htmlPath = path.join(distDir, 'work', project.slug, 'index.html');
    assert.equal(existsSync(htmlPath), true, `Missing prerendered page for ${project.slug}`);
    const html = readFileSync(htmlPath, 'utf8');
    assert.match(html, new RegExp(`<link rel="canonical" href="https://portfolio-eta-pied-17\\.vercel\\.app/work/${project.slug}"`));
    assert.match(html, /"@type":"BreadcrumbList"/);
    assert.equal(html.includes(project.name), true);
    assert.equal(/github\.com\/KrishMistry18\/(DigiPlus|HemiSphere)/i.test(html), false);
    assert.equal(/79\s*M\s*rows|DuckDB/i.test(html), false);
  }
});
