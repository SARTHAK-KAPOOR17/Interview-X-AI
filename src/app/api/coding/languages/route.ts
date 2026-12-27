import { connection, NextRequest, NextResponse } from "next/server";
import { CodingRequestError, requireCodingSession } from "@/lib/coding/session-auth";
import { getSupportedCodingLanguages } from "@/lib/coding/judge0";
import { TEMPLATE_CODING_LANGUAGES } from "@/lib/coding/problem-service";
import { ApiTiming } from "@/lib/observability/api-timing";

const supportedKeys = new Set(TEMPLATE_CODING_LANGUAGES.map((language) => language.key));

export async function GET(request: NextRequest) {
  const timing = new ApiTiming("GET /api/coding/languages");
  await connection();
  try {
    const sessionId = request.nextUrl.searchParams.get("sessionId");
    await timing.measure("session_authorization", () => requireCodingSession(request, sessionId));
    const languages = await timing.measure("judge0_language_discovery", () => getSupportedCodingLanguages());
    const runnable = languages.filter((language) => supportedKeys.has(language.key));
    if (!runnable.length) return timing.finish(NextResponse.json({ error: "The code server offers no language that this interview can use." }, { status: 503 }));
    return timing.finish(NextResponse.json({ languages: runnable }, { headers: { "Cache-Control": "no-store" } }));
  } catch (error) {
    if (error instanceof CodingRequestError) return timing.finish(NextResponse.json({ error: error.message }, { status: error.status }));
    const timedOut = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    console.error("[api/coding/languages] Judge0 discovery failed", { name: error instanceof Error ? error.name : "UnknownError", message: error instanceof Error ? error.message : "unknown" });
    return timing.finish(NextResponse.json({ error: timedOut
      ? "The languages took too long to load. Your problem is still here. Try again."
      : "The code server is off, so code cannot run right now. Your problem is still here." }, { status: 503 }));
  }
}
