import type { CandidateCrisisSubmission } from "./crisis-evaluator";
import { CRISIS_SCENARIOS } from "./crisis-scenarios";

/** Takes only the expected fields, each with a limit, because they go to the AI and into the database. */
export function readCrisisSubmission(value: unknown): CandidateCrisisSubmission | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  if (typeof input.scenarioId !== "string" || !Object.hasOwn(CRISIS_SCENARIOS, input.scenarioId)) return null;
  const text = (key: string, longest: number) => typeof input[key] === "string" ? input[key].trim().slice(0, longest) : "";
  const list = (key: string) => (Array.isArray(input[key]) ? input[key] : []).filter((item): item is string => typeof item === "string").slice(0, 100).map((item) => item.slice(0, 300));
  const seconds = Number(input.timeTakenSeconds);
  return {
    scenarioId: input.scenarioId,
    candidateName: text("candidateName", 80) || "Candidate",
    timeTakenSeconds: Number.isFinite(seconds) ? Math.min(86_400, Math.max(0, Math.round(seconds))) : 0,
    candidateRootCause: text("candidateRootCause", 3_000),
    mitigationActions: list("mitigationActions"),
    tradeOffsStated: text("tradeOffsStated", 3_000),
    recoveryStrategyStated: text("recoveryStrategyStated", 3_000),
    terminalCommandHistory: list("terminalCommandHistory"),
    resolved: input.resolved === true,
  };
}
