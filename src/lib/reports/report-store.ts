import type { SupabaseClient } from "@supabase/supabase-js";
import { toInterviewReport, type InterviewReportRecord, type SessionRow } from "./report-data.ts";

/** Count up when a report is worked out differently, so that stored summaries are made again. */
export const SUMMARY_VERSION = 1;
const MOST = 500, AT_ONCE = 100;
const FULL = "session_id,user_id,interview_type,source_label,status,started_at,updated_at,session_state";

type Stamp = { session_id: string; updated_at: string };
type Summary = { session_id: string; source_updated_at: string; version: number; report: InterviewReportRecord };
export type NewSummary = { session_id: string; user_id: string; started_at: string; source_updated_at: string; version: number; report: InterviewReportRecord };

/** The table comes with a migration. Until it is there, nobody asks for it more than once in five minutes. */
let missingUntil = 0;
const isMissing = (error: { code?: string }) => error.code === "PGRST205" || error.code === "42P01";
const sameTime = (a: string, b: string) => Date.parse(a) === Date.parse(b);

/** Which interviews have no summary, or one from before their last change. */
export const outdated = (sessions: readonly Stamp[], summaries: ReadonlyMap<string, Summary>) => sessions.filter(({ session_id, updated_at }) => {
  const known = summaries.get(session_id);
  return !known || known.version !== SUMMARY_VERSION || !sameTime(known.source_updated_at, updated_at);
}).map(({ session_id }) => session_id);

/**
 * All reports of one person for lists, without the conversations. A whole interview is read only once after it has
 * changed. `renew` is what should be stored for the next time, or empty.
 */
export async function listReports(database: SupabaseClient, userId: string, now = Date.now()): Promise<{ reports: InterviewReportRecord[]; renew: NewSummary[] }> {
  const useSummaries = now > missingUntil;
  const [sessions, stored] = await Promise.all([
    database.from("interview_engine_sessions").select("session_id,updated_at").eq("user_id", userId).eq("status", "completed").order("started_at", { ascending: false }).limit(MOST),
    useSummaries ? database.from("interview_reports").select("session_id,source_updated_at,version,report").eq("user_id", userId).order("started_at", { ascending: false }).limit(MOST) : null,
  ]);
  if (sessions.error) throw sessions.error;
  if (stored?.error && isMissing(stored.error)) missingUntil = now + 300_000;
  const canStore = Boolean(stored && !stored.error);
  const summaries = new Map(((stored?.data || []) as Summary[]).map((summary) => [summary.session_id, summary]));
  const wanted = outdated(sessions.data as Stamp[], summaries), fresh = new Map<string, InterviewReportRecord>(), renew: NewSummary[] = [];
  const groups = Array.from({ length: Math.ceil(wanted.length / AT_ONCE) }, (_, index) => wanted.slice(index * AT_ONCE, (index + 1) * AT_ONCE));
  for (const group of await Promise.all(groups.map((ids) => database.from("interview_engine_sessions").select(FULL).eq("user_id", userId).in("session_id", ids)))) {
    if (group.error) throw group.error;
    for (const row of group.data as SessionRow[]) {
      const report = { ...toInterviewReport(row), turns: [] };
      fresh.set(row.session_id, report);
      if (canStore && row.updated_at) renew.push({ session_id: row.session_id, user_id: userId, started_at: row.started_at, source_updated_at: row.updated_at, version: SUMMARY_VERSION, report });
    }
  }
  return { reports: (sessions.data as Stamp[]).flatMap(({ session_id }) => fresh.get(session_id) || summaries.get(session_id)?.report || []), renew };
}

export async function storeSummaries(database: SupabaseClient, summaries: readonly NewSummary[]): Promise<void> {
  if (!summaries.length) return;
  const { error } = await database.from("interview_reports").upsert([...summaries], { onConflict: "session_id" });
  if (error) console.warn("[reports] Summaries were not stored", { code: error.code || "unknown" });
}
