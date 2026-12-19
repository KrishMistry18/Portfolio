import type {
  AboutInfo,
  ContactInfo,
  EducationInfo,
  ExperienceEntry,
  JourneyMilestone,
  LeadershipEntry,
  ProfileData,
  ProfileIdentity,
  ProjectEntry,
  SkillsTaxonomy,
} from '../types/profile';

export class ProfileValidationError extends Error {
  readonly issues: string[];

  constructor(issues: string[]) {
    super(`Profile schema validation failed:\n- ${issues.join('\n- ')}`);
    this.name = 'ProfileValidationError';
    this.issues = issues;
  }
}

const JOURNEY_CATEGORIES = new Set([
  'education',
  'project',
  'internship',
  'training',
  'leadership',
  'achievement',
]);

const JOURNEY_STATUSES = new Set([
  'completed',
  'ongoing',
  'active',
  'in-development',
]);

const PROJECT_CATEGORIES = new Set([
  'ai-ml',
  'full-stack',
  'mobile',
  'data-engineering',
  'other-engineering',
]);

const DEMO_STATUSES = new Set([
  'live',
  'degraded',
  'auth-gated',
  'unconfirmed',
  'unavailable',
]);

const ARCHITECTURE_STATUSES = new Set([
  'implemented',
  'in-development',
  'planned',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assertNonEmptyString(
  value: unknown,
  path: string,
  issues: string[]
): value is string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    issues.push(`${path} must be a non-empty string`);
    return false;
  }
  return true;
}

function assertOptionalString(
  value: unknown,
  path: string,
  issues: string[]
): value is string | undefined {
  if (value === undefined) return true;
  if (typeof value !== 'string' || value.trim().length === 0) {
    issues.push(`${path} must be a non-empty string when provided`);
    return false;
  }
  return true;
}

function assertStringArray(
  value: unknown,
  path: string,
  issues: string[]
): value is string[] {
  if (!Array.isArray(value)) {
    issues.push(`${path} must be an array`);
    return false;
  }
  let valid = true;
  value.forEach((item, index) => {
    if (typeof item !== 'string' || item.trim().length === 0) {
      issues.push(`${path}[${index}] must be a non-empty string`);
      valid = false;
    }
  });
  return valid;
}

function isIsoDateOrMonth(value: string): boolean {
  return /^\d{4}-\d{2}(-\d{2})?$/.test(value);
}

function validateUrl(value: string, path: string, issues: string[]): void {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      issues.push(`${path} must use http or https protocol`);
    }
  } catch {
    issues.push(`${path} must be a valid URL`);
  }
}

function validateProfileIdentity(
  raw: unknown,
  issues: string[]
): ProfileIdentity | null {
  if (!isRecord(raw)) {
    issues.push('profile must be an object');
    return null;
  }
  assertNonEmptyString(raw.name, 'profile.name', issues);
  assertNonEmptyString(raw.title, 'profile.title', issues);
  assertNonEmptyString(raw.supportingStatement, 'profile.supportingStatement', issues);
  assertNonEmptyString(raw.brand, 'profile.brand', issues);
  assertNonEmptyString(raw.location, 'profile.location', issues);
  assertNonEmptyString(raw.availability, 'profile.availability', issues);
  assertNonEmptyString(raw.tagline, 'profile.tagline', issues);
  assertNonEmptyString(raw.avatarPath, 'profile.avatarPath', issues);
  assertOptionalString(raw.avatarOptimizedPath, 'profile.avatarOptimizedPath', issues);
  assertOptionalString(raw.publicResumePath, 'profile.publicResumePath', issues);
  return raw as unknown as ProfileIdentity;
}

