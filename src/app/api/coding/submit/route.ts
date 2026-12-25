import { NextRequest, NextResponse } from "next/server";
import { CodingRequestError, requireCodingSession } from "@/lib/coding/session-auth";
import { executeTestCases, getSupportedCodingLanguages } from "@/lib/coding/judge0";
import { getCodingInterviewerFeedback } from "@/lib/coding/interviewer";
import { loadCodingQuestion, selectLanguage } from "@/lib/coding/submission-service";
import { createAdminClient } from "@/lib/supabase/admin";
import { InterviewSessionManager } from "@/lib/interview-engine/session-manager";
import { ApiTiming } from "@/lib/observability/api-timing";
import { limited } from "@/lib/resilience/rate-limit";
import type { CodingCaseResult } from "@/lib/coding/types";

const selectSubmission = "submission_id,created_at,question_index,language,submission_status,coding_score,public_tests_passed,public_tests_total,hidden_tests_passed,hidden_tests_total,runtime_ms,memory_kb,qualitative_feedback,public_test_results,hidden_test_results";

function submissionPayload(row: Record<string, unknown>) {
  const publicResults = (row.public_test_results || []) as CodingCaseResult[];
  const hiddenResults = (row.hidden_test_results || []) as CodingCaseResult[];
  const feedback = row.qualitative_feedback && typeof row.qualitative_feedback === "object" ? row.qualitative_feedback : null;
  return {
    submissionId: row.submission_id,
    createdAt: row.created_at,
    questionIndex: Number(row.question_index || 0),
    language: row.language,
    status: row.submission_status,
    codingScore: row.coding_score === null ? null : Number(row.coding_score),
    publicResults,
    hiddenResults,
    publicTestsPassed: Number(row.public_tests_passed || 0),
    publicTestsTotal: Number(row.public_tests_total || 0),
    hiddenTestsPassed: Number(row.hidden_tests_passed || 0),
    hiddenTestsTotal: Number(row.hidden_tests_total || 0),
    runtimeMs: row.runtime_ms === null ? null : Number(row.runtime_ms),
    memoryKb: row.memory_kb === null ? null : Number(row.memory_kb),
    interviewerFeedback: feedback,
  };
}

