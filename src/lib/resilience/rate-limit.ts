import "server-only";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { logEvent } from "@/lib/observability/log";
import { createAdminClient } from "@/lib/supabase/admin";
import { circuit } from "./circuit-breaker";
import { LIMITS, type LimitName } from "./limits";
import { takeLocal } from "./local-limit";
import { countInRedis } from "@/lib/cache/redis";

/** Counts a request in Redis or in the database, which all servers share. Returns seconds to wait, or 0 when it is allowed. */
export async function secondsToWait(name: LimitName, caller: string): Promise<number> {
  const { limit, seconds } = LIMITS[name];
  // Hashed, because the caller can be an IP address.
  const bucket = `${name}:${createHash("sha256").update(caller).digest("hex").slice(0, 32)}`;
  const counted = await countInRedis(bucket, seconds);
  if (counted) return counted.hits <= limit ? 0 : counted.wait;
  const database = circuit("rate-limit-database", { failures: 2, coolDownMs: 30_000 });
  if (database.allows()) {
    try {
      const { data, error } = await createAdminClient().rpc("take_rate_limit", { p_bucket: bucket, p_limit: limit, p_window_seconds: seconds }).abortSignal(AbortSignal.timeout(2_000));
      const row = (Array.isArray(data) ? data[0] : data) as { allowed?: unknown; retry_after?: unknown } | null;
      if (error || typeof row?.allowed !== "boolean") throw new Error(error?.message || "The rate limit answer was not valid.");
      database.succeeded();
      return row.allowed ? 0 : Math.max(1, Number(row.retry_after) || seconds);
    } catch (cause) {
      database.hasFailed();
      logEvent("rate_limit_fallback", { rule: name, reason: cause instanceof Error ? cause.message.slice(0, 200) : "unknown" }, "warn");
    }
  }
  // Neither answers: still limit, but only for this server.
  return takeLocal(bucket, limit, seconds);
}

/** A 429 response when the caller is over the limit, otherwise null. */
export async function limited(name: LimitName, caller: string, message = "Too many requests."): Promise<NextResponse | null> {
  const wait = await secondsToWait(name, caller);
  if (!wait) return null;
  logEvent("rate_limited", { rule: name, wait });
  return NextResponse.json({ error: `${message} Try again in ${wait} ${wait === 1 ? "second" : "seconds"}.` }, { status: 429, headers: { "Retry-After": String(wait), "Cache-Control": "no-store" } });
}

/**
 * The caller's address, for routes without a signed-in user. Nginx overwrites the usual header, but some hosts let
 * visitors write into it. There, VISITOR_ADDRESS_HEADER names the one that only the host can set.
 */
export function addressOf(request: Request): string {
  const own = process.env.VISITOR_ADDRESS_HEADER;
  if (own) return request.headers.get(own)?.trim().slice(0, 100) || "local";
  return (request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "local").split(",")[0].trim().slice(0, 100) || "local";
}