function validateEducation(
  raw: unknown,
  issues: string[]
): EducationInfo | null {
  if (!isRecord(raw)) {
    issues.push('education must be an object');
    return null;
  }
  assertNonEmptyString(raw.institution, 'education.institution', issues);
  assertNonEmptyString(raw.shortName, 'education.shortName', issues);
  assertNonEmptyString(raw.degree, 'education.degree', issues);
  if (typeof raw.startYear !== 'number' || !Number.isInteger(raw.startYear)) {
    issues.push('education.startYear must be an integer');
  }
  if (typeof raw.graduationYear !== 'number' || !Number.isInteger(raw.graduationYear)) {
    issues.push('education.graduationYear must be an integer');
  } else if (typeof raw.startYear === 'number' && raw.graduationYear < raw.startYear) {
    issues.push('education.graduationYear must be >= education.startYear');
  }
  if (typeof raw.cgpa !== 'number' || raw.cgpa <= 0 || raw.cgpa > 10) {
    issues.push('education.cgpa must be a number in (0, 10]');
  }
  if (typeof raw.cgpaScale !== 'number' || raw.cgpaScale <= 0) {
    issues.push('education.cgpaScale must be a positive number');
  }
  return raw as unknown as EducationInfo;
}

function validateAbout(raw: unknown, issues: string[]): AboutInfo | null {
  if (!isRecord(raw)) {
    issues.push('about must be an object');
    return null;
  }
  assertNonEmptyString(raw.editorialIntro, 'about.editorialIntro', issues);
  if (!Array.isArray(raw.pillars) || raw.pillars.length === 0) {
    issues.push('about.pillars must be a non-empty array');
    return null;
  }
  raw.pillars.forEach((pillar, idx) => {
    const p = `about.pillars[${idx}]`;
    if (!isRecord(pillar)) {
      issues.push(`${p} must be an object`);
      return;
    }
    assertNonEmptyString(pillar.id, `${p}.id`, issues);
    assertNonEmptyString(pillar.title, `${p}.title`, issues);
    assertNonEmptyString(pillar.eyebrow, `${p}.eyebrow`, issues);
    assertNonEmptyString(pillar.summary, `${p}.summary`, issues);
  });
  return raw as unknown as AboutInfo;
}

function validateExperience(raw: unknown, issues: string[]): ExperienceEntry[] {
  if (!Array.isArray(raw)) {
    issues.push('experience must be an array');
    return [];
  }
  raw.forEach((entry, idx) => {
    const p = `experience[${idx}]`;
    if (!isRecord(entry)) {
      issues.push(`${p} must be an object`);
      return;
    }
    assertNonEmptyString(entry.company, `${p}.company`, issues);
    assertNonEmptyString(entry.role, `${p}.role`, issues);
    if (entry.programType !== 'internship' && entry.programType !== 'training') {
      issues.push(`${p}.programType must be "internship" or "training"`);
    }
    if (assertNonEmptyString(entry.start, `${p}.start`, issues) && !isIsoDateOrMonth(entry.start)) {
      issues.push(`${p}.start must match YYYY-MM or YYYY-MM-DD`);
    }
    if (assertNonEmptyString(entry.end, `${p}.end`, issues) && !isIsoDateOrMonth(entry.end)) {
      issues.push(`${p}.end must match YYYY-MM or YYYY-MM-DD`);
    }
    if (typeof entry.start === 'string' && typeof entry.end === 'string' && entry.start > entry.end) {
      issues.push(`${p}.start must be <= ${p}.end`);
    }
    if (entry.status !== 'completed' && entry.status !== 'active') {
      issues.push(`${p}.status must be "completed" or "active"`);
    }
    assertOptionalString(entry.logoPath, `${p}.logoPath`, issues);
    assertNonEmptyString(entry.summary, `${p}.summary`, issues);
    assertStringArray(entry.highlights, `${p}.highlights`, issues);
    assertStringArray(entry.technologies, `${p}.technologies`, issues);
  });
  return raw as unknown as ExperienceEntry[];
}

