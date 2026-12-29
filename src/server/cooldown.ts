export function createCooldown(run: (key: string) => Promise<void>, ttlMs: number, now = Date.now) {
  const entries = new Map<string, { until: number; pending: Promise<void> }>();
  return (key: string) => {
    const existing = entries.get(key);
    if (existing && existing.until > now()) return existing.pending;
    if (entries.size >= 1000) {
      for (const [k, value] of entries) if (value.until <= now()) entries.delete(k);
      if (entries.size >= 1000) entries.delete(entries.keys().next().value!);
    }
    const entry = { until: Infinity, pending: Promise.resolve() };
    entry.pending = Promise.resolve().then(() => run(key)).then(() => {
      entry.until = now() + ttlMs;
    }, (error: unknown) => {
      if (entries.get(key) === entry) entries.delete(key);
      throw error;
    });
    entries.set(key, entry);
    return entry.pending;
  };
}
