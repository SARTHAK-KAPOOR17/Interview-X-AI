import { connection, NextResponse } from "next/server";
import { circuitStates } from "@/lib/resilience/circuit-breaker";
import { createAdminClient } from "@/lib/supabase/admin";

type Check = { ok: boolean; ms: number };
let last: { at: number; database: Promise<Check> } | null = null;

async function checkDatabase(): Promise<Check> {
  const started = performance.now();
  const ok = await (async () => !(await createAdminClient().from("interview_engine_sessions").select("session_id").limit(1).abortSignal(AbortSignal.timeout(4_000))).error)().catch(() => false);
  return { ok, ms: Math.round(performance.now() - started) };
}

/** For uptime monitors: 200 when the app can work, 503 when the database is unreachable. An open circuit means a backup is in use. */
export async function GET() {
  await connection();
  // At most one database check every ten seconds, however often this is called.
  if (!last || Date.now() - last.at > 10_000) last = { at: Date.now(), database: checkDatabase() };
  const database = await last.database;
  return NextResponse.json({ status: database.ok ? "ok" : "down", database, circuits: circuitStates() }, { status: database.ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
