import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateProfile, ProfileValidationError } from '../src/schemas/profileSchema.ts';
import {
  buildAssistantSystemContext,
  generateCanonicalFallbackReply,
} from '../src/features/assistant/knowledgeAdapter.ts';

const rawProfile = JSON.parse(
  readFileSync(new URL('../../data/profile.json', import.meta.url), 'utf8')
);

test('runtime schema validation accepts canonical data/profile.json', () => {
  const validated = validateProfile(rawProfile);
  assert.equal(validated.profile.name, 'Krish Hitendra Mistry');
  assert.equal(validated.projects.length, 12);
});

test('runtime schema validation rejects invalid dates, duplicate projects, bad programType, and bad CGPA', () => {
  const bad = structuredClone(rawProfile);
  bad.education.cgpa = 12;
  bad.experience[0].start = '2026-11-01';
  bad.experience[0].end = '2026-07-01';
  bad.experience[0].programType = 'other';
  bad.projects.push(structuredClone(bad.projects[0]));

  assert.throws(
    () => validateProfile(bad),
    (err) => {
      assert.ok(err instanceof ProfileValidationError);
      assert.ok(err.issues.some((m) => m.includes('cgpa')));
      assert.ok(err.issues.some((m) => m.includes('start must be <=')));
      assert.ok(err.issues.some((m) => m.includes('programType')));
      assert.ok(err.issues.some((m) => m.includes('duplicated')));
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
  assert.equal(ctx.includes('DGP1.'), false);
  assert.equal(ctx.includes('96194'), false);

  const nwReply = generateCanonicalFallbackReply('Tell me about NIGHTWATCH', validated);
  assert.match(nwReply, /Telecom Network Intelligence/i);

  const impactReply = generateCanonicalFallbackReply('Tell me about ImpactGlobe', validated);
  assert.match(impactReply, /geopolitical/i);

  const privateReply = generateCanonicalFallbackReply('What is his phone number?', validated);
  assert.equal(privateReply, "I don't have that information in Krish's public profile.");
});
