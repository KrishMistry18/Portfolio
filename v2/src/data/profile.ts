import rawProfile from '../../../data/profile.json' with { type: 'json' };
import { validateProfile } from '../schemas/profileSchema';
import type { ProfileData, ProjectEntry } from '../types/profile';
import * as selectors from './selectors';

export const profileData: ProfileData = validateProfile(rawProfile);

export function getFeaturedProjects(
  data: ProfileData = profileData
): ProjectEntry[] {
  return selectors.getFeaturedProjects(data);
}

export function getProjectByName(
  name: string,
  data: ProfileData = profileData
): ProjectEntry | undefined {
  return selectors.getProjectByName(name, data);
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

export function buildSeoMetadata(data: ProfileData = profileData) {
  return selectors.buildSeoMetadata(data);
}
