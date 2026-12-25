import { connection, NextRequest, NextResponse } from "next/server";
import { CodingRequestError, requireCodingSession } from "@/lib/coding/session-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { ApiTiming } from "@/lib/observability/api-timing";

const submissionColumns = "submission_id,question_index,language,submitted_code,submission_status,coding_score,public_tests_passed,public_tests_total,hidden_tests_passed,hidden_tests_total,runtime_ms,memory_kb,qualitative_feedback,public_test_results,hidden_test_results,created_at";

export async function GET(request: NextRequest) {
  const timing = new ApiTiming("GET /api/coding/progress");
  await connection();
  try {
    const sessionId = request.nextUrl.searchParams.get("sessionId");
    const { session, userId } = await timing.measure("session_authorization", () => requireCodingSession(request, sessionId, { allowAfterCodingRound: true, allowExpired: true }));
    const { data, error } = await timing.measure("submission_progress_read", () => createAdminClient().from("coding_submissions")
      .select(submissionColumns)
      .eq("session_id", session.sessionId)
      .eq("user_id", userId)
      .order("question_index", { ascending: true }));
    if (error) {
      console.error("[api/coding/progress] restore query failed", { table: "coding_submissions", operation: "select", code: error.code || "unknown", message: error.message });
      const migrationMissing = error.code === "42703" && /question_index/i.test(error.message);
      const tableMissing = error.code === "42P01";
      const message = migrationMissing
        ? "The two-question coding migration is not applied. Apply supabase/migrations/20261128060000_two_question_coding_assessment.sql to restore per-question progress. Your saved problem and local drafts are still available."
        : tableMissing
          ? "Coding submission storage is missing. Apply the coding interview database migrations before restoring saved submissions."
          : "Could not restore saved coding submissions. The problem statement and local drafts are still available; retry progress restoration.";
      return timing.finish(NextResponse.json({ error: message, ...(process.env.NODE_ENV === "development" ? { detail: `${error.code || "unknown"}: ${error.message}` } : {}) }, { status: 503 }));
    }
    const submissions = (data || []).map((row) => ({
      submissionId: row.submission_id,
      questionIndex: Number(row.question_index) as 0 | 1,
      language: row.language,
      submittedCode: row.submitted_code,
      status: row.submission_status,
      codingScore: row.coding_score === null ? null : Number(row.coding_score),
      publicTestsPassed: Number(row.public_tests_passed || 0),
      publicTestsTotal: Number(row.public_tests_total || 0),
      hiddenTestsPassed: Number(row.hidden_tests_passed || 0),
      hiddenTestsTotal: Number(row.hidden_tests_total || 0),
      runtimeMs: row.runtime_ms === null ? null : Number(row.runtime_ms),
      memoryKb: row.memory_kb === null ? null : Number(row.memory_kb),
      publicResults: row.public_test_results || [],
      // Preserve only the non-reversible hidden-test outcome summary.
      hiddenResults: Array.isArray(row.hidden_test_results) ? row.hidden_test_results.map((result) => {
        if (!result || typeof result !== "object") return null;
        const value = result as Record<string, unknown>;
        return { index: value.index, passed: value.passed, status: value.status, runtimeMs: value.runtimeMs, memoryKb: value.memoryKb };
      }).filter(Boolean) : [],
      interviewerFeedback: row.qualitative_feedback || null,
    }));
    return timing.finish(NextResponse.json({ submissions }, { headers: { "Cache-Control": "no-store" } }));
  } catch (error) {
    if (error instanceof CodingRequestError) return timing.finish(NextResponse.json({ error: error.message }, { status: error.status }));
    console.error("[api/coding/progress] failed", { name: error instanceof Error ? error.name : "UnknownError", message: error instanceof Error ? error.message : "unknown" });
    return timing.finish(NextResponse.json({ error: "Could not restore coding progress. Retry this operation; the problem statement remains available." }, { status: 503 }));
  }
}
