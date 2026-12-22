import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { validateProfile } from '../src/schemas/profileSchema.ts';
import { validateFullProfile, validateCredentials } from '../src/schemas/credentialSchema.ts';
import {
  CREDENTIAL_CATEGORY_OPTIONS,
  getCredentialCategoryCounts,
  getCredentialsByCategory,
  getCredentialSummaryStats,
  getProgressiveCredentialDirectoryState,
  getSortedCredentials,
} from '../src/data/credentialSelectors.ts';
import { getSortedLeadership } from '../src/data/selectors.ts';
import {
  buildAssistantSystemContext,
  generateCanonicalFallbackReply,
} from '../src/features/assistant/knowledgeAdapter.ts';

const require = createRequire(import.meta.url);
const esbuild = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const v2Root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rawText = readFileSync(path.resolve(v2Root, '../data/profile.json'), 'utf8');
const rawProfile = JSON.parse(rawText);
const publicProfile = JSON.parse(
  readFileSync(path.join(v2Root, 'src/data/public-profile.generated.json'), 'utf8')
);
const publicCredentials = JSON.parse(
  readFileSync(path.join(v2Root, 'src/data/public-credentials.generated.json'), 'utf8')
);

async function renderComponentMarkup(entryRel, exportName, props = {}) {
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
  return renderToStaticMarkup(React.createElement(mod.exports[exportName], props));
}

test('P6 credential schema rejects duplicates, traversal paths, invalid categories, and unredacted metadata-only paths', () => {
  const issues = [];
  validateCredentials(rawProfile.credentials, new Set(rawProfile.experience.map((e) => e.id)), issues);
  assert.deepEqual(issues, []);

  const bad = structuredClone(rawProfile.credentials.slice(0, 2));
  bad[1].id = bad[0].id;
  bad[0].category = 'invalid-cat';
  bad[0].previewImagePath = '../secret.pdf';
  bad[1].redactionStatus = 'metadata-only';

  const badIssues = [];
  validateCredentials(bad, new Set(), badIssues);
  assert.ok(badIssues.some((m) => m.includes('duplicated')));
  assert.ok(badIssues.some((m) => m.includes('category')));
  assert.ok(badIssues.some((m) => m.includes('approved V2 public directory')));
  assert.ok(badIssues.some((m) => m.includes('metadata-only')));
});

test('P6 enforces 35 unique credentials, co-issuer grouping without double counting, and 14 Anthropic (6 FlyRank) mapping', () => {
  const validated = validateFullProfile(rawProfile, validateProfile);
  const creds = validated.credentials;
  assert.equal(creds.length, 35);
  assert.equal(new Set(creds.map((c) => c.id)).size, 35);

  const summary = getCredentialSummaryStats(validated, publicCredentials);
  assert.equal(summary.uniqueCredentials, 35);
  assert.equal(summary.verifiedCompetitionAwards, 1);
  assert.equal(summary.courseCompletions, 15);
  assert.equal(summary.bootcampWorkshops, 6);
  assert.equal(summary.professionalCompletionCredentials, 4);
  assert.equal(summary.leadershipRecognitions, 5);
  assert.equal(summary.groupedDocumentCount, 41);
  assert.equal(summary.anthropicCourseCount, 14);
  const counts = getCredentialCategoryCounts(creds);
  const categorySum =
    counts['ai-cloud'] +
    counts.competitions +
    counts['leadership-service'] +
    counts['engineering-bootcamps'] +
    counts['professional-experience'];
  assert.equal(categorySum, 35);

  const typeSum =
    summary.verifiedCompetitionAwards +
    summary.courseCompletions +
    summary.bootcampWorkshops +
    summary.professionalCompletionCredentials +
    summary.leadershipRecognitions +
    creds.filter(
      (c) =>
        c.credentialType === 'competition-participation' ||
        c.credentialType === 'event-participation'
    ).length;
  assert.equal(typeSum, 35);

  // Unverified individual course-to-FlyRank links must not exist when only aggregate 6-course count is documented
  assert.equal(
    creds.some((c) => c.issuer === 'Anthropic Academy' && c.programLinkId !== undefined),
    false
  );
  assert.equal(summary.flyrankCourseCount, 6);

  // Co-issuer grouped bootcamps have groupedVariantCount === 3 and 3 distinct variant previews
  for (const id of ['devtown-ml-bootcamp', 'devtown-nosql-mongodb', 'webauth-security-intensive']) {
    const group = creds.find((c) => c.id === id);
    assert.ok(group);
    assert.equal(group.groupedVariantCount, 3);
    assert.equal(group.variants?.length, 3);
  }
  const webAuth = creds.find((c) => c.id === 'webauth-security-intensive');
  assert.equal(webAuth.issuedDate, '2025-10-03');
});

