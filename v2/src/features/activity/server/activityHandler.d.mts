export interface GitHubContributionDay {
  date: string;
  level: number;
  count: number | null;
}

export interface GitHubFeaturedRepo {
  name: string;
  description: string | null;
  language: string | null;
  stars: number;
  htmlUrl: string;
  pushedAt: string | null;
}

export interface GitHubActivityResponse {
  username: string;
  profileUrl: string;
  publicRepos: number;
  ownerNonForkRepos: number;
  followers: number;
  totalStars: number;
  profileUpdatedAt: string | null;
  featuredRepos: GitHubFeaturedRepo[];
  calendar: {
    totalContributions: number | null;
    activeDays: number;
    currentStreakDays: number;
    longestStreakDays: number;
    bestDay: { date: string; count: number } | null;
    dateRange: { start: string | null; end: string | null };
    isPartial?: boolean;
    days: GitHubContributionDay[];
  };
  source: string;
  retrievedAt: string;
  lastSuccessfulUpdate: string;
  cacheStatus: 'fresh' | 'cached' | 'stale' | 'unavailable';
  cacheScope: 'per-instance-memory';
  staleReason?: string;
  requestId: string;
}

export declare function createActivityCache(): {
  payload: Record<string, unknown> | null;
  fetchedAt: number;
  backoffUntil: number;
  lastErrorReason: string | null;
  inFlightPromise: Promise<Record<string, unknown>> | null;
};

export declare function parseGitHubContributionsHtml(html: string): {
  totalContributions: number | null;
  isPartial: boolean;
  days: GitHubContributionDay[];
};

export declare function processActivityRequest(input?: {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  env?: Record<string, string | undefined>;
  cache?: ReturnType<typeof createActivityCache>;
  fetcher?: typeof globalThis.fetch;
  now?: number;
  forceRefresh?: boolean;
}): Promise<{
  status: number;
  headers: Record<string, string>;
  body: Record<string, unknown> | null;
}>;
