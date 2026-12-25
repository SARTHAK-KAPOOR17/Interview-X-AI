import { NextRequest, NextResponse } from "next/server";
import { CodingRequestError, requireCodingSession } from "@/lib/coding/session-auth";
import { getSupportedCodingLanguages } from "@/lib/coding/judge0";
import { validateSelectedCodingRunner } from "@/lib/coding/problem-service";
import { loadCodingQuestion, selectLanguage } from "@/lib/coding/submission-service";
import { ApiTiming } from "@/lib/observability/api-timing";

export async function POST(request: NextRequest) {
  const timing = new ApiTiming("POST /api/coding/validate-language");
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return timing.finish(NextResponse.json({ error: "Invalid language validation request." }, { status: 400 }));
    }
    const input = body as Record<string, unknown>;
    if (input.questionIndex !== 0 && input.questionIndex !== 1) {
      return timing.finish(NextResponse.json({ error: "Question index must be 0 or 1." }, { status: 400 }));
    }
    const { session, userId } = await timing.measure("session_authorization", () => requireCodingSession(request, input.sessionId));
    const [codingData, languages] = await Promise.all([
      timing.measure("problem_load", () => loadCodingQuestion(session.sessionId, userId, input.questionIndex)),
      timing.measure("judge0_language_discovery", () => getSupportedCodingLanguages()),
    ]);
    const language = selectLanguage(languages, input.language);
    if (!language) return timing.finish(NextResponse.json({ error: "That language is not available in the configured Judge0 instance." }, { status: 400 }));
    const result = await timing.measure("selected_runner_validation", () => validateSelectedCodingRunner(
      session,
      codingData.question,
      language,
      input.questionIndex as 0 | 1,
    ));
    if (!result.valid) {
      return timing.finish(NextResponse.json({ valid: false, cached: result.cached, skipped: result.skipped, error: "Judge0 could not compile and run this question's reference runner in the selected language. Choose another language or retry shortly." }, { status: 422 }));
    }
    return timing.finish(NextResponse.json({ valid: true, cached: result.cached, skipped: result.skipped }, { headers: { "Cache-Control": "no-store" } }));
  } catch (error) {
    if (error instanceof CodingRequestError) return timing.finish(NextResponse.json({ error: error.message }, { status: error.status }));
    const timedOut = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    console.error("[api/coding/validate-language] failed", { name: error instanceof Error ? error.name : "UnknownError", message: error instanceof Error ? error.message : "unknown" });
    return timing.finish(NextResponse.json({ error: timedOut
      ? "Judge0 did not respond while checking this language. Problem text is ready; retry the language check."
      : "Could not verify this Judge0 runner. Problem text is ready; retry the language check or run your code to see the actual compiler result." }, { status: 503 }));
  }
}