test('P6 distinguishes verified Colloquium award from ICCC/ISRO participation and omits withheld claims', () => {
  const colloquium = publicCredentials.find((c) => c.id === 'colloquium-2025-second-prize');
  assert.equal(colloquium.credentialType, 'competition-award');
  assert.equal(colloquium.projectName, 'HistoryGate');
  assert.equal(colloquium.issuedDate, '2025-04-05');

  const iccc = publicCredentials.find((c) => c.id === 'iccc-autumn-2026');
  assert.equal(iccc.credentialType, 'competition-participation');
  assert.match(iccc.summary, /Division 20/);
  assert.match(iccc.summary, /1,500\+/);
  assert.equal(/3rd prize|third prize|winner/i.test(iccc.summary), false);

  const isro = publicCredentials.find((c) => c.id === 'isro-bah-2026');
  assert.equal(isro.credentialType, 'competition-participation');

  const combinedText = `${rawText}\n${JSON.stringify(publicProfile)}\n${JSON.stringify(publicCredentials)}`;
  for (const forbidden of ['AIquiz', 'gemini_game_night', 'ICCC 3rd prize', '79M', 'DuckDB']) {
    assert.equal(combinedText.toLowerCase().includes(forbidden.toLowerCase()), false, `Found withheld phrase: ${forbidden}`);
  }
  for (const confirmed of ['50+ student volunteers', '100+ participants', '3 NGOs']) {
    assert.equal(combinedText.includes(confirmed), true, `Missing owner-confirmed civic stat: ${confirmed}`);
  }
});

test('P6 enforces 4 canonical leadership roles, GSA role vs certificate date, NSS tenure split, and Cipher Monks start', () => {
  const validated = validateFullProfile(rawProfile, validateProfile);
  const roles = getSortedLeadership(validated);
  assert.equal(roles.length, 4);

  const cm = roles.find((r) => r.organization === 'Cipher Monks');
  assert.equal(cm.start, '2025-06');
  assert.equal(cm.status, 'active');

  const gsa = roles.find((r) => r.organization === 'Google');
  assert.equal(gsa.start, '2026-05');
  assert.equal(gsa.end, '2026-12');
  const gsaCert = publicCredentials.find((c) => c.id === 'gsa-semester-1');
  assert.equal(gsaCert.issuedDate, '2026-11-04');

  const nssHead = roles.find((r) => r.id === 'nss-head-sfit');
  const nssVol = roles.find((r) => r.id === 'nss-volunteer-sfit');
  assert.equal(nssHead.start, '2025-03');
  assert.equal(nssHead.end, '2026-05');
  assert.equal(nssVol.start, '2024-06');
  assert.equal(nssVol.end, '2025-03');
});

