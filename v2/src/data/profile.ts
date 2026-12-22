import rawPublicProfile from './public-profile.shell.generated.json' with { type: 'json' };
import type {
  ProfileData,
  ProjectCategory,
  ProjectEntry,
  SkillCategoryCatalog,
  SkillCatalogItem,
} from '../types/profile';
import * as selectors from './selectors';

// Generated JSON is strictly validated fail-closed during npm run generate:data & build
export const profileData: ProfileData = rawPublicProfile as unknown as ProfileData;

export { PROJECT_CATEGORY_OPTIONS } from './selectors';
export { normalizeSkillToken, skillMatchesToken } from './selectors';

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

export function getSortedExperience(data: ProfileData = profileData) {
  return selectors.getSortedExperience(data);
}

export function getExperienceSummaryStats(data: ProfileData = profileData) {
  return selectors.getExperienceSummaryStats(data);
}

export function getExperiencePrograms(data: ProfileData = profileData) {
  return selectors.getExperiencePrograms(data);
}

export function getSkillCatalogCategories(data: ProfileData = profileData) {
  return selectors.getSkillCatalogCategories(data);
}

export function resolveSkillItemEvidence(
  item: SkillCatalogItem,
  data: ProfileData = profileData
) {
  return selectors.resolveSkillItemEvidence(item, data);
}

export function resolveCategoryEvidenceSummary(
  category: SkillCategoryCatalog,
  data: ProfileData = profileData
) {
  return selectors.resolveCategoryEvidenceSummary(category, data);
}

export function buildSeoMetadata(
  data: ProfileData = profileData,
  activeProject?: ProjectEntry
) {
  return selectors.buildSeoMetadata(data, activeProject);
}

export function getSortedLeadership(data: ProfileData = profileData) {
  return selectors.getSortedLeadership(data);
}
