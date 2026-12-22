import type {
  ExperienceEntry,
  ExperienceProgramGroup,
  LeadershipEntry,
  ProfileData,
  ProjectCategory,
  ProjectEntry,
  SkillCategoryCatalog,
  SkillCatalogItem,
} from '../types/profile';

export const PROJECT_CATEGORY_OPTIONS: readonly {
  id: 'all' | ProjectCategory;
  label: string;
}[] = [
  { id: 'all', label: 'All' },
  { id: 'ai-ml', label: 'AI/ML' },
  { id: 'full-stack', label: 'Full-Stack' },
  { id: 'data-engineering', label: 'Data Engineering' },
  { id: 'mobile', label: 'Mobile' },
  { id: 'other-engineering', label: 'Other Engineering' },
];

export function getFeaturedProjects(data: ProfileData): ProjectEntry[] {
  return data.projects.filter((project) => project.featured);
}

export function getAdditionalProjects(data: ProfileData): ProjectEntry[] {
  return data.projects.filter((project) => !project.featured);
}

export function getProjectsByCategory(
  category: 'all' | ProjectCategory,
  data: ProfileData
): ProjectEntry[] {
  if (category === 'all') {
    return getAdditionalProjects(data);
  }
  return data.projects.filter((project) => project.category === category);
}

export function getProjectCategoryCounts(
  data: ProfileData
): Record<'all' | ProjectCategory, number> {
  const counts: Record<'all' | ProjectCategory, number> = {
    all: getAdditionalProjects(data).length,
    'ai-ml': 0,
    'full-stack': 0,
    mobile: 0,
    'data-engineering': 0,
    'other-engineering': 0,
  };
  for (const proj of data.projects) {
    counts[proj.category] += 1;
  }
  return counts;
}

export function getProjectByName(
  name: string,
  data: ProfileData
): ProjectEntry | undefined {
  return data.projects.find((project) => project.name === name);
}

export function getProjectBySlug(
  slug: string,
  data: ProfileData
): ProjectEntry | undefined {
  return data.projects.find((project) => project.slug === slug);
}

export function getCompletedInternshipCount(data: ProfileData): number {
  return data.experience.filter(
    (item) => item.status === 'completed' && item.programType === 'internship'
  ).length;
}

export function getCompletedTrainingCount(data: ProfileData): number {
  return data.experience.filter(
    (item) => item.status === 'completed' && item.programType === 'training'
  ).length;
}

export function getCompletedProjectCount(data: ProfileData): number {
  return data.projects.filter((project) => project.status === 'completed').length;
}

export function getInDevelopmentProjectCount(data: ProfileData): number {
  return data.projects.filter((project) => project.status === 'in-development').length;
}

export function getSortedExperience(data: ProfileData): ExperienceEntry[] {
  return [...data.experience].sort((a, b) => {
    if (b.end !== a.end) return b.end.localeCompare(a.end);
    if (b.start !== a.start) return b.start.localeCompare(a.start);
    return a.id.localeCompare(b.id);
  });
}

export function getExperienceSummaryStats(data: ProfileData) {
  const entries = getSortedExperience(data);
  return {
    completedInternships: entries.filter(
      (item) => item.status === 'completed' && item.programType === 'internship'
    ).length,
    completedTrainings: entries.filter(
      (item) => item.status === 'completed' && item.programType === 'training'
    ).length,
    remoteCount: entries.filter((item) => item.mode === 'Remote').length,
    totalEntries: entries.length,
  };
}

export function getExperiencePrograms(data: ProfileData): ExperienceProgramGroup[] {
  return data.experiencePrograms ?? [];
}

