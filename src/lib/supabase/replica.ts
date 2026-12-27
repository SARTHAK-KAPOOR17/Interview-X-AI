import { createClient } from "@supabase/supabase-js";
import { circuit, isOutage } from "../resilience/circuit-breaker.ts";
import { logEvent } from "../observability/log.ts";

/**
 * Sends a read to the copy of the database, and to the main one when the copy fails. A copy is a moment behind, so it
 * is only for lists and totals, never for something that is about to be changed.
 */
export function replicaFetch(primary: string, replica: string, send: typeof fetch = fetch): typeof fetch {
  const from = new URL(replica).origin, home = new URL(primary).origin;
  return async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    const again = () => { url.protocol = new URL(home).protocol; url.host = new URL(home).host; return send(url, init); };
    if (url.origin !== from) return send(input, init);
    const copy = circuit("read-replica", { failures: 3, coolDownMs: 60_000 });
    if (!copy.allows()) return again();
    try {
      const answer = await send(url, { ...init, signal: AbortSignal.any([AbortSignal.timeout(4_000), ...(init?.signal ? [init.signal] : [])]) });
      if (!isOutage(answer.status)) { copy.succeeded(); return answer; }
      throw new Error(`HTTP ${answer.status}`);
    } catch (error) {
      if (init?.signal?.aborted) throw error;
      copy.hasFailed();
      logEvent("replica_fallback", { reason: error instanceof Error ? error.message.slice(0, 160) : "unknown" }, "warn");
      return again();
    }
  };
}

/** The copy when SUPABASE_READ_URL is set, otherwise null. Server only: it uses the secret key. */
export function createReplicaClient() {
  const primary = process.env.NEXT_PUBLIC_SUPABASE_URL, replica = process.env.SUPABASE_READ_URL?.trim(), key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!primary || !replica || !key || !URL.canParse(replica)) return null;
  return createClient(new URL(replica).origin, key, { auth: { autoRefreshToken: false, persistSession: false }, global: { fetch: replicaFetch(primary, replica) } });
}
