import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateProfile } from '../src/schemas/profileSchema.ts';
import { validateCredentials, validateFullProfile } from '../src/schemas/credentialSchema.ts';
import {
  buildAssistantKnowledgeDataset,
  buildSanitizedPublicProfile,
  computeCredentialSummary,
  splitPublicPayloads,
} from '../src/features/assistant/server/knowledgeBuilder.mjs';

export {
  buildAssistantKnowledgeDataset,
  buildSanitizedPublicProfile,
  computeCredentialSummary,
  splitPublicPayloads,
};

export function generateValidatedPublicArtifacts(rawProfile, publicPolicy = {}) {
  // Fail closed on canonical input before building or writing public artifacts
  validateFullProfile(rawProfile, validateProfile);

  const sanitized = buildSanitizedPublicProfile(rawProfile, publicPolicy);
  const { publicProfile, publicCredentials } = splitPublicPayloads(sanitized);

  // Re-validate derived public payloads strictly at build time
  validateProfile(publicProfile);
  validateCredentials(
    publicCredentials,
    new Set(publicProfile.experience.map((e) => e.id))
  );

  const assistantKnowledge = buildAssistantKnowledgeDataset(publicProfile, publicCredentials);
  if (!Array.isArray(assistantKnowledge.chunks) || assistantKnowledge.chunks.length === 0) {
    throw new Error('Generated assistantKnowledge.chunks must be non-empty');
  }

  const publicCaseStudies = Object.fromEntries(
    publicProfile.projects
      .filter((p) => p.caseStudy)
      .map((p) => [p.slug, p.caseStudy])
  );
  const publicLeadership = publicProfile.leadership;
  const publicProfileShell = {
    ...publicProfile,
    leadership: [],
    projects: publicProfile.projects.map((p) => {
      if (!p.caseStudy) return p;
      // Only NIGHTWATCH flagship card previews 4 metrics + architecture on initial homepage.
      if (p.slug === 'nightwatch') {
        return {
          ...p,
          caseStudy: {
            metrics: p.caseStudy.metrics,
            architecture: p.caseStudy.architecture,
          },
        };
      }
      const { caseStudy: _omitted, ...rest } = p;
      return rest;
    }),
  };

  return {
    publicProfile,
    publicProfileShell,
    publicCaseStudies,
    publicLeadership,
    publicCredentials,
    assistantKnowledge,
  };
}

export function verifyGeneratedPublicArtifacts(v2Root) {
  const pubProfile = JSON.parse(
    readFileSync(path.join(v2Root, 'src', 'data', 'public-profile.generated.json'), 'utf8')
  );
  const pubCreds = JSON.parse(
    readFileSync(path.join(v2Root, 'src', 'data', 'public-credentials.generated.json'), 'utf8')
  );
  validateProfile(pubProfile);
  validateCredentials(pubCreds, new Set(pubProfile.experience.map((e) => e.id)));
  return { pubProfile, pubCreds };
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
  const v2Root = path.resolve(scriptsDir, '..');
  const repoRoot = path.resolve(v2Root, '..');

  const rawProfile = JSON.parse(
    readFileSync(path.join(repoRoot, 'data', 'profile.json'), 'utf8')
  );
  const policyPath = path.join(repoRoot, 'data', 'internal-evidence.json');
  const publicPolicy = existsSync(policyPath)
    ? JSON.parse(readFileSync(policyPath, 'utf8'))
    : {};

  const {
    publicProfile,
    publicProfileShell,
    publicCaseStudies,
    publicLeadership,
    publicCredentials,
    assistantKnowledge,
  } = generateValidatedPublicArtifacts(rawProfile, publicPolicy);

  const outPath = path.join(v2Root, 'src', 'data', 'public-profile.generated.json');
  writeFileSync(outPath, JSON.stringify(publicProfile, null, 2) + '\n', 'utf8');

  const shellPath = path.join(v2Root, 'src', 'data', 'public-profile.shell.generated.json');
  writeFileSync(shellPath, JSON.stringify(publicProfileShell) + '\n', 'utf8');

  const caseStudiesPath = path.join(v2Root, 'src', 'data', 'public-case-studies.generated.json');
  writeFileSync(caseStudiesPath, JSON.stringify(publicCaseStudies) + '\n', 'utf8');

  const leadershipPath = path.join(v2Root, 'src', 'data', 'public-leadership.generated.json');
  writeFileSync(leadershipPath, JSON.stringify(publicLeadership) + '\n', 'utf8');

  const credsPath = path.join(v2Root, 'src', 'data', 'public-credentials.generated.json');
  writeFileSync(credsPath, JSON.stringify(publicCredentials, null, 2) + '\n', 'utf8');

  const assistantPath = path.join(v2Root, 'src', 'data', 'assistant-knowledge.generated.json');
  writeFileSync(assistantPath, JSON.stringify(assistantKnowledge) + '\n', 'utf8');

  verifyGeneratedPublicArtifacts(v2Root);

  console.log(
    `Generated & validated public dataset -> ${path.relative(repoRoot, outPath)}, ${path.relative(repoRoot, credsPath)}, & ${path.relative(repoRoot, assistantPath)}`
  );
}
