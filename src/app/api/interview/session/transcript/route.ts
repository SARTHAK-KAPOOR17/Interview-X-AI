import { NextRequest, NextResponse } from "next/server";
import { InterviewSessionError, InterviewSessionManager } from "@/lib/interview-engine/session-manager";

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid transcript entry." }, { status: 400 });
    const input = body as Record<string, unknown>;
    if (typeof input.sessionId !== "string" || typeof input.text !== "string" || (input.speaker !== "candidate" && input.speaker !== "ai")) {
      return NextResponse.json({ error: "A valid session, speaker and transcript text are required." }, { status: 400 });
    }
    if (input.text.length > 6000) return NextResponse.json({ error: "Transcript entry is too long." }, { status: 413 });
    const authorization = request.headers.get("authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    const session = await InterviewSessionManager.appendLiveTranscript(input.sessionId, token, input.speaker, input.text);
    return NextResponse.json({ success: true, session }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof InterviewSessionError) return NextResponse.json({ error: error.message }, { status: error.statusCode });
    return NextResponse.json({ error: "Could not save the live interview transcript." }, { status: 503 });
  }
}
