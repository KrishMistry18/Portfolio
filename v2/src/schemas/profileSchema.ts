import type {
  AboutInfo,
  ContactInfo,
  EducationInfo,
  ExperienceEntry,
  ExperienceProgramGroup,
  JourneyMilestone,
  LeadershipEntry,
  ProfileData,
  ProfileIdentity,
  ProjectEntry,
  ResumeMetadata,
  SkillCategoryCatalog,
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

const WORK_MODES = new Set(['Remote', 'On-site', 'Hybrid']);
const SKILL_CLASSIFICATIONS = new Set(['verified', 'foundational']);
const SKILL_KINDS = new Set(['technology', 'capability']);
const SKILL_EVIDENCE_LEVELS = new Set([
  'completed-project',
  'in-development-prototype',
  'internship',
  'coursework-foundational',
]);
const PERCENTAGE_RATING_RE = /(?:^|\s)\d{1,3}%/;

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

function assertRequiredFields(
  obj: Record<string, unknown>,
  prefix: string,
  keys: readonly string[],
  issues: string[]
): void {
  for (const key of keys) {
    assertNonEmptyString(obj[key], `${prefix}.${key}`, issues);
  }
}

function assertOptionalFields(
  obj: Record<string, unknown>,
  prefix: string,
  keys: readonly string[],
  issues: string[]
): void {
  for (const key of keys) {
    assertOptionalString(obj[key], `${prefix}.${key}`, issues);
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
  assertRequiredFields(
    raw,
    'profile',
    [
      'name',
      'title',
      'supportingStatement',
      'brand',
      'location',
      'availability',
      'tagline',
      'avatarPath',
    ],
    issues
  );
  assertOptionalFields(
    raw,
    'profile',
    ['avatarOptimizedPath', 'publicResumePath'],
    issues
  );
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
  assertRequiredFields(
    raw,
    'education',
    ['institution', 'shortName', 'degree'],
    issues
  );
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
    assertRequiredFields(pillar, p, ['id', 'title', 'eyebrow', 'summary'], issues);
  });
  return raw as unknown as AboutInfo;
}

function validateExperience(raw: unknown, issues: string[]): ExperienceEntry[] {
  if (!Array.isArray(raw)) {
    issues.push('experience must be an array');
    return [];
  }
  const seenIds = new Set<string>();
  raw.forEach((entry, idx) => {
    const p = `experience[${idx}]`;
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
    assertRequiredFields(entry, p, ['company', 'role', 'summary'], issues);
    assertOptionalFields(
      entry,
      p,
      [
        'organizationFull',
        'durationLabel',
        'trackGroupId',
        'logoPath',
        'logoOptimizedPath',
        'capstoneTitle',
        'completionCredentialId',
        'documentStatusNote',
      ],
      issues
    );
    if (entry.programType !== 'internship' && entry.programType !== 'training') {
      issues.push(`${p}.programType must be "internship" or "training"`);
    }
    if (entry.mode !== undefined && (typeof entry.mode !== 'string' || !WORK_MODES.has(entry.mode))) {
      issues.push(`${p}.mode must be Remote, On-site, or Hybrid`);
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
    if (entry.verifiedCourseCount !== undefined && (typeof entry.verifiedCourseCount !== 'number' || entry.verifiedCourseCount < 0)) {
      issues.push(`${p}.verifiedCourseCount must be a non-negative number`);
    }
    assertStringArray(entry.highlights, `${p}.highlights`, issues);
    if (entry.capabilities !== undefined) {
      assertStringArray(entry.capabilities, `${p}.capabilities`, issues);
    }
    assertStringArray(entry.technologies, `${p}.technologies`, issues);
  });
  return raw as unknown as ExperienceEntry[];
}

function validateExperiencePrograms(
  raw: unknown,
  validExperienceIds: Set<string>,
  issues: string[]
): ExperienceProgramGroup[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) {
    issues.push('experiencePrograms must be an array');
    return [];
  }
  const seenIds = new Set<string>();
  raw.forEach((group, idx) => {
    const gp = `experiencePrograms[${idx}]`;
    if (!isRecord(group)) {
      issues.push(`${gp} must be an object`);
      return;
    }
    if (assertNonEmptyString(group.id, `${gp}.id`, issues)) {
      if (seenIds.has(group.id)) issues.push(`${gp}.id ("${group.id}") is duplicated`);
      seenIds.add(group.id);
    }
    assertRequiredFields(group, gp, ['organization', 'title'], issues);
    if (assertNonEmptyString(group.periodStart, `${gp}.periodStart`, issues) && !isIsoDateOrMonth(group.periodStart)) {
      issues.push(`${gp}.periodStart must match YYYY-MM or YYYY-MM-DD`);
    }
    if (assertNonEmptyString(group.periodEnd, `${gp}.periodEnd`, issues) && !isIsoDateOrMonth(group.periodEnd)) {
      issues.push(`${gp}.periodEnd must match YYYY-MM or YYYY-MM-DD`);
    }
    if (assertStringArray(group.memberExperienceIds, `${gp}.memberExperienceIds`, issues)) {
      group.memberExperienceIds.forEach((expId) => {
        if (!validExperienceIds.has(expId)) {
          issues.push(`${gp}.memberExperienceIds references unknown experience id "${expId}"`);
        }
      });
    }
    if (!Array.isArray(group.sharedMetrics) || group.sharedMetrics.length === 0) {
      issues.push(`${gp}.sharedMetrics must be a non-empty array`);
    } else {
      group.sharedMetrics.forEach((m, mi) => {
        const mp = `${gp}.sharedMetrics[${mi}]`;
        if (!isRecord(m)) {
          issues.push(`${mp} must be an object`);
          return;
        }
        assertRequiredFields(m, mp, ['value', 'label', 'detail'], issues);
      });
    }
    if (!Array.isArray(group.trackAttributions)) {
      issues.push(`${gp}.trackAttributions must be an array`);
    } else {
      group.trackAttributions.forEach((attr, ai) => {
        const ap = `${gp}.trackAttributions[${ai}]`;
        if (!isRecord(attr)) {
          issues.push(`${ap} must be an object`);
          return;
        }
        if (assertNonEmptyString(attr.experienceId, `${ap}.experienceId`, issues) && !validExperienceIds.has(attr.experienceId)) {
          issues.push(`${ap}.experienceId references unknown experience id "${attr.experienceId}"`);
        }
        assertRequiredFields(attr, ap, ['label', 'value'], issues);
      });
    }
  });
  return raw as unknown as ExperienceProgramGroup[];
}