export async function POST(request: NextRequest) {
  const timing = new ApiTiming("POST /api/coding/submit");
  try {
    if (Number(request.headers.get("content-length") || "0") > 30000) return NextResponse.json({ error: "Coding submission exceeds the 30 KB limit." }, { status: 413 });
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid coding submission." }, { status: 400 });
    const input = body as Record<string, unknown>;
    if (input.questionIndex !== 0 && input.questionIndex !== 1) return NextResponse.json({ error: "Question index must be 0 or 1." }, { status: 400 });
    const questionIndex = input.questionIndex;
    const authorization = request.headers.get("authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    const { session, userId } = await timing.measure("session_authorization", () => requireCodingSession(request, input.sessionId, { allowAfterCodingRound: true, allowExpired: true }));
    const admin = createAdminClient();
    const { data: previous, error: previousError } = await admin.from("coding_submissions").select(selectSubmission)
      .eq("session_id", session.sessionId).eq("user_id", userId).eq("question_index", questionIndex).maybeSingle();
    if (previousError) throw new Error("Could not check whether this assessment question was already submitted.");

    const loadQuestion = async () => {
      const [codingData, languages] = await Promise.all([
        timing.measure("problem_load", () => loadCodingQuestion(session.sessionId, userId, questionIndex)),
        timing.measure("judge0_language_discovery", () => getSupportedCodingLanguages()),
      ]);
      const language = selectLanguage(languages, previous?.language || input.language);
      return { codingData, language };
    };
    const { codingData, language } = await loadQuestion();
    const question = codingData.question;
    const completeAssessment = async (rows: Record<string, unknown>[]) => {
      const savedRows = rows.map((row) => submissionPayload(row));
      const allSubmitted = [0, 1].every((index) => savedRows.some((item) => item.questionIndex === index));
      if (!allSubmitted) return { assessmentComplete: false, nextQuestionIndex: savedRows.some((item) => item.questionIndex === 1) ? 0 : 1 };
      const summaries = savedRows.sort((a, b) => a.questionIndex - b.questionIndex).map((item) => {
        const title = codingData.assessment.questions[item.questionIndex]?.title || `Question ${item.questionIndex + 1}`;
        return `Q${item.questionIndex + 1} ${title}: ${item.status}; score ${item.codingScore === null ? "Not scored" : `${item.codingScore}/100`}; public ${item.publicTestsPassed}/${item.publicTestsTotal}; hidden ${item.hiddenTestsPassed}/${item.hiddenTestsTotal}; runtime ${item.runtimeMs === null ? "unavailable" : `${item.runtimeMs}ms`}; memory ${item.memoryKb === null ? "unavailable" : `${item.memoryKb}KB`}.`;
      });
      if (session.codingAssessmentCompletedAt) return { assessmentComplete: true, session };
      const totals = savedRows.reduce((result, item) => ({ publicPassed: result.publicPassed + item.publicTestsPassed, publicTotal: result.publicTotal + item.publicTestsTotal, hiddenPassed: result.hiddenPassed + item.hiddenTestsPassed, hiddenTotal: result.hiddenTotal + item.hiddenTestsTotal }), { publicPassed: 0, publicTotal: 0, hiddenPassed: 0, hiddenTotal: 0 });
      const latest = savedRows[savedRows.length - 1];
      const completion = await timing.measure("session_assessment_completion", () => InterviewSessionManager.completeCodingRound(session.sessionId, token, {
        outcome: "submitted", language: "multi-language assessment", status: "submitted", assessmentSummary: summaries.join(" "),
        publicTestsPassed: totals.publicPassed, publicTestsTotal: totals.publicTotal, hiddenTestsPassed: totals.hiddenPassed, hiddenTestsTotal: totals.hiddenTotal,
        codingScore: savedRows.every((item) => item.codingScore !== null) ? Math.round(savedRows.reduce((sum, item) => sum + item.codingScore!, 0) / savedRows.length) : null,
        feedback: savedRows.map((item) => (item.interviewerFeedback as { message?: string } | null)?.message).filter(Boolean).join(" ").slice(0, 600),
      }));
      return { assessmentComplete: true, ...completion, nextRoundName: completion.nextRoundName, lastQuestionStatus: latest.status };
    };

    if (previous) {
      const { data: allRows, error: rowsError } = await admin.from("coding_submissions").select(selectSubmission).eq("session_id", session.sessionId).eq("user_id", userId);
      if (rowsError) throw new Error("Could not load saved assessment results.");
      const completion = await completeAssessment((allRows || []) as Record<string, unknown>[]);
      return timing.finish(NextResponse.json({ ...submissionPayload(previous as Record<string, unknown>), alreadySubmitted: true, ...completion }, { headers: { "Cache-Control": "no-store" } }));
    }

    const codingDeadline = session.codingRoundActivation?.endsAt;
    if (!codingDeadline || Date.now() >= codingDeadline) return NextResponse.json({ error: "The shared coding-assessment timer has expired. This question was not submitted." }, { status: 409 });
    if (typeof input.code !== "string" || input.code.trim().length === 0 || input.code.length > 20000) return NextResponse.json({ error: "Code must contain 1 to 20,000 characters." }, { status: 400 });
    const tooMany = await limited("interview-code-submit", userId, "Submission rate limit reached.");
    if (tooMany) return tooMany;
    const explanation = typeof input.explanation === "string" ? input.explanation.slice(0, 2000) : "";
    if (!language) return NextResponse.json({ error: "That language is not supported by the configured Judge0 instance." }, { status: 400 });
    const harness = question.executionHarnesses[language.key];
    if (!harness) return NextResponse.json({ error: "This language has no execution runner for this question." }, { status: 409 });
    const [publicResults, hiddenResults] = await Promise.all([
      timing.measure("judge0_public_tests", () => executeTestCases(language, input.code as string, harness, question.publicTests, 3, true, 3)),
      timing.measure("judge0_hidden_tests", () => executeTestCases(language, input.code as string, harness, question.hiddenTests, 3, false, 3)),
    ]);
    const allResults = [...publicResults, ...hiddenResults];
    const providerFailed = allResults.some((result) => result.status === "Provider Error" || result.status.includes("Provider Timeout") || result.status === "Harness Error");
    if (providerFailed) return NextResponse.json({ error: "Judge0 could not complete every public and hidden test. No score was recorded; retry while the shared assessment timer is active." }, { status: 503 });
    let interviewerFeedback = null;
    try {
      interviewerFeedback = await timing.measure("gemini_qualitative_evaluation", () => getCodingInterviewerFeedback({ problem: question, language, code: input.code as string, explanation, publicResults, hiddenPassed: hiddenResults.filter((result) => result.passed).length, hiddenTotal: hiddenResults.length }));
    } catch (error) { console.error("[coding-interviewer] question feedback unavailable", { questionIndex, name: error instanceof Error ? error.name : "UnknownError" }); }
    const passed = allResults.filter((result) => result.passed).length;
    const ratio = allResults.length ? passed / allResults.length : 0;
    const rubric = interviewerFeedback?.rubric;
    const qualitativeScore = rubric ? rubric.problemUnderstanding.score + rubric.approach.score + rubric.complexity.score + rubric.codeQuality.score : 0;
    const codingScore = interviewerFeedback ? Math.round(qualitativeScore + ratio * 50) : null;
    const allPassed = passed === allResults.length && allResults.length > 0;
    const statusText = allResults.find((result) => !result.passed)?.status || "Accepted";
    const submissionStatus = allPassed ? "passed" : /compilation/i.test(statusText) ? "compile_error" : /memory limit/i.test(statusText) ? "memory_limit" : /time limit/i.test(statusText) ? "time_limit" : /runtime|signal|non-zero exit/i.test(statusText) ? "runtime_error" : "failed";
    const runtimeMs = allResults.some((result) => result.runtimeMs === null) ? null : allResults.reduce((sum, result) => sum + (result.runtimeMs || 0), 0);
    const memoryKb = allResults.some((result) => result.memoryKb === null) ? null : Math.max(...allResults.map((result) => result.memoryKb || 0));
    const hiddenSummary = hiddenResults.map(({ index, passed: didPass, status, runtimeMs: runtime, memoryKb: memory }) => ({ index, passed: didPass, status, runtimeMs: runtime, memoryKb: memory }));
    const { data: saved, error: saveError } = await timing.measure("submission_db_insert", () => admin.from("coding_submissions").insert({
      session_id: session.sessionId, user_id: userId, problem_id: codingData.problemId, question_index: questionIndex,
      language: language.key, submitted_code: input.code, public_tests_passed: publicResults.filter((result) => result.passed).length,
      public_tests_total: publicResults.length, hidden_tests_passed: hiddenResults.filter((result) => result.passed).length,
      hidden_tests_total: hiddenResults.length, runtime_ms: runtimeMs, memory_kb: memoryKb, submission_status: submissionStatus,
      coding_score: codingScore, qualitative_feedback: interviewerFeedback || {}, public_test_results: publicResults, hidden_test_results: hiddenSummary,
    }).select(selectSubmission).single());
    if (saveError || !saved) {
      if (saveError?.code === "23505") {
        const { data: winner } = await admin.from("coding_submissions").select(selectSubmission).eq("session_id", session.sessionId).eq("user_id", userId).eq("question_index", questionIndex).maybeSingle();
        if (winner) {
          const { data: allRows } = await admin.from("coding_submissions").select(selectSubmission).eq("session_id", session.sessionId).eq("user_id", userId);
          return timing.finish(NextResponse.json({ ...submissionPayload(winner as Record<string, unknown>), alreadySubmitted: true, ...(await completeAssessment((allRows || []) as Record<string, unknown>[])) }, { headers: { "Cache-Control": "no-store" } }));
        }
      }
      if (saveError) console.error("[coding-submission-db] insert failed", { table: "coding_submissions", operation: "insert question result", code: saveError.code || "unknown", message: saveError.message });
      return NextResponse.json({ error: "Execution finished, but this question's result could not be saved." }, { status: 503 });
    }
    const { data: allRows, error: rowsError } = await admin.from("coding_submissions").select(selectSubmission).eq("session_id", session.sessionId).eq("user_id", userId);
    if (rowsError) throw new Error("Submission was saved, but assessment progress could not be loaded.");
    const completion = await completeAssessment((allRows || []) as Record<string, unknown>[]);
    return timing.finish(NextResponse.json({ ...submissionPayload(saved as Record<string, unknown>), ...completion }, { headers: { "Cache-Control": "no-store" } }));
  } catch (error) {
    if (error instanceof CodingRequestError) return timing.finish(NextResponse.json({ error: error.message }, { status: error.status }));
    console.error("[api/coding/submit] failed", { name: error instanceof Error ? error.name : "UnknownError", message: error instanceof Error ? error.message : "unknown" });
    return timing.finish(NextResponse.json({ error: error instanceof Error ? error.message : "Code submission failed." }, { status: 503 }));
  }
}
