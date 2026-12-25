import { connection, NextRequest, NextResponse } from "next/server";
import { CodingRequestError, requireCodingSession } from "@/lib/coding/session-auth";
import { buildCodingAssessment, isStoredCodingAssessment, problemForCandidate, TEMPLATE_CODING_LANGUAGES } from "@/lib/coding/problem-service";
import { createAdminClient } from "@/lib/supabase/admin";
import { ApiTiming } from "@/lib/observability/api-timing";
import type { CodingProblem } from "@/lib/coding/types";

class CodingProblemLoadError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

export async function GET(request: NextRequest) {
  const timing = new ApiTiming("GET /api/coding/problem");
  await connection();
  try {
    const sessionId = request.nextUrl.searchParams.get("sessionId");
    const questionIndex = Number(request.nextUrl.searchParams.get("questionIndex") || 0);
    if (!Number.isInteger(questionIndex) || questionIndex < 0 || questionIndex > 1) return NextResponse.json({ error: "Question index must be 0 or 1." }, { status: 400 });
    const { session, userId } = await timing.measure("session_authorization", () => requireCodingSession(request, sessionId));
    const admin = createAdminClient();
    const { data: saved, error: readError } = await timing.measure("assessment_db_read", () => admin.from("coding_problems").select("problem_id,problem").eq("session_id", session.sessionId).eq("user_id", userId).maybeSingle());
    if (readError) {
      console.error("[api/coding/problem] assessment lookup failed", { table: "coding_problems", code: readError.code || "unknown", message: readError.message });
      throw new CodingProblemLoadError("Could not load this interview's saved coding assessment. Retry; no new problem was created.", 503);
    }
    let assessment = saved?.problem && isStoredCodingAssessment(saved.problem) ? saved.problem : null;
    if (!assessment) {
      const legacyQuestion = saved?.problem && !isStoredCodingAssessment(saved.problem) ? saved.problem as CodingProblem : undefined;
      // Stable ID plus the table's unique session constraint makes retries safe.
      // Problem content comes from local validated templates; no Gemini/Judge0 call
      // is needed to prepare or persist the problem statement.
      assessment = buildCodingAssessment(session, TEMPLATE_CODING_LANGUAGES, legacyQuestion, saved?.problem_id || session.sessionId);
      if (saved) {
        const { error: updateError } = await timing.measure("assessment_db_upgrade", () => admin.from("coding_problems").update({ problem: assessment }).eq("session_id", session.sessionId).eq("user_id", userId));
        if (updateError) {
          console.error("[api/coding/problem] assessment upgrade failed", { table: "coding_problems", operation: "update", code: updateError.code || "unknown", message: updateError.message });
          throw new CodingProblemLoadError("Could not save the coding assessment update. Your existing saved assessment was left intact; retry or contact support.", 503);
        }
      } else {
        const { error: insertError } = await timing.measure("assessment_db_insert", () => admin.from("coding_problems").insert({
          problem_id: assessment!.assessmentId,
          session_id: session.sessionId,
          user_id: userId,
          problem: assessment,
        }));
        if (insertError) {
          const { data: winner, error: winnerError } = await admin.from("coding_problems").select("problem_id,problem").eq("session_id", session.sessionId).eq("user_id", userId).maybeSingle();
          if (!winner?.problem || !isStoredCodingAssessment(winner.problem)) {
            console.error("[api/coding/problem] assessment insert failed", { table: "coding_problems", operation: "insert", code: insertError.code || "unknown", message: insertError.message, recoveryCode: winnerError?.code || "none" });
            throw new CodingProblemLoadError("Could not save the coding assessment. The interview is still active; retry to load the same assessment.", 503);
          }
          assessment = winner.problem;
        }
      }
    }
    const question = assessment.questions[questionIndex];
    const activation = session.codingRoundActivation;
    const startedAt = session.startedAt;
    const interviewDeadlineAt = startedAt + session.totalDurationMinutes * 60_000;
    if (!activation) throw new CodingRequestError("The coding assessment is not active yet.", 409);
    return timing.finish(NextResponse.json({
      assessmentId: assessment.assessmentId,
      questionIndex,
      questionCount: assessment.questions.length,
      question: problemForCandidate(question),
      codingDeadlineAt: activation.endsAt,
      interviewDeadlineAt,
      serverNow: Date.now(),
    }, { headers: { "Cache-Control": "no-store" } }));
  } catch (error) {
    if (error instanceof CodingRequestError) return timing.finish(NextResponse.json({ error: error.message }, { status: error.status }));
    if (error instanceof CodingProblemLoadError) return timing.finish(NextResponse.json({ error: error.message }, { status: error.status }));
    console.error("[api/coding/problem] failed", { name: error instanceof Error ? error.name : "UnknownError", message: error instanceof Error ? error.message : "unknown" });
    return timing.finish(NextResponse.json({ error: "Could not prepare the coding assessment due to a server error. Your interview remains active; retry loading the problem." }, { status: 503 }));
  }
}
