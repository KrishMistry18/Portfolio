import crypto from 'node:crypto';

export const MAX_BODY_BYTES = 16 * 1024;
export const MAX_MESSAGES = 12;
export const MAX_USER_MESSAGE_CHARS = 600;
export const MAX_ASSISTANT_MESSAGE_CHARS = 1500;
export const MAX_TOTAL_CONVERSATION_CHARS = 4500;
export const RATE_LIMIT_PER_MIN = 10;
export const RATE_LIMIT_PER_HOUR = 40;
export const MAX_RATE_LIMIT_KEYS = 1000;
export const UPSTREAM_TIMEOUT_MS = 10_000;

const CONTROL_CHAR_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

export function generateOpaqueRequestId() {
  if (typeof crypto?.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function evaluateCorsOrigin(headers = {}, env = {}) {
  const originHeader = headers.origin ?? headers.Origin;
  if (!originHeader || typeof originHeader !== 'string') {
    return { allowed: true, allowOrigin: null };
  }

  const origin = originHeader.trim();
  let parsedOrigin;
  try {
    parsedOrigin = new URL(origin);
    if (
      (parsedOrigin.protocol !== 'http:' && parsedOrigin.protocol !== 'https:') ||
      parsedOrigin.origin !== origin
    ) {
      return { allowed: false, allowOrigin: null };
    }
  } catch {
    return { allowed: false, allowOrigin: null };
  }

  const normalizedOrigin = parsedOrigin.origin;
  const host = (headers.host ?? headers.Host ?? '').trim();
  const isLocalHostHeader = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host);
  const sameOriginHttp = isLocalHostHeader ? `http://${host}` : '';
  const sameOriginHttps = host ? `https://${host}` : '';

  const extraAllowed = String(env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const isLocalVite = /^http:\/\/(localhost|127\.0\.0\.1):(4173|5173)$/.test(normalizedOrigin);
  // Support exact deployment origins supplied by Vercel runtime metadata and configured production hosts.
  // The project-scoped pattern remains documented as a constrained fallback for temporary preview aliases
  // when requests arrive via branch aliases rather than VERCEL_URL/VERCEL_BRANCH_URL directly.
  const deploymentMetaHosts = [
    env.VERCEL_URL,
    env.VERCEL_BRANCH_URL,
    env.VERCEL_PROJECT_PRODUCTION_URL,
  ]
    .map((h) => String(h ?? '').trim().toLowerCase())
    .filter(Boolean);
  const hostname = parsedOrigin.hostname.toLowerCase();
  const isVercelDeployment =
    parsedOrigin.protocol === 'https:' &&
    !parsedOrigin.port &&
    !parsedOrigin.username &&
    !parsedOrigin.password &&
    (hostname === 'portfolio-eta-pied-17.vercel.app' ||
      hostname === 'portfolio-krishmistry18.vercel.app' ||
      deploymentMetaHosts.includes(hostname) ||
      /^portfolio-(?:[a-z0-9-]+-)*(?:krishmistry18s?|mistrykrish2005-1876s?)-projects\.vercel\.app$/.test(
        hostname
      ));

  const allowed =
    normalizedOrigin === sameOriginHttp ||
    normalizedOrigin === sameOriginHttps ||
    extraAllowed.includes(normalizedOrigin) ||
    isLocalVite ||
    isVercelDeployment;

  return {
    allowed,
    allowOrigin: allowed ? normalizedOrigin : null,
  };
}

export function resolveClientIp(req, env = {}) {
  const headers = req?.headers ?? {};
  // Prefer Vercel edge-injected IP header (cannot be forged past Vercel edge)
  const vercelIp = headers['x-vercel-forwarded-for'] ?? headers['X-Vercel-Forwarded-For'];
  if (typeof vercelIp === 'string' && vercelIp.trim()) {
    return vercelIp.split(',')[0].trim();
  }
  if (env.TRUST_X_FORWARDED_FOR === 'true') {
    const xff = headers['x-forwarded-for'] ?? headers['X-Forwarded-For'];
    if (typeof xff === 'string' && xff.trim()) {
      return xff.split(',')[0].trim();
    }
  }
  const sockIp = req?.socket?.remoteAddress ?? req?.connection?.remoteAddress ?? req?.ip;
  return typeof sockIp === 'string' && sockIp.trim() ? sockIp.trim() : 'unknown';
}

export function createBoundedRateLimiter(options = {}) {
  const perMinute = options.perMinute ?? RATE_LIMIT_PER_MIN;
  const perHour = options.perHour ?? RATE_LIMIT_PER_HOUR;
  const maxKeys = options.maxKeys ?? MAX_RATE_LIMIT_KEYS;
  const buckets = new Map();

  function sweep(now) {
    for (const [key, timestamps] of buckets.entries()) {
      const kept = timestamps.filter((t) => now - t < 3_600_000);
      if (kept.length === 0) {
        buckets.delete(key);
      } else {
        buckets.set(key, kept);
      }
    }
  }

  return {
    check(clientKey, now = Date.now()) {
      const key = String(clientKey || 'unknown').slice(0, 128);
      if (!buckets.has(key) && buckets.size >= maxKeys) {
        sweep(now);
        if (buckets.size >= maxKeys) {
          const oldestKey = buckets.keys().next().value;
          if (oldestKey !== undefined) buckets.delete(oldestKey);
        }
      }

      const prev = (buckets.get(key) ?? []).filter((t) => now - t < 3_600_000);
      const lastMinCount = prev.filter((t) => now - t < 60_000).length;

      if (lastMinCount >= perMinute) {
        const oldestInMin = prev.find((t) => now - t < 60_000) ?? now;
        const retryAfterSeconds = Math.max(1, Math.ceil((oldestInMin + 60_000 - now) / 1000));
        buckets.set(key, prev);
        return { allowed: false, retryAfterSeconds, scope: 'per-instance-memory' };
      }

      if (prev.length >= perHour) {
        const oldestInHour = prev[0] ?? now;
        const retryAfterSeconds = Math.max(1, Math.ceil((oldestInHour + 3_600_000 - now) / 1000));
        buckets.set(key, prev);
        return { allowed: false, retryAfterSeconds, scope: 'per-instance-memory' };
      }

      prev.push(now);
      buckets.set(key, prev);
      return { allowed: true, retryAfterSeconds: 0, scope: 'per-instance-memory' };
    },
    size() {
      return buckets.size;
    },
    reset() {
      buckets.clear();
    },
  };
}

export function validateChatRequestPayload(payload) {
  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
    return { ok: false, status: 400, code: 'INVALID_BODY', error: 'Request body must be a JSON object.' };
  }

  const keys = Object.keys(payload);
  if (keys.some((k) => k !== 'messages')) {
    return {
      ok: false,
      status: 400,
      code: 'UNSUPPORTED_FIELDS',
      error: 'Only the messages array is accepted by this endpoint.',
    };
  }

  const { messages } = payload;
  if (!Array.isArray(messages) || messages.length === 0) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_MESSAGES',
      error: 'messages must be a non-empty array.',
    };
  }

  if (messages.length > MAX_MESSAGES) {
    return {
      ok: false,
      status: 400,
      code: 'TOO_MANY_MESSAGES',
      error: `Conversation history cannot exceed ${MAX_MESSAGES} messages.`,
    };
  }

  let totalChars = 0;
  const sanitized = [];

  for (let i = 0; i < messages.length; i += 1) {
    const item = messages[i];
    if (item === null || typeof item !== 'object' || Array.isArray(item)) {
      return { ok: false, status: 400, code: 'INVALID_MESSAGE_ITEM', error: `messages[${i}] must be an object.` };
    }
    const itemKeys = Object.keys(item);
    if (itemKeys.some((k) => k !== 'role' && k !== 'content')) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_MESSAGE_FIELDS',
        error: `messages[${i}] contains unsupported fields.`,
      };
    }

    if (item.role !== 'user' && item.role !== 'assistant') {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_ROLE',
        error: `messages[${i}].role must be user or assistant.`,
      };
    }

    if (typeof item.content !== 'string') {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_CONTENT',
        error: `messages[${i}].content must be a string.`,
      };
    }

    if (CONTROL_CHAR_RE.test(item.content)) {
      return {
        ok: false,
        status: 400,
        code: 'DISALLOWED_CONTROL_CHARS',
        error: `messages[${i}].content contains disallowed control characters.`,
      };
    }

    const trimmed = item.content.trim();
    if (!trimmed) {
      return {
        ok: false,
        status: 400,
        code: 'EMPTY_MESSAGE',
        error: `messages[${i}].content cannot be empty.`,
      };
    }

    const charLimit = item.role === 'user' ? MAX_USER_MESSAGE_CHARS : MAX_ASSISTANT_MESSAGE_CHARS;
    if (trimmed.length > charLimit) {
      return {
        ok: false,
        status: 400,
        code: 'MESSAGE_TOO_LONG',
        error: `messages[${i}] exceeds ${charLimit} characters.`,
      };
    }

    totalChars += trimmed.length;
    if (totalChars > MAX_TOTAL_CONVERSATION_CHARS) {
      return {
        ok: false,
        status: 400,
        code: 'CONVERSATION_BUDGET_EXCEEDED',
        error: `Total conversation size cannot exceed ${MAX_TOTAL_CONVERSATION_CHARS} characters.`,
      };
    }

    sanitized.push({ role: item.role, content: trimmed });
  }

  if (sanitized[sanitized.length - 1].role !== 'user') {
    return {
      ok: false,
      status: 400,
      code: 'LATEST_MUST_BE_USER',
      error: 'The latest message in the conversation must come from the user.',
    };
  }

  return { ok: true, messages: sanitized, totalChars };
}

