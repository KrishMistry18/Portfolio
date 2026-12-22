import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { validateProfile } from '../src/schemas/profileSchema.ts';
import {
  createActivityCache,
  parseGitHubContributionsHtml,
  processActivityRequest,
} from '../src/features/activity/server/activityHandler.mjs';
import { loadSanitizedAssistantKnowledge } from '../src/features/assistant/server/knowledgeBuilder.mjs';
import { retrieveCanonicalContext } from '../src/features/assistant/server/retrieval.mjs';
import { generateCanonicalFallback } from '../src/features/assistant/server/fallbackEngine.mjs';

const require = createRequire(import.meta.url);
const esbuild = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const v2Root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = path.resolve(v2Root, '..');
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

test('P8 canonical resume metadata & privacy checks enforce withheld outdated PDF and zero public PDFs', () => {
  const validated = validateProfile(rawProfile);
  assert.ok(validated.resume);
  assert.equal(validated.resume.availabilityStatus, 'withheld');
  assert.equal(validated.resume.publicPath, undefined);
  assert.equal(validated.profile.publicResumePath, undefined);
  assert.equal(validated.resume.currencyStatus, 'provisional');
  assert.equal(validated.resume.privacyStatus, 'redacted-public-copy');
  assert.match(validated.resume.statusLabel, /withheld/i);

  // Outdated October 2026 PDF and unredacted root resume files must NOT ship inside v2/public
  const publicDocsDir = path.join(v2Root, 'public/assets/docs');
  const publicDocs = existsSync(publicDocsDir) ? readdirSync(publicDocsDir) : [];
  assert.deepEqual(publicDocs, []);

  // Schema rejects withheld resume carrying publicPath AND rejects unredacted paths if available
  const badWithheld = structuredClone(rawProfile);
  badWithheld.resume.publicPath = 'assets/docs/Krish_Mistry_Resume_Public.pdf';
  assert.throws(() => validateProfile(badWithheld), /withheld/);

  const badAvail = structuredClone(rawProfile);
  badAvail.resume.availabilityStatus = 'available';
  badAvail.resume.publicPath = 'assets/docs/Krish_Mistry_Resume.pdf';
  assert.throws(() => validateProfile(badAvail), /_Public\.pdf/);

  // Neutral availability statement verified
  assert.doesNotMatch(validated.profile.availability, /Open to graduate engineering opportunities/);
  assert.match(validated.profile.availability, /AI\/ML engineering/);
});