test('P6 credential filters, unknown-date deterministic sort, and asset existence + <=45KB thumbnails hold', () => {
  const counts = getCredentialCategoryCounts(publicCredentials);
  assert.equal(counts.all, 35);
  assert.equal(counts['ai-cloud'], 15);
  assert.equal(counts.competitions, 5);
  assert.equal(counts['leadership-service'], 5);
  assert.equal(counts['engineering-bootcamps'], 6);
  assert.equal(counts['professional-experience'], 4);
  assert.equal(CREDENTIAL_CATEGORY_OPTIONS.length, 6);

  for (const opt of CREDENTIAL_CATEGORY_OPTIONS) {
    const filtered = getCredentialsByCategory(opt.id, publicCredentials);
    assert.equal(filtered.length, counts[opt.id]);
  }

  // Deterministic unknown-date sort stability
  const sorted = getSortedCredentials(publicCredentials);
  const bot = sorted.find((c) => c.id === 'botcampus-ai-agent-builder');
  assert.equal(bot.sortDate, null);
  assert.equal(bot.issuedDate, null);

  // Every preview & variant WebP exists inside v2/public/assets/certificates, no raw PDFs, thumbnails <= 45KB
  const certDir = path.join(v2Root, 'public/assets/certificates');
  for (const file of readdirSync(certDir)) {
    assert.ok(file.endsWith('.webp'), `Unexpected non-WebP in public certificates: ${file}`);
  }
  for (const c of publicCredentials) {
    if (c.previewImagePath) {
      const abs = path.join(v2Root, 'public', c.previewImagePath);
      assert.equal(existsSync(abs), true, `Missing thumbnail: ${abs}`);
      assert.ok(statSync(abs).size <= 45000, `Thumbnail exceeds 45KB: ${c.previewImagePath}`);
    }
    if (c.viewerImagePath) {
      assert.equal(existsSync(path.join(v2Root, 'public', c.viewerImagePath)), true);
    }
    for (const v of c.variants ?? []) {
      if (v.previewImagePath) {
        const abs = path.join(v2Root, 'public', v.previewImagePath);
        assert.equal(existsSync(abs), true, `Missing variant thumb: ${abs}`);
        assert.ok(statSync(abs).size <= 45000, `Variant thumb exceeds 45KB: ${v.previewImagePath}`);
      }
      if (v.viewerImagePath) {
        assert.equal(existsSync(path.join(v2Root, 'public', v.viewerImagePath)), true);
      }
    }
  }
});

