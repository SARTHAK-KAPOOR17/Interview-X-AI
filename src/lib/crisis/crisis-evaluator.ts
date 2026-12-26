import { GoogleGenAI } from "@google/genai";
import { GeminiService } from "@/lib/gemini";
import { readScore } from "@/lib/interview-engine/adaptive";
import { CRISIS_SCENARIOS, CrisisScenario } from "./crisis-scenarios";

export interface CandidateCrisisSubmission {
  scenarioId: string;
  candidateName: string;
  timeTakenSeconds: number;
  candidateRootCause: string;
  mitigationActions: string[];
  tradeOffsStated: string;
  recoveryStrategyStated: string;
  terminalCommandHistory: string[];
  resolved: boolean;
}

export interface DimensionScore {
  dimension: "Root Cause Analysis" | "Prioritization" | "Technical Correctness" | "Trade-offs" | "Recovery Strategy";
  score: number;
  maxScore: number;
  feedback: string;
  demonstratedEvidence: string;
}

export interface CrisisEvaluationResult {
  scenarioId: string;
  scenarioTitle: string;
  candidateName: string;
  overallScore: number; // 0 to 100
  performanceTier: "Exemplary Incident Commander" | "Proficient Incident Lead" | "Developing Responder" | "Needs Guidance";
  dimensionScores: DimensionScore[];
  summaryFeedback: string;
  evaluatedAt: string;
  resolved: boolean;
  mitigationTimeSec: number;
}

const MAX_SCORES: Array<[DimensionScore["dimension"], number]> = [
  ["Root Cause Analysis", 25],
  ["Prioritization", 20],
  ["Technical Correctness", 20],
  ["Trade-offs", 20],
  ["Recovery Strategy", 15],
];

/** Share of the important words of the expected answer that the candidate used. Half of them is enough for full marks. */
function coverage(written: string, expected: string) {
  const wanted = [...new Set(expected.toLowerCase().match(/[a-z0-9_]{5,}/g) || [])];
  const text = written.toLowerCase();
  return wanted.length ? Math.min(1, wanted.filter((word) => text.includes(word)).length / wanted.length * 2) : 0;
}

export class CrisisEvaluator {
  /**
   * Evaluates a candidate's crisis simulation decisions across the 5 required dimensions.
   */
  static async evaluate(submission: CandidateCrisisSubmission): Promise<CrisisEvaluationResult> {
    const scenario = CRISIS_SCENARIOS[submission.scenarioId] || CRISIS_SCENARIOS["database-overload"];

    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      try {
        return await CrisisEvaluator.evaluateWithGemini(submission, scenario);
      } catch (err) {
        console.warn("Gemini crisis evaluation fallback engaged:", err);
      }
    }

