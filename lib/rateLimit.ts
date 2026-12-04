/**
 * Fixed-window rate limit for AI-backed endpoints (assessments, uploads).
 * In memory, so on serverless each instance counts separately; good enough
 * to stop accidental loops, not a substitute for a shared limiter.
 */
const WINDOW_MS = 60_000;
const LIMIT = 10;

const g = globalThis as unknown as { __finsightRate?: Map<string, { start: number; count: number }> };

export function rateLimit(key: string, limit = LIMIT): { ok: boolean; retryAfter: number } {
  g.__finsightRate ??= new Map();
  const now = Date.now();
  const entry = g.__finsightRate.get(key);
  if (!entry || now - entry.start > WINDOW_MS) {
    g.__finsightRate.set(key, { start: now, count: 1 });
    return { ok: true, retryAfter: 0 };
  }
  entry.count += 1;
  if (entry.count > limit) {
    return { ok: false, retryAfter: Math.ceil((entry.start + WINDOW_MS - now) / 1000) };
  }
  return { ok: true, retryAfter: 0 };
}
