import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { InterviewSessionError, InterviewSessionManager, isInterviewPersistenceConfigured, type AuthoritativeInterviewSession } from "@/lib/interview-engine/session-manager";

export class CodingRequestError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

export async function requireOwnedInterviewSession(request: Request, sessionId: unknown, options: { allowInactive?: boolean } = {}) {
  if (typeof sessionId !== "string" || !/^[0-9a-f-]{36}$/i.test(sessionId)) {
    throw new CodingRequestError("A valid interview session is required.", 400);
  }
  if (!isInterviewPersistenceConfigured()) {
    throw new CodingRequestError("Coding interviews require configured Supabase persistence.", 503);
  }
  const supabase = await createClient();
  const authorization = request.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  const [authResult, sessionResult] = await Promise.all([
    supabase.auth.getUser(),
    InterviewSessionManager.getAuthorizedSession(sessionId, token).catch((error: unknown) => ({ authorizationError: error })),
  ]);
  const { data: { user }, error: authError } = authResult;
  if (authError || !user) throw new CodingRequestError("Sign in to use the coding interview workspace.", 401);
  if ("authorizationError" in sessionResult) {
    const error = sessionResult.authorizationError;
    if (error instanceof InterviewSessionError) throw new CodingRequestError(error.message, error.statusCode);
    throw error;
  }
  const session = sessionResult as AuthoritativeInterviewSession;
  const { data: ownerRow, error } = await createAdminClient()
    .from("interview_engine_sessions")
    .select("user_id")
    .eq("session_id", sessionId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) {
    console.error("[coding-session] ownership query failed", { table: "interview_engine_sessions", code: error.code || "unknown", message: error.message });
    throw new CodingRequestError("Could not verify ownership of this interview session.", 503);
  }
  if (!ownerRow || ownerRow.user_id !== user.id) throw new CodingRequestError("This interview session was not found for your account.", 404);
  if (!options.allowInactive && session.status !== "in_progress") {
    throw new CodingRequestError(session.status === "waiting" ? "Start the interview first." : "This interview session has ended.", 409);
  }
  return { session, userId: user.id };
}

export async function requireCodingSession(request: Request, sessionId: unknown, options: { allowAfterCodingRound?: boolean; allowExpired?: boolean } = {}) {
  const { session, userId } = await requireOwnedInterviewSession(request, sessionId);
  const activation = session.codingRoundActivation || null;
  if (activation) {
    if (activation.mode !== "scheduled" || (activation.trigger !== "gemini_tool" && activation.trigger !== "candidate")) {
      throw new CodingRequestError("Only an active, authorized coding assessment can use the coding workspace.", 409);
    }
    const round = session.activePlan.rounds[activation.roundIndex];
    if (!round?.codingChallengeAllocation.required) throw new CodingRequestError("The active scheduled round is not a coding round.", 409);
    if (!options.allowExpired && Date.now() >= activation.endsAt) throw new CodingRequestError("The coding-round timer has expired.", 409);
    return { session, userId, round, roundIndex: activation.roundIndex };
  }
  if (options.allowAfterCodingRound) {
    const completed = new Set(session.completedCodingRoundIndices || []);
    const roundIndex = session.activePlan.rounds.findLastIndex((candidate, index) =>
      candidate.codingChallengeAllocation.required && (index <= session.currentRoundIndex || completed.has(index))
    );
    const round = roundIndex >= 0 ? session.activePlan.rounds[roundIndex] : undefined;
    if (round) return { session, userId, round, roundIndex };
  }
  throw new CodingRequestError("The coding round is not active yet or has already ended.", 409);
}
