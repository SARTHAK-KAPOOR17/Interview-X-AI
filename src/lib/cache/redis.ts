import { createClient } from "@redis/client";
import { logEvent } from "../observability/log.ts";

/**
 * Redis is optional. With REDIS_URL, all servers share their counters and remembered answers. Without it, or while it
 * is down, every function here says "nothing known" and the caller goes on without it.
 */
type Client = ReturnType<typeof connect>;
const runtime = globalThis as typeof globalThis & { __interviewXRedis?: Client };

function connect(url: string) {
  // Commands fail at once while there is no connection. A cache that makes people wait is worse than none.
  const client = createClient({ url, disableOfflineQueue: true, socket: { connectTimeout: 2_000, reconnectStrategy: (tries) => Math.min(30_000, 200 * 2 ** Math.min(tries, 8)) + Math.random() * 200 } });
  let failing = false;
  client.on("error", (error: Error) => { if (!failing) logEvent("redis_unavailable", { reason: (error.message || error.name).slice(0, 160) }, "warn"); failing = true; });
  client.on("ready", () => { failing = false; });
  client.connect().catch(() => undefined);
  return client;
}

/** The first call opens the connection and gets nothing yet, so the server makes it when it starts. */
export const redis = (): Client | null => {
  const url = process.env.REDIS_URL?.trim();
  if (!url) return null;
  const client = runtime.__interviewXRedis ??= connect(url);
  return client.isReady ? client : null;
};
const quickly = <T,>(work: Promise<T>) => Promise.race([work, new Promise<never>((_, reject) => setTimeout(() => reject(new Error("Redis was too slow.")), 500).unref())]);

// Counting and setting the end must happen together, or a crash in between would leave a counter that never ends.
const COUNT = `local hits = redis.call("INCR", KEYS[1])
if hits == 1 then redis.call("PEXPIRE", KEYS[1], ARGV[1]) end
return { hits, redis.call("PTTL", KEYS[1]) }`;

export async function countInRedis(bucket: string, seconds: number): Promise<{ hits: number; wait: number } | null> {
  const client = redis();
  if (!client) return null;
  try {
    const [hits, left] = await quickly(client.eval(COUNT, { keys: [`limit:${bucket}`], arguments: [String(seconds * 1000)] })) as [number, number];
    return Number.isInteger(hits) ? { hits, wait: Math.max(1, Math.ceil(left / 1000)) } : null;
  } catch { return null; }
}

/** Only for public data. Nothing about a person belongs here. */
export async function cached<T>(key: string): Promise<T | null> {
  try { const text = await quickly(redis()?.get(`cache:${key}`) ?? Promise.resolve(null)); return text ? JSON.parse(text) as T : null; }
  catch { return null; }
}
export async function keep(key: string, value: unknown, seconds: number): Promise<void> {
  const text = JSON.stringify(value);
  if (text.length > 500_000) return;
  try { await quickly(redis()?.set(`cache:${key}`, text, { expiration: { type: "EX", value: seconds } }) ?? Promise.resolve(null)); } catch { /* It is asked again next time. */ }
}
