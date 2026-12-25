import { NextRequest, NextResponse } from "next/server";
import { InterviewSessionError, InterviewSessionManager } from "@/lib/interview-engine/session-manager";
import { GeminiService } from "@/lib/gemini";

function readToken(request: NextRequest) {
  const authorization = request.headers.get("authorization") || "";
  return authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
}

export async function POST(request: NextRequest) {
  try {
    const contentLength = Number(request.headers.get("content-length") || "0");
    if (contentLength > 12_000) return NextResponse.json({ error: "Answer payload is too large." }, { status: 413 });
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    const input = body as Record<string, unknown>;
    const sessionId = typeof input.sessionId === "string" ? input.sessionId : "";
    const answer = typeof input.candidateResponseText === "string"
      ? input.candidateResponseText
      : typeof input.candidateSpeechText === "string" ? input.candidateSpeechText : "";
    const questionId = typeof input.questionId === "string" ? input.questionId : undefined;
    const result = await InterviewSessionManager.processCandidateTurn(sessionId, readToken(request), answer, questionId);
    return NextResponse.json({
      success: true,
      aiResponseText: result.aiResponseText,
      isFollowUp: result.isFollowUp,
      isRoundTransition: result.isRoundTransition,
      isInterviewConcluded: result.isInterviewConcluded,
      adaptedDifficulty: result.adaptedDifficulty,
      session: result.session,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof InterviewSessionError) return NextResponse.json({ error: error.message }, { status: error.statusCode });
    const safe = GeminiService.sanitizeError(error);
    const message = safe.code === "GEMINI_ERROR"
      ? "Gemini returned an unusable interview response. Please retry your answer."
      : safe.message;
    return NextResponse.json({ error: message, code: safe.code }, { status: safe.status >= 500 ? 502 : safe.status });
  }
}
