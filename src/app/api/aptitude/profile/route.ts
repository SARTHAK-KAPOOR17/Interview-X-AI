import { connection, NextResponse } from "next/server";
import { handleAptitude, noStore } from "@/lib/aptitude/api";
import { summarizeAssessment } from "@/lib/aptitude/assessment-service";
import { aptitudeDatabaseError } from "@/lib/aptitude/database-errors";
import { buildAptitudeProfile, type AptitudeAttemptRow } from "@/lib/aptitude/runtime";
import { requirePracticeReader } from "@/lib/coding-practice/auth";

const PAGE = 1000;
const MAX_PAGES = 20;

export async function GET() {
  await connection();
  return handleAptitude("load your aptitude progress", async () => {
    const { user, admin } = await requirePracticeReader();
    const attemptPage = (page: number) => admin.from("aptitude_attempts").select("question_id,is_correct,time_spent_ms,created_at", page ? {} : { count: "exact" }).eq("user_id", user.id).order("created_at", { ascending: false }).order("attempt_id").range(page * PAGE, page * PAGE + PAGE - 1);
    const [first, bookmarks, assessments] = await Promise.all([
      attemptPage(0),
      admin.from("aptitude_bookmarks").select("question_id").eq("user_id", user.id).order("created_at", { ascending: false }).limit(PAGE),
      admin.from("aptitude_assessments").select("assessment_id,question_ids,status,score,starts_at,deadline_at,created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(30),
    ]);
    if (first.error) return aptitudeDatabaseError("aptitude_attempts", "load your attempts", first.error);
    if (bookmarks.error) return aptitudeDatabaseError("aptitude_bookmarks", "load bookmarks", bookmarks.error);
    if (assessments.error) return aptitudeDatabaseError("aptitude_assessments", "load assessments", assessments.error);
    const rows = [...first.data] as AptitudeAttemptRow[];
    const pages = Math.min(MAX_PAGES, Math.ceil((first.count || 0) / PAGE));
    for (const next of await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, (_, index) => attemptPage(index + 1)))) {
      if (next.error) return aptitudeDatabaseError("aptitude_attempts", "load your attempts", next.error);
      rows.push(...next.data as AptitudeAttemptRow[]);
    }
    return NextResponse.json({ profile: buildAptitudeProfile(rows), bookmarks: bookmarks.data.map((row) => row.question_id), assessments: assessments.data.map(summarizeAssessment) }, noStore);
  });
}
