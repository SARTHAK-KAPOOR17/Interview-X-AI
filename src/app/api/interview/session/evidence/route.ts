import { NextRequest, NextResponse } from "next/server";
import { GeminiService } from "@/lib/gemini";
import { InterviewSessionError, InterviewSessionManager } from "@/lib/interview-engine/session-manager";
import { packVector } from "@/lib/research/retrieve";
import { followUp } from "@/lib/research/review";

const line = (value: unknown, most: number) => typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, most) : "";

/** What the resume's links show about the answer just given. The interviewer waits for this, so it has to be quick. */
export async function POST(request: NextRequest) {
  const began = Date.now();
  try {
    const body = await request.json().catch(() => null) as Record<string, unknown> | null;
    const sessionId = line(body?.sessionId, 100), topic = line(body?.topic, 1_200), score = Number(body?.score);
    if (!sessionId || !topic || !(score >= 1 && score <= 5)) return NextResponse.json({ error: "A valid answer is required." }, { status: 400 });
    const used = Array.isArray(body?.used) ? body.used.filter((id): id is string => typeof id === "string").slice(0, 20) : [];
    const authorization = request.headers.get("authorization") || "";
    const session = await InterviewSessionManager.getAuthorizedInterviewerContext(sessionId, authorization.startsWith("Bearer ") ? authorization.slice(7) : "");
    const { research } = session.activePlan;
    if (session.status !== "in_progress" || research?.status !== "ready") return NextResponse.json({ probe: null, evidence: [] }, { headers: { "Cache-Control": "no-store" } });
    // Searching by meaning takes a call to the AI service. If that is slow, shared words have to do.
    const meaning = await Promise.race([
      GeminiService.embed([topic], "RETRIEVAL_QUERY", 3_000).then(([vector]) => packVector(vector)).catch(() => null),
      new Promise<null>((resolve) => setTimeout(resolve, Math.max(0, 850 - (Date.now() - began)), null)),
    ]);
    return NextResponse.json(followUp(research, { topic, score, gap: line(body?.gap, 240), used }, meaning), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof InterviewSessionError) return NextResponse.json({ error: error.message }, { status: error.statusCode });
    return NextResponse.json({ error: "Nothing could be looked up." }, { status: 503 });
  }
}
