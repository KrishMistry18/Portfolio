import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildAssistantKnowledgeDataset,
  buildSanitizedPublicProfile,
  computeCredentialSummary,
  splitPublicPayloads,
} from '../src/features/assistant/server/knowledgeBuilder.mjs';

export { buildAssistantKnowledgeDataset, buildSanitizedPublicProfile, computeCredentialSummary, splitPublicPayloads };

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

  const sanitized = buildSanitizedPublicProfile(rawProfile, publicPolicy);
  const { publicProfile, publicCredentials } = splitPublicPayloads(sanitized);
  const assistantKnowledge = buildAssistantKnowledgeDataset(publicProfile, publicCredentials);

  const outPath = path.join(v2Root, 'src', 'data', 'public-profile.generated.json');
  writeFileSync(outPath, JSON.stringify(publicProfile, null, 2) + '\n', 'utf8');

  const credsPath = path.join(v2Root, 'src', 'data', 'public-credentials.generated.json');
  writeFileSync(credsPath, JSON.stringify(publicCredentials, null, 2) + '\n', 'utf8');

  const assistantPath = path.join(v2Root, 'src', 'data', 'assistant-knowledge.generated.json');
  writeFileSync(assistantPath, JSON.stringify(assistantKnowledge) + '\n', 'utf8');

  console.log(
    `Generated sanitized public dataset -> ${path.relative(repoRoot, outPath)}, ${path.relative(repoRoot, credsPath)}, & ${path.relative(repoRoot, assistantPath)}`
  );
}
