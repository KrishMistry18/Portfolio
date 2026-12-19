import type { ProfileData } from '../../types/profile';

/**
 * Single-source-of-truth adapter for the AI Assistant.
 * Ensures the assistant consumes the exact schema-validated ProfileData
 * instead of maintaining a separate duplicate knowledge file.
 */
export function buildAssistantSystemContext(data: ProfileData): string {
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
    contact: data.contact,
    achievements: data.achievements,
  };

  return [
    `You are the portfolio assistant for ${data.profile.name} (${data.profile.brand}).`,
    'Answer strictly using the canonical verified JSON payload below.',
    'Do not invent salaries, home addresses, private phone numbers, or unverified metrics.',
    JSON.stringify(sanitizedProfile),
  ].join('\n\n');
}

export function generateCanonicalFallbackReply(
  query: string,
  data: ProfileData
): string {
  const q = query.toLowerCase();

  if (q.includes('salary') || q.includes('address') || q.includes('phone')) {
    return "I don't have that information in Krish's public profile.";
  }

  for (const project of data.projects) {
    if (q.includes(project.name.toLowerCase())) {
      return `**${project.name}** (${project.status}) — ${project.description} Stack: ${project.technologies.map((t) => `\`${t}\``).join(', ')}.`;
    }
  }

  if (q.includes('contact') || q.includes('email') || q.includes('github') || q.includes('linkedin')) {
    return `Reach Krish at [${data.contact.email}](mailto:${data.contact.email}) or via [GitHub](${data.contact.github}) and [LinkedIn](${data.contact.linkedin}).`;
  }

  if (q.includes('who is') || q.includes('about krish')) {
    return `**${data.profile.name}** is an *${data.profile.title}* based in ${data.profile.location} (${data.education.degree}, ${data.education.institution}, ${data.education.cgpa}/${data.education.cgpaScale} CGPA).`;
  }

  return "I don't have that information in Krish's public profile.";
}
