import type { ProfileData, ProjectCategory, ProjectEntry } from '../types/profile';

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

export function buildSeoMetadata(
  data: ProfileData,
  activeProject?: ProjectEntry
) {
  if (activeProject) {
    const label = activeProject.fullTitle ?? activeProject.name;
    return {
      title: `${activeProject.name} Case Study — ${data.profile.name}`,
      description: `${label}: ${activeProject.description} (${activeProject.technologies.slice(0, 5).join(', ')}).`,
    };
  }
  const stats = getHeroStats(data);
  return {
    title: `${data.profile.name} — ${data.profile.title}`,
    description: `${data.profile.title} · ${data.profile.location}. ${stats.completedProjects} completed projects (+${stats.inDevelopmentProjects} in development), ${stats.completedInternships} completed internships (+${stats.completedTrainings} training), ${stats.cgpaLabel} CGPA (${stats.graduationYear}).`,
  };
}
