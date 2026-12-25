import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient, isServerSupabaseConfigured } from "@/lib/supabase/server";
import { InterviewSessionManager, isInterviewPersistenceConfigured } from "@/lib/interview-engine/session-manager";
import { toInterviewReport, type SessionRow } from "@/lib/reports/report-data";

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Interview report was not found." }, { status: 404 });
    if (!isInterviewPersistenceConfigured()) {
      const authorization = _request.headers.get("authorization") || "";
      const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
      let session = await InterviewSessionManager.getAuthorizedInterviewerContext(id, token);
      if (session.status === "completed" && !session.evaluationAttempted) {
        await InterviewSessionManager.evaluateCompletedSession(id, token);
        session = await InterviewSessionManager.getAuthorizedInterviewerContext(id, token);
      }
      if (session.status !== "completed") return NextResponse.json({ error: "Finish the interview before viewing its report." }, { status: 409 });
      const report = toInterviewReport({
        session_id: session.sessionId,
        interview_type: session.interviewType,
        source_label: session.sourceLabel,
        status: session.status,
        started_at: new Date(session.startedAt).toISOString(),
        session_state: session,
      });
      return NextResponse.json({ success: true, report }, { headers: { "Cache-Control": "no-store" } });
    }
    if (!isServerSupabaseConfigured()) return NextResponse.json({ error: "Interview reports require a configured account and database." }, { status: 503 });
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Sign in to view this interview report." }, { status: 401 });
    const authorization = _request.headers.get("authorization") || "";
    const sessionToken = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (sessionToken) {
      try { await InterviewSessionManager.evaluateCompletedSession(id, sessionToken); }
      catch { /* Report scores may be unavailable; session ownership is verified by the query below. */ }
    }
    const { data, error } = await createAdminClient()
      .from("interview_engine_sessions")
      .select("session_id,user_id,interview_type,source_label,status,started_at,updated_at,session_state")
      .eq("session_id", id)
      .eq("user_id", user.id)
      .eq("status", "completed")
      .maybeSingle();
    if (error || !data) return NextResponse.json({ error: "Interview report was not found." }, { status: 404 });
    const admin = createAdminClient();
    const [{ data: codingRows, error: codingError }, { data: monitoringRows, error: monitoringError }] = await Promise.all([
      admin
      .from("coding_submissions")
      .select("submission_id,problem_id,question_index,language,submitted_code,public_tests_passed,public_tests_total,hidden_tests_passed,hidden_tests_total,runtime_ms,memory_kb,submission_status,coding_score,qualitative_feedback,public_test_results,hidden_test_results,created_at")
      .eq("session_id", id)
      .eq("user_id", user.id)
      .order("question_index", { ascending: true }),
      admin.from("interview_monitoring_events")
        .select("event_id,event_type,elapsed_seconds,confidence,candidate_note,created_at")
        .eq("session_id", id).eq("user_id", user.id).order("created_at", { ascending: true }).limit(500),
    ]);
    if (codingError) console.error("[api/reports/:id] coding report lookup failed", { table: "coding_submissions", code: codingError.code || "unknown", message: codingError.message });
    if (monitoringError) console.error("[api/reports/:id] monitoring report lookup failed", { table: "interview_monitoring_events", code: monitoringError.code || "unknown", message: monitoringError.message });
    let coding = null;
    if (codingRows?.length) {
      const { data: problemData } = await createAdminClient().from("coding_problems")
        .select("problem")
        .eq("problem_id", codingRows[0].problem_id)
        .eq("user_id", user.id)
        .maybeSingle();
      const stored = problemData?.problem as { title?: string; difficulty?: string; questions?: Array<{ title?: string; difficulty?: string }> } | undefined;
      const questions = [0, 1].map((questionIndex) => {
        const row = codingRows.find((item) => Number(item.question_index || 0) === questionIndex) || null;
        const question = stored?.questions?.[questionIndex] || (questionIndex === 0 ? stored : undefined);
        return { question_index: questionIndex, problemTitle: question?.title || `Coding question ${questionIndex + 1}`, problemDifficulty: question?.difficulty || (questionIndex === 0 ? "Easy" : "Medium"), submission: row };
      });
      const scored = questions.map((item) => item.submission?.coding_score == null ? null : Number(item.submission.coding_score)).filter((score): score is number => score !== null);
      coding = { questions, overallCodingScore: scored.length === 2 ? Math.round(scored.reduce((sum, score) => sum + score, 0) / scored.length) : null };
    }
    return NextResponse.json({ success: true, report: toInterviewReport(data as SessionRow), coding, monitoring: monitoringError ? null : monitoringRows || [] }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not load this interview report." }, { status: 503 });
  }
}
