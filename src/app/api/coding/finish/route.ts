import { NextRequest, NextResponse } from "next/server";
import { CodingRequestError, requireCodingSession } from "@/lib/coding/session-auth";
import { InterviewSessionManager } from "@/lib/interview-engine/session-manager";
import { ApiTiming } from "@/lib/observability/api-timing";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  const timing = new ApiTiming("POST /api/coding/finish");
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid coding-round request." }, { status: 400 });
    const input = body as Record<string, unknown>;
    const authorization = request.headers.get("authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    const { session, userId } = await timing.measure("session_authorization", () => requireCodingSession(request, input.sessionId, { allowAfterCodingRound: true, allowExpired: true }));
    const outcome = input.outcome === "returned" ? "returned" : "time_expired";
    if (outcome === "time_expired" && (!session.codingRoundActivation || Date.now() < session.codingRoundActivation.endsAt)) {
      return NextResponse.json({ error: "The shared coding assessment timer has not expired." }, { status: 409 });
    }
    const [{ data: rows }, { data: assessmentRow }] = await Promise.all([createAdminClient().from("coding_submissions")
      .select("question_index,language,submission_status,coding_score,public_tests_passed,public_tests_total,hidden_tests_passed,hidden_tests_total")
      .eq("session_id", session.sessionId).order("question_index", { ascending: true }),
      createAdminClient().from("coding_problems").select("problem").eq("session_id", session.sessionId).eq("user_id", userId).maybeSingle()]);
    const questions = (assessmentRow?.problem as { questions?: Array<{ title?: string }> } | undefined)?.questions || [];
    const assessmentSummary = (rows || []).map((row) => {
      const index = Number(row.question_index || 0);
      const title = questions[index]?.title || `Question ${index + 1}`;
      return `Question ${index + 1} ${title}: ${row.submission_status}; score ${row.coding_score === null ? "Not scored" : `${row.coding_score}/100`}; public ${row.public_tests_passed}/${row.public_tests_total}; hidden ${row.hidden_tests_passed}/${row.hidden_tests_total}.`;
    }).join(" ");
    const result = await timing.measure("session_round_completion", () => InterviewSessionManager.completeCodingRound(session.sessionId, token, { outcome, assessmentSummary }));
    return timing.finish(NextResponse.json({ success: true, ...result }, { headers: { "Cache-Control": "no-store" } }));
  } catch (error) {
    if (error instanceof CodingRequestError) return timing.finish(NextResponse.json({ error: error.message }, { status: error.status }));
    console.error("[api/coding/finish] failed", { name: error instanceof Error ? error.name : "UnknownError" });
    return timing.finish(NextResponse.json({ error: "The coding round could not be completed." }, { status: 503 }));
  }
}