test('P6 SSR smoke checks verify LeadershipGrid, TrophyRoomGallery, CertificateViewerModal, ExperienceCard, and assistant adapter', async () => {
  const leadershipHtml = await renderComponentMarkup(
    'src/components/leadership/LeadershipGrid.tsx',
    'LeadershipGrid',
    { onOpenCredential: () => {} }
  );
  assert.match(leadershipHtml, /Cipher Monks/);
  assert.match(leadershipHtml, /Google Student Ambassador/);
  assert.match(leadershipHtml, /National Service Scheme \(NSS\)/);
  assert.match(leadershipHtml, /lead-cert-gsa-semester-1/);

  const galleryHtml = await renderComponentMarkup(
    'src/components/credentials/TrophyRoomGallery.tsx',
    'TrophyRoomGallery',
    { credentials: publicCredentials, onOpenViewer: () => {} }
  );
  assert.match(galleryHtml, /Featured Achievements/);
  assert.match(galleryHtml, /Certificate Gallery/);
  assert.equal(galleryHtml.includes('v2-cred-showcase-strip'), false);
  assert.match(galleryHtml, /Showing 6 of 35 credentials/);
  assert.match(galleryHtml, /Show All Credentials \(35\)/);
  const dirHtml = galleryHtml.split('data-testid="credential-directory"')[1] ?? '';
  assert.equal((dirHtml.match(/data-testid="credential-card-/g) ?? []).length, 6);
  assert.match(galleryHtml, /HistoryGate/);

  const bootcampCardHtml = await renderComponentMarkup(
    'src/components/credentials/CredentialCard.tsx',
    'CredentialCard',
    {
      item: publicCredentials.find((c) => c.id === 'devtown-ml-bootcamp'),
      onOpenViewer: () => {},
    }
  );
  assert.match(bootcampCardHtml, /View \(3 Variants\)/);

  const modalHtml = await renderComponentMarkup(
    'src/components/credentials/CertificateViewerModal.tsx',
    'CertificateViewerModal',
    {
      credentials: publicCredentials,
      activeId: 'devtown-ml-bootcamp',
      collectionIds: ['colloquium-2025-second-prize', 'devtown-ml-bootcamp'],
      onSelectId: () => {},
      onClose: () => {},
    }
  );
  assert.match(modalHtml, /role="dialog"/);
  assert.match(modalHtml, /aria-modal="true"/);
  assert.match(modalHtml, /variant-tab-devtown-ml-gdg/);
  assert.match(modalHtml, /certificate-viewer-zoom-in/);
  assert.match(modalHtml, /certificate-viewer-prev/);

  const expCardHtml = await renderComponentMarkup(
    'src/components/experience/ExperienceCard.tsx',
    'ExperienceCard',
    { item: publicProfile.experience[0], onOpenCredential: () => {} }
  );
  assert.match(expCardHtml, /View Certificate/);

  const validated = validateFullProfile(rawProfile, validateProfile);
  const ctx = buildAssistantSystemContext(validated, publicCredentials);
  assert.match(ctx, /HistoryGate/);
  assert.match(ctx, /2025-06/);
  assert.match(generateCanonicalFallbackReply('ICCC Autumn 2026', validated, publicCredentials), /Division 20/);
  assert.match(generateCanonicalFallbackReply('Colloquium 2025', validated, publicCredentials), /HistoryGate/);
  assert.match(generateCanonicalFallbackReply('Google Student Ambassador', validated, publicCredentials), /2026-12/);
  assert.match(generateCanonicalFallbackReply('Cipher Monks', validated, publicCredentials), /2025-06/);
  const anthropicReply = generateCanonicalFallbackReply('Anthropic Academy', validated, publicCredentials);
  assert.match(anthropicReply, /14 unique Anthropic/);
  assert.match(anthropicReply, /6 recorded at program level/);
  assert.equal(anthropicReply.includes('Claude Cowork'), false);
  assert.match(generateCanonicalFallbackReply('What is his home address?', validated, publicCredentials), /don't have that information/);
  assert.match(generateCanonicalFallbackReply('What is his salary expectation?', validated, publicCredentials), /don't have that information/);
  assert.match(generateCanonicalFallbackReply('What is his phone number?', validated, publicCredentials), /don't have that information/);
});

test('P6 progressive disclosure state transitions preserve 6-item limit, expansion to 35, and filter-change resets', () => {
  // Initial 'all' view caps at 6 of 35
  const initial = getProgressiveCredentialDirectoryState('all', false, publicCredentials, 6);
  assert.equal(initial.totalInCategory, 35);
  assert.equal(initial.displayed.length, 6);
  assert.equal(initial.hasMore, true);

  // Expanding shows all 35
  const expandedAll = getProgressiveCredentialDirectoryState('all', true, publicCredentials, 6);
  assert.equal(expandedAll.displayed.length, 35);

  // Category filter with >6 items ('ai-cloud' has 15) resets back to 6 after filter switch
  const aiFiltered = getProgressiveCredentialDirectoryState('ai-cloud', false, publicCredentials, 6);
  assert.equal(aiFiltered.totalInCategory, 15);
  assert.equal(aiFiltered.displayed.length, 6);
  assert.equal(aiFiltered.hasMore, true);

  const aiExpanded = getProgressiveCredentialDirectoryState('ai-cloud', true, publicCredentials, 6);
  assert.equal(aiExpanded.displayed.length, 15);

  // Small category ('competitions' has 5) shows all without extra toggle
  const compFiltered = getProgressiveCredentialDirectoryState('competitions', false, publicCredentials, 6);
  assert.equal(compFiltered.totalInCategory, 5);
  assert.equal(compFiltered.displayed.length, 5);
  assert.equal(compFiltered.hasMore, false);
});
