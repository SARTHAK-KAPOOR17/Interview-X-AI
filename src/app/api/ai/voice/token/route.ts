import { NextRequest, NextResponse } from "next/server";
import { GeminiService } from "@/lib/gemini";
import { RECORD_ANSWER_TOOL } from "@/lib/interview-engine/adaptive";
import { buildInterviewerInstruction } from "@/lib/interview-engine/interviewer-prompt";
import { InterviewSessionError, InterviewSessionManager } from "@/lib/interview-engine/session-manager";

/** Mint an ephemeral Gemini Live token for one capability-authorized session. */
export async function POST(request: NextRequest) {
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: { message: "A valid interview session is required." } }, { status: 400 });
    }
    const body = parsed as Record<string, unknown>;
    const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
    if (!sessionId) return NextResponse.json({ error: { message: "An active interview session is required." } }, { status: 400 });
    const authorization = request.headers.get("authorization") || "";
    const sessionToken = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";

    let session;
    try {
      session = await InterviewSessionManager.getAuthorizedInterviewerContext(sessionId, sessionToken);
    } catch (error) {
      if (error instanceof InterviewSessionError) return NextResponse.json({ error: { message: error.message } }, { status: error.statusCode });
      return NextResponse.json({ error: { message: "Interview session authorization failed." } }, { status: 404 });
    }
    if (session.status !== "in_progress") return NextResponse.json({ error: { message: "This interview session has ended." } }, { status: 409 });

    const round = session.activePlan.rounds[session.currentRoundIndex];
    const elapsedSeconds = session.elapsedSeconds;
    const sectionStartSeconds = session.activePlan.rounds.slice(0, session.currentRoundIndex).reduce((sum, item) => sum + item.duration * 60, 0);
    const sectionRemainingSeconds = Math.max(0, Math.ceil(sectionStartSeconds + (round?.duration || 0) * 60 - elapsedSeconds));
    const systemInstruction = buildInterviewerInstruction(session, sectionRemainingSeconds);

    const allowedVoices = ["Aoede", "Charon", "Fenrir", "Kore", "Puck"];
    const requestedVoice = body.voiceName;
    const voiceName = typeof requestedVoice === "string" && allowedVoices.includes(requestedVoice) ? requestedVoice : "Aoede";
    const result = await GeminiService.createLiveEphemeralToken({
      systemInstruction,
      voiceName,
      functions: [RECORD_ANSWER_TOOL],
      uses: 10,
      expireMinutes: Math.min(Math.max(session.totalDurationMinutes + 15, 30), 120),
    });

    return NextResponse.json({ success: true, token: result.token, model: result.model, expiresAt: result.expiresAt, startLevel: session.startLevel || 2, answerNotes: session.answerNotes || [] });
  } catch (error: unknown) {
    const sanitized = GeminiService.sanitizeError(error);
    return NextResponse.json({
      success: false,
      error: { code: sanitized.code, message: sanitized.message, suggestion: sanitized.suggestion },
    }, { status: sanitized.status });
  }
}
