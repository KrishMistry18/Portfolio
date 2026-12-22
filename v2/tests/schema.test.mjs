import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateProfile, ProfileValidationError } from '../src/schemas/profileSchema.ts';
import { validateFullProfile } from '../src/schemas/credentialSchema.ts';
import { generateValidatedPublicArtifacts, verifyGeneratedPublicArtifacts } from '../scripts/generate-public-data.mjs';
import { getHeroStats, getProjectByName } from '../src/data/selectors.ts';
import {
  buildAssistantSystemContext,
  generateCanonicalFallbackReply,
} from '../src/features/assistant/knowledgeAdapter.ts';

const rawProfile = JSON.parse(
  readFileSync(new URL('../../data/profile.json', import.meta.url), 'utf8')
);

test('runtime schema validation accepts canonical data/profile.json', () => {
  const validated = validateFullProfile(rawProfile, validateProfile);
  assert.equal(validated.profile.name, 'Krish Hitendra Mistry');
  assert.equal(validated.projects.length, 12);
  assert.equal(validated.about.pillars.length, 4);
  assert.ok(validated.journey.length >= 7);
  assert.equal(validated.leadership.length, 4);
  assert.equal(validated.credentials?.length, 35);

  const stats = getHeroStats(validated);
  assert.equal(stats.cgpaLabel, '9.2/10');
  assert.equal(stats.graduationYear, 2027);
  assert.equal(stats.completedInternships, 3);
  assert.equal(stats.completedTrainings, 1);
  assert.equal(stats.completedProjects, 11);
  assert.equal(stats.inDevelopmentProjects, 1);

  const symphonix = getProjectByName('Symphonix', validated);
  assert.ok(symphonix);
  assert.equal(symphonix.status, 'in-development');
});

test('runtime schema validation rejects invalid dates, duplicate projects, bad programType, bad journey category, and bad CGPA', () => {
  const bad = structuredClone(rawProfile);
  bad.education.cgpa = 12;
  bad.experience[0].start = '2026-11-01';
  bad.experience[0].end = '2026-07-01';
  bad.experience[0].programType = 'other';
  bad.projects.push(structuredClone(bad.projects[0]));
  bad.journey[0].category = 'invalid-cat';

  assert.throws(
    () => validateProfile(bad),
    (err) => {
      assert.ok(err instanceof ProfileValidationError);
      assert.ok(err.issues.some((m) => m.includes('cgpa')));
      assert.ok(err.issues.some((m) => m.includes('start must be <=')));
      assert.ok(err.issues.some((m) => m.includes('programType')));
      assert.ok(err.issues.some((m) => m.includes('duplicated')));
      assert.ok(err.issues.some((m) => m.includes('category')));
      return true;
    }
  );
});

test('AI assistant adapter derives context and fallback strictly from canonical profileData', () => {
  const validated = validateProfile(rawProfile);
  const ctx = buildAssistantSystemContext(validated);
  assert.match(ctx, /NIGHTWATCH/);
  assert.match(ctx, /ImpactGlobe/);
  assert.match(ctx, /HemiSphere/);
  assert.match(ctx, /Symphonix/);
  assert.match(ctx, /journey/);
  assert.match(ctx, /about/);
  assert.equal(ctx.includes('DGP1.'), false);
  assert.equal(ctx.includes('96194'), false);

  const nwReply = generateCanonicalFallbackReply('Tell me about NIGHTWATCH', validated);
  assert.match(nwReply, /Telecom Network Intelligence/i);

  const impactReply = generateCanonicalFallbackReply('Tell me about ImpactGlobe', validated);
  assert.match(impactReply, /geopolitical/i);

  const privateReply = generateCanonicalFallbackReply('What is his phone number?', validated);
  assert.equal(privateReply, "I don't have that information in Krish's public profile.");
});

test('fail-closed build generator rejects malformed canonical data and validates generated artifacts', () => {
  const v2Root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const verified = verifyGeneratedPublicArtifacts(v2Root);
  assert.equal(verified.pubProfile.projects.length, 12);
  assert.equal(verified.pubCreds.length, 35);
  const fullArtifacts = generateValidatedPublicArtifacts(rawProfile);
  assert.equal(Object.keys(fullArtifacts.publicCaseStudies).length, verified.pubProfile.projects.filter((p) => p.caseStudy).length);
  assert.equal(fullArtifacts.publicLeadership.length, verified.pubProfile.leadership.length);
  assert.equal(fullArtifacts.publicProfileShell.leadership.length, 0);
  assert.equal(fullArtifacts.publicProfileShell.projects.length, 12);

  const missingField = structuredClone(rawProfile);
  delete missingField.profile.name;
  assert.throws(() => generateValidatedPublicArtifacts(missingField), ProfileValidationError);

  const badCred = structuredClone(rawProfile);
  badCred.credentials[0].previewImagePath = '../secret.pdf';
  assert.throws(() => generateValidatedPublicArtifacts(badCred), /Credential schema validation failed/);
});