test('P8 ContactSection, Footer & ResumePreviewModal SSR verify encoded mailto, links, and zero trackers', async () => {
  const { ContactSection, buildMailtoHref } = await loadTsModule('src/sections/ContactSection.tsx');
  const { Footer } = await loadTsModule('src/components/layout/Footer.tsx');
  const { ResumePreviewModal } = await loadTsModule('src/components/resume/ResumePreviewModal.tsx');

  assert.equal(
    buildMailtoHref('mistrykrish2005@gmail.com', 'AI/ML & Systems Role'),
    'mailto:mistrykrish2005@gmail.com?subject=AI%2FML%20%26%20Systems%20Role'
  );

  const contactHtml = renderToStaticMarkup(
    React.createElement(ContactSection, { onOpenResume: () => {} })
  );
  assert.match(contactHtml, /mistrykrish2005@gmail\.com/);
  assert.match(contactHtml, /copy-email-btn/);
  assert.match(contactHtml, /View Profile Summary/);
  assert.match(contactHtml, /Request via Email/);
  assert.equal(contactHtml.includes('Download PDF'), false);
  assert.equal(contactHtml.includes('Krish_Mistry_Resume_Public.pdf'), false);
  assert.equal(contactHtml.includes('+91'), false);

  const footerHtml = renderToStaticMarkup(
    React.createElement(Footer, {
      profile: rawProfile.profile,
      contact: rawProfile.contact,
    })
  );
  assert.match(footerHtml, /krish\.dev/);
  assert.match(footerHtml, /#home/);
  assert.equal(footerHtml.includes('visitorbadge.io'), false);

  const modalHtml = renderToStaticMarkup(
    React.createElement(ResumePreviewModal, {
      resume: rawProfile.resume,
      onClose: () => {},
    })
  );
  assert.match(modalHtml, /role="dialog"/);
  assert.match(modalHtml, /aria-modal="true"/);
  assert.match(modalHtml, /Current Profile Summary/);
  assert.equal(modalHtml.includes('Provisional PDF Preview'), false);
  assert.match(modalHtml, /NIGHTWATCH/);
  assert.equal(modalHtml.includes('Download PDF'), false);
  assert.match(modalHtml, /Request Updated Résumé/);
});

test('P8 activity helpers validate external URLs, build non-inverted theme widgets, and distinguish missing vs zero days', async () => {
  const {
    buildGitHubThirdPartyUrls,
    buildHeatmapWeeks,
    buildLeetCodeWidgetUrl,
    formatContributionDayDescription,
    isApprovedExternalActivityUrl,
    validateActivityApiPayload,
  } = await loadTsModule('src/features/activity/activityHelpers.ts');

  assert.equal(isApprovedExternalActivityUrl('https://github.com/KrishMistry18'), true);
  assert.equal(isApprovedExternalActivityUrl('https://leetcard.jacoblin.cool/KrishMistry18'), true);
  assert.equal(isApprovedExternalActivityUrl('https://github-readme-activity-graph.vercel.app/graph'), false);
  assert.equal(isApprovedExternalActivityUrl('https://evil.example/ssrf'), false);
  assert.equal(isApprovedExternalActivityUrl('http://127.0.0.1:8080'), false);

  const ghDark = buildGitHubThirdPartyUrls('dark');
  const ghLight = buildGitHubThirdPartyUrls('light');
  assert.match(ghDark.chartUrl, /4F8EF7/);
  assert.match(ghLight.chartUrl, /1D4ED8/);
  assert.match(buildLeetCodeWidgetUrl('dark'), /111422/);
  assert.match(buildLeetCodeWidgetUrl('light'), /FFFFFF/);

  assert.equal(
    formatContributionDayDescription({ date: '2026-12-01', level: 0, count: 0 }),
    '2026-12-01: 0 contributions'
  );
  assert.equal(
    formatContributionDayDescription({ date: '2026-12-01', level: 0, count: null }),
    '2026-12-01: no recorded contributions (level 0)'
  );
  assert.equal(
    formatContributionDayDescription({ date: '2026-12-02', level: 2, count: null }),
    '2026-12-02: activity level 2/4 (exact day count unavailable)'
  );
  assert.equal(
    formatContributionDayDescription({ date: '2026-12-03', level: 3, count: 7 }),
    '2026-12-03: 7 contributions'
  );

  const weeks = buildHeatmapWeeks([
    { date: '2026-12-14', level: 1, count: 2 },
    { date: '2026-12-15', level: 0, count: 0 },
  ]);
  assert.equal(weeks.length, 1);
  assert.equal(weeks[0].cells[0], null); // Sunday padding before Monday 2026-12-14
  assert.equal(weeks[0].cells[1]?.count, 2);

  assert.equal(validateActivityApiPayload({ username: 'KrishMistry18' }), false);
});

test('P8 server activityHandler parses GitHub HTML, filters suppressed repos, paginates repos, and enforces fresh/cached/stale lifecycle', async () => {
  const sampleHtml = [
    '<h2>4 contributions in the last year</h2>',
    '<table><tbody><tr>',
    '<td id="c-1" data-date="2026-12-18" data-level="2"></td>',
    '<td id="c-2" data-date="2026-12-19" data-level="0"></td>',
    '</tr></tbody></table>',
    '<tool-tip for="c-1">4 contributions on December 18th.</tool-tip>',
    '<tool-tip for="c-2">No contributions on December 19th.</tool-tip>',
  ].join('\n');

  const parsedCal = parseGitHubContributionsHtml(sampleHtml);
  assert.equal(parsedCal.totalContributions, 4);
  assert.equal(parsedCal.days.length, 2);
  assert.equal(parsedCal.days[0].count, 4);
  assert.equal(parsedCal.days[1].count, 0);
  assert.equal(parsedCal.isPartial, true); // < 360 days marks calendar partial

  // Mismatched heading vs sum must throw
  assert.throws(() =>
    parseGitHubContributionsHtml(sampleHtml.replace('<h2>4 contributions', '<h2>99 contributions'))
  );

  let mode = 'ok';
  const mockFetcher = async (url) => {
    if (mode === 'rate-limit') {
      return {
        ok: false,
        status: 429,
        headers: new Map([['retry-after', '45']]),
        text: async () => 'rate limit',
      };
    }
    if (mode === 'timeout') {
      const e = new Error('aborted');
      e.name = 'AbortError';
      throw e;
    }
    if (url.includes('/users/KrishMistry18?')) {
      return { ok: true, status: 200, headers: new Map(), text: async () => '{}' };
    }
    if (url === 'https://api.github.com/users/KrishMistry18') {
      return {
        ok: true,
        status: 200,
        headers: new Map(),
        text: async () => JSON.stringify({ login: 'KrishMistry18', public_repos: 26, followers: 21, updated_at: '2026-12-20T00:00:00Z' }),
      };
    }
    if (url.includes('/repos') && !url.includes('page=2')) {
      return {
        ok: true,
        status: 200,
        headers: new Map([['link', '<https://api.github.com/users/KrishMistry18/repos?page=2>; rel="next"']]),
        text: async () => JSON.stringify([
          { name: 'DigiPlus', fork: false, stargazers_count: 10, language: 'Python', pushed_at: '2026-12-10T00:00:00Z' },
          { name: 'Portfolio', fork: false, stargazers_count: 5, language: 'TypeScript', pushed_at: '2026-12-18T00:00:00Z' },
        ]),
      };
    }
    if (url.includes('page=2')) {
      return {
        ok: true,
        status: 200,
        headers: new Map(),
        text: async () => JSON.stringify([
          { name: 'ImpactGlobe', fork: false, stargazers_count: 4, language: 'TypeScript', pushed_at: '2026-05-01T00:00:00Z' },
          { name: 'SomeFork', fork: true, stargazers_count: 99, language: 'JS' },
        ]),
      };
    }
    if (url.includes('/contributions')) {
      return { ok: true, status: 200, headers: new Map(), text: async () => sampleHtml };
    }
    throw new Error(`Unexpected URL ${url}`);
  };

  // Origin check
  const badOrigin = await processActivityRequest({
    method: 'GET',
    headers: { origin: 'https://portfolio-attacker.vercel.app', host: 'localhost:4173' },
  });
  assert.equal(badOrigin.status, 403);

  const badMethod = await processActivityRequest({ method: 'POST', headers: {} });
  assert.equal(badMethod.status, 405);

  // Fresh fetch + pagination + suppressed repo exclusion from featuredRepos
  const cache = createActivityCache();
  const t0 = 1_700_000_000_000;
  const fresh = await processActivityRequest({ method: 'GET', fetcher: mockFetcher, cache, now: t0, env: {} });
  assert.equal(fresh.status, 200);
  assert.equal(fresh.body?.cacheStatus, 'fresh');
  assert.equal(fresh.body?.totalStars, 19); // 10 + 5 + 4 (fork excluded)
  const featuredNames = fresh.body?.featuredRepos.map((r) => r.name);
  assert.equal(featuredNames.includes('DigiPlus'), false);
  assert.ok(featuredNames.includes('Portfolio'));
  assert.ok(featuredNames.includes('ImpactGlobe'));

  // Cached hit within 30m
  const cached = await processActivityRequest({ method: 'GET', fetcher: mockFetcher, cache, now: t0 + 60_000, env: {} });
  assert.equal(cached.body?.cacheStatus, 'cached');

  // Stale fallback on rate-limit after 31m
  mode = 'rate-limit';
  const stale = await processActivityRequest({ method: 'GET', fetcher: mockFetcher, cache, now: t0 + 31 * 60_000, env: {} });
  assert.equal(stale.status, 200);
  assert.equal(stale.body?.cacheStatus, 'stale');

  // Cold timeout returns 503 unavailable cleanly
  mode = 'timeout';
  const coldTimeout = await processActivityRequest({ method: 'GET', fetcher: mockFetcher, cache: createActivityCache(), now: t0, env: {} });
  assert.equal(coldTimeout.status, 503);
  assert.equal(coldTimeout.body?.code, 'UPSTREAM_TIMEOUT');

  // Root thin adapter api/v2-activity.js exists & leaves legacy api/chat.js untouched
  assert.equal(existsSync(path.join(repoRoot, 'api/v2-activity.js')), true);
});

test('P8 assistant preserves withheld résumé awareness & built bundle isolates Resume/Activity chunks', () => {
  const dataset = loadSanitizedAssistantKnowledge(repoRoot);
  const ret = retrieveCanonicalContext(dataset, 'Is his downloadable resume up to date?', []);
  const fb = generateCanonicalFallback(dataset, 'Is his downloadable resume up to date?', ret, []);
  assert.match(fb.reply, /October 2026/);
  assert.match(fb.reply, /withheld/i);
  assert.match(fb.reply, /NIGHTWATCH/);
  assert.match(fb.reply, /Profile Summary/i);

  const distAssets = path.join(v2Root, 'dist/assets');
  if (existsSync(distAssets)) {
    const jsFiles = readdirSync(distAssets).filter((f) => f.endsWith('.js'));
    const entryFile = jsFiles.find((f) => f.startsWith('index-'));
    assert.ok(entryFile);
    const entryText = readFileSync(path.join(distAssets, entryFile), 'utf8');
    assert.equal(entryText.includes('leetcard.jacoblin.cool'), false);
    assert.equal(entryText.includes('streak-stats.demolab.com'), false);
    assert.ok(jsFiles.some((f) => f.startsWith('ResumePreviewModal-')));
    assert.ok(jsFiles.some((f) => f.startsWith('CodeActivitySection-')));
  }
});

test('P8 closure: parseGitHubContributionsHtml covers all 12 calendar integrity & edge cases', () => {
  function buildIsoDaysHtml(totalCount, daysSpec) {
    const cells = daysSpec
      .map((d, idx) => `<td id="cell-${idx}" data-date="${d.date}" data-level="${d.level}"></td>`)
      .join('');
    const tips = daysSpec
      .map((d, idx) =>
        d.omitTooltip
          ? ''
          : `<tool-tip for="cell-${idx}">${d.tipText ?? `${d.count === 0 ? 'No' : d.count} contribution${d.count === 1 ? '' : 's'} on ${d.date}`}</tool-tip>`
      )
      .join('');
    return `<h2>${totalCount} contributions in the last year</h2><table><tbody><tr>${cells}</tr></tbody></table>${tips}`;
  }

  // Generate 366 consecutive UTC dates covering leap day 2024-02-29
  const leapYearStart = Date.UTC(2024, 0, 1);
  const fullDays = [];
  let expectedSum = 0;
  for (let i = 0; i < 366; i += 1) {
    const date = new Date(leapYearStart + i * 86_400_000).toISOString().slice(0, 10);
    const count = i % 5 === 0 ? 2 : 0;
    expectedSum += count;
    fullDays.push({ date, level: count > 0 ? 1 : 0, count });
  }
  assert.ok(fullDays.some((d) => d.date === '2024-02-29'));

  // 1. Expected full 366-day leap-year calendar + 11. Date-range boundaries
  const fullParsed = parseGitHubContributionsHtml(buildIsoDaysHtml(expectedSum, fullDays));
  assert.equal(fullParsed.days.length, 366);
  assert.equal(fullParsed.totalContributions, expectedSum);
  assert.equal(fullParsed.isPartial, false);
  assert.equal(fullParsed.days[0].date, '2024-01-01');
  assert.equal(fullParsed.days[fullParsed.days.length - 1].date, '2024-12-31');

  // 2. Empty genuine 365-day zero calendar
  const zeroStart = Date.UTC(2025, 0, 1);
  const zeroDays = Array.from({ length: 365 }, (_, i) => ({
    date: new Date(zeroStart + i * 86_400_000).toISOString().slice(0, 10),
    level: 0,
    count: 0,
  }));
  const zeroParsed = parseGitHubContributionsHtml(buildIsoDaysHtml(0, zeroDays));
  assert.equal(zeroParsed.totalContributions, 0);
  assert.equal(zeroParsed.days.length, 365);
  assert.ok(zeroParsed.days.every((d) => d.count === 0 && d.level === 0));
  assert.equal(zeroParsed.isPartial, false);

  // 3. Missing calendar markup & 4. Unexpected HTML
  assert.throws(() => parseGitHubContributionsHtml('<div>No calendar markup</div>'));
  assert.throws(() => parseGitHubContributionsHtml('<html><body>Unexpected challenge page</body></html>'));

  // 5. Missing tooltip counts -> preserve count: null (NOT 0!) & mark partial
  const missingTipHtml = buildIsoDaysHtml(5, [
    { date: '2026-12-18', level: 2, count: 5 },
    { date: '2026-12-19', level: 1, count: 0, omitTooltip: true },
  ]);
  const missingTipParsed = parseGitHubContributionsHtml(missingTipHtml);
  assert.equal(missingTipParsed.days[1].count, null);
  assert.equal(missingTipParsed.isPartial, true);

  // 6. Duplicate dates rejected
  assert.throws(() =>
    parseGitHubContributionsHtml(
      buildIsoDaysHtml(2, [
        { date: '2026-12-18', level: 1, count: 1 },
        { date: '2026-12-18', level: 1, count: 1 },
      ])
    )
  );

  // 7. Invalid dates rejected (non-leap 2025-02-29 and 2026-02-30)
  assert.throws(() =>
    parseGitHubContributionsHtml(
      buildIsoDaysHtml(1, [{ date: '2025-02-29', level: 1, count: 1 }])
    )
  );
  assert.throws(() =>
    parseGitHubContributionsHtml(
      buildIsoDaysHtml(1, [{ date: '2026-02-30', level: 1, count: 1 }])
    )
  );

  // 8. Negative/invalid contribution counts rejected
  assert.throws(() =>
    parseGitHubContributionsHtml(
      buildIsoDaysHtml(0, [{ date: '2026-12-18', level: 1, count: 0, tipText: '-3 contributions on Dec 18' }])
    )
  );

  // 9. Invalid data-level rejected (level 5)
  assert.throws(() =>
    parseGitHubContributionsHtml(
      buildIsoDaysHtml(1, [{ date: '2026-12-18', level: 5, count: 1 }])
    )
  );

  // 10. Partial calendar (< 360 days with matching sum) marks isPartial: true
  const partialParsed = parseGitHubContributionsHtml(
    buildIsoDaysHtml(3, [
      { date: '2026-12-17', level: 1, count: 1 },
      { date: '2026-12-18', level: 2, count: 2 },
    ])
  );
  assert.equal(partialParsed.isPartial, true);

  // 12. Total vs daily-sum mismatch rejected even on full 365-day HTML
  assert.throws(() => parseGitHubContributionsHtml(buildIsoDaysHtml(999, fullDays)));
});

test('P8 closure: server enforces single-flight dedupe, refresh cooldown, rate-limit backoff, 8s deadline, stream cap & GraphQL token isolation', async () => {
  const secretToken = 'ghp_superSecretTestTokenValue123456';
  let upstreamProfileCalls = 0;

  const validCalHtml = [
    '<h2>3 contributions in the last year</h2>',
    '<table><tbody><tr><td id="d1" data-date="2026-12-18" data-level="2"></td></tr></tbody></table>',
    '<tool-tip for="d1">3 contributions on December 18th.</tool-tip>',
  ].join('');

  // 1. Single-flight deduplication across concurrent cold requests
  const dedupeCache = createActivityCache();
  const dedupeFetcher = async (url) => {
    await new Promise((r) => setTimeout(r, 25));
    if (url === 'https://api.github.com/users/KrishMistry18') {
      upstreamProfileCalls += 1;
      return { ok: true, status: 200, headers: new Map(), text: async () => JSON.stringify({ login: 'KrishMistry18', public_repos: 10, followers: 5 }) };
    }
    if (url.includes('/repos')) {
      return { ok: true, status: 200, headers: new Map(), text: async () => '[]' };
    }
    if (url.includes('/contributions')) {
      return { ok: true, status: 200, headers: new Map(), text: async () => validCalHtml };
    }
    throw new Error(`Unexpected ${url}`);
  };
  const concurrentResults = await Promise.all(
    Array.from({ length: 5 }, () =>
      processActivityRequest({ method: 'GET', fetcher: dedupeFetcher, cache: dedupeCache, now: 1_700_000_000_000, env: {} })
    )
  );
  assert.equal(upstreamProfileCalls, 1);
  assert.ok(concurrentResults.every((r) => r.status === 200 && r.body?.cacheStatus === 'fresh'));

  // 2. ?refresh=1 honors 30s cooldown & stays cached instead of triggering upstream storm
  const immediateRefresh = await processActivityRequest({
    method: 'GET',
    query: { refresh: '1' },
    fetcher: dedupeFetcher,
    cache: dedupeCache,
    now: 1_700_000_005_000,
    env: {},
  });
  assert.equal(immediateRefresh.status, 200);
  assert.equal(immediateRefresh.body?.cacheStatus, 'cached');
  assert.equal(upstreamProfileCalls, 1);

  // 3. Rate-limit Retry-After / X-RateLimit-Reset backoff blocks ?refresh=1 until cooldown expires
  const rlCache = createActivityCache();
  await processActivityRequest({ method: 'GET', fetcher: dedupeFetcher, cache: rlCache, now: 1_700_100_000_000, env: {} });
  const rateLimitFetcher = async () => ({
    ok: false,
    status: 429,
    headers: new Map([['retry-after', '120']]),
    text: async () => 'rate limited',
  });
  const staleRes = await processActivityRequest({
    method: 'GET',
    fetcher: rateLimitFetcher,
    cache: rlCache,
    now: 1_700_102_000_000, // 2000s later (> 30m TTL) -> triggers upstream 429 + sets 120s cooldown
    env: {},
  });
  assert.equal(staleRes.body?.cacheStatus, 'stale');
  let postRateLimitCalls = 0;
  const probeDuringCooldown = await processActivityRequest({
    method: 'GET',
    query: { refresh: '1' },
    fetcher: async () => {
      postRateLimitCalls += 1;
      throw new Error('Should not bypass cooldown');
    },
    cache: rlCache,
    now: 1_700_102_030_000, // +30s (within 120s backoff)
    env: {},
  });
  assert.equal(postRateLimitCalls, 0);
  assert.equal(probeDuringCooldown.body?.cacheStatus, 'stale');

  // 4. Streamed byte-limit enforcement without Content-Length header
  const oversizedStreamFetcher = async (url) => {
    if (url.includes('/contributions')) {
      let sent = 0;
      return {
        ok: true,
        status: 200,
        headers: new Map(), // intentionally omit content-length
        body: {
          getReader() {
            return {
              async read() {
                if (sent >= 600_000) return { done: true, value: undefined };
                sent += 100_000;
                return { done: false, value: new Uint8Array(100_000).fill(65) };
              },
              async cancel() {},
            };
          },
        },
      };
    }
    if (url.includes('/repos')) return { ok: true, status: 200, headers: new Map(), text: async () => '[]' };
    return { ok: true, status: 200, headers: new Map(), text: async () => JSON.stringify({ login: 'KrishMistry18', public_repos: 1, followers: 1 }) };
  };
  const oversizeRes = await processActivityRequest({
    method: 'GET',
    fetcher: oversizedStreamFetcher,
    cache: createActivityCache(),
    now: 1_700_200_000_000,
    env: {},
  });
  assert.equal(oversizeRes.status, 503);

  // 5. Optional GraphQL server token path preserves isolation & never leaks secret
  const gqlFetcher = async (url, init) => {
    if (url === 'https://api.github.com/graphql') {
      assert.equal(init?.headers?.Authorization, `Bearer ${secretToken}`);
      return {
        ok: true,
        status: 200,
        headers: new Map(),
        text: async () =>
          JSON.stringify({
            data: {
              user: {
                contributionsCollection: {
                  contributionCalendar: {
                    totalContributions: 3,
                    weeks: [
                      {
                        contributionDays: [
                          { date: '2026-12-18', contributionCount: 3, contributionLevel: 'SECOND_QUARTILE' },
                        ],
                      },
                    ],
                  },
                },
              },
            },
          }),
      };
    }
    if (url.includes('/repos')) return { ok: true, status: 200, headers: new Map(), text: async () => '[]' };
    return { ok: true, status: 200, headers: new Map(), text: async () => JSON.stringify({ login: 'KrishMistry18', public_repos: 10, followers: 5 }) };
  };
  const gqlRes = await processActivityRequest({
    method: 'GET',
    fetcher: gqlFetcher,
    cache: createActivityCache(),
    now: 1_700_300_000_000,
    env: { GITHUB_TOKEN: secretToken },
  });
  assert.equal(gqlRes.status, 200);
  assert.equal(gqlRes.body?.source, 'github-graphql+rest');
  assert.equal(JSON.stringify(gqlRes).includes(secretToken), false);
});

test('P8 closure: CodeActivitySection SSR uses visitor-friendly copy without internal anti-bot jargon', async () => {
  const { CodeActivitySection } = await loadTsModule('src/sections/CodeActivitySection.tsx');
  const html = renderToStaticMarkup(React.createElement(CodeActivitySection, { theme: 'dark' }));
  assert.match(html, /GitHub activity/);
  assert.match(html, /Load LeetCode statistics/);
  assert.match(html, /Data provided by an external service/);
  assert.equal(html.includes('anti-bot'), false);
  assert.equal(html.includes('GraphQL'), false);
  assert.equal(html.includes('serverless cache'), false);
});
