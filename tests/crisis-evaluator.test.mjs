import test from "node:test";
import assert from "node:assert/strict";
import "./support/app-modules.mjs";

const { CrisisEvaluator } = await import("@/lib/crisis/crisis-evaluator");
const { CRISIS_SCENARIOS } = await import("@/lib/crisis/crisis-scenarios");
const scenario = CRISIS_SCENARIOS["database-overload"];
const evaluate = async (input) => {
  const key = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    return await CrisisEvaluator.evaluate({ scenarioId: scenario.id, candidateName: "Candidate", timeTakenSeconds: 60, candidateRootCause: "", mitigationActions: [], tradeOffsStated: "", recoveryStrategyStated: "", terminalCommandHistory: [], resolved: false, ...input });
  } finally { if (key) process.env.GEMINI_API_KEY = key; }
};

test("doing and writing nothing earns nothing", async () => {
  const result = await evaluate({});
  assert.equal(result.overallScore, 0);
  assert.ok(result.dimensionScores.every((item) => item.score === 0 && item.demonstratedEvidence === ""));
});

test("long text about something else earns nothing", async () => {
  const result = await evaluate({ candidateRootCause: "The weather was pleasant and lunch arrived on time today." });
  assert.equal(result.dimensionScores[0].score, 0);
});

test("a full response earns full marks and the total matches the parts", async () => {
  const { rubric } = scenario;
  const result = await evaluate({ resolved: true, timeTakenSeconds: 40, mitigationActions: ["a", "b", "c"], candidateRootCause: rubric.rootCauseAnalysis.targetConcept, tradeOffsStated: rubric.tradeOffs.targetConcept, recoveryStrategyStated: rubric.recoveryStrategy.targetConcept });
  assert.equal(result.overallScore, 100);
  assert.equal(result.dimensionScores.reduce((sum, item) => sum + item.score, 0), 100);
});