function validateCaseStudy(raw: unknown, path: string, issues: string[]): void {
  if (!isRecord(raw)) {
    issues.push(`${path} must be an object`);
    return;
  }
  assertRequiredFields(raw, path, ['overview', 'problemStatement', 'solution'], issues);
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
        assertRequiredFields(m, mp, ['value', 'label', 'context'], issues);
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
        assertRequiredFields(layer, lp, ['label', 'detail'], issues);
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
    assertOptionalFields(
      proj,
      p,
      [
        'fullTitle',
        'subtitle',
        'periodLabel',
        'demoStatusNote',
        'hardestDecision',
        'imagePath',
        'optimizedImagePath',
      ],
      issues
    );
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
    if (typeof proj.demoStatus !== 'string' || !DEMO_STATUSES.has(proj.demoStatus)) {
      issues.push(`${p}.demoStatus is invalid`);
    }
    assertNonEmptyString(proj.description, `${p}.description`, issues);
    assertStringArray(proj.highlights, `${p}.highlights`, issues);
    for (const k of [
      'prototypeCapabilities',
      'ownerReportedCapabilities',
      'inDevelopmentCapabilities',
      'plannedCapabilities',
    ]) {
      if (proj[k] !== undefined) assertStringArray(proj[k], `${p}.${k}`, issues);
    }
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
  });
  return raw as unknown as ProjectEntry[];
}

function validateSkills(raw: unknown, issues: string[]): SkillsTaxonomy {
  if (!isRecord(raw)) {
    issues.push('skills must be an object');
    return {};
  }
  const seenSkills = new Set<string>();
  for (const [category, list] of Object.entries(raw)) {
    if (assertStringArray(list, `skills.${category}`, issues)) {
      list.forEach((skill, idx) => {
        if (PERCENTAGE_RATING_RE.test(skill)) {
          issues.push(`skills.${category}[${idx}] ("${skill}") must not contain percentage proficiency ratings`);
        }
        const key = skill.trim().toLowerCase();
        if (seenSkills.has(key)) {
          issues.push(`skills.${category}[${idx}] ("${skill}") duplicates an existing skill`);
        }
        seenSkills.add(key);
      });
    }
  }
  return raw as unknown as SkillsTaxonomy;
}

