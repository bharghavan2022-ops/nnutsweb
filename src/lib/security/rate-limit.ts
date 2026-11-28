/**
 * Sliding-window rate limiter (in-memory).
 *
 * Scope: per server instance. On a single long-running Node server this is exact;
 * on serverless it is best-effort per warm instance. Combined with Turnstile and the
 * honeypot that is adequate for a lead form. If abuse appears, swap the store for
 * Upstash Redis behind the same `RateLimiter` interface.
 */

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export interface RateLimiter {
  check(key: string): RateLimitResult;
}

export function createRateLimiter(opts: { limit: number; windowMs: number; now?: () => number }): RateLimiter {
  const hits = new Map<string, number[]>();
  const now = opts.now ?? Date.now;
  let lastSweep = now();

  return {
    check(key) {
      const t = now();
      const windowStart = t - opts.windowMs;

      // Periodically drop idle keys so memory stays bounded.
      if (t - lastSweep > opts.windowMs) {
        for (const [k, stamps] of hits) {
          if (stamps[stamps.length - 1] <= windowStart) hits.delete(k);
        }
        lastSweep = t;
      }

      const stamps = (hits.get(key) ?? []).filter((s) => s > windowStart);
      if (stamps.length >= opts.limit) {
        hits.set(key, stamps);
        return {
          ok: false,
          remaining: 0,
          retryAfterSeconds: Math.max(1, Math.ceil((stamps[0] + opts.windowMs - t) / 1000)),
        };
      }
      stamps.push(t);
      hits.set(key, stamps);
      return { ok: true, remaining: opts.limit - stamps.length, retryAfterSeconds: 0 };
    },
  };
}

// Shared limiters for the API routes.
export const enquiryLimiter = createRateLimiter({ limit: 5, windowMs: 10 * 60_000 });
export const auditLimiter = createRateLimiter({ limit: 10, windowMs: 60 * 60_000 });
