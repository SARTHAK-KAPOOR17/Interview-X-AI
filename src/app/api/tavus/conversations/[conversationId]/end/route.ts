import { NextRequest, NextResponse } from "next/server";
import { InterviewSessionError, InterviewSessionManager } from "@/lib/interview-engine/session-manager";

const TAVUS_API_ORIGIN = "https://tavusapi.com/v2";

export async function POST(request: NextRequest, context: { params: Promise<{ conversationId: string }> }) {
  try {
    const { conversationId } = await context.params;
    if (!/^[A-Za-z0-9_-]{6,100}$/.test(conversationId)) return NextResponse.json({ error: "Invalid Tavus conversation." }, { status: 400 });
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body) || typeof (body as Record<string, unknown>).sessionId !== "string") {
      return NextResponse.json({ error: "A valid interview session is required." }, { status: 400 });
    }
    const input = body as Record<string, unknown>;
    const authorization = request.headers.get("authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    const session = await InterviewSessionManager.getAuthorizedSession(input.sessionId as string, token);
    if (session.tavusConversationId !== conversationId) return NextResponse.json({ error: "This conversation does not belong to the interview session." }, { status: 403 });
    if (session.tavusConversationStatus === "ended") return NextResponse.json({ success: true, ended: true }, { headers: { "Cache-Control": "no-store" } });

    const apiKey = process.env.TAVUS_API_KEY;
    if (!apiKey) return NextResponse.json({ error: "Tavus server configuration is incomplete." }, { status: 503 });
    const upstream = await fetch(`${TAVUS_API_ORIGIN}/conversations/${encodeURIComponent(conversationId)}/end`, {
      method: "POST",
      headers: { "x-api-key": apiKey },
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    if (!upstream.ok && upstream.status !== 404) {
      const status = upstream.status === 429 ? 429 : upstream.status >= 500 ? 503 : 502;
      return NextResponse.json({ error: status === 429 ? "Tavus is rate limiting this request. Try ending the conversation again shortly." : "Tavus could not end the conversation. Please retry." }, { status });
    }
    await InterviewSessionManager.markTavusConversationEnded(input.sessionId as string, token, conversationId);
    return NextResponse.json({ success: true, ended: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof InterviewSessionError) return NextResponse.json({ error: error.message }, { status: error.statusCode });
    return NextResponse.json({ error: "Could not end the Tavus conversation." }, { status: 502 });
  }
}
