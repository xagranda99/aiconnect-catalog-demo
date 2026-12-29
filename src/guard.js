// Small abuse controls that a real shop needs before exposing tools
// to models it does not control

export function createRateLimiter({ limit = 30, windowMs = 60000, now = () => Date.now() } = {}) {
  const buckets = new Map();
  return {
    check(key = "anonymous") {
      const at = now();
      const recent = (buckets.get(key) ?? []).filter((stamp) => at - stamp < windowMs);
      if (recent.length >= limit) {
        buckets.set(key, recent);
        return {
          allowed: false,
          limit,
          remaining: 0,
          retryAfterMs: Math.max(0, windowMs - (at - recent[0])),
        };
      }
      recent.push(at);
      buckets.set(key, recent);
      return { allowed: true, limit, remaining: limit - recent.length, retryAfterMs: 0 };
    },
    reset() {
      buckets.clear();
    },
  };
}

export function structuredLog(event, fields = {}, sink = (line) => console.log(line)) {
  const safe = { ...fields };
  delete safe.query;
  delete safe.apiKey;
  delete safe.authorization;
  const record = {
    ts: new Date().toISOString(),
    level: fields.level ?? "info",
    event,
    ...safe,
  };
  sink(JSON.stringify(record));
  return record;
}
