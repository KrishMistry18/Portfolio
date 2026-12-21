import type {
  CredentialCategory,
  CredentialEntry,
  CredentialSummaryStats,
  ProfileData,
} from '../types/profile';

export const CREDENTIAL_CATEGORY_OPTIONS: readonly {
  id: 'all' | CredentialCategory;
  label: string;
}[] = [
  { id: 'all', label: 'All Credentials' },
  { id: 'ai-cloud', label: 'AI Engineering & Cloud Credentials' },
  { id: 'competitions', label: 'Competitions & Exhibitions' },
  { id: 'leadership-service', label: 'Leadership & Community Service' },
  { id: 'engineering-bootcamps', label: 'Engineering Bootcamps & Workshops' },
  { id: 'professional-experience', label: 'Professional Experience & Training' },
];

export function getSortedCredentials(
  credentials: readonly CredentialEntry[]
): CredentialEntry[] {
  return [...credentials].sort((a, b) => {
    const aHonor = a.featuredHonor ? (a.honorRank ?? 99) : 999;
    const bHonor = b.featuredHonor ? (b.honorRank ?? 99) : 999;
    if (aHonor !== bHonor) return aHonor - bHonor;
    if (a.sortDate && b.sortDate && a.sortDate !== b.sortDate) {
      return b.sortDate.localeCompare(a.sortDate);
    }
    if (a.sortDate && !b.sortDate) return -1;
    if (!a.sortDate && b.sortDate) return 1;
    if (a.programLinkId && !b.programLinkId) return -1;
    if (!a.programLinkId && b.programLinkId) return 1;
    return a.id.localeCompare(b.id);
  });
}

export function getCredentialsByCategory(
  category: 'all' | CredentialCategory,
  credentials: readonly CredentialEntry[]
): CredentialEntry[] {
  const sorted = getSortedCredentials(credentials);
  if (category === 'all') return sorted;
  return sorted.filter((cred) => cred.category === category);
}

export function getProgressiveCredentialDirectoryState(
  category: 'all' | CredentialCategory,
  showAll: boolean,
  credentials: readonly CredentialEntry[],
  initialLimit = 6
): {
  filtered: CredentialEntry[];
  displayed: CredentialEntry[];
  hasMore: boolean;
  totalInCategory: number;
} {
  const filtered = getCredentialsByCategory(category, credentials);
  const displayed = showAll ? filtered : filtered.slice(0, initialLimit);
  return {
    filtered,
    displayed,
    hasMore: filtered.length > initialLimit,
    totalInCategory: filtered.length,
  };
}

export function getCredentialCategoryCounts(
  credentials: readonly CredentialEntry[]
): Record<'all' | CredentialCategory, number> {
  const counts: Record<'all' | CredentialCategory, number> = {
    all: credentials.length,
    'ai-cloud': 0,
    competitions: 0,
    'leadership-service': 0,
    'engineering-bootcamps': 0,
    'professional-experience': 0,
  };
  for (const cred of credentials) {
    counts[cred.category] += 1;
  }
  return counts;
}

export function getCredentialSummaryStats(
  data: ProfileData,
  credentials?: readonly CredentialEntry[]
): CredentialSummaryStats {
  const source = credentials ?? data.credentials;
  if (!source && data.credentialSummary) {
    return data.credentialSummary;
  }
  const list = source ?? [];
  const flyrankCourseCount =
    data.experience.find((e) => e.id === 'flyrank-ai-fluency')?.verifiedCourseCount ?? 0;
  return {
    uniqueCredentials: list.length,
    verifiedCompetitionAwards: list.filter(
      (c) => c.credentialType === 'competition-award' && c.evidenceStatus === 'document-inspected'
    ).length,
    courseCompletions: list.filter((c) => c.credentialType === 'course-completion').length,
    bootcampWorkshops: list.filter(
      (c) => c.credentialType === 'bootcamp-completion' || c.credentialType === 'workshop-completion'
    ).length,
    professionalCompletionCredentials: list.filter(
      (c) =>
        c.credentialType === 'internship-completion' ||
        c.credentialType === 'structured-training-completion'
    ).length,
    leadershipRecognitions: list.filter(
      (c) =>
        c.credentialType === 'leadership-recognition' ||
        c.credentialType === 'volunteer-recognition'
    ).length,
    groupedDocumentCount: list.reduce((sum, c) => sum + (c.groupedVariantCount ?? 1), 0),
    anthropicCourseCount: list.filter((c) => c.issuer === 'Anthropic Academy').length,
    flyrankCourseCount,
  };
}
