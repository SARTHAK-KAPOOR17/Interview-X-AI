import { NextRequest, NextResponse } from "next/server";
import { InterviewSessionError, InterviewSessionManager } from "@/lib/interview-engine/session-manager";

/** Save the interviewer's private grade of one answer. */
export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid answer note." }, { status: 400 });
    const { sessionId, answer } = body as Record<string, unknown>;
    if (typeof sessionId !== "string") return NextResponse.json({ error: "A valid session is required." }, { status: 400 });
    const authorization = request.headers.get("authorization") || "";
    await InterviewSessionManager.recordAnswer(sessionId, authorization.startsWith("Bearer ") ? authorization.slice(7) : "", answer);
    return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof InterviewSessionError) return NextResponse.json({ error: error.message }, { status: error.statusCode });
    return NextResponse.json({ error: "Could not save the answer note." }, { status: 503 });
  }
}
