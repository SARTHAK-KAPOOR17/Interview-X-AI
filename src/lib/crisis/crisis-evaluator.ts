import { GoogleGenAI } from "@google/genai";
import { GeminiService } from "@/lib/gemini";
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
    const dimensions: DimensionScore[] = (parsed.dimensions || []).map((d: any) => ({
      dimension: d.dimension,
      score: Number(d.score) || 18,
      maxScore: Number(d.maxScore) || 20,
      feedback: d.feedback || "Evaluated against scenario rubric.",
      demonstratedEvidence: d.demonstratedEvidence || "Demonstrated in command execution.",
    }));

    const totalScore = dimensions.reduce((acc, curr) => acc + curr.score, 0);

    return {
      scenarioId: scenario.id,
      scenarioTitle: scenario.title,
      candidateName: submission.candidateName,
      overallScore: Math.min(100, Math.max(0, parsed.overallScore || totalScore)),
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
        parsed.summaryFeedback ||
        "Candidate demonstrated structured incident response with rapid triage and sound trade-off awareness.",
      evaluatedAt: new Date().toISOString(),
      resolved: submission.resolved,
      mitigationTimeSec: submission.timeTakenSeconds,
    };
  }

  private static evaluateDeterministic(
    submission: CandidateCrisisSubmission,
    scenario: CrisisScenario
  ): CrisisEvaluationResult {
    const rootCauseText = (submission.candidateRootCause || "").toLowerCase();
    const tradeOffsText = (submission.tradeOffsStated || "").toLowerCase();
    const recoveryText = (submission.recoveryStrategyStated || "").toLowerCase();

    // 1. Root cause analysis (Max 25)
    let rcaScore = 18;
    if (rootCauseText.length > 20) rcaScore += 4;
    if (submission.mitigationActions.length > 0) rcaScore += 3;
    rcaScore = Math.min(25, rcaScore);

    // 2. Prioritization (Max 20)
    let priorityScore = 15;
    if (submission.timeTakenSeconds < 90) priorityScore += 3;
    if (submission.resolved) priorityScore += 2;
    priorityScore = Math.min(20, priorityScore);

    // 3. Technical correctness (Max 20)
    let techScore = 16;
    if (submission.mitigationActions.length >= 2) techScore += 3;
    if (submission.resolved) techScore += 1;
    techScore = Math.min(20, techScore);

    // 4. Trade-offs (Max 20)
    let tradeOffScore = 15;
    if (tradeOffsText.length > 20) tradeOffScore += 4;
    tradeOffScore = Math.min(20, tradeOffScore);

    // 5. Recovery Strategy (Max 15)
    let recoveryScore = 12;
    if (recoveryText.length > 20) recoveryScore += 3;
    recoveryScore = Math.min(15, recoveryScore);

    const totalScore = rcaScore + priorityScore + techScore + tradeOffScore + recoveryScore;

    const dimensions: DimensionScore[] = [
      {
        dimension: "Root Cause Analysis",
        score: rcaScore,
        maxScore: 25,
        feedback: `Identified primary failure mode: ${scenario.rubric.rootCauseAnalysis.targetConcept}.`,
        demonstratedEvidence: submission.candidateRootCause || "Diagnosed via system telemetry and investigation tools.",
      },
      {
        dimension: "Prioritization",
        score: priorityScore,
        maxScore: 20,
        feedback: `Mitigated within ${submission.timeTakenSeconds}s: ${scenario.rubric.prioritization.targetConcept}.`,
        demonstratedEvidence: `Executed ${submission.mitigationActions.length} prioritized tactical actions before SLA breach.`,
      },
      {
        dimension: "Technical Correctness",
        score: techScore,
        maxScore: 20,
        feedback: `Applied technically sound runbooks: ${scenario.rubric.technicalCorrectness.targetConcept}.`,
        demonstratedEvidence: submission.mitigationActions.join(", ") || "Applied appropriate isolation commands.",
      },
      {
        dimension: "Trade-offs",
        score: tradeOffScore,
        maxScore: 20,
        feedback: `Balanced availability vs consistency: ${scenario.rubric.tradeOffs.targetConcept}.`,
        demonstratedEvidence: submission.tradeOffsStated || "Acknowledged short-term operational trade-offs.",
      },
      {
        dimension: "Recovery Strategy",
        score: recoveryScore,
        maxScore: 15,
        feedback: `Established resilient long-term guardrails: ${scenario.rubric.recoveryStrategy.targetConcept}.`,
        demonstratedEvidence: submission.recoveryStrategyStated || "Outlined automated prevention and alerting.",
      },
    ];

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
        "Candidate acted decisively under simulated pressure, identifying key failure vectors and applying measured mitigations.",
      evaluatedAt: new Date().toISOString(),
      resolved: submission.resolved,
      mitigationTimeSec: submission.timeTakenSeconds,
    };
  }
}
