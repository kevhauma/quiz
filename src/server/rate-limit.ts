// shortcut: in-memory and per process, which fits one self-hosted instance; move to a shared store if it ever scales out.
export const createLimiter = (limit: number, windowMs: number) => {
  const hits = new Map<string, number[]>();
  const recent = (key: string, now: number) => (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  setInterval(() => {
    const now = Date.now();
    hits.forEach((_, key) => recent(key, now).length === 0 && hits.delete(key));
  }, windowMs).unref();
  return {
    blocked: (key: string, now = Date.now()) => recent(key, now).length >= limit,
    hit: (key: string, now = Date.now()) => void hits.set(key, [...recent(key, now), now]),
  };
};