    return CrisisEvaluator.evaluateDeterministic(submission, scenario);
  }

  private static async evaluateWithGemini(
    submission: CandidateCrisisSubmission,
    scenario: CrisisScenario
  ): Promise<CrisisEvaluationResult> {
    const ai = new GoogleGenAI();

    const prompt = `You are the Lead SRE Incident Commander evaluating a candidate's response to a simulated production outage.

INCIDENT SCENARIO:
Title: ${scenario.title}
Affected Service: ${scenario.affectedService}
Severity: ${scenario.severity}
Problem: ${scenario.description}

EVALUATION RUBRIC:
1. Root Cause Analysis (Max 25): ${scenario.rubric.rootCauseAnalysis.targetConcept}
2. Prioritization (Max 20): ${scenario.rubric.prioritization.targetConcept}
3. Technical Correctness (Max 20): ${scenario.rubric.technicalCorrectness.targetConcept}
4. Trade-offs (Max 20): ${scenario.rubric.tradeOffs.targetConcept}
5. Recovery Strategy (Max 15): ${scenario.rubric.recoveryStrategy.targetConcept}

CANDIDATE'S PERFORMANCE & EVIDENCE:
- Candidate Name: ${submission.candidateName}
- Mitigation Time: ${submission.timeTakenSeconds} seconds
- Incident Resolved: ${submission.resolved}
- Actions Taken: ${submission.mitigationActions.join("; ")}
- Candidate Stated Root Cause: "${submission.candidateRootCause}"
- Candidate Stated Trade-offs: "${submission.tradeOffsStated}"
- Candidate Stated Recovery Strategy: "${submission.recoveryStrategyStated}"
- Command History: ${submission.terminalCommandHistory.slice(-8).join(" -> ")}

An empty statement means the candidate wrote nothing: score that dimension 0 and say so. Never credit work that is not listed above.

Evaluate the candidate strictly on:
- Root cause analysis
- Prioritization
- Technical correctness
- Trade-offs
- Recovery strategy

Return ONLY valid JSON:
{
  "overallScore": 92,
  "performanceTier": "Exemplary Incident Commander",
  "summaryFeedback": "Concise 2-sentence summary of candidate incident response",
  "dimensions": [
    {
      "dimension": "Root Cause Analysis",
      "score": 24,
      "maxScore": 25,
      "feedback": "...",
      "demonstratedEvidence": "..."
    },
    {
      "dimension": "Prioritization",
      "score": 19,
      "maxScore": 20,
      "feedback": "...",
      "demonstratedEvidence": "..."
    },
    {
      "dimension": "Technical Correctness",
      "score": 19,
      "maxScore": 20,
      "feedback": "...",
      "demonstratedEvidence": "..."
    },
    {
      "dimension": "Trade-offs",
      "score": 18,
      "maxScore": 20,
      "feedback": "...",
      "demonstratedEvidence": "..."
    },
    {
      "dimension": "Recovery Strategy",
      "score": 14,
      "maxScore": 15,
      "feedback": "...",
      "demonstratedEvidence": "..."
    }
  ]
}`;

    const response = await ai.models.generateContent({
      model: GeminiService.PRIMARY_MODEL,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        temperature: 0.2,
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    const answered: any[] = Array.isArray(parsed.dimensions) ? parsed.dimensions : [];
    const dimensions: DimensionScore[] = MAX_SCORES.map(([dimension, maxScore]) => {
      const found = answered.find((d) => d?.dimension === dimension);
      const score = readScore(found?.score);
      if (score === null) throw new Error(`The evaluation has no score for ${dimension}.`);
      return { dimension, maxScore, score: Math.min(maxScore, Math.max(0, Math.round(score))), feedback: found.feedback || "", demonstratedEvidence: found.demonstratedEvidence || "" };
    });

    const totalScore = dimensions.reduce((acc, curr) => acc + curr.score, 0);

    return {
      scenarioId: scenario.id,
      scenarioTitle: scenario.title,
      candidateName: submission.candidateName,
      overallScore: totalScore,
      performanceTier:
        totalScore >= 90
          ? "Exemplary Incident Commander"
          : totalScore >= 78
          ? "Proficient Incident Lead"
          : totalScore >= 60
          ? "Developing Responder"
          : "Needs Guidance",
      dimensionScores: dimensions,
      summaryFeedback:
        parsed.summaryFeedback || "",
      evaluatedAt: new Date().toISOString(),
      resolved: submission.resolved,
      mitigationTimeSec: submission.timeTakenSeconds,
    };
  }

  private static evaluateDeterministic(
    submission: CandidateCrisisSubmission,
    scenario: CrisisScenario
  ): CrisisEvaluationResult {
    const { rubric } = scenario;
    const actions = submission.mitigationActions || [];
    const written = (dimension: DimensionScore["dimension"], maxScore: number, answer: string | undefined, expected: string): DimensionScore => {
      const text = (answer || "").trim();
      return { dimension, maxScore, score: Math.round(maxScore * coverage(text, expected)), feedback: text ? `Compare your answer with the expected one: ${expected}.` : `You did not write an answer. Expected: ${expected}.`, demonstratedEvidence: text };
    };
    const done = actions.join(", ");
    const dimensions: DimensionScore[] = [
      written("Root Cause Analysis", 25, submission.candidateRootCause, rubric.rootCauseAnalysis.targetConcept),
      {
        dimension: "Prioritization",
        maxScore: 20,
        score: submission.resolved ? (submission.timeTakenSeconds <= scenario.slaWindowSeconds / 2 ? 20 : 15) : actions.length ? 5 : 0,
        feedback: `${submission.resolved ? `You ended the incident in ${submission.timeTakenSeconds} seconds.` : "The incident was not resolved."} Expected: ${rubric.prioritization.targetConcept}.`,
        demonstratedEvidence: done,
      },
      {
        dimension: "Technical Correctness",
        maxScore: 20,
        score: Math.min(12, actions.length * 6) + (submission.resolved ? 8 : 0),
        feedback: `${actions.length ? `You took ${actions.length} mitigation ${actions.length === 1 ? "step" : "steps"}.` : "You took no mitigation steps."} Expected: ${rubric.technicalCorrectness.targetConcept}.`,
        demonstratedEvidence: done,
      },
      written("Trade-offs", 20, submission.tradeOffsStated, rubric.tradeOffs.targetConcept),
      written("Recovery Strategy", 15, submission.recoveryStrategyStated, rubric.recoveryStrategy.targetConcept),
    ];
    const totalScore = dimensions.reduce((sum, item) => sum + item.score, 0);

    return {
      scenarioId: scenario.id,
      scenarioTitle: scenario.title,
      candidateName: submission.candidateName,
      overallScore: totalScore,
      performanceTier:
        totalScore >= 90
          ? "Exemplary Incident Commander"
          : totalScore >= 78
          ? "Proficient Incident Lead"
          : totalScore >= 60
          ? "Developing Responder"
          : "Needs Guidance",
      dimensionScores: dimensions,
      summaryFeedback:
        "AI scoring was not available. This is a basic check of your actions and of the key terms in your answers.",
      evaluatedAt: new Date().toISOString(),
      resolved: submission.resolved,
      mitigationTimeSec: submission.timeTakenSeconds,
    };
  }
}