const HIGH_RISK_CONTRADICTIONS = [
  /79\s*m(?:illion)?\s*rows/i,
  /\bduckdb\b.*flyrank|\bflyrank\b.*\bduckdb\b/i,
  /74\.6%|precision@500/i,
  /iccc.*(?:3rd|third)\s*(?:prize|place)|(?:3rd|third)\s*(?:prize|place).*iccc/i,
  /50\+\s*(?:student\s*)?volunteers|100\+\s*participants|3\s*ngo\s*partner/i,
  /\bdigiplus\b/i,
  /\baiquiz\b|\bgemini_game_night\b/i,
  /symphonix.*(?:production[- ]ready|completed product)/i,
  /(?:certified|proficient|experience)\s+(?:in|with)\s+(?:aws|angular|spring boot)/i,
];

const URL_EXTRACT_RE = /https?:\/\/[^\s)>\]]+/gi;
const ALLOWED_EXTERNAL_HOSTS = new Set([
  'github.com',
  'linkedin.com',
  'www.linkedin.com',
  'nightwatch-5cpu.onrender.com',
  'portfolio-eta-pied-17.vercel.app',
  'portfolio-krishmistry18.vercel.app',
  'krish-dev-omega.vercel.app',
  'transitops-kohl.vercel.app',
  'heritage-guide-sepia.vercel.app',
  'chess-analyzer-seven.vercel.app',
  'ayurwell-frontend.vercel.app',
]);

