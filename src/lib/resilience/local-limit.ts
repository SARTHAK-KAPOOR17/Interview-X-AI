const MAX_KEYS = 10_000;
const windows = new Map<string, { hits: number; expiresAt: number }>();

/** Rate limit in the memory of one server. Returns seconds to wait, or 0 when the request is allowed. */
export function takeLocal(key: string, limit: number, seconds: number, now = Date.now()): number {
  let entry = windows.get(key);
  if (!entry || entry.expiresAt <= now) {
    windows.delete(key);
    if (windows.size >= MAX_KEYS) {
      for (const [name, item] of windows) if (item.expiresAt <= now) windows.delete(name);
      if (windows.size >= MAX_KEYS) windows.delete(windows.keys().next().value!);
    }
    windows.set(key, entry = { hits: 0, expiresAt: now + seconds * 1000 });
  }
  entry.hits++;
  return entry.hits <= limit ? 0 : Math.max(1, Math.ceil((entry.expiresAt - now) / 1000));
}
