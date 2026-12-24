/**
 * In-memory sliding-window rate limiter for API routes and server actions.
 * For multi-instance deployments, swap store with Redis/Upstash if needed.
 */
const store = new Map<string, number[]>();

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const now = Date.now();
  const windowStart = now - windowMs;
  const timestamps = (store.get(key) || []).filter((t) => t > windowStart);

  if (timestamps.length >= limit) {
    const oldest = timestamps[0];
    const retryAfterSeconds = Math.ceil((oldest + windowMs - now) / 1000);
    store.set(key, timestamps);
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  timestamps.push(now);
  store.set(key, timestamps);

  // Periodic cleanup to prevent unbounded memory growth
  if (store.size > 5000) {
    for (const [k, v] of store.entries()) {
      const valid = v.filter((t) => t > windowStart);
      if (valid.length === 0) store.delete(k);
      else store.set(k, valid);
    }
  }

  return { allowed: true, remaining: limit - timestamps.length, retryAfterSeconds: 0 };
}
