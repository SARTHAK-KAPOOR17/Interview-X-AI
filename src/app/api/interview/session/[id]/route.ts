import { NextRequest, NextResponse } from "next/server";
import { InterviewSessionError, InterviewSessionManager } from "@/lib/interview-engine/session-manager";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const authorization = request.headers.get("authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    const session = await InterviewSessionManager.getAuthorizedSession(id, token);
    return NextResponse.json({
      success: true,
      session,
      serverNow: Date.now(),
      activeRound: session.activePlan.rounds[session.currentRoundIndex],
      currentQuestion: session.activePlan.rounds[session.currentRoundIndex]?.questions[session.currentQuestionIndex],
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof InterviewSessionError) return NextResponse.json({ error: error.message }, { status: error.statusCode });
    return NextResponse.json({ error: "Could not recover this interview session." }, { status: 503 });
  }
}
