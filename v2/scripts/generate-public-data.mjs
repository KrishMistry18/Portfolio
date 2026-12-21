import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const INTERNAL_KEY_NAMES = new Set([
  'internalEvidence',
  'internalEvidenceNotes',
  'internalOnly',
  'evidenceClassification',
  'evidenceClassifications',
  'rawProvenance',
  'liveDemoProbes',
  'suppressedRepos',
]);

const DEFAULT_STRIP_DEMO_STATUSES = new Set([
  'degraded',
  'unavailable',
  'auth-gated',
  'unconfirmed',
]);

function stripInternalKeys(value) {
  if (Array.isArray(value)) {
    return value.map((item) => stripInternalKeys(item));
  }
  if (value !== null && typeof value === 'object') {
    const out = {};
    for (const [key, val] of Object.entries(value)) {
      if (
        INTERNAL_KEY_NAMES.has(key) ||
        key.startsWith('internal') ||
        key.startsWith('_internal') ||
        key.startsWith('_private')
      ) {
        continue;
      }
      out[key] = stripInternalKeys(val);
    }
    return out;
  }
  return value;
}

export function computeCredentialSummary(credentials = [], experience = []) {
  const flyrankExp = experience.find((e) => e.id === 'flyrank-ai-fluency');
  return {
    uniqueCredentials: credentials.length,
    verifiedCompetitionAwards: credentials.filter(
      (c) => c.credentialType === 'competition-award' && c.evidenceStatus === 'document-inspected'
    ).length,
    courseCompletions: credentials.filter((c) => c.credentialType === 'course-completion').length,
    bootcampWorkshops: credentials.filter(
      (c) => c.credentialType === 'bootcamp-completion' || c.credentialType === 'workshop-completion'
    ).length,
    professionalCompletionCredentials: credentials.filter(
      (c) => c.credentialType === 'internship-completion' || c.credentialType === 'structured-training-completion'
    ).length,
    leadershipRecognitions: credentials.filter(
      (c) => c.credentialType === 'leadership-recognition' || c.credentialType === 'volunteer-recognition'
    ).length,
    groupedDocumentCount: credentials.reduce((sum, c) => sum + (c.groupedVariantCount ?? 1), 0),
    anthropicCourseCount: credentials.filter((c) => c.issuer === 'Anthropic Academy').length,
    flyrankCourseCount:
      typeof flyrankExp?.verifiedCourseCount === 'number' ? flyrankExp.verifiedCourseCount : 0,
  };
}

export function buildSanitizedPublicProfile(rawProfile, publicPolicy = {}) {
  const cleaned = stripInternalKeys(structuredClone(rawProfile));
  const repoPolicies =
    publicPolicy?.repoPolicies ?? publicPolicy?.suppressedRepos ?? {};
  const stripDemoStatuses = Array.isArray(publicPolicy?.stripDemoUrlStatuses)
    ? new Set(publicPolicy.stripDemoUrlStatuses)
    : DEFAULT_STRIP_DEMO_STATUSES;

  if (Array.isArray(cleaned.projects)) {
    cleaned.projects = cleaned.projects.map((proj) => {
      const next = { ...proj };
      const repoPolicy = repoPolicies[next.name];

      if (repoPolicy?.status === 'suppressed') {
        delete next.repoUrl;
        next.repoAccess = 'suppressed';
      } else if (repoPolicy?.status === 'private' || next.status === 'in-development') {
        if (!next.repoUrl || repoPolicy?.status === 'private') {
          delete next.repoUrl;
          next.repoAccess = 'private';
        } else {
          next.repoAccess = 'public';
        }
      } else {
        next.repoAccess = next.repoUrl ? 'public' : 'unavailable';
      }

      if (stripDemoStatuses.has(next.demoStatus)) {
        delete next.liveUrl;
      }

      if (Array.isArray(next.ownerReportedCapabilities)) {
        next.prototypeCapabilities = next.ownerReportedCapabilities.map((item) =>
          String(item).replace(/\s*\(reported in owner résumé[^)]*\)/i, '').trim()
        );
        delete next.ownerReportedCapabilities;
      }

      return next;
    });
  }

  if (Array.isArray(cleaned.credentials)) {
    cleaned.credentials = cleaned.credentials.map((cred) => ({ ...cred }));
  }

  return cleaned;
}

export function splitPublicPayloads(sanitizedProfile) {
  const publicProfile = structuredClone(sanitizedProfile);
  const publicCredentials = Array.isArray(publicProfile.credentials)
    ? publicProfile.credentials
    : [];

  if (publicCredentials.length > 0) {
    publicProfile.credentialSummary = computeCredentialSummary(
      publicCredentials,
      publicProfile.experience
    );
    delete publicProfile.credentials;
    delete publicProfile.achievements;
  }

  return { publicProfile, publicCredentials };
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

  const sanitized = buildSanitizedPublicProfile(rawProfile, publicPolicy);
  const { publicProfile, publicCredentials } = splitPublicPayloads(sanitized);
  const outPath = path.join(v2Root, 'src', 'data', 'public-profile.generated.json');
  writeFileSync(outPath, JSON.stringify(publicProfile, null, 2) + '\n', 'utf8');
  const credsPath = path.join(v2Root, 'src', 'data', 'public-credentials.generated.json');
  writeFileSync(credsPath, JSON.stringify(publicCredentials, null, 2) + '\n', 'utf8');
  console.log(
    `Generated sanitized public dataset -> ${path.relative(repoRoot, outPath)} & ${path.relative(repoRoot, credsPath)}`
  );
}
