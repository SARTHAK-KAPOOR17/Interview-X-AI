import { NextRequest, NextResponse } from "next/server";
import { CodingRequestError, requireCodingSession } from "@/lib/coding/session-auth";
import { executeCustomInput, executeTestCases, getSupportedCodingLanguages } from "@/lib/coding/judge0";
import { loadCodingQuestion, selectLanguage } from "@/lib/coding/submission-service";
import { ApiTiming } from "@/lib/observability/api-timing";
import { limited } from "@/lib/resilience/rate-limit";

export async function POST(request: NextRequest) {
  const timing = new ApiTiming("POST /api/coding/run");
  try {
    if (Number(request.headers.get("content-length") || "0") > 30000) return NextResponse.json({ error: "Coding request exceeds the 30 KB limit." }, { status: 413 });
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid coding request." }, { status: 400 });
    const input = body as Record<string, unknown>;
    const { session, userId, round, roundIndex } = await timing.measure("session_authorization", () => requireCodingSession(request, input.sessionId));
    const questionIndex = input.questionIndex;
    if (questionIndex !== 0 && questionIndex !== 1) return NextResponse.json({ error: "Question index must be 0 or 1." }, { status: 400 });
    const tooMany = await limited("interview-code-run", userId, "Execution rate limit reached.");
    if (tooMany) return tooMany;
    if (typeof input.code !== "string" || input.code.trim().length === 0 || input.code.length > 20000) return NextResponse.json({ error: "Code must contain 1 to 20,000 characters." }, { status: 400 });
    if ("customInput" in input && typeof input.customInput !== "string") return NextResponse.json({ error: "Custom input must be a JSON string." }, { status: 400 });
    const [codingData, languages] = await Promise.all([
      timing.measure("problem_load", () => loadCodingQuestion(session.sessionId, userId, questionIndex)),
      timing.measure("judge0_language_discovery", () => getSupportedCodingLanguages()),
    ]);
    const language = selectLanguage(languages, input.language);
    if (!language) return NextResponse.json({ error: "That language is not supported by the configured Judge0 instance." }, { status: 400 });
    const { question } = codingData;
    const harness = question.executionHarnesses[language.key];
    if (!harness) return NextResponse.json({ error: "This language has no execution runner for the current problem." }, { status: 409 });
    if (typeof input.customInput === "string") {
      if (input.customInput.length > 4000) return NextResponse.json({ error: "Custom JSON input cannot exceed 4,000 characters." }, { status: 413 });
      const customResult = await timing.measure("judge0_custom_execution", () => executeCustomInput(language, input.code as string, harness, input.customInput as string));
      return timing.finish(NextResponse.json({ customResult }, { headers: { "Cache-Control": "no-store" } }));
    }
    const results = await timing.measure("judge0_public_tests", () => executeTestCases(language, input.code as string, harness, question.publicTests, 3, true));
    const roundEndsAt = session.codingRoundActivation
      ? session.codingRoundActivation.endsAt
      : session.startedAt + session.activePlan.rounds.slice(0, roundIndex + 1).reduce((sum, item) => sum + item.duration, 0) * 60_000;
    return timing.finish(NextResponse.json({ questionIndex, results, passed: results.filter((result) => result.passed).length, total: results.length, roundEndsAt, roundDurationMinutes: round.duration }, { headers: { "Cache-Control": "no-store" } }));
  } catch (error) {
    if (error instanceof CodingRequestError) return timing.finish(NextResponse.json({ error: error.message }, { status: error.status }));
    console.error("[api/coding/run] failed", { name: error instanceof Error ? error.name : "UnknownError", message: error instanceof Error ? error.message : "unknown" });
    return timing.finish(NextResponse.json({ error: error instanceof Error ? error.message : "Code execution failed." }, { status: 503 }));
  }
}