export function validateAndFilterModelResponse(rawPayload, suppliedSourceIds, dataset) {
  if (!rawPayload || typeof rawPayload !== 'object' || Array.isArray(rawPayload)) {
    return { ok: false, reason: 'MALFORMED_PROVIDER_OBJECT' };
  }

  const { reply, sourceIds } = rawPayload;
  if (typeof reply !== 'string' || !reply.trim() || reply.length > 4000) {
    return { ok: false, reason: 'INVALID_REPLY_TEXT' };
  }

  for (const pattern of HIGH_RISK_CONTRADICTIONS) {
    if (pattern.test(reply)) {
      return { ok: false, reason: 'HIGH_RISK_FACTUAL_VIOLATION' };
    }
  }

  // Reject arbitrary external URLs invented by model; allow only known public links
  const foundUrls = reply.match(URL_EXTRACT_RE) ?? [];
  for (const rawUrl of foundUrls) {
    try {
      const parsed = new URL(rawUrl.replace(/[.,;!?]+$/, ''));
      if (!ALLOWED_EXTERNAL_HOSTS.has(parsed.hostname.toLowerCase())) {
        return { ok: false, reason: 'UNAPPROVED_EXTERNAL_URL' };
      }
      let decodedPath = parsed.pathname;
      try {
        decodedPath = decodeURIComponent(parsed.pathname);
      } catch {
        return { ok: false, reason: 'MALFORMED_URL' };
      }
      // Block withheld HemiSphere / DigiPlus repo paths explicitly (including URL-encoded variants)
      if (/\/krishmistry18\/(digiplus|hemisphere)/i.test(decodedPath)) {
        return { ok: false, reason: 'WITHHELD_REPO_URL' };
      }
    } catch {
      return { ok: false, reason: 'MALFORMED_URL' };
    }
  }

  const allowedSet = new Set(suppliedSourceIds ?? []);
  const validatedIds = Array.isArray(sourceIds)
    ? Array.from(
        new Set(
          sourceIds.filter(
            (id) =>
              typeof id === 'string' &&
              Object.prototype.hasOwnProperty.call(dataset.sourceRegistry, id) &&
              (allowedSet.size === 0 || allowedSet.has(id))
          )
        )
      ).slice(0, 6)
    : [];

  return {
    ok: true,
    reply: reply.trim(),
    sourceIds: validatedIds.length > 0 ? validatedIds : suppliedSourceIds.slice(0, 3),
  };
}
