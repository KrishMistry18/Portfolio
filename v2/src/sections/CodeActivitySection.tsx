import './CodeActivitySection.css';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { SectionHeader } from '../components/ui/SectionHeader';
import {
  buildGitHubThirdPartyUrls,
  buildHeatmapWeeks,
  buildLeetCodeWidgetUrl,
  CLIENT_ACTIVITY_TIMEOUT_MS,
  formatActivityTimestamp,
  formatContributionDayDescription,
  GITHUB_HANDLE,
  LEETCODE_HANDLE,
  LEETCODE_PROFILE_URL,
  validateActivityApiPayload,
} from '../features/activity/activityHelpers';
import type { GitHubActivityResponse, GitHubContributionDay } from '../features/activity/server/activityHandler.mjs';
import type { ThemeMode } from '../hooks/useTheme';

interface CodeActivitySectionProps {
  theme: ThemeMode;
  githubProfileUrl: string;
}

type CardState = 'idle' | 'loading' | 'loaded' | 'stale' | 'unavailable' | 'timeout' | 'offline';

export function CodeActivitySection({
  theme,
  githubProfileUrl,
}: CodeActivitySectionProps) {
  const [ghState, setGhState] = useState<CardState>('loading');
  const [ghData, setGhData] = useState<GitHubActivityResponse | null>(null);
  const [ghError, setGhError] = useState<string | null>(null);
  const [showExternalGhFallback, setShowExternalGhFallback] = useState(false);
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(0);

  const [lcState, setLcState] = useState<CardState>('idle');
  const [lcLoadKey, setLcLoadKey] = useState<number>(0);
  const [lcError, setLcError] = useState<string | null>(null);

  const mountedRef = useRef(true);
  const fetchedOnceRef = useRef(false);
  const lcTimerRef = useRef<number | null>(null);
  const cellRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (lcTimerRef.current !== null) window.clearTimeout(lcTimerRef.current);
    };
  }, []);

  const loadGitHubActivity = useCallback(async (forceRefresh = false) => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setGhState('offline');
      setGhError('Browser reports offline mode. Reconnect to fetch live GitHub statistics.');
      return;
    }

    setGhState('loading');
    setGhError(null);

    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), CLIENT_ACTIVITY_TIMEOUT_MS);

    try {
      const url = forceRefresh ? '/api/v2-activity?refresh=1' : '/api/v2-activity';
      const resp = await fetch(url, { signal: ctrl.signal });
      const payload = (await resp.json().catch(() => null)) as unknown;

      if (!mountedRef.current) return;

      if (!resp.ok || !validateActivityApiPayload(payload)) {
        const errMsg =
          payload && typeof payload === 'object' && 'error' in payload && typeof (payload as { error?: unknown }).error === 'string'
            ? (payload as { error: string }).error
            : 'GitHub activity service is temporarily unavailable.';
        setGhState('unavailable');
        setGhError(errMsg);
        return;
      }

      setGhData(payload);
      setGhState(payload.cacheStatus === 'stale' ? 'stale' : 'loaded');
      if (payload.calendar.days.length > 0) {
        setSelectedDayIdx(payload.calendar.days.length - 1);
      }
    } catch (err) {
      if (!mountedRef.current) return;
      const isAbort = err instanceof Error && err.name === 'AbortError';
      setGhState(isAbort ? 'timeout' : 'unavailable');
      setGhError(
        isAbort
          ? 'GitHub activity request timed out after 8 seconds.'
          : 'Unable to reach GitHub activity endpoint.'
      );
    } finally {
      window.clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    if (fetchedOnceRef.current) return;
    fetchedOnceRef.current = true;
    void loadGitHubActivity(false);
  }, [loadGitHubActivity]);

  const calendarDays = ghData?.calendar.days ?? [];
  const weeks = useMemo(() => buildHeatmapWeeks(calendarDays), [calendarDays]);
  const selectedDay: GitHubContributionDay | null =
    calendarDays[selectedDayIdx] ?? calendarDays[calendarDays.length - 1] ?? null;

  const activateLeetCodeWidget = () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setLcState('offline');
      setLcError('Browser is offline.');
      return;
    }
    if (lcTimerRef.current !== null) window.clearTimeout(lcTimerRef.current);
    setLcState('loading');
    setLcError(null);
    setLcLoadKey((k) => k + 1);
    lcTimerRef.current = window.setTimeout(() => {
      if (mountedRef.current) {
        setLcState((cur) => (cur === 'loading' ? 'timeout' : cur));
        setLcError('LeetCode widget host timed out after 8 seconds.');
      }
    }, CLIENT_ACTIVITY_TIMEOUT_MS);
  };

  const ghFallbackUrls = buildGitHubThirdPartyUrls(theme);
  const lcWidgetUrl = buildLeetCodeWidgetUrl(theme);

  const moveSelectedDay = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(calendarDays.length - 1, nextIdx));
    setSelectedDayIdx(clamped);
    window.requestAnimationFrame(() => {
      const target = cellRefs.current[clamped];
      if (target) {
        target.focus();
        target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    });
  };

  const handleHeatmapKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (calendarDays.length === 0) return;
    let delta = 0;
    if (event.key === 'ArrowRight') delta = 7;
    else if (event.key === 'ArrowLeft') delta = -7;
    else if (event.key === 'ArrowDown') delta = 1;
    else if (event.key === 'ArrowUp') delta = -1;
    else if (event.key === 'Home') {
      event.preventDefault();
      moveSelectedDay(0);
      return;
    } else if (event.key === 'End') {
      event.preventDefault();
      moveSelectedDay(calendarDays.length - 1);
      return;
    }
    if (delta !== 0) {
      event.preventDefault();
      moveSelectedDay(selectedDayIdx + delta);
    }
  };

  return (
    <div className="v2-container">
      <SectionHeader
        headingId="activity-heading"
        eyebrow="/ DEVELOPER ACTIVITY"
        title="GitHub & LeetCode Activity"
        subtitle="GitHub activity alongside on-demand LeetCode problem-solving statistics."
      />

      <div className="v2-activity-grid">
        {/* Card 1: Native Structured GitHub Dashboard */}
        <Card className="v2-activity-card" elevated>
          <div className="v2-activity-card-head">
            <div>
              <h3 className="v2-card-title">GitHub activity ({GITHUB_HANDLE})</h3>
              <p className="v2-activity-source-meta">
                {ghState === 'loaded' || ghState === 'stale'
                  ? ghData
                    ? ghData.cacheStatus === 'cached'
                      ? 'Cached activity'
                      : ghData.cacheStatus === 'stale'
                        ? 'Showing previously retrieved activity'
                        : 'Public GitHub snapshot'
                    : 'GitHub public repositories & calendar'
                  : ghState === 'loading'
                    ? 'Fetching public GitHub activity…'
                    : 'Live stats currently unavailable'}
              </p>
            </div>
            <div className="v2-activity-head-actions">
              <Badge tone={ghState === 'loaded' ? 'success' : ghState === 'stale' ? 'secondary' : 'neutral'}>
                {ghState === 'loading'
                  ? 'Loading'
                  : ghState === 'loaded'
                    ? ghData?.cacheStatus === 'cached'
                      ? 'Cached activity'
                      : 'Live'
                    : ghState === 'stale'
                      ? 'Showing previously retrieved activity'
                      : ghState === 'timeout'
                        ? 'Timed Out'
                        : ghState === 'offline'
                          ? 'Offline'
                          : 'Activity temporarily unavailable'}
              </Badge>
              <button
                type="button"
                className="v2-btn v2-btn-secondary v2-activity-refresh-btn"
                data-testid="github-refresh-btn"
                disabled={ghState === 'loading'}
                onClick={() => void loadGitHubActivity(true)}
              >
                Refresh
              </button>
            </div>
          </div>

          {ghState === 'loading' ? (
            <div className="v2-activity-status-box" role="status" data-testid="github-loading">
              Loading structured GitHub repositories and contribution calendar…
            </div>
          ) : null}

          {ghData && (ghState === 'loaded' || ghState === 'stale') ? (
            <div className="v2-activity-content" data-testid="github-native-dashboard">
              {ghData.staleReason ? (
                <p className="v2-activity-stale-note" role="status">
                  {ghData.staleReason}
                </p>
              ) : null}

              <dl className="v2-activity-metrics" aria-label="Public GitHub repository and contribution metrics">
                <div className="v2-activity-metric">
                  <dt>Public Repos</dt>
                  <dd>{ghData.publicRepos}</dd>
                </div>
                <div className="v2-activity-metric">
                  <dt>Owner Stars</dt>
                  <dd>{ghData.totalStars}</dd>
                </div>
                <div className="v2-activity-metric">
                  <dt>Contributions (1Y)</dt>
                  <dd>{ghData.calendar.totalContributions ?? 'Unavailable'}</dd>
                </div>
                <div className="v2-activity-metric">
                  <dt>Longest Streak</dt>
                  <dd>{ghData.calendar.longestStreakDays}d</dd>
                </div>
              </dl>

              <div className="v2-heatmap-panel">
                <div className="v2-heatmap-head">
                  <span className="v2-heatmap-title">
                    Contribution Calendar ({ghData.calendar.dateRange.start ?? '—'} → {ghData.calendar.dateRange.end ?? '—'})
                  </span>
                  <span className="v2-heatmap-scroll-hint">Swipe calendar · Arrow keys inspect</span>
                  <div className="v2-heatmap-legend" aria-label="Activity intensity scale">
                    <span>Less</span>
                    {[0, 1, 2, 3, 4].map((lvl) => (
                      <span key={lvl} className={`v2-heatmap-dot is-lvl-${lvl}`} aria-hidden="true" />
                    ))}
                    <span>More</span>
                  </div>
                </div>

                {/* Single roving-tabindex group (avoids 366 tab stops while giving direct keyboard focus per day) */}
                <div
                  role="group"
                  aria-label="Interactive GitHub contribution heatmap. Arrow keys inspect daily counts."
                  className="v2-heatmap-grid"
                  data-testid="github-heatmap-grid"
                >
                  {(() => {
                    let runningIdx = -1;
                    return weeks.map((week) => (
                      <div key={week.weekIndex} className="v2-heatmap-col">
                        {week.cells.map((cell, dayIdx) => {
                          if (!cell) {
                            return <span key={`pad-${week.weekIndex}-${dayIdx}`} className="v2-heatmap-cell is-empty" aria-hidden="true" />;
                          }
                          runningIdx += 1;
                          const cellIdx = runningIdx;
                          const isSelected = selectedDay?.date === cell.date;
                          return (
                            <button
                              key={cell.date}
                              ref={(el) => {
                                cellRefs.current[cellIdx] = el;
                              }}
                              type="button"
                              tabIndex={isSelected ? 0 : -1}
                              data-level={cell.level}
                              aria-pressed={isSelected}
                              aria-label={formatContributionDayDescription(cell)}
                              title={formatContributionDayDescription(cell)}
                              className={`v2-heatmap-cell is-lvl-${cell.level} ${isSelected ? 'is-selected' : ''}`}
                              onKeyDown={handleHeatmapKeyDown}
                              onFocus={() => setSelectedDayIdx(cellIdx)}
                              onClick={() => setSelectedDayIdx(cellIdx)}
                            />
                          );
                        })}
                      </div>
                    ));
                  })()}
                </div>

                <div className="v2-heatmap-inspector" aria-live="polite" data-testid="github-heatmap-inspector">
                  <span>
                    {selectedDay
                      ? formatContributionDayDescription(selectedDay)
                      : 'Select a day cell or use arrow keys to inspect activity.'}
                  </span>
                  <span>{ghData.calendar.activeDays} active days recorded</span>
                </div>
              </div>

              {ghData.featuredRepos.length > 0 ? (
                <div className="v2-activity-repos">
                  <h4 className="v2-activity-subhead">Recent Public Repositories</h4>
                  <ul className="v2-activity-repo-list">
                    {ghData.featuredRepos.map((repo) => (
                      <li key={repo.name} className="v2-activity-repo-item">
                        <a href={repo.htmlUrl} target="_blank" rel="noopener noreferrer">
                          {repo.name}
                        </a>
                        <span>
                          {repo.language ?? 'Multi'} · ★ {repo.stars}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <p className="v2-activity-footnote">
                Last updated {formatActivityTimestamp(ghData.lastSuccessfulUpdate)} · Repository and
                star counts cover public repositories only; contribution calendar totals follow
                GitHub visibility settings (not raw commit counts alone).
              </p>
            </div>
          ) : null}

          {ghState === 'unavailable' || ghState === 'timeout' || ghState === 'offline' ? (
            <div className="v2-activity-error-box" data-testid="github-unavailable-box">
              <p>{ghError ?? 'Activity temporarily unavailable.'}</p>
              <div className="v2-activity-error-actions">
                <a
                  href={githubProfileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="v2-btn v2-btn-secondary"
                >
                  Open GitHub Profile ↗
                </a>
                <button
                  type="button"
                  className="v2-btn v2-btn-secondary"
                  data-testid="github-external-fallback-btn"
                  onClick={() => setShowExternalGhFallback((v) => !v)}
                >
                  {showExternalGhFallback ? 'Hide External Widgets' : 'Load External GitHub Widgets'}
                </button>
              </div>
            </div>
          ) : null}

          {showExternalGhFallback ? (
            <div className="v2-external-widget-box" data-testid="github-external-widgets">
              <p className="v2-activity-footnote">
                Opt-in third-party SVG widgets (cache controlled externally by host):
              </p>
              <img
                src={ghFallbackUrls.streakUrl}
                alt="External GitHub streak widget"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="v2-external-svg"
              />
              <img
                src={ghFallbackUrls.chartUrl}
                alt="External GitHub contribution SVG chart"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="v2-external-svg"
              />
            </div>
          ) : null}

          <div className="v2-activity-card-foot">
            <a href={githubProfileUrl} target="_blank" rel="noopener noreferrer" className="v2-social-link">
              github.com/{GITHUB_HANDLE} ↗
            </a>
          </div>
        </Card>

        {/* Card 2: Opt-in Third-Party LeetCode Stats Widget */}
        <Card className="v2-activity-card" elevated>
          <div className="v2-activity-card-head">
            <div>
              <h3 className="v2-card-title">LeetCode ({LEETCODE_HANDLE})</h3>
              <p className="v2-activity-source-meta">
                Data provided by an external service (leetcard.jacoblin.cool)
              </p>
            </div>
            <Badge
              tone={lcState === 'loaded' ? 'success' : lcState === 'loading' ? 'secondary' : 'neutral'}
            >
              {lcState === 'idle'
                ? 'On Demand'
                : lcState === 'loading'
                  ? 'Loading'
                  : lcState === 'loaded'
                    ? 'External widget'
                    : lcState === 'timeout'
                      ? 'Timed Out'
                      : lcState === 'offline'
                        ? 'Offline'
                        : 'Unavailable'}
            </Badge>
          </div>

          <p className="v2-muted" style={{ margin: '0.35rem 0 0.75rem', fontSize: '0.9rem' }}>
            Handle <code>{LEETCODE_HANDLE}</code> appears on Krish’s October 2026 résumé. Data loads
            only on request from an external service because direct automated profile verification is
            not available.
          </p>

          {lcState === 'idle' ? (
            <div className="v2-activity-optin-box" data-testid="leetcode-idle-box">
              <p className="v2-activity-footnote" style={{ marginTop: 0 }}>
                Data provided by an external service (<code>leetcard.jacoblin.cool</code>, loaded with{' '}
                <code>no-referrer</code>).
              </p>
              <button
                type="button"
                className="v2-btn v2-btn-primary"
                data-testid="leetcode-load-btn"
                onClick={activateLeetCodeWidget}
              >
                Load LeetCode statistics
              </button>
            </div>
          ) : null}

          {lcState === 'loading' || lcState === 'loaded' ? (
            <div className="v2-external-widget-box" data-testid="leetcode-widget-frame">
              {lcState === 'loading' ? (
                <div className="v2-activity-status-box" role="status">
                  Loading third-party LeetCode stats card…
                </div>
              ) : null}
              <img
                key={`${lcLoadKey}-${theme}`}
                src={lcWidgetUrl}
                alt={`LeetCode solved statistics and heatmap for ${LEETCODE_HANDLE}`}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="v2-external-svg"
                data-testid="leetcode-widget-img"
                onLoad={() => {
                  if (lcTimerRef.current !== null) window.clearTimeout(lcTimerRef.current);
                  if (mountedRef.current) setLcState('loaded');
                }}
                onError={() => {
                  if (lcTimerRef.current !== null) window.clearTimeout(lcTimerRef.current);
                  if (mountedRef.current) {
                    setLcState('unavailable');
                    setLcError('Third-party LeetCode card host could not render the widget.');
                  }
                }}
              />
              {lcState === 'loaded' ? (
                <p className="v2-activity-footnote">
                  Data provided by an external service (leetcard.jacoblin.cool); cache freshness and
                  totals are controlled externally.
                </p>
              ) : null}
            </div>
          ) : null}

          {lcState === 'unavailable' || lcState === 'timeout' || lcState === 'offline' ? (
            <div className="v2-activity-error-box" data-testid="leetcode-error-box">
              <p>{lcError ?? 'External LeetCode widget is currently unavailable.'}</p>
              <div className="v2-activity-error-actions">
                <button
                  type="button"
                  className="v2-btn v2-btn-secondary"
                  data-testid="leetcode-retry-btn"
                  onClick={activateLeetCodeWidget}
                >
                  Retry Widget
                </button>
              </div>
            </div>
          ) : null}

          <div className="v2-activity-card-foot">
            <a href={LEETCODE_PROFILE_URL} target="_blank" rel="noopener noreferrer" className="v2-social-link">
              leetcode.com/u/{LEETCODE_HANDLE} ↗
            </a>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default CodeActivitySection;
