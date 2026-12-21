export const MAX_BODY_BYTES: number;
export const MAX_MESSAGES: number;
export const MAX_USER_MESSAGE_CHARS: number;
export const MAX_ASSISTANT_MESSAGE_CHARS: number;
export const MAX_TOTAL_CONVERSATION_CHARS: number;
export const RATE_LIMIT_PER_MIN: number;
export const RATE_LIMIT_PER_HOUR: number;
export const UPSTREAM_TIMEOUT_MS: number;

export function createBoundedRateLimiter(options?: {
  perMinute?: number;
  perHour?: number;
  maxKeys?: number;
}): {
  check(clientKey: string, now?: number): { allowed: boolean; retryAfterSeconds: number; scope: string };
  size(): number;
  reset(): void;
};

export function validateChatRequestPayload(payload: unknown):
  | { ok: true; messages: { role: 'user' | 'assistant'; content: string }[]; totalChars: number }
  | { ok: false; status: number; code: string; error: string };
