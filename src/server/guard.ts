// In-memory per-IP rate limiter. Fine for one instance. With several instances,
// replace this with a shared store such as Upstash Redis (see ARCHITECTURE.md).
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
