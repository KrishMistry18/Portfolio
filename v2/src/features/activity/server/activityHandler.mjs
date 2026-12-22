import { evaluateCorsOrigin, generateOpaqueRequestId } from '../../assistant/server/security.mjs';

export const GITHUB_USERNAME = 'KrishMistry18';
export const GITHUB_PROFILE_URL = `https://github.com/${GITHUB_USERNAME}`;
export const FRESH_CACHE_TTL_MS = 30 * 60 * 1000;
export const STALE_CACHE_MAX_MS = 24 * 60 * 60 * 1000;
export const REFRESH_COOLDOWN_MS = 30 * 1000;
export const UPSTREAM_TIMEOUT_MS = 8_000;
export const MAX_RESPONSE_BYTES = 512 * 1024;
export const MAX_REPO_PAGES = 5;

const ALLOWED_GITHUB_HOSTS = new Set(['api.github.com', 'github.com']);
const SUPPRESSED_REPO_NAMES = new Set(['digiplus', 'hemisphere', 'symphonix']);

const CONTRIBUTION_LEVEL_MAP = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

function sanitizeHeaderValue(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function getHeader(headers, name) {
  if (!headers) return '';
  if (typeof headers.get === 'function') {
    return sanitizeHeaderValue(headers.get(name));
  }
  const target = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === target) return sanitizeHeaderValue(String(v ?? ''));
  }
  return '';
}

export async function fetchBoundedGitHub(url, options = {}) {
  const fetcher = options.fetcher ?? globalThis.fetch;
  if (typeof fetcher !== 'function') {
    throw new Error('Fetch API unavailable');
  }

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error('Invalid external URL');
  }
  if (parsed.protocol !== 'https:' || !ALLOWED_GITHUB_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new Error(`Disallowed host: ${parsed.hostname}`);
  }

  const remaining = typeof options.deadlineAt === 'number'
    ? Math.max(20, options.deadlineAt - Date.now())
    : (options.timeoutMs ?? UPSTREAM_TIMEOUT_MS);
  const effectiveTimeout = Math.min(options.timeoutMs ?? UPSTREAM_TIMEOUT_MS, remaining);

  const ctrl = new AbortController();
  const timeoutHandle = setTimeout(() => ctrl.abort(), effectiveTimeout);

  try {
    const res = await fetcher(parsed.toString(), {
      method: options.method ?? 'GET',
      redirect: 'error',
      signal: ctrl.signal,
      headers: {
        'User-Agent': 'krish-portfolio-v2-activity',
        ...(options.headers ?? {}),
      },
      body: options.body,
    });

    const contentLength = Number(getHeader(res.headers, 'content-length') || 0);
    if (Number.isFinite(contentLength) && contentLength > MAX_RESPONSE_BYTES) {
      throw new Error('Upstream response exceeded size limit');
    }

    let text = '';
    if (res.body && typeof res.body.getReader === 'function') {
      const reader = res.body.getReader();
      const chunks = [];
      let totalBytes = 0;
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            totalBytes += value.byteLength;
            if (totalBytes > MAX_RESPONSE_BYTES) {
              await reader.cancel().catch(() => {});
              throw new Error('Upstream response exceeded byte limit');
            }
            chunks.push(Buffer.from(value));
          }
        }
      } finally {
        reader.releaseLock();
      }
      text = Buffer.concat(chunks, totalBytes).toString('utf8');
    } else {
      text = await res.text();
      if (Buffer.byteLength(text, 'utf8') > MAX_RESPONSE_BYTES) {
        throw new Error('Upstream response exceeded byte limit');
      }
    }

    const retryAfterRaw = getHeader(res.headers, 'retry-after');
    const rateResetRaw = getHeader(res.headers, 'x-ratelimit-reset');
    let retryAfterSeconds = 60;
    if (retryAfterRaw && /^\d+$/.test(retryAfterRaw)) {
      retryAfterSeconds = Math.min(3600, Math.max(5, Number(retryAfterRaw)));
    } else if (rateResetRaw && /^\d+$/.test(rateResetRaw)) {
      const delta = Math.ceil(Number(rateResetRaw) - Date.now() / 1000);
      if (delta > 0) retryAfterSeconds = Math.min(3600, Math.max(5, delta));
    }

    return {
      ok: Boolean(res.ok),
      status: Number(res.status || 0),
      text,
      linkHeader: getHeader(res.headers, 'link'),
      retryAfterSeconds,
    };
  } finally {
    clearTimeout(timeoutHandle);
  }
}

