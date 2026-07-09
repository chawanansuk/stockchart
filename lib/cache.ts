// Tiny in-memory TTL cache. Serverless instances are recycled, so this is a
// best-effort layer to keep repeat views from hammering upstream data sources;
// correctness never depends on a hit. Failures are not cached.

interface Entry {
  value: unknown;
  expires: number;
}

const store = new Map<string, Entry>();
const MAX_ENTRIES = 500;

export async function cached<T>(
  key: string,
  ttlMs: number,
  fn: () => Promise<T>,
): Promise<T> {
  const hit = store.get(key);
  if (hit && hit.expires > Date.now()) return hit.value as T;
  const value = await fn();
  if (store.size >= MAX_ENTRIES) {
    const oldest = store.keys().next().value;
    if (oldest !== undefined) store.delete(oldest);
  }
  store.set(key, { value, expires: Date.now() + ttlMs });
  return value;
}