function validateCaseStudy(raw: unknown, path: string, issues: string[]): void {
  if (!isRecord(raw)) {
    issues.push(`${path} must be an object`);
    return;
  }
  assertNonEmptyString(raw.overview, `${path}.overview`, issues);
  assertNonEmptyString(raw.problemStatement, `${path}.problemStatement`, issues);
  assertNonEmptyString(raw.solution, `${path}.solution`, issues);
  assertStringArray(raw.engineeringChallenges, `${path}.engineeringChallenges`, issues);
  assertStringArray(raw.technicalDecisions, `${path}.technicalDecisions`, issues);
  assertStringArray(raw.futureImprovements, `${path}.futureImprovements`, issues);

  if (raw.metrics !== undefined) {
    if (!Array.isArray(raw.metrics)) {
      issues.push(`${path}.metrics must be an array`);
    } else {
      raw.metrics.forEach((m, idx) => {
        const mp = `${path}.metrics[${idx}]`;
        if (!isRecord(m)) {
          issues.push(`${mp} must be an object`);
          return;
        }
        assertNonEmptyString(m.value, `${mp}.value`, issues);
        assertNonEmptyString(m.label, `${mp}.label`, issues);
        assertNonEmptyString(m.context, `${mp}.context`, issues);
      });
    }
  }

  if (!isRecord(raw.architecture)) {
    issues.push(`${path}.architecture must be an object`);
  } else {
    const ap = `${path}.architecture`;
    assertNonEmptyString(raw.architecture.summary, `${ap}.summary`, issues);
    const layerIds = new Set<string>();
    if (!Array.isArray(raw.architecture.layers) || raw.architecture.layers.length === 0) {
      issues.push(`${ap}.layers must be a non-empty array`);
    } else {
      raw.architecture.layers.forEach((layer, idx) => {
        const lp = `${ap}.layers[${idx}]`;
        if (!isRecord(layer)) {
          issues.push(`${lp} must be an object`);
          return;
        }
        if (assertNonEmptyString(layer.id, `${lp}.id`, issues)) {
          layerIds.add(layer.id);
        }
        assertNonEmptyString(layer.label, `${lp}.label`, issues);
        assertNonEmptyString(layer.detail, `${lp}.detail`, issues);
        if (typeof layer.status !== 'string' || !ARCHITECTURE_STATUSES.has(layer.status)) {
          issues.push(`${lp}.status must be implemented, in-development, or planned`);
        }
      });
    }

    if (!Array.isArray(raw.architecture.flows)) {
      issues.push(`${ap}.flows must be an array`);
    } else {
      raw.architecture.flows.forEach((flow, idx) => {
        const fp = `${ap}.flows[${idx}]`;
        if (!isRecord(flow)) {
          issues.push(`${fp} must be an object`);
          return;
        }
        if (assertNonEmptyString(flow.from, `${fp}.from`, issues) && layerIds.size > 0 && !layerIds.has(flow.from)) {
          issues.push(`${fp}.from references unknown layer "${flow.from}"`);
        }
        if (assertNonEmptyString(flow.to, `${fp}.to`, issues) && layerIds.size > 0 && !layerIds.has(flow.to)) {
          issues.push(`${fp}.to references unknown layer "${flow.to}"`);
        }
        assertNonEmptyString(flow.label, `${fp}.label`, issues);
      });
    }
  }
}

