import type { ProfileData, ProjectEntry } from '../types/profile';

export function getFeaturedProjects(data: ProfileData): ProjectEntry[] {
  return data.projects.filter((project) => project.featured);
}

export function getProjectByName(
  name: string,
  data: ProfileData
): ProjectEntry | undefined {
  return data.projects.find((project) => project.name === name);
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

export function buildSeoMetadata(data: ProfileData) {
  const stats = getHeroStats(data);
  return {
    title: `${data.profile.name} — ${data.profile.title}`,
    description: `${data.profile.title} · ${data.profile.location}. ${stats.completedProjects} completed projects (+${stats.inDevelopmentProjects} in development), ${stats.completedInternships} completed internships (+${stats.completedTrainings} training), ${stats.cgpaLabel} CGPA (${stats.graduationYear}).`,
  };
}