function validateSkillCatalog(
  raw: unknown,
  validProjectSlugs: Set<string>,
  validExperienceIds: Set<string>,
  issues: string[]
): SkillCategoryCatalog[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) {
    issues.push('skillCatalog must be an array');
    return [];
  }
  const seenCatIds = new Set<string>();
  const seenItemIds = new Set<string>();
  const seenItemNames = new Set<string>();
  raw.forEach((cat, ci) => {
    const cp = `skillCatalog[${ci}]`;
    if (!isRecord(cat)) {
      issues.push(`${cp} must be an object`);
      return;
    }
    if (assertNonEmptyString(cat.id, `${cp}.id`, issues)) {
      if (seenCatIds.has(cat.id)) issues.push(`${cp}.id ("${cat.id}") is duplicated`);
      seenCatIds.add(cat.id);
    }
    assertRequiredFields(cat, cp, ['title', 'capabilitySummary'], issues);
    if (!Array.isArray(cat.items) || cat.items.length === 0) {
      issues.push(`${cp}.items must be a non-empty array`);
      return;
    }
    cat.items.forEach((item, ii) => {
      const ip = `${cp}.items[${ii}]`;
      if (!isRecord(item)) {
        issues.push(`${ip} must be an object`);
        return;
      }
      if (assertNonEmptyString(item.id, `${ip}.id`, issues)) {
        if (seenItemIds.has(item.id)) issues.push(`${ip}.id ("${item.id}") is duplicated`);
        seenItemIds.add(item.id);
      }
      if (assertNonEmptyString(item.name, `${ip}.name`, issues)) {
        if (PERCENTAGE_RATING_RE.test(item.name)) {
          issues.push(`${ip}.name ("${item.name}") must not include proficiency percentages`);
        }
        const normName = item.name.trim().toLowerCase();
        if (seenItemNames.has(normName)) issues.push(`${ip}.name ("${item.name}") is duplicated`);
        seenItemNames.add(normName);
      }
      if (typeof item.classification !== 'string' || !SKILL_CLASSIFICATIONS.has(item.classification)) {
        issues.push(`${ip}.classification must be "verified" or "foundational"`);
      }
      if (typeof item.kind !== 'string' || !SKILL_KINDS.has(item.kind)) {
        issues.push(`${ip}.kind must be "technology" or "capability"`);
      }
      if (assertStringArray(item.evidenceTypes, `${ip}.evidenceTypes`, issues)) {
        if (item.evidenceTypes.length === 0) issues.push(`${ip}.evidenceTypes must be non-empty`);
        item.evidenceTypes.forEach((ev) => {
          if (!SKILL_EVIDENCE_LEVELS.has(ev)) {
            issues.push(`${ip}.evidenceTypes contains invalid level "${ev}"`);
          }
        });
      }
      if (assertStringArray(item.projectSlugs, `${ip}.projectSlugs`, issues)) {
        item.projectSlugs.forEach((slug) => {
          if (!validProjectSlugs.has(slug)) {
            issues.push(`${ip}.projectSlugs references unknown project slug "${slug}"`);
          }
        });
      }
      if (item.labReference !== undefined && typeof item.labReference !== 'boolean') {
        issues.push(`${ip}.labReference must be a boolean when provided`);
      }
      if (assertStringArray(item.experienceIds, `${ip}.experienceIds`, issues)) {
        item.experienceIds.forEach((expId) => {
          if (!validExperienceIds.has(expId)) {
            issues.push(`${ip}.experienceIds references unknown experience id "${expId}"`);
          }
        });
      }
      if (assertStringArray(item.aliases, `${ip}.aliases`, issues) && item.aliases.length === 0) {
        issues.push(`${ip}.aliases must be non-empty`);
      }
      assertOptionalString(item.evidenceNote, `${ip}.evidenceNote`, issues);
    });
  });
  return raw as unknown as SkillCategoryCatalog[];
}

