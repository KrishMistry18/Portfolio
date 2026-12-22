import type { CredentialEntry, ProfileData } from '../../types/profile';

/**
 * Single-source-of-truth adapter for the AI Assistant.
 * Ensures the assistant consumes the exact schema-validated ProfileData
 * instead of maintaining a separate duplicate knowledge file.
 */
export function buildAssistantSystemContext(
  data: ProfileData,
  credentials?: readonly CredentialEntry[]
): string {
  const credentialSource = credentials ?? data.credentials ?? data.featuredCredentials ?? [];
  const sanitizedProfile = {
    profile: {
      name: data.profile.name,
      title: data.profile.title,
      supportingStatement: data.profile.supportingStatement,
      brand: data.profile.brand,
      location: data.profile.location,
      availability: data.profile.availability,
      tagline: data.profile.tagline,
    },
    education: data.education,
    about: data.about,
    experience: data.experience.map((exp) => ({
      id: exp.id,
      company: exp.company,
      organizationFull: exp.organizationFull,
      role: exp.role,
      programType: exp.programType,
      mode: exp.mode,
      durationLabel: exp.durationLabel,
      start: exp.start,
      end: exp.end,
      status: exp.status,
      verifiedCourseCount: exp.verifiedCourseCount,
      capstoneTitle: exp.capstoneTitle,
      summary: exp.summary,
      highlights: exp.highlights,
      capabilities: exp.capabilities,
      technologies: exp.technologies,
    })),
    experiencePrograms: data.experiencePrograms,
    leadership: data.leadership,
    journey: data.journey,
    projects: data.projects.map((proj) => ({
      name: proj.name,
      slug: proj.slug,
      fullTitle: proj.fullTitle,
      subtitle: proj.subtitle,
      category: proj.category,
      status: proj.status,
      period: proj.periodLabel ?? proj.period,
      demoStatus: proj.demoStatus,
      repoAccess: proj.repoAccess,
      description: proj.description,
      highlights: proj.highlights,
      prototypeCapabilities: proj.prototypeCapabilities,
      inDevelopmentCapabilities: proj.inDevelopmentCapabilities,
      plannedCapabilities: proj.plannedCapabilities,
      hardestDecision: proj.hardestDecision,
      caseStudyOverview: proj.caseStudy?.overview,
      technologies: proj.technologies,
      liveUrl: proj.liveUrl,
      repoUrl: proj.repoUrl,
    })),
    skills: data.skills,
    skillCatalog: data.skillCatalog?.map((cat) => ({
      id: cat.id,
      title: cat.title,
      capabilitySummary: cat.capabilitySummary,
      items: cat.items.map((item) => ({
        id: item.id,
        name: item.name,
        classification: item.classification,
        kind: item.kind,
        evidenceTypes: item.evidenceTypes,
        projectSlugs: item.projectSlugs,
        labReference: item.labReference,
        experienceIds: item.experienceIds,
        evidenceNote: item.evidenceNote,
      })),
    })),
    credentialSummary: data.credentialSummary,
    credentials: credentialSource.map((cred) => ({
      id: cred.id,
      title: cred.title,
      issuer: cred.issuer,
      coIssuers: cred.coIssuers,
      category: cred.category,
      credentialType: cred.credentialType,
      evidenceStatus: cred.evidenceStatus,
      dateLabel: cred.dateLabel,
      issuedDate: cred.issuedDate,
      projectName: cred.projectName,
      experienceId: cred.experienceId,
      programLinkId: cred.programLinkId,
      groupedVariantCount: cred.groupedVariantCount,
      summary: cred.summary,
    })),
    contact: data.contact,
    resume: data.resume,
    achievements: data.achievements,
  };

  return [
    `You are the portfolio assistant for ${data.profile.name} (${data.profile.brand}).`,
    'Answer strictly using the canonical verified JSON payload below.',
    'Distinguish verified competition awards from participation credentials, note that 6 Anthropic Academy courses are recorded at aggregate program level under FlyRank AI Fluency across 14 unique Anthropic courses without asserting which specific individual titles were tied to FlyRank unless documented, keep Google Student Ambassador role tenure (May–Dec 2026) separate from the Semester 1 certificate date (4 Nov 2026), and never invent salaries, home addresses, private phone numbers, or unverified metrics.',
    JSON.stringify(sanitizedProfile),
  ].join('\n\n');
}