function validateProjects(raw: unknown, issues: string[]): ProjectEntry[] {
  if (!Array.isArray(raw)) {
    issues.push('projects must be an array');
    return [];
  }
  const seen = new Set<string>();
  const seenSlugs = new Set<string>();
  raw.forEach((proj, idx) => {
    const p = `projects[${idx}]`;
    if (!isRecord(proj)) {
      issues.push(`${p} must be an object`);
      return;
    }
    if (assertNonEmptyString(proj.name, `${p}.name`, issues)) {
      if (seen.has(proj.name)) {
        issues.push(`${p}.name ("${proj.name}") is duplicated`);
      }
      seen.add(proj.name);
    }
    if (assertNonEmptyString(proj.slug, `${p}.slug`, issues)) {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(proj.slug)) {
        issues.push(`${p}.slug must be lowercase kebab-case`);
      }
      if (seenSlugs.has(proj.slug)) {
        issues.push(`${p}.slug ("${proj.slug}") is duplicated`);
      }
      seenSlugs.add(proj.slug);
    }
    assertOptionalString(proj.fullTitle, `${p}.fullTitle`, issues);
    assertOptionalString(proj.subtitle, `${p}.subtitle`, issues);
    if (typeof proj.category !== 'string' || !PROJECT_CATEGORIES.has(proj.category)) {
      issues.push(`${p}.category is invalid`);
    }
    if (proj.status !== 'completed' && proj.status !== 'in-development') {
      issues.push(`${p}.status must be "completed" or "in-development"`);
    }
    if (typeof proj.featured !== 'boolean') {
      issues.push(`${p}.featured must be a boolean`);
    }
    if (assertOptionalString(proj.period, `${p}.period`, issues) && proj.period) {
      if (!isIsoDateOrMonth(proj.period)) {
        issues.push(`${p}.period must match YYYY-MM or YYYY-MM-DD`);
      }
    }
    assertOptionalString(proj.periodLabel, `${p}.periodLabel`, issues);
    if (typeof proj.demoStatus !== 'string' || !DEMO_STATUSES.has(proj.demoStatus)) {
      issues.push(`${p}.demoStatus is invalid`);
    }
    assertOptionalString(proj.demoStatusNote, `${p}.demoStatusNote`, issues);
    assertNonEmptyString(proj.description, `${p}.description`, issues);
    assertStringArray(proj.highlights, `${p}.highlights`, issues);
    if (proj.prototypeCapabilities !== undefined) {
      assertStringArray(proj.prototypeCapabilities, `${p}.prototypeCapabilities`, issues);
    }
    if (proj.ownerReportedCapabilities !== undefined) {
      assertStringArray(proj.ownerReportedCapabilities, `${p}.ownerReportedCapabilities`, issues);
    }
    if (proj.inDevelopmentCapabilities !== undefined) {
      assertStringArray(proj.inDevelopmentCapabilities, `${p}.inDevelopmentCapabilities`, issues);
    }
    if (proj.plannedCapabilities !== undefined) {
      assertStringArray(proj.plannedCapabilities, `${p}.plannedCapabilities`, issues);
    }
    assertOptionalString(proj.hardestDecision, `${p}.hardestDecision`, issues);
    if (proj.caseStudy !== undefined) {
      validateCaseStudy(proj.caseStudy, `${p}.caseStudy`, issues);
    }
    assertStringArray(proj.technologies, `${p}.technologies`, issues);
    if (assertOptionalString(proj.liveUrl, `${p}.liveUrl`, issues) && proj.liveUrl) {
      validateUrl(proj.liveUrl, `${p}.liveUrl`, issues);
    }
    if (assertOptionalString(proj.repoUrl, `${p}.repoUrl`, issues) && proj.repoUrl) {
      validateUrl(proj.repoUrl, `${p}.repoUrl`, issues);
    }
    assertOptionalString(proj.imagePath, `${p}.imagePath`, issues);
    assertOptionalString(proj.optimizedImagePath, `${p}.optimizedImagePath`, issues);
  });
  return raw as unknown as ProjectEntry[];
}

function validateSkills(raw: unknown, issues: string[]): SkillsTaxonomy {
  if (!isRecord(raw)) {
    issues.push('skills must be an object');
    return {};
  }
  for (const [category, list] of Object.entries(raw)) {
    assertStringArray(list, `skills.${category}`, issues);
  }
  return raw as unknown as SkillsTaxonomy;
}