function isValidUtcIsoDate(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function parseGitHubContributionsHtml(html) {
  if (typeof html !== 'string' || !html) {
    throw new Error('Empty GitHub contributions HTML');
  }

  const h2Match = html.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
  const headingText = h2Match
    ? h2Match[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    : '';
  const totalMatch = headingText.match(/(-?[\d,]+)\s+contributions?/i);
  const headingTotal = totalMatch ? Number(totalMatch[1].replace(/,/g, '')) : null;
  if (headingTotal !== null && (!Number.isInteger(headingTotal) || headingTotal < 0)) {
    throw new Error('Invalid contribution heading total');
  }

  const tooltipById = new Map();
  const tipRe = /<tool-tip[^>]*for="([^"]+)"[^>]*>([^<]+)<\/tool-tip>/gi;
  let tipMatch;
  while ((tipMatch = tipRe.exec(html)) !== null) {
    const id = tipMatch[1];
    const body = tipMatch[2].trim();
    if (/^No contributions?\b/i.test(body)) {
      tooltipById.set(id, 0);
    } else {
      const countMatch = body.match(/^(-?[\d,]+)\s+contributions?\b/i);
      if (!countMatch) {
        throw new Error(`Malformed contribution tooltip count: ${body.slice(0, 40)}`);
      }
      const parsedCount = Number(countMatch[1].replace(/,/g, ''));
      if (!Number.isInteger(parsedCount) || parsedCount < 0) {
        throw new Error(`Invalid negative/non-integer contribution count: ${parsedCount}`);
      }
      tooltipById.set(id, parsedCount);
    }
  }

  const days = [];
  const seenDates = new Set();
  const tdRe = /<td\b([^>]*)>/gi;
  let tdMatch;
  while ((tdMatch = tdRe.exec(html)) !== null) {
    const attrs = tdMatch[1];
    const dateM = attrs.match(/data-date="([^"]+)"/);
    const levelM = attrs.match(/data-level="([^"]+)"/);
    if (!dateM && !levelM) continue;
    if (!dateM || !levelM) {
      throw new Error('Incomplete contribution day cell attributes');
    }
    const date = dateM[1];
    if (!isValidUtcIsoDate(date)) {
      throw new Error(`Invalid calendar date: ${date}`);
    }
    if (seenDates.has(date)) {
      throw new Error(`Duplicate calendar date: ${date}`);
    }
    seenDates.add(date);

    if (!/^[0-4]$/.test(levelM[1])) {
      throw new Error(`Invalid intensity level: ${levelM[1]}`);
    }
    const level = Number(levelM[1]);
    const idM = attrs.match(/\bid="([^"]+)"/);
    const count = idM && tooltipById.has(idM[1]) ? tooltipById.get(idM[1]) : null;
    days.push({ date, level, count });
  }

  if (days.length === 0) {
    throw new Error('No calendar days found in contributions HTML');
  }

  days.sort((a, b) => a.date.localeCompare(b.date));
  const allCountsPresent = days.every((d) => typeof d.count === 'number');
  const summedCounts = allCountsPresent
    ? days.reduce((sum, d) => sum + d.count, 0)
    : null;

  if (headingTotal !== null && summedCounts !== null && headingTotal !== summedCounts) {
    throw new Error(
      `Contribution total mismatch (heading=${headingTotal}, summedDays=${summedCounts})`
    );
  }

  const isPartial = !allCountsPresent || days.length < 360;

  return {
    totalContributions: headingTotal ?? summedCounts,
    isPartial,
    days,
  };
}

