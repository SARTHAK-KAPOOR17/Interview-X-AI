import { NextRequest, NextResponse } from "next/server";
import { InterviewSessionError, InterviewSessionManager } from "@/lib/interview-engine/session-manager";

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    const sessionId = typeof (body as Record<string, unknown>).sessionId === "string" ? (body as Record<string, unknown>).sessionId as string : "";
    const authorization = request.headers.get("authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    const result = await InterviewSessionManager.nextQuestion(sessionId, token);
    return NextResponse.json({ success: true, ...result }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof InterviewSessionError) return NextResponse.json({ error: error.message }, { status: error.statusCode });
    return NextResponse.json({ error: "Could not select the next interview question." }, { status: 502 });
  }
}