function validateLeadership(raw: unknown, issues: string[]): LeadershipEntry[] {
  if (!Array.isArray(raw)) {
    issues.push('leadership must be an array');
    return [];
  }
  raw.forEach((entry, idx) => {
    const p = `leadership[${idx}]`;
    if (!isRecord(entry)) {
      issues.push(`${p} must be an object`);
      return;
    }
    assertNonEmptyString(entry.role, `${p}.role`, issues);
    assertNonEmptyString(entry.organization, `${p}.organization`, issues);
    if (assertNonEmptyString(entry.start, `${p}.start`, issues) && !isIsoDateOrMonth(entry.start)) {
      issues.push(`${p}.start must match YYYY-MM or YYYY-MM-DD`);
    }
    if (entry.end !== null) {
      if (assertNonEmptyString(entry.end, `${p}.end`, issues) && !isIsoDateOrMonth(entry.end)) {
        issues.push(`${p}.end must match YYYY-MM or YYYY-MM-DD, or null`);
      } else if (typeof entry.start === 'string' && typeof entry.end === 'string' && entry.start > entry.end) {
        issues.push(`${p}.start must be <= ${p}.end`);
      }
    }
    if (entry.status !== 'completed' && entry.status !== 'active') {
      issues.push(`${p}.status must be "completed" or "active"`);
    }
    assertOptionalString(entry.logoPath, `${p}.logoPath`, issues);
  });
  return raw as unknown as LeadershipEntry[];
}

function validateJourney(raw: unknown, issues: string[]): JourneyMilestone[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    issues.push('journey must be a non-empty array');
    return [];
  }
  const seenIds = new Set<string>();
  raw.forEach((entry, idx) => {
    const p = `journey[${idx}]`;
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
    assertNonEmptyString(entry.dateLabel, `${p}.dateLabel`, issues);
    assertNonEmptyString(entry.organization, `${p}.organization`, issues);
    if (typeof entry.category !== 'string' || !JOURNEY_CATEGORIES.has(entry.category)) {
      issues.push(`${p}.category is invalid`);
    }
    if (typeof entry.status !== 'string' || !JOURNEY_STATUSES.has(entry.status)) {
      issues.push(`${p}.status is invalid`);
    }
    assertNonEmptyString(entry.summary, `${p}.summary`, issues);
    assertStringArray(entry.highlights, `${p}.highlights`, issues);
    if (entry.tags !== undefined) {
      assertStringArray(entry.tags, `${p}.tags`, issues);
    }
  });
  return raw as unknown as JourneyMilestone[];
}

function validateContact(raw: unknown, issues: string[]): ContactInfo | null {
  if (!isRecord(raw)) {
    issues.push('contact must be an object');
    return null;
  }
  if (
    assertNonEmptyString(raw.email, 'contact.email', issues) &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.email)
  ) {
    issues.push('contact.email must be a valid email address');
  }
  if (assertNonEmptyString(raw.github, 'contact.github', issues)) {
    validateUrl(raw.github, 'contact.github', issues);
  }
  if (assertNonEmptyString(raw.linkedin, 'contact.linkedin', issues)) {
    validateUrl(raw.linkedin, 'contact.linkedin', issues);
  }
  if (assertNonEmptyString(raw.portfolio, 'contact.portfolio', issues)) {
    validateUrl(raw.portfolio, 'contact.portfolio', issues);
  }
  return raw as unknown as ContactInfo;
}

export function validateProfile(raw: unknown): ProfileData {
  const issues: string[] = [];
  if (!isRecord(raw)) {
    throw new ProfileValidationError(['Root profile payload must be an object']);
  }

  validateProfileIdentity(raw.profile, issues);
  validateEducation(raw.education, issues);
  validateAbout(raw.about, issues);
  validateExperience(raw.experience, issues);
  validateProjects(raw.projects, issues);
  validateSkills(raw.skills, issues);
  validateLeadership(raw.leadership, issues);
  validateJourney(raw.journey, issues);
  validateContact(raw.contact, issues);
  assertStringArray(raw.achievements, 'achievements', issues);

  if (issues.length > 0) {
    throw new ProfileValidationError(issues);
  }

  return raw as unknown as ProfileData;
}