function summarizeCalendarStats(days, totalContributions) {
  let activeDays = 0;
  let bestDay = null;
  let longestStreak = 0;
  let run = 0;

  for (const d of days) {
    const active = typeof d.count === 'number' ? d.count > 0 : d.level > 0;
    if (active) {
      activeDays += 1;
      run += 1;
      if (run > longestStreak) longestStreak = run;
    } else {
      run = 0;
    }
    if (typeof d.count === 'number' && (!bestDay || d.count > bestDay.count)) {
      bestDay = { date: d.date, count: d.count };
    }
  }

  let currentStreak = 0;
  for (let i = days.length - 1; i >= 0; i -= 1) {
    const d = days[i];
    const active = typeof d.count === 'number' ? d.count > 0 : d.level > 0;
    if (active) {
      currentStreak += 1;
    } else if (i < days.length - 1) {
      break;
    }
  }

  return {
    totalContributions: typeof totalContributions === 'number' ? totalContributions : null,
    activeDays,
    currentStreakDays: currentStreak,
    longestStreakDays: longestStreak,
    bestDay,
    dateRange: {
      start: days[0]?.date ?? null,
      end: days[days.length - 1]?.date ?? null,
    },
  };
}

async function fetchPaginatedOwnerRepos(fetcher, baseHeaders, deadlineAt) {
  const collected = [];
  let nextUrl = `https://api.github.com/users/${GITHUB_USERNAME}/repos?per_page=100&type=owner&sort=updated`;

  for (let page = 0; page < MAX_REPO_PAGES && nextUrl; page += 1) {
    const resp = await fetchBoundedGitHub(nextUrl, { fetcher, headers: baseHeaders, deadlineAt });
    if (!resp.ok) {
      const err = new Error(`GitHub repos returned HTTP ${resp.status}`);
      err.status = resp.status;
      err.retryAfterSeconds = resp.retryAfterSeconds;
      throw err;
    }
    const items = JSON.parse(resp.text);
    if (!Array.isArray(items)) {
      throw new Error('Invalid GitHub repos JSON payload');
    }
    for (const r of items) {
      if (r && typeof r === 'object' && typeof r.name === 'string') {
        collected.push(r);
      }
    }
    const nextMatch = resp.linkHeader.match(/<([^>]+)>;\s*rel="next"/);
    nextUrl = nextMatch ? nextMatch[1] : null;
  }
  return collected;
}

function buildPublicReposSummary(repos) {
  const nonForks = repos.filter((r) => !r.fork);
  const totalOwnerStars = nonForks.reduce(
    (sum, r) => sum + (Number.isFinite(Number(r.stargazers_count)) ? Number(r.stargazers_count) : 0),
    0
  );

  const featuredRepos = nonForks
    .filter((r) => !SUPPRESSED_REPO_NAMES.has(r.name.toLowerCase()))
    .sort((a, b) => {
      const starDiff = (b.stargazers_count ?? 0) - (a.stargazers_count ?? 0);
      if (starDiff !== 0) return starDiff;
      return String(b.pushed_at ?? '').localeCompare(String(a.pushed_at ?? ''));
    })
    .slice(0, 4)
    .map((r) => ({
      name: String(r.name),
      description: typeof r.description === 'string' ? r.description.slice(0, 140) : null,
      language: typeof r.language === 'string' ? r.language : null,
      stars: Number(r.stargazers_count ?? 0),
      htmlUrl: `https://github.com/${GITHUB_USERNAME}/${encodeURIComponent(r.name)}`,
      pushedAt: typeof r.pushed_at === 'string' ? r.pushed_at : null,
    }));

  return {
    ownerPublicRepoCount: nonForks.length,
    totalOwnerStars,
    featuredRepos,
  };
}

