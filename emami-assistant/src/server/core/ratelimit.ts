// In-memory per-user rate limit (CLAUDE.md §11): at most `perMinute` requests in any 60-second window.
// The clock is injectable so tests don't have to wait.

export const WINDOW_MS = 60_000;

export type RateLimiter = {
  /** Records the request and returns true if allowed; returns false (and records nothing) if over the limit. */
  check(userId: string): boolean;
  reset(): void;
};

export function createRateLimiter(perMinute: number, clock: () => number = Date.now): RateLimiter {
  const hits = new Map<string, number[]>();
  return {
    check(userId) {
      const now = clock();
      const recent = (hits.get(userId) ?? []).filter((t) => now - t < WINDOW_MS);
      if (recent.length >= perMinute) {
        hits.set(userId, recent);
        return false;
      }
      recent.push(now);
      hits.set(userId, recent);
      return true;
    },
    reset() {
      hits.clear();
    },
  };
}
