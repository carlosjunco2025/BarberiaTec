import { createHash } from "node:crypto";
export const version = (hash: string) =>
  createHash("sha256").update(hash).digest("hex");
const attempts = new Map<string, { count: number; end: number }>();
export function allow(key: string) {
  const now = Date.now();
  if (attempts.size > 2000)
    for (const [k, v] of attempts) if (v.end <= now) attempts.delete(k);
  const record = attempts.get(key);
  if (!record || record.end <= now) {
    if (attempts.size >= 10000) return false;
    attempts.set(key, { count: 1, end: now + 5 * 60_000 });
    return true;
  }
  return ++record.count <= 12;
}
