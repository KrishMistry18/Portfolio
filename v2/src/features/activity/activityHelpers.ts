import type { ThemeMode } from '../../hooks/useTheme';
import type { GitHubActivityResponse, GitHubContributionDay } from './server/activityHandler.mjs';

export const ALLOWED_ACTIVITY_HOSTS = new Set([
  'github.com',
  'api.github.com',
  'leetcode.com',
  'streak-stats.demolab.com',
  'ghchart.rshah.org',
  'leetcard.jacoblin.cool',
]);

export const GITHUB_HANDLE = 'KrishMistry18';
export const LEETCODE_HANDLE = 'KrishMistry18';
export const LEETCODE_PROFILE_URL = `https://leetcode.com/u/${LEETCODE_HANDLE}/`;
export const CLIENT_ACTIVITY_TIMEOUT_MS = 8_000;

export function buildGitHubThirdPartyUrls(theme: ThemeMode): {
  streakUrl: string;
  chartUrl: string;
} {
  const isLight = theme === 'light';
  const streakUrl = isLight
    ? `https://streak-stats.demolab.com/?user=${GITHUB_HANDLE}&theme=default&hide_border=true&background=FFFFFF`
    : `https://streak-stats.demolab.com/?user=${GITHUB_HANDLE}&theme=tokyonight&hide_border=true&background=111422`;
  const chartUrl = isLight
    ? `https://ghchart.rshah.org/1D4ED8/${GITHUB_HANDLE}`
    : `https://ghchart.rshah.org/4F8EF7/${GITHUB_HANDLE}`;
  return { streakUrl, chartUrl };
}

export function buildLeetCodeWidgetUrl(theme: ThemeMode): string {
  const palette =
    theme === 'light'
      ? 'FFFFFF,E8EDF5,0F172A,475569,1D4ED8,047857,D97706,DC2626'
      : '111422,1A1E30,F0F0F5,A4AAC0,FFA116,3ECF8E,F0AD4E,F87171';
  const baseTheme = theme === 'light' ? 'light' : 'dark';
  return `https://leetcard.jacoblin.cool/${LEETCODE_HANDLE}?theme=${baseTheme}&font=Syne&ext=heatmap&animation=false&colors=${palette}`;
}

export function isApprovedExternalActivityUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' && ALLOWED_ACTIVITY_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function validateActivityApiPayload(raw: unknown): raw is GitHubActivityResponse {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const r = raw as Record<string, unknown>;
  if (typeof r.username !== 'string' || typeof r.profileUrl !== 'string') return false;
  if (typeof r.publicRepos !== 'number' || typeof r.totalStars !== 'number') return false;
  const cal = r.calendar as Record<string, unknown> | undefined;
  if (!cal || !Array.isArray(cal.days)) return false;
  return true;
}

export interface HeatmapWeekColumn {
  weekIndex: number;
  cells: (GitHubContributionDay | null)[];
}

export function buildHeatmapWeeks(days: readonly GitHubContributionDay[]): HeatmapWeekColumn[] {
  if (!days || days.length === 0) return [];
  const firstDate = new Date(`${days[0].date}T00:00:00Z`);
  const leadPad = Number.isNaN(firstDate.getTime()) ? 0 : firstDate.getUTCDay();
  const padded: (GitHubContributionDay | null)[] = [
    ...Array.from({ length: leadPad }, () => null),
    ...days,
  ];
  const weeks: HeatmapWeekColumn[] = [];
  for (let i = 0; i < padded.length; i += 7) {
    const slice = padded.slice(i, i + 7);
    while (slice.length < 7) slice.push(null);
    weeks.push({ weekIndex: weeks.length, cells: slice });
  }
  return weeks;
}

export function formatContributionDayDescription(day: GitHubContributionDay): string {
  if (typeof day.count === 'number') {
    const noun = day.count === 1 ? 'contribution' : 'contributions';
    return `${day.date}: ${day.count} ${noun}`;
  }
  if (day.level > 0) {
    return `${day.date}: activity level ${day.level}/4 (exact day count unavailable)`;
  }
  return `${day.date}: no recorded contributions (level 0)`;
}

export function formatActivityTimestamp(iso: string | null | undefined): string {
  if (!iso) return 'Unavailable';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return 'Unavailable';
  return dt.toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  }) + ' UTC';
}
