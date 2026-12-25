import { NextRequest, NextResponse } from "next/server";
import { InterviewSessionError, InterviewSessionManager, EVALUATION_WEIGHTS } from "@/lib/interview-engine/session-manager";

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "A session identifier is required." }, { status: 400 });
    }
    const sessionId = (body as Record<string, unknown>).sessionId;
    if (typeof sessionId !== "string") return NextResponse.json({ error: "A session identifier is required." }, { status: 400 });
    const authorization = request.headers.get("authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    const session = await InterviewSessionManager.getAuthorizedSession(sessionId, token);
    const evidenceByCategory = new Map(session.evaluationEvidence.map((item) => [item.category, item]));
    const categories = Object.entries(EVALUATION_WEIGHTS).map(([category, weight]) => {
      const evidence = evidenceByCategory.get(category as keyof typeof EVALUATION_WEIGHTS);
      return { category, weight, score: evidence?.score ?? null, evidence: evidence?.evidence ?? null };
    });
    const scoredCategories = categories.filter((category) => category.score !== null);
    const scoredWeight = scoredCategories.reduce((total, item) => total + item.weight, 0);
    const overallScore = scoredWeight
      ? Math.round(scoredCategories.reduce((total, item) => total + (item.score || 0) * item.weight, 0) / scoredWeight)
      : null;

    return NextResponse.json({
      success: true,
      assessment: {
        sessionId: session.sessionId,
        candidateName: session.activePlan.planMetadata.candidateName,
        targetRole: session.activePlan.planMetadata.roleName,
        status: session.status,
        elapsedSeconds: session.elapsedSeconds,
        totalDurationMinutes: session.totalDurationMinutes,
        categories,
        scoredWeight,
        overallScore,
        evaluationMethod: "Gemini scored candidate answer text; each displayed score includes a verbatim evidence excerpt.",
        proctoringEventsIncluded: false,
      },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof InterviewSessionError) return NextResponse.json({ error: error.message }, { status: error.statusCode });
    return NextResponse.json({ error: "Could not evaluate this interview session." }, { status: 503 });
  }
}
