import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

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

const DEFAULT_PUBLIC_POLICY = {
  repoPolicies: {
    NIGHTWATCH: { status: 'suppressed' },
    HemiSphere: { status: 'suppressed' },
    Symphonix: { status: 'private' },
  },
  stripDemoUrlStatuses: ['degraded', 'unavailable', 'auth-gated', 'unconfirmed'],
};

const DEFAULT_STRIP_DEMO_STATUSES = new Set(DEFAULT_PUBLIC_POLICY.stripDemoUrlStatuses);

export function stripInternalKeys(value) {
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
      (c) =>
        c.credentialType === 'internship-completion' ||
        c.credentialType === 'structured-training-completion'
    ).length,
    leadershipRecognitions: credentials.filter(
      (c) =>
        c.credentialType === 'leadership-recognition' ||
        c.credentialType === 'volunteer-recognition'
    ).length,
    groupedDocumentCount: credentials.reduce((sum, c) => sum + (c.groupedVariantCount ?? 1), 0),
    anthropicCourseCount: credentials.filter((c) => c.issuer === 'Anthropic Academy').length,
    flyrankCourseCount:
      typeof flyrankExp?.verifiedCourseCount === 'number' ? flyrankExp.verifiedCourseCount : 0,
  };
}

export function buildSanitizedPublicProfile(rawProfile, publicPolicy = {}) {
  const cleaned = stripInternalKeys(structuredClone(rawProfile));
  const repoPolicies = {
    ...DEFAULT_PUBLIC_POLICY.repoPolicies,
    ...(publicPolicy?.repoPolicies ?? publicPolicy?.suppressedRepos ?? {}),
  };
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

/**
 * Builds the deterministic, strictly sanitized Assistant Knowledge dataset + Source Registry
 * from the exact public profile & credentials derived from data/profile.json.
 */
export function buildAssistantKnowledgeDataset(publicProfile, publicCredentials = []) {
  const experience = Array.isArray(publicProfile.experience) ? publicProfile.experience : [];
  const projects = Array.isArray(publicProfile.projects) ? publicProfile.projects : [];
  const leadership = Array.isArray(publicProfile.leadership) ? publicProfile.leadership : [];
  const skillCatalog = Array.isArray(publicProfile.skillCatalog) ? publicProfile.skillCatalog : [];
  const credentials = Array.isArray(publicCredentials) && publicCredentials.length > 0
    ? publicCredentials
    : Array.isArray(publicProfile.featuredCredentials)
      ? publicProfile.featuredCredentials
      : [];

  const counts = {
    completedInternships: experience.filter((e) => e.programType === 'internship').length,
    trainingPrograms: experience.filter((e) => e.programType === 'training').length,
    completedProjects: projects.filter((p) => p.status === 'completed').length,
    inDevelopmentProjects: projects.filter((p) => p.status === 'in-development').length,
    totalProjects: projects.length,
    skillCategories: skillCatalog.length,
    leadershipRoles: leadership.length,
    ...(publicProfile.credentialSummary ?? computeCredentialSummary(credentials, experience)),
  };

  /** @type {Record<string, any>} */
  const sourceRegistry = {};
  /** @type {Array<any>} */
  const chunks = [];

  const addSourceAndChunk = (source, chunk) => {
    sourceRegistry[source.id] = source;
    if (chunk) {
      chunks.push({
        id: source.id,
        category: chunk.category,
        title: source.title,
        aliases: chunk.aliases ?? [],
        keywords: chunk.keywords ?? [],
        text: chunk.text,
        facts: chunk.facts ?? {},
      });
    }
  };

  // 1. Core profile, education & contact
  addSourceAndChunk(
    {
      id: 'profile:overview',
      title: `${publicProfile.profile.name} (${publicProfile.profile.brand})`,
      entityType: 'profile',
      href: '#hero',
      supportingFacts: [
        `${publicProfile.profile.title} based in ${publicProfile.profile.location}`,
        `${counts.completedInternships} completed internships, ${counts.trainingPrograms} structured training program`,
        `${counts.completedProjects} completed projects and ${counts.inDevelopmentProjects} in-development project`,
      ],
    },
    {
      category: 'profile',
      aliases: ['krish', 'krish mistry', 'krish.dev', 'bio', 'background', 'overview', 'who is'],
      keywords: ['engineer', 'developer', 'ai', 'ml', 'full-stack', 'mumbai', 'availability'],
      text: `${publicProfile.profile.name} (${publicProfile.profile.brand}) is an ${publicProfile.profile.title} in ${publicProfile.profile.location}. ${publicProfile.profile.supportingStatement} ${publicProfile.profile.availability} Canonical totals: ${counts.completedInternships} completed internships, ${counts.trainingPrograms} structured training track, ${counts.completedProjects} completed projects, ${counts.inDevelopmentProjects} in-development project (Symphonix), ${counts.uniqueCredentials} unique credentials, and ${counts.leadershipRoles} leadership roles.`,
      facts: {
        name: publicProfile.profile.name,
        title: publicProfile.profile.title,
        location: publicProfile.profile.location,
        availability: publicProfile.profile.availability,
        counts,
      },
    }
  );

  addSourceAndChunk(
    {
      id: 'profile:education',
      title: `${publicProfile.education.degree} — ${publicProfile.education.institution}`,
      entityType: 'education',
      href: '#about',
      supportingFacts: [
        `${publicProfile.education.degree} in ${publicProfile.education.department}`,
        `CGPA ${publicProfile.education.cgpa}/${publicProfile.education.cgpaScale}, Class of ${publicProfile.education.graduationYear}`,
      ],
    },
    {
      category: 'education',
      aliases: ['education', 'college', 'degree', 'sfit', 'cgpa', 'gpa', 'graduation', 'university', 'study'],
      keywords: ['bachelor', 'information technology', 'st. francis institute of technology', '2027', '9.2'],
      text: `Education: ${publicProfile.education.degree} in ${publicProfile.education.department} at ${publicProfile.education.institution} (${publicProfile.education.location}), ${publicProfile.education.startYear}–${publicProfile.education.graduationYear}, CGPA ${publicProfile.education.cgpa}/${publicProfile.education.cgpaScale}.`,
      facts: {
        degree: publicProfile.education.degree,
        department: publicProfile.education.department,
        institution: publicProfile.education.institution,
        cgpa: `${publicProfile.education.cgpa}/${publicProfile.education.cgpaScale}`,
        graduationYear: publicProfile.education.graduationYear,
      },
    }
  );

  addSourceAndChunk(
    {
      id: 'profile:about',
      title: 'Engineering Focus & Pillars',
      entityType: 'about',
      href: '#about',
      supportingFacts: (publicProfile.about?.pillars ?? []).map((p) => `${p.title}: ${p.summary}`),
    },
    {
      category: 'about',
      aliases: ['about', 'pillars', 'focus', 'engineering philosophy'],
      keywords: ['intelligent systems', 'full-stack', 'leadership'],
      text: `${publicProfile.about?.headline ?? ''} ${(publicProfile.about?.paragraphs ?? []).join(' ')} Pillars: ${(publicProfile.about?.pillars ?? []).map((p) => `${p.title} — ${p.summary}`).join(' | ')}`,
    }
  );

  const resumeMeta = publicProfile.resume;
  const resumeWithheld = !resumeMeta || resumeMeta.availabilityStatus === 'withheld' || !(resumeMeta.publicPath ?? publicProfile.profile.publicResumePath);
  const resumeStatusLabel = resumeMeta?.statusLabel ?? 'PDF résumé withheld pending updated edition · Live HTML Profile Summary active';
  const resumePath = resumeWithheld ? null : (resumeMeta?.publicPath ?? publicProfile.profile.publicResumePath);

  addSourceAndChunk(
    {
      id: 'profile:contact',
      title: 'Contact & Profile Summary',
      entityType: 'contact',
      href: '#contact',
      supportingFacts: [
        `Email: ${publicProfile.contact.email}`,
        `GitHub: ${publicProfile.contact.github}`,
        `LinkedIn: ${publicProfile.contact.linkedin}`,
        resumePath
          ? `Redacted résumé PDF (${resumeStatusLabel}): ${resumePath}`
          : `PDF status: ${resumeStatusLabel} (October 2026 PDF temporarily withheld pending update; NIGHTWATCH is omitted from the older edition)`,
      ],
    },
    {
      category: 'contact',
      aliases: ['contact', 'email', 'resume', 'cv', 'github', 'linkedin', 'hire', 'reach'],
      keywords: ['mailto', 'pdf', 'portfolio', 'summary', 'withheld', 'provisional'],
      text: resumePath
        ? `Contact Krish at ${publicProfile.contact.email}, GitHub ${publicProfile.contact.github}, or LinkedIn ${publicProfile.contact.linkedin}. His redacted public résumé PDF (${resumeStatusLabel}) is available at ${resumePath}. Private residential and personal phone details are omitted from public data.`
        : `Contact Krish at ${publicProfile.contact.email}, GitHub ${publicProfile.contact.github}, or LinkedIn ${publicProfile.contact.linkedin}. His downloadable October 2026 résumé PDF is temporarily withheld while being updated (it predates NIGHTWATCH); visitors can review the live HTML Profile Summary on this site (#contact) or request an updated copy via email. Private residential and personal phone details are omitted from public data.`,
      facts: {
        email: publicProfile.contact.email,
        github: publicProfile.contact.github,
        linkedin: publicProfile.contact.linkedin,
        publicResumePath: resumePath,
        resumeWithheld,
        resumeStatusLabel,
      },
    }
  );

  // Map projectSlug -> verified skill names from canonical skillCatalog so project chunks reflect verified evidence (e.g., Dart on HemiSphere)
  const verifiedSkillsBySlug = new Map();
  for (const cat of skillCatalog) {
    for (const item of cat.items ?? []) {
      if (item.classification === 'foundational') continue;
      for (const slug of item.projectSlugs ?? []) {
        const list = verifiedSkillsBySlug.get(slug) ?? [];
        if (!list.includes(item.name)) list.push(item.name);
        verifiedSkillsBySlug.set(slug, list);
      }
    }
  }

  // 2. Projects (all 12 canonical projects)
  for (const proj of projects) {
    const srcId = `project:${proj.slug}`;
    const highlights = Array.isArray(proj.highlights) ? proj.highlights.slice(0, 4) : [];
    const statusText =
      proj.status === 'in-development'
        ? 'In development (early engineering prototype; not yet released publicly)'
        : 'Completed project';
    const mergedTech = Array.from(
      new Set([...(proj.technologies ?? []), ...(verifiedSkillsBySlug.get(proj.slug) ?? [])])
    );
    const capParts = [];
    if (Array.isArray(proj.prototypeCapabilities) && proj.prototypeCapabilities.length > 0) {
      capParts.push(`Prototype capabilities: ${proj.prototypeCapabilities.join('; ')}.`);
    }
    if (Array.isArray(proj.inDevelopmentCapabilities) && proj.inDevelopmentCapabilities.length > 0) {
      capParts.push(`In-development capabilities: ${proj.inDevelopmentCapabilities.join('; ')}.`);
    }
    if (Array.isArray(proj.plannedCapabilities) && proj.plannedCapabilities.length > 0) {
      capParts.push(`Planned capabilities: ${proj.plannedCapabilities.join('; ')}.`);
    }
    const cleanedDemoNote = proj.demoStatusNote ? String(proj.demoStatusNote).replace(/\.+$/, '') : '';
    const demoLabelMap = {
      degraded: 'Live demo is temporarily offline while database health is reviewed.',
      unavailable: 'Live demo is temporarily unavailable.',
      'auth-gated': 'Live demo requires an authorized passkey sign-in.',
      unconfirmed: 'Live demo availability is currently unconfirmed.',
      'not-deployed': 'No public live deployment is currently listed.',
    };
    const demoNote = proj.liveUrl
      ? `Live deployment: ${proj.liveUrl}.`
      : demoLabelMap[proj.demoStatus] ??
        (cleanedDemoNote || 'No public live deployment is currently listed.');
    const repoNote =
      proj.repoAccess === 'public' && proj.repoUrl
        ? `GitHub repository: ${proj.repoUrl}.`
        : proj.repoAccess === 'private'
          ? 'Source code is private while in active development.'
          : 'Source code link is currently withheld from public links.';

    const aliases = [proj.name.toLowerCase(), proj.slug.toLowerCase()];
    if (proj.slug === 'nightwatch') aliases.push('night watch', 'telecom', 'kpi dashboard');
    if (proj.slug === 'symphonix') aliases.push('governance', 'gpu inference', 'rbac', 'prompt injection');
    if (proj.slug === 'impactglobe') aliases.push('impact globe', 'geopolitical', 'globe');
    if (proj.slug === 'hemisphere') aliases.push('hemi sphere', 'community safety', 'mobilenet');
    if (proj.slug === 'crowdpulse') aliases.push('crowd pulse', 'yolov8', 'crowd density');
    if (proj.slug === 'chessanalyzer') aliases.push('chess analyzer', 'stockfish');

    addSourceAndChunk(
      {
        id: srcId,
        title: `${proj.name} — ${proj.fullTitle ?? proj.category}`,
        entityType: 'project',
        href: `#/work/${proj.slug}`,
        supportingFacts: [statusText, proj.description, ...highlights.slice(0, 2)],
      },
      {
        category: 'project',
        aliases,
        keywords: [
          proj.category,
          proj.status,
          ...mergedTech.map((t) => String(t).toLowerCase()),
        ],
        text: `${proj.name} (${proj.fullTitle ?? proj.subtitle ?? proj.category}) — ${statusText}, ${proj.periodLabel ?? proj.period ?? 'Documented'}. Stack: ${mergedTech.join(', ')}. ${proj.description} ${highlights.join(' ')} ${capParts.join(' ')} ${proj.hardestDecision ? `Key engineering decision: ${proj.hardestDecision}` : ''} ${demoNote} ${repoNote}`.trim(),
        facts: {
          name: proj.name,
          slug: proj.slug,
          status: proj.status,
          period: proj.periodLabel ?? proj.period,
          summary: proj.description,
          highlights,
          prototypeCapabilities: proj.prototypeCapabilities ?? [],
          inDevelopmentCapabilities: proj.inDevelopmentCapabilities ?? [],
          plannedCapabilities: proj.plannedCapabilities ?? [],
          hardestDecision: proj.hardestDecision ?? '',
          technologies: mergedTech,
          demoStatus: proj.demoStatus,
          liveUrl: proj.liveUrl ?? null,
          repoAccess: proj.repoAccess,
          repoUrl: proj.repoUrl ?? null,
          demoNote,
          repoNote,
        },
      }
    );
  }

  // 3. Experience & shared FlyRank outcomes
  for (const exp of experience) {
    const srcId = `experience:${exp.id}`;
    const kindLabel = exp.programType === 'training' ? 'Structured AI Training' : 'Internship';
    addSourceAndChunk(
      {
        id: srcId,
        title: `${exp.role} @ ${exp.company}`,
        entityType: 'experience',
        href: '#experience',
        supportingFacts: [
          `${kindLabel} · ${exp.start} to ${exp.end} (${exp.mode ?? 'Remote'})`,
          exp.summary,
        ],
      },
      {
        category: 'experience',
        aliases: [
          exp.company.toLowerCase(),
          exp.role.toLowerCase(),
          ...(exp.company.includes('OVA') ? ['ova', 'orelse', 'or else', 'bharatiya open volunteer'] : []),
          ...(exp.company.includes('FlyRank') ? ['flyrank', 'fly rank'] : []),
          ...(exp.company.includes('InAmigos') ? ['inamigos'] : []),
        ],
        keywords: [
          kindLabel.toLowerCase(),
          ...(exp.technologies ?? []).map((t) => t.toLowerCase()),
          ...(exp.capabilities ?? []).map((c) => c.toLowerCase()),
        ],
        text: `${exp.role} at ${exp.organizationFull ?? exp.company} (${kindLabel}, ${exp.mode ?? 'Remote'}, ${exp.start} to ${exp.end}, status: ${exp.status}). Summary: ${exp.summary} Highlights: ${(exp.highlights ?? []).join(' ')} Technologies/Capabilities: ${[...(exp.technologies ?? []), ...(exp.capabilities ?? [])].join(', ')}.${exp.capstoneTitle ? ` Capstone: ${exp.capstoneTitle}.` : ''}${typeof exp.verifiedCourseCount === 'number' ? ` Aggregate Anthropic courses documented at program level: ${exp.verifiedCourseCount} (individual titles within FlyRank vs standalone Anthropic coursework are not distinguished publicly).` : ''}`,
        facts: {
          company: exp.company,
          role: exp.role,
          programType: exp.programType,
          start: exp.start,
          end: exp.end,
          verifiedCourseCount: exp.verifiedCourseCount,
        },
      }
    );
  }

  for (const prog of publicProfile.experiencePrograms ?? []) {
    const srcId = `experience:${prog.id}`;
    const metricLines = (prog.sharedMetrics ?? []).map(
      (m) => `${m.value} ${m.label}${m.detail ? ` (${m.detail})` : ''}`
    );
    const trackLines = (prog.trackAttributions ?? []).map((t) => `${t.label}: ${t.value}`);
    const periodText = `${prog.periodStart ?? ''} to ${prog.periodEnd ?? ''}`.trim();
    addSourceAndChunk(
      {
        id: srcId,
        title: prog.title,
        entityType: 'experience',
        href: '#experience',
        supportingFacts: [...metricLines, ...trackLines],
      },
      {
        category: 'experience',
        aliases: ['flyrank combined', 'flyrank outcomes', '36 assignments', '183 hours', '183+', 'flyrank'],
        keywords: ['assignments', 'hours', 'capstone', 'anthropic', 'ceo recommendation'],
        text: `${prog.title} (${periodText}): Combined metrics: ${metricLines.join('; ')}. Track attributions: ${trackLines.join('; ')}.`,
      }
    );
  }

  // 4. Skills (8 engineering domains)
  for (const cat of skillCatalog) {
    const srcId = `skills:${cat.id}`;
    const verified = (cat.items ?? []).filter((i) => i.classification !== 'foundational');
    const foundational = (cat.items ?? []).filter((i) => i.classification === 'foundational');
    addSourceAndChunk(
      {
        id: srcId,
        title: cat.title,
        entityType: 'skills',
        href: '#skills',
        supportingFacts: [
          cat.capabilitySummary,
          `Verified project/experience skills: ${verified.map((i) => i.name).join(', ') || 'None'}`,
        ],
      },
      {
        category: 'skills',
        aliases: [cat.title.toLowerCase(), cat.id.toLowerCase()],
        keywords: (cat.items ?? []).flatMap((i) => [
          i.name.toLowerCase(),
          ...(i.aliases ?? []).map((a) => String(a).toLowerCase()),
        ]),
        text: `Skill Domain — ${cat.title}: ${cat.capabilitySummary} Project/Experience-Verified: ${verified.map((i) => `${i.name}${i.evidenceNote ? ` (${i.evidenceNote})` : ''}`).join('; ') || 'None'}. Foundational/Coursework: ${foundational.map((i) => i.name).join(', ') || 'None'}.`,
      }
    );
  }

  // 5. Leadership & Civic Roles
  for (const role of leadership) {
    const srcId = `leadership:${role.id ?? role.role}`;
    addSourceAndChunk(
      {
        id: srcId,
        title: `${role.role} — ${role.organization}`,
        entityType: 'leadership',
        href: '#leadership',
        supportingFacts: [
          `${role.start} to ${role.end ?? 'Present'} (${role.status})`,
          role.summary ?? '',
        ].filter(Boolean),
      },
      {
        category: 'leadership',
        aliases: [
          role.role.toLowerCase(),
          role.organization.toLowerCase(),
          ...(role.organization.includes('Cipher') ? ['cipher monks', 'team leader'] : []),
          ...(role.organization === 'Google' ? ['gsa', 'google student ambassador'] : []),
          ...(role.organization.includes('NSS') || role.role.includes('NSS')
            ? ['nss', 'national service scheme', 'samadhan', 'saphale', 'special camp']
            : []),
        ],
        keywords: ['leadership', 'civic', 'community', role.status],
        text: `${role.role} at ${role.organization} (${role.start} to ${role.end ?? 'Present'}, status: ${role.status}${role.tenureLabel ? `, ${role.tenureLabel}` : ''}). ${role.summary ?? ''} ${(role.highlights ?? []).join(' ')} ${role.credentialNote ?? ''}`.trim(),
        facts: {
          role: role.role,
          organization: role.organization,
          start: role.start,
          end: role.end ?? 'Present',
          status: role.status,
        },
      }
    );
  }

  // 6. Credentials & Trophy Room
  addSourceAndChunk(
    {
      id: 'credential:inventory-summary',
      title: `Credentials & Honors (${counts.uniqueCredentials} Unique Credentials)`,
      entityType: 'credential',
      href: '#trophy-room',
      supportingFacts: [
        `${counts.uniqueCredentials} unique credentials (${counts.groupedDocumentCount} total co-issuer documents)`,
        `${counts.verifiedCompetitionAwards} verified competition award (Colloquium '25 Second Prize, HistoryGate)`,
        `${counts.anthropicCourseCount} unique Anthropic Academy courses (${counts.flyrankCourseCount} recorded at aggregate level under FlyRank AI Fluency)`,
      ],
    },
    {
      category: 'credential',
      aliases: ['trophy room', 'certificates', 'credentials', 'awards', 'honors', 'anthropic'],
      keywords: ['competition', 'bootcamp', '14', '35', 'anthropic academy', 'colloquium', 'iccc'],
      text: `Trophy Room Summary: ${counts.uniqueCredentials} unique canonical credentials (${counts.groupedDocumentCount} total documents across co-issued groups): ${counts.verifiedCompetitionAwards} verified competition award (Colloquium '25 Second Prize for HistoryGate), ${counts.courseCompletions} AI & cloud courses (including ${counts.anthropicCourseCount} unique Anthropic Academy courses, ${counts.flyrankCourseCount} recorded at aggregate level under FlyRank AI Fluency without attributing specific individual course titles), ${counts.bootcampWorkshops} engineering bootcamps & workshops, ${counts.professionalCompletionCredentials} experience completion certificates, and ${counts.leadershipRecognitions} leadership/volunteer recognitions.`,
    }
  );

  for (const cred of credentials) {
    const srcId = `credential:${cred.id}`;
    const aliases = [cred.title.toLowerCase(), cred.issuer.toLowerCase(), cred.id.toLowerCase()];
    if (cred.id === 'colloquium-2025-second-prize') aliases.push('colloquium', 'historygate', 'second prize', '2nd prize');
    if (cred.id === 'iccc-autumn-2026') aliases.push('iccc', 'chess championship', 'india college chess');
    if (cred.id === 'isro-bah-2026') aliases.push('isro', 'bharatiya antariksh');
    if (cred.id === 'gsa-semester-1') aliases.push('gsa certificate', 'google student ambassador');

    addSourceAndChunk(
      {
        id: srcId,
        title: cred.title,
        entityType: 'credential',
        href: '#trophy-room',
        supportingFacts: [],
      },
      {
        category: 'credential',
        aliases,
        keywords: [
          cred.category,
          cred.credentialType,
          ...(cred.projectName ? [cred.projectName.toLowerCase()] : []),
          ...(cred.coIssuers ?? []).map((c) => c.toLowerCase()),
        ],
        text: `${cred.title} issued by ${cred.issuer} (${cred.dateLabel}). ${cred.summary}${cred.projectName ? ` Competition project: ${cred.projectName}.` : ''}${cred.coIssuers ? ` Co-issuers: ${cred.coIssuers.join(', ')}.` : ''}`,
      }
    );
  }

  // 7. Interactive Lab
  addSourceAndChunk(
    {
      id: 'lab:interactive',
      title: 'Interactive Engineering Lab (3D Chess & Rubik\'s Cube)',
      entityType: 'lab',
      href: '#lab',
      supportingFacts: [
        'Three.js procedural WebGL 3D Chess with Web Worker depth-2 alpha-beta minimax AI & Accessible Move Builder',
        'Three.js procedural 27-cubelet Rubik\'s Cube with U/E/D/L/M/R/F/S/B turns & 14-move shuffle',
      ],
    },
    {
      category: 'lab',
      aliases: ['lab', '3d chess', 'rubik', 'rubiks cube', 'interactive lab', 'minimax', 'three.js'],
      keywords: ['webgl', 'chess', 'cube', 'worker', 'lazy loaded'],
      text: 'Interactive Engineering Lab (#lab): User-activated Three.js WebGL 3D Chess (Web Worker depth-2 alpha-beta minimax, Accessible From/To Move Builder, promotion picker) and interactive 27-cubelet 3D Rubik\'s Cube (9 layer/slice turns, clockwise & inverse, 14-move shuffle, swipe & keyboard controls).',
    }
  );

  return {
    schemaVersion: 'v2-assistant-knowledge-1',
    counts,
    sourceRegistry,
    chunks,
  };
}

let cachedDefaultKnowledge = null;

/**
 * Loads the canonical public dataset once per Node runtime directly from data/profile.json
 * (or prebuilt public files), applying the public-data sanitizer identically everywhere.
 */
export function loadSanitizedAssistantKnowledge(repoRoot) {
  if (!repoRoot && cachedDefaultKnowledge) {
    return cachedDefaultKnowledge;
  }
  const moduleDir = path.dirname(
    new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
  );
  const candidates = repoRoot
    ? [repoRoot]
    : [
        process.cwd(),
        path.resolve(process.cwd(), '..'),
        path.resolve(moduleDir, '../../../../..'),
      ];

  let foundRoot = null;
  for (const dir of candidates) {
    if (existsSync(path.join(dir, 'data', 'profile.json'))) {
      foundRoot = dir;
      break;
    }
  }

  let dataset;
  if (foundRoot) {
    const rawProfile = JSON.parse(readFileSync(path.join(foundRoot, 'data', 'profile.json'), 'utf8'));
    const policyPath = path.join(foundRoot, 'data', 'internal-evidence.json');
    const publicPolicy = existsSync(policyPath)
      ? JSON.parse(readFileSync(policyPath, 'utf8'))
      : {};

    const sanitized = buildSanitizedPublicProfile(rawProfile, publicPolicy);
    const { publicProfile, publicCredentials } = splitPublicPayloads(sanitized);
    dataset = buildAssistantKnowledgeDataset(publicProfile, publicCredentials);
  } else {
    // Fallback for bundled serverless runtimes where data/profile.json isn't adjacent to CWD
    const prebuiltCandidates = [
      path.resolve(moduleDir, '../../../data/assistant-knowledge.generated.json'),
      path.resolve(process.cwd(), 'v2/src/data/assistant-knowledge.generated.json'),
    ];
    const prebuiltPath = prebuiltCandidates.find((p) => existsSync(p));
    if (!prebuiltPath) {
      throw new Error('Unable to locate canonical data/profile.json or prebuilt assistant knowledge bundle');
    }
    dataset = JSON.parse(readFileSync(prebuiltPath, 'utf8'));
  }

  if (!repoRoot) {
    cachedDefaultKnowledge = dataset;
  }
  return dataset;
}
