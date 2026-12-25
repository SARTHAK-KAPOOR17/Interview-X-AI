import { NextRequest, NextResponse } from "next/server";
import { CodingRequestError, requireOwnedInterviewSession } from "@/lib/coding/session-auth";
import { InterviewSessionError, InterviewSessionManager } from "@/lib/interview-engine/session-manager";
import { ApiTiming } from "@/lib/observability/api-timing";
import { isAllowedCodingStartSource } from "@/lib/coding/round-transition";

function bearer(request: Request) {
  const authorization = request.headers.get("authorization") || "";
  return authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
}

/** Candidate and Gemini starts share one owned-session transition; recovery only reopens an active assessment. */
export async function POST(request: NextRequest) {
  const timing = new ApiTiming("POST /api/coding/start");
  let source: "candidate" | "gemini_signal" | "resume" | "unknown" = "unknown";
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return timing.finish(NextResponse.json({ error: "Invalid coding-round request." }, { status: 400 }));
    }
    const input = body as Record<string, unknown>;
    if (isAllowedCodingStartSource(input.source)) source = input.source;
    else return timing.finish(NextResponse.json({ error: "Choose a valid candidate start, Gemini signal, or active assessment recovery." }, { status: 400 }));

    const { session } = await timing.measure("session_auth", () => requireOwnedInterviewSession(request, input.sessionId));
    const token = bearer(request);
    let authorizedSession = session;
    if (source === "gemini_signal" || source === "candidate") {
      authorizedSession = await timing.measure("record_coding_assessment_transition", () => InterviewSessionManager.activateCodingAssessment(session.sessionId, token, source === "candidate" ? "candidate" : "gemini_tool"));
    }
    const activation = authorizedSession.codingRoundActivation;
    if (!activation || activation.mode !== "scheduled" || (activation.trigger !== "gemini_tool" && activation.trigger !== "candidate")) {
      return timing.finish(NextResponse.json({ error: source === "resume" ? "There is no active coding assessment to resume." : "The server did not record a valid coding assessment transition." }, { status: 409 }));
    }
    if (Date.now() >= activation.endsAt) {
      return timing.finish(NextResponse.json({ error: "The coding-round timer has expired." }, { status: 409 }));
    }
    const round = authorizedSession.activePlan.rounds[activation.roundIndex];
    if (!round) return timing.finish(NextResponse.json({ error: "The active server plan has no coding assessment context." }, { status: 409 }));
    return timing.finish(NextResponse.json({
      eligible: true,
      mode: "scheduled",
      sessionId: authorizedSession.sessionId,
      roundIndex: activation.roundIndex,
      roundName: round.name,
      roundStartedAt: activation.startedAt,
      roundEndsAt: activation.endsAt,
      interviewDeadlineAt: authorizedSession.startedAt + authorizedSession.totalDurationMinutes * 60_000,
      serverNow: Date.now(),
      codingRoundActivation: activation,
    }, { headers: { "Cache-Control": "no-store" } }));
  } catch (error) {
    if (source === "gemini_signal") console.warn("[coding-transition] Gemini signaled outside the server-approved coding round", { name: error instanceof Error ? error.name : "UnknownError" });
    if (error instanceof CodingRequestError) return timing.finish(NextResponse.json({ error: error.message }, { status: error.status }));
    if (error instanceof InterviewSessionError) return timing.finish(NextResponse.json({ error: error.message }, { status: error.statusCode }));
    console.error("[api/coding/start] failed", { name: error instanceof Error ? error.name : "UnknownError" });
    return timing.finish(NextResponse.json({ error: "The coding round could not be confirmed." }, { status: 503 }));
  }
}
