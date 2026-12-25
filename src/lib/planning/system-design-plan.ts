import type { InterviewPlan, InterviewRoundPlan, PlannerInput } from "./planner-engine.ts";
import { SYSTEM_DESIGN_SCENARIOS } from "./question-bank.ts";

export function generateSystemDesignPlan(input: PlannerInput): InterviewPlan {
  const duration = input.durationMinutes;
  const daySeed = Math.floor(Date.now() / 86_400_000);
  const scenario = SYSTEM_DESIGN_SCENARIOS.find((item) => item.id === input.systemDesignScenarioId)
    || SYSTEM_DESIGN_SCENARIOS[daySeed % SYSTEM_DESIGN_SCENARIOS.length];
  const stageDefinitions = [
    { name: "Requirements and scope", ratio: 15, category: "Functional and non-functional requirements", focus: ["Users and core use cases", "Scale and latency goals", "Explicit assumptions"] },
    { name: "Capacity estimation", ratio: 20, category: "Capacity estimation", focus: ["Traffic and storage estimates", "Read/write patterns", "Peak versus average load"] },
    { name: "High-level architecture", ratio: 20, category: "High-level architecture and API design", focus: ["Service boundaries", "Request and event flows", "API contracts"] },
    { name: "Data, scale, and bottlenecks", ratio: 25, category: "Data design and scalability", focus: ["Data model and indexes", "Caching, queues, or partitioning", "Bottleneck measurement"] },
    { name: "Reliability and trade-offs", ratio: 20, category: "Failure scenarios and trade-offs", focus: ["Failure handling and recovery", "Consistency and availability choices", "Operational visibility"] },
  ];
  const allocated = stageDefinitions.map((stage) => Math.max(1, Math.floor(duration * stage.ratio / 100)));
  allocated[allocated.length - 1] += duration - allocated.reduce((total, minutes) => total + minutes, 0);
  const stages: InterviewRoundPlan[] = stageDefinitions.map((stage, index) => {
    const questionText = index === 0
      ? `${scenario.prompt} Begin by clarifying the functional and non-functional requirements. Which users and use cases would you support first, and what assumptions would you make?`
      : `Continue designing ${scenario.title}. ${stage.category}: ${stage.focus.join(", ")}. Explain your assumptions and the trade-offs behind your approach.`;
    const roundRubrics = [
      { criteria: "Requirements and assumptions", weight: 20, expectedDepth: "Clarifies scope and measurable quality goals" },
      { criteria: "Architecture and APIs", weight: 25, expectedDepth: "Explains component boundaries and important request flows" },
      { criteria: "Data and scalability", weight: 20, expectedDepth: "Connects data choices to access patterns and expected load" },
      { criteria: "Reliability and trade-offs", weight: 25, expectedDepth: "Handles failures and defends explicit trade-offs" },
      { criteria: "Communication", weight: 10, expectedDepth: "Communicates a structured, evidence-based design" },
    ];
    return {
      id: `system-design-round-${index + 1}`,
      order: index + 1,
      name: stage.name,
      duration: allocated[index],
      questionCount: 1,
      questionCategories: [stage.category],
      difficultyDistribution: { [input.difficulty || "Standard"]: 100 },
      expectedConcepts: [...scenario.focus, ...stage.focus].slice(0, 6),
      codingChallengeAllocation: { required: false, type: "None", durationMinutes: 0, focus: "N/A" },
      crisisScenarioAllocation: { required: false, scenarioType: "None", severity: "N/A", durationMinutes: 0, blastRadius: "N/A" },
      evaluationRubrics: roundRubrics,
      questions: [{
        id: `sd-${scenario.id}-${index + 1}`,
        questionText,
        category: stage.category,
        hints: "Use only candidate-stated assumptions and design decisions when evaluating.",
        expectedKeyPoints: [...scenario.focus, ...stage.focus],
        difficulty: input.difficulty || "Standard",
        technology: "System Design",
        questionType: "scenario-based",
        packageBands: [],
        followUpQuestions: [],
        timeEstimateMinutes: allocated[index],
      }],
    };
  });
  const plan: InterviewPlan = {
    id: `plan-system-design-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    totalDuration: duration,
    planMetadata: {
      candidateName: input.candidateResume.candidateName,
      roleId: input.jobRoleId,
      roleName: `${scenario.title} System Design`,
      experienceLevel: input.experienceLevelId,
      salaryBand: input.salaryBandId,
      difficulty: input.difficulty || "Standard",
      interviewMode: "system-design",
      planSummary: `A ${duration}-minute system design interview covering requirements, estimation, architecture, data, scalability, reliability, and trade-offs for ${scenario.title}.`,
      generatedAt: new Date().toISOString(),
      plannerSource: "interviewx-engine",
    },
    rounds: stages,
    validation: { totalDurationCalculated: duration, isValidDuration: true, durationVariance: 0 },
  };
  const total = stages.reduce((sum, stage) => sum + stage.duration, 0);
  if (total !== duration) throw new Error("System design interview stages do not match the selected duration.");
  return plan;
}
