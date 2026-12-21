// In-memory limits. They reset when the server restarts, and each instance counts separately.
// Good enough for a single Render instance. Multiple instances need a shared store (see ARCHITECTURE.md).
const hits = new Map<string, number[]>();

export function rateLimit(key: string, max: number, windowMs: number, now: number = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}

const dailyCounts = new Map<string, number>();

/** Counts one use of a named daily quota. Returns false, without counting, once the cap is reached. */
export function consumeDailyCount(name: string, cap: number, now: Date = new Date()): boolean {
  const key = `${name}:${now.toISOString().slice(0, 10)}`;
  const count = dailyCounts.get(key) ?? 0;
  if (count >= cap) return false;
  dailyCounts.set(key, count + 1);
  return true;
}
