import { connection, NextResponse } from "next/server";
import { handleAptitude, noStore } from "@/lib/aptitude/api";
import { summarizeAssessment } from "@/lib/aptitude/assessment-service";
import { aptitudeDatabaseError } from "@/lib/aptitude/database-errors";
import { aptitudeTotals, buildAptitudeProfile, type AptitudeAttemptRow, type AptitudeTotals } from "@/lib/aptitude/runtime";
import { requirePracticeReader } from "@/lib/coding-practice/auth";
import { logEvent } from "@/lib/observability/log";
import { createReplicaClient } from "@/lib/supabase/replica";

const PAGE = 1000;
const MAX_PAGES = 20;

export async function GET() {
  await connection();
  return handleAptitude("load your aptitude progress", async () => {
    const { user, admin: main } = await requirePracticeReader(), admin = createReplicaClient() ?? main;
    const attemptPage = (page: number) => admin.from("aptitude_attempts").select("question_id,is_correct,time_spent_ms,created_at", page ? {} : { count: "exact" }).eq("user_id", user.id).order("created_at", { ascending: false }).order("attempt_id").range(page * PAGE, page * PAGE + PAGE - 1);
    /** For a database without the function that adds the answers up. */
    const addUp = async (): Promise<AptitudeTotals | Response> => {
      const first = await attemptPage(0);
      if (first.error) return aptitudeDatabaseError("aptitude_attempts", "load your attempts", first.error);
      const rows = [...first.data] as AptitudeAttemptRow[], pages = Math.min(MAX_PAGES, Math.ceil((first.count || 0) / PAGE));
      for (const next of await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, (_, index) => attemptPage(index + 1)))) {
        if (next.error) return aptitudeDatabaseError("aptitude_attempts", "load your attempts", next.error);
        rows.push(...next.data as AptitudeAttemptRow[]);
      }
      return aptitudeTotals(rows);
    };
    const [added, bookmarks, assessments] = await Promise.all([
      admin.rpc("aptitude_totals", { p_user_id: user.id }),
      admin.from("aptitude_bookmarks").select("question_id").eq("user_id", user.id).order("created_at", { ascending: false }).limit(PAGE),
      admin.from("aptitude_assessments").select("assessment_id,question_ids,status,score,starts_at,deadline_at,created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(30),
    ]);
    if (bookmarks.error) return aptitudeDatabaseError("aptitude_bookmarks", "load bookmarks", bookmarks.error);
    if (assessments.error) return aptitudeDatabaseError("aptitude_assessments", "load assessments", assessments.error);
    if (added.error) logEvent("aptitude_totals_fallback", { code: added.error.code }, "warn");
    const totals = added.error ? await addUp() : added.data as AptitudeTotals;
    if (totals instanceof Response) return totals;
    return NextResponse.json({ profile: buildAptitudeProfile(totals), bookmarks: bookmarks.data.map((row) => row.question_id), assessments: assessments.data.map(summarizeAssessment) }, noStore);
  });
}
