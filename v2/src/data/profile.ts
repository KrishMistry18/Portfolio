import rawPublicProfile from './public-profile.generated.json' with { type: 'json' };
import { validateProfile } from '../schemas/profileSchema';
import type { ProfileData, ProjectCategory, ProjectEntry } from '../types/profile';
import * as selectors from './selectors';

export const profileData: ProfileData = validateProfile(rawPublicProfile);

export { PROJECT_CATEGORY_OPTIONS } from './selectors';

export function getFeaturedProjects(
  data: ProfileData = profileData
): ProjectEntry[] {
  return selectors.getFeaturedProjects(data);
}

export function getAdditionalProjects(
  data: ProfileData = profileData
): ProjectEntry[] {
  return selectors.getAdditionalProjects(data);
}

export function getProjectsByCategory(
  category: 'all' | ProjectCategory,
  data: ProfileData = profileData
): ProjectEntry[] {
  return selectors.getProjectsByCategory(category, data);
}

export function getProjectCategoryCounts(data: ProfileData = profileData) {
  return selectors.getProjectCategoryCounts(data);
}

export function getProjectByName(
  name: string,
  data: ProfileData = profileData
): ProjectEntry | undefined {
  return selectors.getProjectByName(name, data);
}

export function getProjectBySlug(
  slug: string,
  data: ProfileData = profileData
): ProjectEntry | undefined {
  return selectors.getProjectBySlug(slug, data);
}

export function getCompletedInternshipCount(
  data: ProfileData = profileData
): number {
  return selectors.getCompletedInternshipCount(data);
}

export function getCompletedTrainingCount(
  data: ProfileData = profileData
): number {
  return selectors.getCompletedTrainingCount(data);
}

export function getCompletedProjectCount(
  data: ProfileData = profileData
): number {
  return selectors.getCompletedProjectCount(data);
}

export function getInDevelopmentProjectCount(
  data: ProfileData = profileData
): number {
  return selectors.getInDevelopmentProjectCount(data);
}

export function getHeroStats(data: ProfileData = profileData) {
  return selectors.getHeroStats(data);
}

export function buildSeoMetadata(
  data: ProfileData = profileData,
  activeProject?: ProjectEntry
) {
  return selectors.buildSeoMetadata(data, activeProject);
}