export function normalizeSkillToken(token: string): string {
  return token.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function skillMatchesToken(
  aliases: readonly string[],
  candidateToken: string
): boolean {
  const normalizedCandidate = normalizeSkillToken(candidateToken);
  return aliases.some((alias) => normalizeSkillToken(alias) === normalizedCandidate);
}

export function getSkillCatalogCategories(
  data: ProfileData
): SkillCategoryCatalog[] {
  return data.skillCatalog ?? [];
}

export interface ResolvedSkillEvidence {
  projects: ProjectEntry[];
  hasLab: boolean;
  experiences: ExperienceEntry[];
}

export function resolveSkillItemEvidence(
  item: SkillCatalogItem,
  data: ProfileData
): ResolvedSkillEvidence {
  const projects = item.projectSlugs
    .map((slug) => getProjectBySlug(slug, data))
    .filter((proj): proj is ProjectEntry => Boolean(proj));
  const experiences = item.experienceIds
    .map((id) => data.experience.find((exp) => exp.id === id))
    .filter((exp): exp is ExperienceEntry => Boolean(exp));
  return {
    projects,
    hasLab: Boolean(item.labReference),
    experiences,
  };
}

export function resolveCategoryEvidenceSummary(
  category: SkillCategoryCatalog,
  data: ProfileData
): ResolvedSkillEvidence {
  const projectMap = new Map<string, ProjectEntry>();
  const expMap = new Map<string, ExperienceEntry>();
  let hasLab = false;

  for (const item of category.items) {
    if (item.labReference) hasLab = true;
    for (const slug of item.projectSlugs) {
      const proj = getProjectBySlug(slug, data);
      if (proj) projectMap.set(proj.slug, proj);
    }
    for (const expId of item.experienceIds) {
      const exp = data.experience.find((e) => e.id === expId);
      if (exp) expMap.set(exp.id, exp);
    }
  }

  return {
    projects: Array.from(projectMap.values()),
    hasLab,
    experiences: Array.from(expMap.values()),
  };
}

export function getHeroStats(data: ProfileData) {
  return {
    cgpaLabel: `${data.education.cgpa}/${data.education.cgpaScale}`,
    graduationYear: data.education.graduationYear,
    completedInternships: getCompletedInternshipCount(data),
    completedTrainings: getCompletedTrainingCount(data),
    completedProjects: getCompletedProjectCount(data),
    inDevelopmentProjects: getInDevelopmentProjectCount(data),
  };
}

export const CANONICAL_ORIGIN = 'https://portfolio-eta-pied-17.vercel.app';

export function buildSeoMetadata(
  data: ProfileData,
  activeProject?: ProjectEntry
) {
  const defaultImage = `${CANONICAL_ORIGIN}/assets/profile/My_profile_picture-640w.webp`;
  if (activeProject) {
    const label = activeProject.fullTitle ?? activeProject.name;
    const imageRel = activeProject.optimizedImagePath ?? activeProject.imagePath;
    return {
      title: `${activeProject.name} Case Study — ${data.profile.name}`,
      description: `${label}: ${activeProject.description} (${activeProject.technologies.slice(0, 5).join(', ')}).`,
      canonicalUrl: `${CANONICAL_ORIGIN}/work/${activeProject.slug}`,
      ogType: 'article' as const,
      ogImage: imageRel ? `${CANONICAL_ORIGIN}/${imageRel.replace(/^\/+/, '')}` : defaultImage,
    };
  }
  const stats = getHeroStats(data);
  return {
    title: `${data.profile.name} — ${data.profile.title}`,
    description: `${data.profile.title} · ${data.profile.location}. ${stats.completedProjects} completed projects (+${stats.inDevelopmentProjects} in development), ${stats.completedInternships} completed internships (+${stats.completedTrainings} training), ${stats.cgpaLabel} CGPA (${stats.graduationYear}).`,
    canonicalUrl: `${CANONICAL_ORIGIN}/`,
    ogType: 'profile' as const,
    ogImage: defaultImage,
  };
}

export function getSortedLeadership(data: ProfileData): LeadershipEntry[] {
  return [...data.leadership].sort((a, b) => {
    if (a.status === 'active' && b.status !== 'active') return -1;
    if (a.status !== 'active' && b.status === 'active') return 1;
    return b.start.localeCompare(a.start);
  });
}
