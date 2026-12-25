import { connection, NextRequest, NextResponse } from "next/server";
import { InterviewSessionError, InterviewSessionManager } from "@/lib/interview-engine/session-manager";

// Simli preset "Anna". Browse others at https://docs.simli.com/api-reference/preset-faces
const DEFAULT_FACE_ID = "14c60d62-6ebf-424d-b626-1f4f91c33b04";
const noStore = { "Cache-Control": "no-store" };

function simliApiKey() {
  const key = process.env.SIMLI_API_KEY;
  return key && !key.startsWith("your_") ? key : null;
}

/** Tell the room whether a photorealistic face is configured. */
export async function GET() {
  await connection();
  return NextResponse.json({ enabled: Boolean(simliApiKey()) }, { headers: noStore });
}

/** Mint a short-lived Simli token for one running interview. The API key stays on the server. */
export async function POST(request: NextRequest) {
  try {
    const apiKey = simliApiKey();
    if (!apiKey) return NextResponse.json({ error: "The photorealistic interviewer is not configured." }, { status: 503 });
    const body = await request.json().catch(() => null) as { sessionId?: unknown } | null;
    const sessionId = typeof body?.sessionId === "string" ? body.sessionId : "";
    const authorization = request.headers.get("authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    const session = await InterviewSessionManager.getAuthorizedInterviewerContext(sessionId, token);
    if (session.status !== "in_progress") return NextResponse.json({ error: "Start the interview first." }, { status: 409 });

    const remainingSeconds = Math.max(60, session.totalDurationMinutes * 60 - session.elapsedSeconds);
    const response = await fetch("https://api.simli.ai/compose/token", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-simli-api-key": apiKey },
      body: JSON.stringify({
        faceId: process.env.SIMLI_FACE_ID || DEFAULT_FACE_ID,
        handleSilence: true,
        maxSessionLength: remainingSeconds + 30,
        maxIdleTime: 600,
      }),
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    const data = await response.json().catch(() => null) as { session_token?: unknown } | null;
    if (!response.ok || typeof data?.session_token !== "string") {
      console.error("[avatar] Simli token request failed", { status: response.status });
      return NextResponse.json({ error: "Simli did not accept the request. Check SIMLI_API_KEY, SIMLI_FACE_ID and your remaining minutes." }, { status: 502 });
    }
    return NextResponse.json({ sessionToken: data.session_token }, { headers: noStore });
  } catch (error) {
    if (error instanceof InterviewSessionError) return NextResponse.json({ error: error.message }, { status: error.statusCode });
    console.error("[avatar] Simli token request failed", { name: error instanceof Error ? error.name : "UnknownError" });
    return NextResponse.json({ error: "The photorealistic interviewer could not start." }, { status: 502 });
  }
}