async function fetchLiveGitHubPayload(env, fetcher) {
  const deadlineAt = Date.now() + UPSTREAM_TIMEOUT_MS;
  const token = typeof env.GITHUB_TOKEN === 'string' ? env.GITHUB_TOKEN.trim() : '';
  const apiHeaders = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const [userRes, repos] = await Promise.all([
    fetchBoundedGitHub(`https://api.github.com/users/${GITHUB_USERNAME}`, {
      fetcher,
      headers: apiHeaders,
      deadlineAt,
    }),
    fetchPaginatedOwnerRepos(fetcher, apiHeaders, deadlineAt),
  ]);

  if (!userRes.ok) {
    const err = new Error(`GitHub user API returned HTTP ${userRes.status}`);
    err.status = userRes.status;
    err.retryAfterSeconds = userRes.retryAfterSeconds;
    throw err;
  }

  const userJson = JSON.parse(userRes.text);
  if (!userJson || typeof userJson !== 'object' || typeof userJson.login !== 'string') {
    throw new Error('Invalid GitHub user payload');
  }

  let calendarData = null;
  let source = 'github-rest+contributions';

  if (token) {
    const gqlRes = await fetchBoundedGitHub('https://api.github.com/graphql', {
      fetcher,
      method: 'POST',
      deadlineAt,
      headers: {
        ...apiHeaders,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount contributionLevel}}}}}}`,
        variables: { login: GITHUB_USERNAME },
      }),
    });
    if (gqlRes.ok) {
      const gqlJson = JSON.parse(gqlRes.text);
      const cal = gqlJson?.data?.user?.contributionsCollection?.contributionCalendar;
      if (cal && Array.isArray(cal.weeks)) {
        const days = cal.weeks.flatMap((w) =>
          (w.contributionDays ?? []).map((d) => ({
            date: String(d.date),
            count: Number(d.contributionCount ?? 0),
            level: CONTRIBUTION_LEVEL_MAP[d.contributionLevel] ?? 0,
          }))
        );
        if (days.length > 0) {
          calendarData = {
            totalContributions: Number(cal.totalContributions ?? 0),
            isPartial: days.length < 360,
            days,
          };
          source = 'github-graphql+rest';
        }
      }
    }
  }

  if (!calendarData) {
    const htmlRes = await fetchBoundedGitHub(`https://github.com/users/${GITHUB_USERNAME}/contributions`, {
      fetcher,
      deadlineAt,
      headers: { Accept: 'text/html' },
    });
    if (!htmlRes.ok) {
      const err = new Error(`GitHub contributions returned HTTP ${htmlRes.status}`);
      err.status = htmlRes.status;
      err.retryAfterSeconds = htmlRes.retryAfterSeconds;
      throw err;
    }
    calendarData = parseGitHubContributionsHtml(htmlRes.text);
  }

  const repoSummary = buildPublicReposSummary(repos);
  const calendarStats = summarizeCalendarStats(calendarData.days, calendarData.totalContributions);
  const nowIso = new Date().toISOString();

  return {
    username: userJson.login,
    profileUrl: GITHUB_PROFILE_URL,
    publicRepos: Number(userJson.public_repos ?? repoSummary.ownerPublicRepoCount),
    ownerNonForkRepos: repoSummary.ownerPublicRepoCount,
    followers: Number(userJson.followers ?? 0),
    totalStars: repoSummary.totalOwnerStars,
    profileUpdatedAt: typeof userJson.updated_at === 'string' ? userJson.updated_at : null,
    featuredRepos: repoSummary.featuredRepos,
    calendar: {
      ...calendarStats,
      isPartial: Boolean(calendarData.isPartial),
      days: calendarData.days,
    },
    source,
    retrievedAt: nowIso,
    lastSuccessfulUpdate: nowIso,
    cacheScope: 'per-instance-memory',
  };
}

export function createActivityCache() {
  return {
    payload: null,
    fetchedAt: 0,
    backoffUntil: 0,
    lastErrorReason: null,
    inFlightPromise: null,
  };
}

const defaultCache = createActivityCache();

function jsonRes(status, allowOrigin, body, extraHeaders = {}) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'public, max-age=300, s-maxage=1800, stale-while-revalidate=86400',
    Vary: 'Origin',
    ...extraHeaders,
  };
  if (allowOrigin) {
    headers['Access-Control-Allow-Origin'] = allowOrigin;
    headers['Access-Control-Allow-Methods'] = 'GET, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
  }
  return { status, headers, body };
}

