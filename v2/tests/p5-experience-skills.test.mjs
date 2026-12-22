import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { validateProfile, ProfileValidationError } from '../src/schemas/profileSchema.ts';
import {
  getExperiencePrograms,
  getExperienceSummaryStats,
  getSkillCatalogCategories,
  getSortedExperience,
  resolveCategoryEvidenceSummary,
  resolveSkillItemEvidence,
  skillMatchesToken,
} from '../src/data/selectors.ts';
import { buildAssistantSystemContext } from '../src/features/assistant/knowledgeAdapter.ts';

const require = createRequire(import.meta.url);
const esbuild = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const v2Root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rawProfile = JSON.parse(
  readFileSync(path.resolve(v2Root, '../data/profile.json'), 'utf8')
);
const publicProfile = JSON.parse(
  readFileSync(path.join(v2Root, 'src/data/public-profile.generated.json'), 'utf8')
);

async function renderComponentHtml(entryRel, exportName) {
  const res = await esbuild.build({
    entryPoints: [path.join(v2Root, entryRel)],
    bundle: true,
    write: false,
    platform: 'node',
    format: 'cjs',
    jsx: 'automatic',
    external: ['react', 'react-dom', 'react-dom/server'],
  });
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', res.outputFiles[0].text)(
    require,
    mod,
    mod.exports
  );
  return renderToStaticMarkup(React.createElement(mod.exports[exportName]));
}

test('P5 experience inventory enforces 4 entries, 3 internships vs 1 training, exact dates, remote mode, and reverse-chronological sort', () => {
  const validated = validateProfile(publicProfile);
  const sorted = getSortedExperience(validated);
  assert.equal(sorted.length, 4);

  const summary = getExperienceSummaryStats(validated);
  assert.equal(summary.completedInternships, 3);
  assert.equal(summary.completedTrainings, 1);
  assert.equal(summary.remoteCount, 4);

  assert.deepEqual(
    sorted.map((e) => e.id),
    ['ova-orelse-aiml', 'flyrank-ai-fluency', 'flyrank-ml-intern', 'inamigos-web-intern']
  );

  for (const item of sorted) {
    assert.equal(item.status, 'completed');
    assert.equal(item.mode, 'Remote');
    assert.ok(item.logoOptimizedPath && item.logoOptimizedPath.endsWith('.webp'));
    assert.equal(
      existsSync(path.join(v2Root, 'public', item.logoOptimizedPath)),
      true,
      `Missing optimized logo: ${item.logoOptimizedPath}`
    );
  }

  assert.equal(sorted[0].start, '2026-07-20');
  assert.equal(sorted[0].end, '2026-10-19');
  assert.equal(sorted[1].programType, 'training');
  assert.equal(sorted[1].start, '2026-07-01');
  assert.equal(sorted[1].end, '2026-09-13');
  assert.equal(sorted[2].programType, 'internship');
  assert.equal(sorted[2].start, '2026-07-01');
  assert.equal(sorted[2].end, '2026-09-03');
  assert.equal(sorted[3].start, '2026-06-03');
  assert.equal(sorted[3].end, '2026-06-18');
});

test('P5 FlyRank achievements are combined once in experiencePrograms and properly track-attributed', () => {
  const validated = validateProfile(publicProfile);
  const programs = getExperiencePrograms(validated);
  assert.equal(programs.length, 1);
  const flyrankProgram = programs[0];
  assert.equal(flyrankProgram.id, 'flyrank-ai-program');
  assert.deepEqual(flyrankProgram.memberExperienceIds, [
    'flyrank-ai-fluency',
    'flyrank-ml-intern',
  ]);
  assert.equal(
    flyrankProgram.sharedMetrics.some((m) => m.value === '36'),
    true
  );
  assert.equal(
    flyrankProgram.sharedMetrics.some((m) => m.value === '183+'),
    true
  );
  assert.equal(
    flyrankProgram.sharedMetrics.some((m) => /CEO Recommendation/i.test(m.value)),
    true
  );

  // Ensure shared numbers are NOT repeated inside individual FlyRank experience summaries/highlights
  const flyMl = validated.experience.find((e) => e.id === 'flyrank-ml-intern');
  const flyAi = validated.experience.find((e) => e.id === 'flyrank-ai-fluency');
  assert.ok(flyMl && flyAi);
  assert.equal(flyMl.capstoneTitle, 'Google Search Ranking & Discoverability Capstone');
  assert.equal(flyAi.verifiedCourseCount, 6);
  for (const card of [flyMl, flyAi]) {
    const joined = [card.summary, ...card.highlights].join(' ');
    assert.equal(/\b36\b/.test(joined), false);
    assert.equal(/183\+/.test(joined), false);
  }
});

