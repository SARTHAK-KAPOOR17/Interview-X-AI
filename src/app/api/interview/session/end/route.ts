import { after, NextRequest, NextResponse } from "next/server";
import { InterviewSessionError, InterviewSessionManager } from "@/lib/interview-engine/session-manager";
import { askForScore } from "@/lib/queue/publish";
import { ApiTiming } from "@/lib/observability/api-timing";

export async function POST(request: NextRequest) {
  const timing = new ApiTiming("POST /api/interview/end");
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    const sessionId = typeof (body as Record<string, unknown>).sessionId === "string" ? (body as Record<string, unknown>).sessionId as string : "";
    const authorization = request.headers.get("authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    const session = await timing.measure("session_finalize_and_persist", () => InterviewSessionManager.endSession(sessionId, token));
    after(() => askForScore(session.sessionId));
    return timing.finish(NextResponse.json({ success: true, session }, { headers: { "Cache-Control": "no-store" } }));
  } catch (error) {
    if (error instanceof InterviewSessionError) return timing.finish(NextResponse.json({ error: error.message }, { status: error.statusCode }));
    return timing.finish(NextResponse.json({ error: "Could not end the interview." }, { status: 503 }));
  }
}