export async function processActivityRequest(input = {}) {
  const now = input.now ?? Date.now();
  const requestId = generateOpaqueRequestId();
  const env = input.env ?? process.env;
  const headers = input.headers ?? {};
  const method = String(input.method ?? 'GET').toUpperCase();
  const cache = input.cache ?? defaultCache;
  const fetcher = input.fetcher ?? globalThis.fetch;

  const cors = evaluateCorsOrigin(headers, env);
  if (!cors.allowed) {
    return jsonRes(403, null, {
      error: 'Cross-origin request denied.',
      code: 'ORIGIN_FORBIDDEN',
      requestId,
    });
  }

  if (method === 'OPTIONS') {
    return {
      status: 204,
      headers: {
        Vary: 'Origin',
        ...(cors.allowOrigin
          ? {
              'Access-Control-Allow-Origin': cors.allowOrigin,
              'Access-Control-Allow-Methods': 'GET, OPTIONS',
              'Access-Control-Allow-Headers': 'Content-Type',
            }
          : {}),
      },
      body: null,
    };
  }

  if (method !== 'GET') {
    return jsonRes(
      405,
      cors.allowOrigin,
      { error: 'Method not allowed. Use GET.', code: 'METHOD_NOT_ALLOWED', requestId },
      { Allow: 'GET, OPTIONS' }
    );
  }

  const age = cache.payload ? now - cache.fetchedAt : Infinity;
  const forceRefresh = Boolean(input.forceRefresh);
  const withinRefreshCooldown = cache.payload && age < REFRESH_COOLDOWN_MS;

  if (cache.payload && ((!forceRefresh && age < FRESH_CACHE_TTL_MS) || withinRefreshCooldown)) {
    return jsonRes(200, cors.allowOrigin, {
      ...cache.payload,
      cacheStatus: 'cached',
      requestId,
    });
  }

  if (now < cache.backoffUntil) {
    const retryAfterSeconds = Math.max(5, Math.ceil((cache.backoffUntil - now) / 1000));
    if (cache.payload && age < STALE_CACHE_MAX_MS) {
      return jsonRes(200, cors.allowOrigin, {
        ...cache.payload,
        cacheStatus: 'stale',
        staleReason: 'Provider cooldown active; showing previously retrieved activity.',
        retryAfterSeconds,
        requestId,
      });
    }
    return jsonRes(
      503,
      cors.allowOrigin,
      {
        error: 'GitHub activity is temporarily rate-limited.',
        code: 'RATE_LIMITED_UPSTREAM',
        cacheStatus: 'unavailable',
        retryAfterSeconds,
        requestId,
      },
      { 'Cache-Control': 'no-store', 'Retry-After': String(retryAfterSeconds) }
    );
  }

  try {
    if (!cache.inFlightPromise) {
      cache.inFlightPromise = fetchLiveGitHubPayload(env, fetcher).finally(() => {
        cache.inFlightPromise = null;
      });
    }
    const livePayload = await cache.inFlightPromise;
    cache.payload = livePayload;
    cache.fetchedAt = now;
    cache.backoffUntil = 0;
    cache.lastErrorReason = null;

    return jsonRes(200, cors.allowOrigin, {
      ...livePayload,
      cacheStatus: 'fresh',
      requestId,
    });
  } catch (err) {
    const isTimeout = err && typeof err === 'object' && err.name === 'AbortError';
    const status = err && typeof err === 'object' ? Number(err.status ?? 0) : 0;
    const retryAfter = err && typeof err === 'object' && Number.isFinite(err.retryAfterSeconds)
      ? err.retryAfterSeconds
      : 60;

    if (status === 403 || status === 429) {
      cache.backoffUntil = now + retryAfter * 1000;
    }
    cache.lastErrorReason = isTimeout
      ? 'Upstream request timed out.'
      : status
        ? `Upstream returned HTTP ${status}.`
        : 'Upstream network error.';

    if (cache.payload && age < STALE_CACHE_MAX_MS) {
      return jsonRes(200, cors.allowOrigin, {
        ...cache.payload,
        cacheStatus: 'stale',
        staleReason: `${cache.lastErrorReason} Showing previously retrieved activity.`,
        requestId,
      });
    }

    return jsonRes(
      503,
      cors.allowOrigin,
      {
        error: 'GitHub activity temporarily unavailable.',
        code: isTimeout ? 'UPSTREAM_TIMEOUT' : 'PROVIDER_UNAVAILABLE',
        cacheStatus: 'unavailable',
        retryAfterSeconds: retryAfter,
        requestId,
      },
      { 'Cache-Control': 'no-store', 'Retry-After': String(retryAfter) }
    );
  }
}