test('P5 skill catalog enforces 8 categories, evidence classifications, Dart verification, no duplicates, and exact alias isolation', () => {
  const validated = validateProfile(publicProfile);
  const categories = getSkillCatalogCategories(validated);
  assert.deepEqual(
    categories.map((c) => c.title),
    [
      'Programming Languages',
      'Frontend Engineering',
      'Backend & API Development',
      'AI, Machine Learning & Computer Vision',
      'Databases & Data Engineering',
      'Mobile Development',
      'Interactive Graphics & Realtime Systems',
      'Developer Tools & Deployment',
    ]
  );

  // Duplicate skill & proficiency percentage guard
  const allNames = categories.flatMap((c) => c.items.map((i) => i.name.toLowerCase()));
  assert.equal(new Set(allNames).size, allNames.length);
  const allIds = categories.flatMap((c) => c.items.map((i) => i.id));
  assert.equal(new Set(allIds).size, allIds.length);
  for (const name of allNames) {
    assert.equal(/%/.test(name), false);
  }

  // Dart verified against HemiSphere; foundational skills classified separately
  const langs = categories.find((c) => c.id === 'programming-languages');
  const dart = langs.items.find((i) => i.id === 'dart');
  assert.ok(dart);
  assert.equal(dart.classification, 'verified');
  assert.deepEqual(dart.projectSlugs, ['hemisphere']);

  const cLang = langs.items.find((i) => i.id === 'c-lang');
  assert.equal(cLang.classification, 'foundational');

  // Exact alias isolation: Java MUST NOT match JavaScript or TypeScript
  const java = langs.items.find((i) => i.id === 'java');
  assert.equal(skillMatchesToken(java.aliases, 'Java'), true);
  assert.equal(skillMatchesToken(java.aliases, 'Java 22'), true);
  assert.equal(skillMatchesToken(java.aliases, 'JavaScript'), false);
  assert.equal(skillMatchesToken(java.aliases, 'TypeScript'), false);

  // Verify every explicit project slug & experience ID resolves cleanly
  for (const cat of categories) {
    const summaryEv = resolveCategoryEvidenceSummary(cat, validated);
    assert.ok(summaryEv.projects.length + summaryEv.experiences.length + (summaryEv.hasLab ? 1 : 0) > 0);
    for (const item of cat.items) {
      const ev = resolveSkillItemEvidence(item, validated);
      assert.equal(ev.projects.length, item.projectSlugs.length);
      assert.equal(ev.experiences.length, item.experienceIds.length);
    }
  }
});

test('P5 schema validation rejects unknown projectSlugs, duplicate skills, and proficiency percentages', () => {
  const bad = structuredClone(rawProfile);
  bad.skillCatalog[0].items[0].projectSlugs.push('nonexistent-slug');
  bad.skillCatalog[0].items[1].name = 'TypeScript 95%';
  bad.skills['Frontend Engineering'].push('Python');

  assert.throws(
    () => validateProfile(bad),
    (err) => {
      assert.ok(err instanceof ProfileValidationError);
      assert.ok(err.issues.some((m) => m.includes('nonexistent-slug')));
      assert.ok(err.issues.some((m) => m.includes('proficiency')));
      assert.ok(err.issues.some((m) => m.includes('duplicates')));
      return true;
    }
  );
});