function validateLeadership(
  raw: unknown,
  issues: string[]
): LeadershipEntry[] {
  if (!Array.isArray(raw)) {
    issues.push('leadership must be an array');
    return [];
  }
  const seenIds = new Set<string>();
  raw.forEach((entry, idx) => {
    const p = `leadership[${idx}]`;
    if (!isRecord(entry)) {
      issues.push(`${p} must be an object`);
      return;
    }
    if (entry.id !== undefined && assertNonEmptyString(entry.id, `${p}.id`, issues)) {
      if (seenIds.has(entry.id)) issues.push(`${p}.id ("${entry.id}") is duplicated`);
      seenIds.add(entry.id);
    }
    assertRequiredFields(entry, p, ['role', 'organization'], issues);
    assertOptionalString(entry.organizationGroupId, `${p}.organizationGroupId`, issues);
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
    assertOptionalFields(entry, p, ['logoPath', 'logoOptimizedPath', 'tenureLabel', 'credentialNote', 'summary'], issues);
    for (const k of ['highlights', 'supportedEvents', 'relatedCredentialIds']) {
      if (entry[k] !== undefined) assertStringArray(entry[k], `${p}.${k}`, issues);
    }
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
    assertRequiredFields(entry, p, ['title', 'dateLabel', 'organization', 'summary'], issues);
    if (typeof entry.category !== 'string' || !JOURNEY_CATEGORIES.has(entry.category)) {
      issues.push(`${p}.category is invalid`);
    }
    if (typeof entry.status !== 'string' || !JOURNEY_STATUSES.has(entry.status)) {
      issues.push(`${p}.status is invalid`);
    }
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
  for (const k of ['github', 'linkedin', 'portfolio']) {
    if (assertNonEmptyString(raw[k], `contact.${k}`, issues)) {
      validateUrl(raw[k], `contact.${k}`, issues);
    }
  }
  return raw as unknown as ContactInfo;
}

function validateResumeMetadata(
  raw: unknown,
  profile: ProfileIdentity | null,
  issues: string[]
): ResumeMetadata | undefined {
  if (raw === undefined) return undefined;
  if (!isRecord(raw)) {
    issues.push('resume must be an object');
    return undefined;
  }
  if (
    raw.availabilityStatus !== undefined &&
    raw.availabilityStatus !== 'withheld' &&
    raw.availabilityStatus !== 'available'
  ) {
    issues.push('resume.availabilityStatus must be "withheld" or "available" when provided');
  }
  if (raw.availabilityStatus === 'withheld') {
    if (raw.publicPath !== undefined || profile?.publicResumePath !== undefined) {
      issues.push('resume.publicPath and profile.publicResumePath must be omitted while availabilityStatus is withheld');
    }
  } else if (assertNonEmptyString(raw.publicPath, 'resume.publicPath', issues)) {
    if (!/^assets\/docs\/[A-Za-z0-9_.-]+_Public\.pdf$/.test(raw.publicPath)) {
      issues.push('resume.publicPath must point to an approved redacted *_Public.pdf inside assets/docs/');
    }
    if (profile?.publicResumePath && raw.publicPath !== profile.publicResumePath) {
      issues.push('resume.publicPath must match profile.publicResumePath');
    }
  }
  assertRequiredFields(raw, 'resume', ['displayFilename', 'downloadFilename', 'documentDateLabel', 'statusLabel'], issues);
  if (typeof raw.pageCount !== 'number' || !Number.isInteger(raw.pageCount) || raw.pageCount <= 0) {
    issues.push('resume.pageCount must be a positive integer');
  }
  if (typeof raw.fileSizeBytes !== 'number' || !Number.isInteger(raw.fileSizeBytes) || raw.fileSizeBytes <= 0) {
    issues.push('resume.fileSizeBytes must be a positive integer');
  }
  if (raw.privacyStatus !== 'redacted-public-copy') {
    issues.push('resume.privacyStatus must be redacted-public-copy');
  }
  if (raw.currencyStatus !== 'provisional' && raw.currencyStatus !== 'current') {
    issues.push('resume.currencyStatus must be provisional or current');
  }
  assertStringArray(raw.knownLimitations, 'resume.knownLimitations', issues);
  return raw as unknown as ResumeMetadata;
}

export function validateProfile(raw: unknown): ProfileData {
  const issues: string[] = [];
  if (!isRecord(raw)) {
    throw new ProfileValidationError(['Root profile payload must be an object']);
  }

  const profile = validateProfileIdentity(raw.profile, issues);
  validateResumeMetadata(raw.resume, profile, issues);
  validateEducation(raw.education, issues);
  validateAbout(raw.about, issues);
  const experience = validateExperience(raw.experience, issues);
  const validExpIds = new Set(experience.map((e) => e.id).filter(Boolean));
  validateExperiencePrograms(raw.experiencePrograms, validExpIds, issues);
  const projects = validateProjects(raw.projects, issues);
  const validProjectSlugs = new Set(projects.map((p) => p.slug).filter(Boolean));
  validateSkills(raw.skills, issues);
  validateSkillCatalog(raw.skillCatalog, validProjectSlugs, validExpIds, issues);
  validateLeadership(raw.leadership, issues);
  validateJourney(raw.journey, issues);
  validateContact(raw.contact, issues);
  if (raw.achievements !== undefined) {
    assertStringArray(raw.achievements, 'achievements', issues);
  }

  if (issues.length > 0) {
    throw new ProfileValidationError(issues);
  }

  return raw as unknown as ProfileData;
}
