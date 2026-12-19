import rawProfile from '../../../data/profile.json';
import { validateProfile } from '../schemas/profileSchema';
import type { ProfileData, ProjectEntry } from '../types/profile';

export const profileData: ProfileData = validateProfile(rawProfile);

export function getFeaturedProjects(data: ProfileData = profileData): ProjectEntry[] {
  return data.projects.filter((project) => project.featured);
}

export function getCompletedInternshipCount(data: ProfileData = profileData): number {
  return data.experience.filter(
    (item) => item.status === 'completed' && item.programType === 'internship'
  ).length;
}

export function getCompletedTrainingCount(data: ProfileData = profileData): number {
  return data.experience.filter(
    (item) => item.status === 'completed' && item.programType === 'training'
  ).length;
}

export function getCompletedProjectCount(data: ProfileData = profileData): number {
  return data.projects.filter((project) => project.status === 'completed').length;
}

export function getInDevelopmentProjectCount(data: ProfileData = profileData): number {
  return data.projects.filter((project) => project.status === 'in-development').length;
}

export function buildSeoMetadata(data: ProfileData = profileData) {
  const completedProjects = getCompletedProjectCount(data);
  const completedInternships = getCompletedInternshipCount(data);
  return {
    title: `${data.profile.name} — ${data.profile.title}`,
    description: `${data.profile.title} · ${data.profile.location}. ${completedProjects} completed projects, ${completedInternships} completed internships, ${data.education.cgpa}/${data.education.cgpaScale} CGPA (${data.education.graduationYear}).`,
  };
}
