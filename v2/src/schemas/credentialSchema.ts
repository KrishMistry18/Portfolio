import type { CredentialCategory, CredentialEntry, CredentialType, ProfileData } from '../types/profile';

export const CREDENTIAL_CATEGORIES = new Set<CredentialCategory>([
  'ai-cloud',
  'competitions',
  'leadership-service',
  'engineering-bootcamps',
  'professional-experience',
]);

export const CREDENTIAL_TYPES = new Set<CredentialType>([
  'competition-award',
  'competition-participation',
  'course-completion',
  'internship-completion',
  'structured-training-completion',
  'leadership-recognition',
  'volunteer-recognition',
  'workshop-completion',
  'bootcamp-completion',
  'event-participation',
]);

const CREDENTIAL_EVIDENCE_STATUSES = new Set([
  'document-inspected',
  'owner-reported',
]);

const CREDENTIAL_REDACTION_STATUSES = new Set([
  'cleared',
  'redacted',
  'metadata-only',
]);

const APPROVED_CERT_ASSET_RE = /^assets\/certificates\/[A-Za-z0-9_.-]+\.webp$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assertNonEmptyString(value: unknown, path: string, issues: string[]): value is string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    issues.push(`${path} must be a non-empty string`);
    return false;
  }
  return true;
}

function assertOptionalString(value: unknown, path: string, issues: string[]): void {
  if (value !== undefined && (typeof value !== 'string' || value.trim().length === 0)) {
    issues.push(`${path} must be a non-empty string when provided`);
  }
}

function validateApprovedCertPath(value: unknown, path: string, issues: string[]): void {
  if (value === undefined) return;
  if (typeof value !== 'string' || !APPROVED_CERT_ASSET_RE.test(value) || value.includes('..')) {
    issues.push(
      `${path} must be a normalized assets/certificates/*.webp path inside the approved V2 public directory`
    );
  }
}