export function generateCanonicalFallbackReply(
  query: string,
  data: ProfileData,
  credentials?: readonly CredentialEntry[]
): string {
  const q = query.toLowerCase();
  const creds = credentials ?? data.credentials ?? data.featuredCredentials ?? [];

  if (q.includes('salary') || q.includes('address') || q.includes('phone')) {
    return "I don't have that information in Krish's public profile.";
  }

  if (q.includes('iccc') || q.includes('chess championship')) {
    const iccc = creds.find((c) => c.id === 'iccc-autumn-2026');
    if (iccc) {
      return `**${iccc.title}** (${iccc.credentialType}): ${iccc.summary}`;
    }
  }

  if (q.includes('colloquium')) {
    const award = creds.find((c) => c.id === 'colloquium-2025-second-prize');
    if (award) {
      return `**${award.title}** (${award.dateLabel}) — ${award.summary}`;
    }
  }

  if (q.includes('google student ambassador') || q.includes('gsa')) {
    const gsa = data.leadership.find((l) => l.role === 'Google Student Ambassador');
    if (gsa) {
      return `**${gsa.role}** @ ${gsa.organization} (${gsa.start} to ${gsa.end}). ${gsa.credentialNote ?? ''}`.trim();
    }
  }

  if (q.includes('cipher monks')) {
    const cm = data.leadership.find((l) => l.organization === 'Cipher Monks');
    if (cm) {
      return `**${cm.role}** @ ${cm.organization} (${cm.start} – Present, ${cm.status}). ${cm.summary ?? ''}`.trim();
    }
  }

  if (q.includes('anthropic') || q.includes('claude')) {
    const count =
      data.credentialSummary?.anthropicCourseCount ??
      creds.filter((c) => c.issuer === 'Anthropic Academy').length;
    const flyrankCount =
      data.credentialSummary?.flyrankCourseCount ??
      data.experience.find((e) => e.id === 'flyrank-ai-fluency')?.verifiedCourseCount ??
      6;
    return `Krish completed ${count} unique Anthropic Academy courses, including ${flyrankCount} recorded at program level within the FlyRank AI Fluency track (without double counting individual course titles).`;
  }

  for (const project of data.projects) {
    if (q.includes(project.name.toLowerCase())) {
      return `**${project.name}** (${project.status}) — ${project.description} Stack: ${project.technologies.map((t) => `\`${t}\``).join(', ')}.`;
    }
  }

  if (q.includes('resume') || q.includes('résumé') || q.includes('cv')) {
    const label = data.resume?.statusLabel ?? 'Public résumé copy · October 2026 · Update pending';
    return `Krish's downloadable public PDF (${label}) is available via [${data.resume?.publicPath ?? data.profile.publicResumePath}](${data.resume?.publicPath ?? data.profile.publicResumePath}). Note that this provisional copy predates NIGHTWATCH (Dec 2026); see the current portfolio summary for up-to-date details.`;
  }

  if (q.includes('contact') || q.includes('email') || q.includes('github') || q.includes('linkedin')) {
    return `Reach Krish at [${data.contact.email}](mailto:${data.contact.email}) or via [GitHub](${data.contact.github}) and [LinkedIn](${data.contact.linkedin}).`;
  }

  if (q.includes('who is') || q.includes('about krish')) {
    return `**${data.profile.name}** is an *${data.profile.title}* based in ${data.profile.location} (${data.education.degree}, ${data.education.institution}, ${data.education.cgpa}/${data.education.cgpaScale} CGPA).`;
  }

  return "I don't have that information in Krish's public profile.";
}
