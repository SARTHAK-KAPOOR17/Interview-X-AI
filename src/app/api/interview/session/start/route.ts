import { NextRequest, NextResponse } from "next/server";
import { InterviewSessionError, InterviewSessionManager } from "@/lib/interview-engine/session-manager";

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    const input = body as Record<string, unknown>;
    const sessionId = typeof input.sessionId === "string" ? input.sessionId : "";
    const authorization = request.headers.get("authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!sessionId || !token) return NextResponse.json({ error: "An authorized interview session is required." }, { status: 401 });
    const session = await InterviewSessionManager.beginSession(sessionId, token);
    return NextResponse.json({ success: true, session, serverNow: Date.now() }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof InterviewSessionError) return NextResponse.json({ error: error.message }, { status: error.statusCode });
    return NextResponse.json({ error: "Could not start the interview session." }, { status: 500 });
  }
}