export function validateCredentials(
  raw: unknown,
  validExperienceIds: Set<string>,
  issues: string[] = []
): CredentialEntry[] {
  if (!Array.isArray(raw)) {
    issues.push('credentials must be an array');
    return [];
  }
  const seenIds = new Set<string>();
  raw.forEach((entry, idx) => {
    const p = `credentials[${idx}]`;
    if (!isRecord(entry)) {
      issues.push(`${p} must be an object`);
      return;
    }
    if (assertNonEmptyString(entry.id, `${p}.id`, issues)) {
      if (seenIds.has(entry.id)) {
        issues.push(`${p}.id ("${entry.id}") is duplicated`);
      }
      seenIds.add(entry.id);
    }
    assertNonEmptyString(entry.title, `${p}.title`, issues);
    assertNonEmptyString(entry.issuer, `${p}.issuer`, issues);
    if (entry.coIssuers !== undefined) {
      if (!Array.isArray(entry.coIssuers) || entry.coIssuers.some((s) => typeof s !== 'string' || !s.trim())) {
        issues.push(`${p}.coIssuers must be an array of non-empty strings`);
      }
    }
    if (typeof entry.category !== 'string' || !CREDENTIAL_CATEGORIES.has(entry.category as CredentialCategory)) {
      issues.push(`${p}.category is invalid`);
    }
    if (typeof entry.credentialType !== 'string' || !CREDENTIAL_TYPES.has(entry.credentialType as CredentialType)) {
      issues.push(`${p}.credentialType is invalid`);
    }
    if (typeof entry.evidenceStatus !== 'string' || !CREDENTIAL_EVIDENCE_STATUSES.has(entry.evidenceStatus)) {
      issues.push(`${p}.evidenceStatus is invalid`);
    }
    if (typeof entry.redactionStatus !== 'string' || !CREDENTIAL_REDACTION_STATUSES.has(entry.redactionStatus)) {
      issues.push(`${p}.redactionStatus is invalid`);
    }
    if (entry.issuedDate !== null && (typeof entry.issuedDate !== 'string' || !/^\d{4}-\d{2}(-\d{2})?$/.test(entry.issuedDate))) {
      issues.push(`${p}.issuedDate must be YYYY-MM, YYYY-MM-DD, or null`);
    }
    assertNonEmptyString(entry.dateLabel, `${p}.dateLabel`, issues);
    assertOptionalString(entry.eventDateLabel, `${p}.eventDateLabel`, issues);
    if (entry.sortDate !== null && (typeof entry.sortDate !== 'string' || !/^\d{4}(-\d{2})?(-\d{2})?$/.test(entry.sortDate))) {
      issues.push(`${p}.sortDate must be YYYY, YYYY-MM, YYYY-MM-DD, or null`);
    }
    assertOptionalString(entry.relatedEvent, `${p}.relatedEvent`, issues);
    assertOptionalString(entry.projectName, `${p}.projectName`, issues);
    if (entry.experienceId !== undefined) {
      if (assertNonEmptyString(entry.experienceId, `${p}.experienceId`, issues) && validExperienceIds.size > 0 && !validExperienceIds.has(entry.experienceId)) {
        issues.push(`${p}.experienceId references unknown experience id "${entry.experienceId}"`);
      }
    }
    if (entry.programLinkId !== undefined) {
      if (assertNonEmptyString(entry.programLinkId, `${p}.programLinkId`, issues) && validExperienceIds.size > 0 && !validExperienceIds.has(entry.programLinkId)) {
        issues.push(`${p}.programLinkId references unknown experience id "${entry.programLinkId}"`);
      }
    }
    assertOptionalString(entry.programAttributionNote, `${p}.programAttributionNote`, issues);
    validateApprovedCertPath(entry.previewImagePath, `${p}.previewImagePath`, issues);
    validateApprovedCertPath(entry.viewerImagePath, `${p}.viewerImagePath`, issues);
    if (entry.redactionStatus === 'metadata-only' && (entry.previewImagePath !== undefined || entry.viewerImagePath !== undefined)) {
      issues.push(`${p} with redactionStatus "metadata-only" must not publish image paths`);
    }
    assertNonEmptyString(entry.altText, `${p}.altText`, issues);
    assertNonEmptyString(entry.summary, `${p}.summary`, issues);
    assertOptionalString(entry.redactionNote, `${p}.redactionNote`, issues);
    if (typeof entry.groupedVariantCount !== 'number' || !Number.isInteger(entry.groupedVariantCount) || entry.groupedVariantCount < 1) {
      issues.push(`${p}.groupedVariantCount must be an integer >= 1`);
    }
    if (entry.variants !== undefined) {
      if (!Array.isArray(entry.variants)) {
        issues.push(`${p}.variants must be an array`);
      } else {
        const varIds = new Set<string>();
        entry.variants.forEach((v, vi) => {
          const vp = `${p}.variants[${vi}]`;
          if (!isRecord(v)) {
            issues.push(`${vp} must be an object`);
            return;
          }
          if (assertNonEmptyString(v.id, `${vp}.id`, issues)) {
            if (varIds.has(v.id)) issues.push(`${vp}.id ("${v.id}") is duplicated`);
            varIds.add(v.id);
          }
          assertNonEmptyString(v.coIssuer, `${vp}.coIssuer`, issues);
          assertNonEmptyString(v.label, `${vp}.label`, issues);
          validateApprovedCertPath(v.previewImagePath, `${vp}.previewImagePath`, issues);
          validateApprovedCertPath(v.viewerImagePath, `${vp}.viewerImagePath`, issues);
        });
      }
    }
  });
  return raw as unknown as CredentialEntry[];
}

export function validateFullProfile(
  raw: unknown,
  validateCore: (input: unknown) => ProfileData
): ProfileData {
  const profile = validateCore(raw);
  const rawObj = raw as Record<string, unknown>;
  const issues: string[] = [];
  if (!Array.isArray(rawObj.achievements) || rawObj.achievements.length === 0) {
    issues.push('achievements must be a non-empty array in canonical profile');
  }
  const expIds = new Set(profile.experience.map((e) => e.id));
  const creds = validateCredentials(rawObj.credentials, expIds, issues);
  const credIds = new Set(creds.map((c) => c.id));

  profile.experience.forEach((exp, ei) => {
    if (exp.completionCredentialId && !credIds.has(exp.completionCredentialId)) {
      issues.push(`experience[${ei}].completionCredentialId references unknown credential "${exp.completionCredentialId}"`);
    }
  });
  profile.leadership.forEach((l, li) => {
    l.relatedCredentialIds?.forEach((cid) => {
      if (!credIds.has(cid)) {
        issues.push(`leadership[${li}].relatedCredentialIds references unknown credential "${cid}"`);
      }
    });
  });

  if (issues.length > 0) {
    throw new Error(`Credential schema validation failed:\n- ${issues.join('\n- ')}`);
  }
  return profile;
}