test('P5 excludes unverified FlyRank 79M/DuckDB claims, Angular/AWS/Spring Boot, and private documents across rendered UI, public JSON, and assistant', async () => {
  const publicJsonText = JSON.stringify(publicProfile);
  const assistantCtx = buildAssistantSystemContext(validateProfile(publicProfile));
  const expHtml = await renderComponentHtml(
    'src/sections/ExperienceSection.tsx',
    'ExperienceSection'
  );
  const skillsHtml = await renderComponentHtml(
    'src/sections/SkillsSection.tsx',
    'SkillsSection'
  );

  for (const surface of [publicJsonText, assistantCtx, expHtml, skillsHtml]) {
    assert.equal(/79\s*M/i.test(surface), false);
    assert.equal(/DuckDB/i.test(surface), false);
    assert.equal(/74\.6%/.test(surface), false);
    assert.equal(/\bAngular(\.?js)?\b/i.test(surface), false);
    assert.equal(/\bAWS\b/.test(surface), false);
    assert.equal(/Spring Boot/i.test(surface), false);
    assert.equal(/recommendation-letter\.pdf/i.test(surface), false);
    assert.equal(/offer-letter/i.test(surface), false);
    assert.equal(/FR-D10|FR-D11/i.test(surface), false);
    assert.equal(/PENDING P5 REDESIGN/i.test(surface), false);
  }

  // Ensure independently verified Hugging Face Spaces on CrowdPulse remains preserved
  assert.match(publicJsonText, /Hugging Face Spaces/);
  assert.match(assistantCtx, /Hugging Face Spaces/);

  // Accessible expansion semantics & route links present
  assert.match(expHtml, /aria-expanded="false"/);
  assert.match(expHtml, /aria-controls=/);
  assert.match(expHtml, /FlyRank AI — Combined Program Outcomes/);
  assert.match(expHtml, /3<\/strong> Completed Internships/);
  assert.match(expHtml, /1<\/strong> Completed AI Training Program/);
  assert.match(expHtml, /Structured AI Training/);
  assert.match(skillsHtml, /aria-expanded="false"/);
  assert.match(skillsHtml, /href="\/work\/nightwatch"/);
  assert.match(skillsHtml, /href="\/work\/symphonix"/);
  assert.match(skillsHtml, /href="#lab"/);
  assert.match(skillsHtml, /In Dev/);
});

test('P5 foundational skill filter suppresses project-verified evidence links and keeps counts accurate', async () => {
  const res = await esbuild.build({
    entryPoints: [path.join(v2Root, 'src/components/skills/SkillCategoryCard.tsx')],
    bundle: true,
    write: false,
    platform: 'node',
    format: 'cjs',
    jsx: 'automatic',
    external: ['react', 'react-dom', 'react-dom/server'],
  });
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', res.outputFiles[0].text)(
    require,
    mod,
    mod.exports
  );

  const validated = validateProfile(publicProfile);
  const categories = getSkillCatalogCategories(validated);

  // Every category containing foundational items must render ONLY foundational badges
  // and must NOT leak project-verified strips or "#/work/" project links
  let totalFoundationalRendered = 0;
  for (const cat of categories) {
    const fItems = cat.items.filter((i) => i.classification === 'foundational');
    totalFoundationalRendered += fItems.length;
    const html = renderToStaticMarkup(
      React.createElement(mod.exports.SkillCategoryCard, {
        category: cat,
        classificationFilter: 'foundational',
      })
    );
    if (fItems.length === 0) {
      assert.equal(html, '');
      continue;
    }
    assert.equal(html.includes('#/work/'), false, `${cat.title} leaked hash project link under foundational filter`);
    assert.equal(html.includes('href="/work/'), false, `${cat.title} leaked clean project link under foundational filter`);
    assert.equal(html.includes('Related Project &amp; Track Context'), false);
    assert.equal(html.includes('Verified Evidence'), false);
    assert.match(html, new RegExp(`${fItems.length} Foundational`));
  }
  assert.equal(totalFoundationalRendered, 10);
});
