// In-memory rate limiter: 20 requests per minute per key (e.g. route name).
// Simple fixed window; good enough for a single-instance hackathon app.

const BUCKETS = new Map<string, { count: number; resetAt: number }>();

export const RATE_LIMIT_PER_MINUTE = 20;

export function checkRateLimit(key: string, limit: number = RATE_LIMIT_PER_MINUTE): {
  allowed: boolean;
  retryAfterMs: number;
} {
  const now = Date.now();
  const bucket = BUCKETS.get(key);

  if (!bucket || bucket.resetAt <= now) {
    BUCKETS.set(key, { count: 1, resetAt: now + 60_000 });
    return { allowed: true, retryAfterMs: 0 };
  }

  if (bucket.count < limit) {
    bucket.count += 1;
    return { allowed: true, retryAfterMs: 0 };
  }

  return { allowed: false, retryAfterMs: bucket.resetAt - now };
}
