export type CodingRoundDescriptor = {
  codingChallengeAllocation?: { required?: boolean } | null;
};

export function isCodingRound(round: CodingRoundDescriptor | null | undefined): boolean {
  return round?.codingChallengeAllocation?.required === true;
}

export function shouldAutoOpenCodingWorkspace(inProgress: boolean, serverConfirmedActivation: boolean, alreadyOpened: boolean): boolean {
  return inProgress && serverConfirmedActivation && !alreadyOpened;
}

export function isAllowedCodingStartSource(source: unknown): source is "candidate" | "gemini_signal" | "resume" {
  return source === "candidate" || source === "gemini_signal" || source === "resume";
}

export function isCodingRoundEligible(input: {
  inProgress: boolean;
  currentRoundIndex: number;
  targetRoundIndex: number;
  codingRequired: boolean;
  alreadyCompleted: boolean;
  now: number;
  roundEndsAt: number;
  interviewEndsAt: number;
}): boolean {
  return input.inProgress &&
    input.codingRequired &&
    !input.alreadyCompleted &&
    input.currentRoundIndex === input.targetRoundIndex &&
    input.now < input.roundEndsAt &&
    input.now < input.interviewEndsAt;
}

export function createScheduledCodingWindow(now: number, codingDurationMinutes: number, scheduledRoundEndsAt: number, interviewEndsAt: number) {
  if (!Number.isFinite(now) || !Number.isFinite(codingDurationMinutes) || codingDurationMinutes <= 0 || !Number.isFinite(scheduledRoundEndsAt) || !Number.isFinite(interviewEndsAt)) return null;
  const endsAt = Math.min(now + codingDurationMinutes * 60_000, scheduledRoundEndsAt, interviewEndsAt);
  return endsAt > now ? { startedAt: now, endsAt } : null;
}

export const CODING_ASSESSMENT_DURATION_MINUTES = 30;

export function createCodingAssessmentWindow(now: number, interviewDeadlineAt: number) {
  return createScheduledCodingWindow(now, CODING_ASSESSMENT_DURATION_MINUTES, interviewDeadlineAt, interviewDeadlineAt);
}

export function codingRoundExpiryAction(roundRemainingSeconds: number, interviewRemainingSeconds: number): "finish-coding" | "end-interview" | null {
  if (interviewRemainingSeconds <= 0) return "end-interview";
  if (roundRemainingSeconds <= 0) return "finish-coding";
  return null;
}

export function nextRoundIndex(roundCount: number, codingRoundIndex: number): number | null {
  return codingRoundIndex + 1 < roundCount ? codingRoundIndex + 1 : null;
}

export function codingContinuationInstruction(summary: string, nextRoundName: string): string {
  return `The two-question coding assessment has ended. Use this saved assessment evidence: ${summary} Acknowledge the candidate's attempt, discuss their actual algorithm choices and time/space complexity, and give one specific improvement grounded in the submitted code, Gemini review, and Judge0 results. Say "Not scored" when qualitative evidence is unavailable. Do not claim tests passed unless the result says so, and do not reveal hidden test inputs or expected outputs. Continue the interview in ${nextRoundName} and ask one relevant question. Do not repeat either coding problem.`;
}
