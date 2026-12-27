import type { PublicReview } from "../research/review.ts";
import { speakingStats, type SpeakingStats } from "./speaking.ts";
import { ANSWER_AREAS, LEVELS, levelAfter, type AnswerNote } from "../interview-engine/adaptive.ts";

const categoryWeights = {
  "Communication Skills": 15,
  "Confidence in Answers": 10,
  "Technical Skills": 25,
  "Coding Skills": 10,
  "Computer Fundamentals": 10,
  "Thinking Ability": 15,
  "Behavioural and Ownership": 15,
} as const;

const categoryAdvice: Record<keyof typeof categoryWeights, string> = {
  "Communication Skills": "Practice explaining your reasoning in a clear sequence, then summarize the result.",
  "Confidence in Answers": "State your answer first, give one reason, and say plainly what you are not sure about instead of hedging throughout.",
  "Behavioural and Ownership": "Prepare five real situations. For each, practise the situation, what you personally did, and the result.",
  "Technical Skills": "Review the technical concepts discussed in this interview and practice applying them to a small project.",
  "Coding Skills": "Work through timed problems and explain your approach, edge cases, and complexity.",
  "Computer Fundamentals": "Revisit the underlying data, operating-system, networking, and database concepts from your answers.",
  "Thinking Ability": "Practice breaking unfamiliar problems into assumptions, options, and trade-offs before choosing a solution.",
};

const systemDesignWeights = {
  "Architecture Quality": 25,
  "Scalability": 25,
  "Trade-offs": 20,
  "Reliability": 20,
  "Communication": 10,
} as const;

const systemDesignAdvice: Record<keyof typeof systemDesignWeights, string> = {
  "Architecture Quality": "Practice defining clear service boundaries, core request flows, and data ownership.",
  Scalability: "Revisit capacity estimates, likely bottlenecks, and scaling strategies tied to measured load.",
  "Trade-offs": "State the alternatives you considered and the constraints that led to your choice.",
  Reliability: "Practice failure handling, recovery paths, and the consistency guarantees your design needs.",
  Communication: "Explain the design in stages and make assumptions explicit before adding detail.",
};

type RawEvidence = { category?: string; score?: number; evidence?: string; weight?: number };
type RawTurn = { id?: string; role?: string; speaker?: string; text?: string; timestamp?: string };
type RawState = {
  activePlan?: { planMetadata?: { candidateName?: string; roleName?: string; interviewMode?: string; candidateContext?: { topSkills?: unknown } }; rounds?: Array<{ name?: string; questions?: Array<{ questionText?: string }> }> };
  evaluationEvidence?: RawEvidence[];
  evaluationSectionScores?: Array<{ sectionName?: string; score?: number; evidence?: string[] }>;
  evaluationFindings?: Array<{ question?: string; answerEvidence?: string; gap?: string; conceptToReview?: string; recommendedPractice?: string }>;
  startLevel?: number;
  answerNotes?: AnswerNote[];
  resumeReview?: PublicReview;
  transcript?: RawTurn[];
  elapsedSeconds?: number;
  totalDurationMinutes?: number;
};

export interface SessionRow {
  session_id: string;
  user_id?: string | null;
  interview_type?: string | null;
  source_label?: string | null;
  status: string;
  started_at: string;
  updated_at?: string;
  session_state: RawState;
}

export interface InterviewReportRecord {
  id: string;
  interviewType: "resume" | "role";
  interviewMode: "technical" | "system-design";
  title: string;
  date: string;
  durationSeconds: number;
  durationMinutes: number;
  overallScore: number | null;
  readinessAssessment: string;
  status: string;
  categories: Array<{ name: keyof typeof categoryWeights; weight: number; score: number | null; evidence: string[] }>;
  systemDesignScores: Array<{ name: keyof typeof systemDesignWeights; weight: number; score: number | null; evidence: string[] }>;
  strongestPoints: string[];
  weaknessAreas: string[];
  recommendations: string[];
  sectionScores: Array<{ sectionName: string; score: number; evidence: string[] }>;
  findings: Array<{ question: string; answerEvidence: string; gap: string; conceptToReview: string; recommendedPractice: string }>;
  /** How the interview adapted: the interviewer's grade of each answer, in order. */
  answers: Array<{ stage: string; area: string; skill: string; score: number; level: number; levelName: string; evidence: string; gap: string; atSeconds: number }>;
  areas: Array<{ name: string; score: number | null; answers: number }>;
  finalLevel: { level: number; name: string } | null;
  turns: Array<{ id: string; role: string; speaker: string; text: string; timestamp: string }>;
  /** How the person spoke, or null when they said too little. */
  speaking: SpeakingStats | null;
  /** What a recruiter saw in the resume and behind its links. */
  resumeReview: PublicReview | null;
  /** Skills found in the resume that this interview was based on. */
  resumeSkills: string[];
}

function normalizeCategory(input: string | undefined): keyof typeof categoryWeights | null {
  if (!input) return null;
  if (input in categoryWeights) return input as keyof typeof categoryWeights;
  if (input === "JavaScript and React" || input === "Backend and APIs") return "Technical Skills";
  if (input === "Database") return "Computer Fundamentals";
  if (input === "DSA") return "Coding Skills";
  if (input === "Projects") return "Thinking Ability";
  if (input === "Communication") return "Communication Skills";
  return null;
}

export function toInterviewReport(row: SessionRow): InterviewReportRecord {
  const state = row.session_state || {};
  const evidence = new Map<keyof typeof categoryWeights, { points: number; weight: number; storedWeight: number; quotes: string[] }>();
  for (const item of Array.isArray(state.evaluationEvidence) ? state.evaluationEvidence : []) {
    const name = normalizeCategory(item.category);
    if (!name || typeof item.score !== "number" || !Number.isFinite(item.score)) continue;
    const weight = typeof item.weight === "number" && item.weight > 0 ? item.weight : categoryWeights[name];
    const bucket = evidence.get(name) || { points: 0, weight: 0, storedWeight: weight, quotes: [] };
    bucket.points += Math.max(0, Math.min(100, item.score)) * weight;
    bucket.weight += weight;
    if (typeof item.evidence === "string" && item.evidence.trim()) bucket.quotes.push(item.evidence.trim());
    evidence.set(name, bucket);
  }

  const categories = Object.entries(categoryWeights).map(([name, weight]) => {
    const key = name as keyof typeof categoryWeights;
    const bucket = evidence.get(key);
    // Older reports keep the weights they were scored with.
    return { name: key, weight: bucket?.storedWeight ?? weight, score: bucket ? Math.round(bucket.points / bucket.weight) : null, evidence: bucket?.quotes.slice(0, 3) || [] };
  });
  const interviewMode = state.activePlan?.planMetadata?.interviewMode === "system-design" ? "system-design" : "technical";
  const systemDesignScores = Object.entries(systemDesignWeights).map(([name, weight]) => {
    const key = name as keyof typeof systemDesignWeights;
    const entries = (Array.isArray(state.evaluationEvidence) ? state.evaluationEvidence : []).filter((entry) => entry.category === key && typeof entry.score === "number" && Number.isFinite(entry.score));
    const totalWeight = entries.reduce((total, entry) => total + (typeof entry.weight === "number" && entry.weight > 0 ? entry.weight : weight), 0);
    const points = entries.reduce((total, entry) => total + Math.max(0, Math.min(100, entry.score || 0)) * (typeof entry.weight === "number" && entry.weight > 0 ? entry.weight : weight), 0);
    return { name: key, weight, score: totalWeight ? Math.round(points / totalWeight) : null, evidence: entries.flatMap((entry) => typeof entry.evidence === "string" ? [entry.evidence] : []).slice(0, 3) };
  });
  const scored = categories.filter((category) => category.score !== null);
  const scoredWeight = scored.reduce((total, category) => total + category.weight, 0);
  const designScored = systemDesignScores.filter((category) => category.score !== null);
  const designWeight = designScored.reduce((total, category) => total + category.weight, 0);
  const overallScore = interviewMode === "system-design" && designWeight > 0
    ? Math.round(designScored.reduce((total, category) => total + (category.score || 0) * category.weight, 0) / designWeight)
    : scoredWeight > 0
    ? Math.round(scored.reduce((total, category) => total + (category.score || 0) * category.weight, 0) / scoredWeight)
    : null;
  const scoredSorted = [...(interviewMode === "system-design" ? designScored : scored)].sort((a, b) => (b.score || 0) - (a.score || 0));
  const strongestPoints = scoredSorted.filter((category) => category.score !== null).slice(0, Math.min(2, scoredSorted.length)).map((category) => `${category.name}: ${category.score}/100 based on your answer evidence.`);
  const weaknessAreas = [...scoredSorted].reverse().filter((category) => (category.score || 0) < 70).slice(0, 3).map((category) => `${category.name}: ${category.score}/100`);
  const recommendations = interviewMode === "system-design"
    ? systemDesignScores.filter((category) => category.score !== null && (category.score || 0) < 75).slice(0, 3).map((category) => systemDesignAdvice[category.name])
    : categories.filter((category) => category.score !== null && (category.score || 0) < 75).slice(0, 3).map((category) => categoryAdvice[category.name]);
  const meta = state.activePlan?.planMetadata;
  const durationSeconds = typeof state.elapsedSeconds === "number" ? state.elapsedSeconds : 0;
  const notes = (Array.isArray(state.answerNotes) ? state.answerNotes : []).filter((note) => note && Number.isFinite(note.score) && Number.isFinite(note.level));
  const interviewType = row.interview_type === "resume" ? "resume" : "role";
  const roleTitle = row.source_label || meta?.roleName || (interviewType === "resume" ? "Resume interview" : "Interview");
  return {
    id: row.session_id,
    interviewType,
    interviewMode,
    title: roleTitle,
    date: row.started_at,
    durationSeconds,
    durationMinutes: Math.max(1, Math.ceil(durationSeconds / 60)),
    overallScore,
    readinessAssessment: overallScore === null
      ? "Not enough recorded answer evidence to assess readiness."
      : overallScore >= 80
        ? "Strong readiness across the areas measured in this interview."
        : overallScore >= 65
          ? "Developing readiness; review the evidence-based recommendations below."
          : "More practice is recommended in the areas measured below.",
    status: row.status,
    categories: interviewMode === "system-design" ? [] : categories,
    systemDesignScores,
    strongestPoints,
    weaknessAreas,
    recommendations,
    sectionScores: (Array.isArray(state.evaluationSectionScores) ? state.evaluationSectionScores : []).flatMap((item) =>
      typeof item.sectionName === "string" && typeof item.score === "number" && Number.isFinite(item.score)
        ? [{ sectionName: item.sectionName, score: Math.max(0, Math.min(100, Math.round(item.score))), evidence: Array.isArray(item.evidence) ? item.evidence.filter((value): value is string => typeof value === "string").slice(0, 3) : [] }]
        : []
    ),
    findings: (Array.isArray(state.evaluationFindings) ? state.evaluationFindings : []).flatMap((item) =>
      typeof item.question === "string" && typeof item.answerEvidence === "string"
        ? [{ question: item.question, answerEvidence: item.answerEvidence, gap: item.gap || "", conceptToReview: item.conceptToReview || "", recommendedPractice: item.recommendedPractice || "" }]
        : []
    ).slice(0, 12),
    answers: notes.map((note) => ({ stage: state.activePlan?.rounds?.[note.round]?.name || "", area: note.area, skill: note.skill, score: note.score, level: note.level, levelName: LEVELS[note.level - 1]?.name || "", evidence: note.evidence || "", gap: note.gap || "", atSeconds: note.atSeconds || 0 })),
    areas: notes.length ? ANSWER_AREAS.map((name) => { const own = notes.filter((note) => note.area === name); return { name, answers: own.length, score: own.length ? Math.round(own.reduce((sum, note) => sum + note.score, 0) / own.length * 10) / 10 : null }; }) : [],
    finalLevel: notes.length ? (() => { const level = levelAfter(state.startLevel || notes[0].level, notes.map((note) => note.score)); return { level, name: LEVELS[level - 1].name }; })() : null,
    turns: (Array.isArray(state.transcript) ? state.transcript : []).map((turn, index) => ({
      id: turn.id || `${row.session_id}-${index}`,
      role: turn.role || "system",
      speaker: turn.speaker || (turn.role === "candidate" ? "You" : "Interviewer"),
      text: turn.text || "",
      timestamp: turn.timestamp || "",
    })).filter((turn) => turn.text),
    speaking: speakingStats(Array.isArray(state.transcript) ? state.transcript : []),
    resumeReview: Array.isArray(state.resumeReview?.claims) && Array.isArray(state.resumeReview.firstLook) && Array.isArray(state.resumeReview.sources) && state.resumeReview.claims.length + state.resumeReview.firstLook.length > 0 ? state.resumeReview : null,
    resumeSkills: Array.isArray(meta?.candidateContext?.topSkills) ? meta.candidateContext.topSkills.filter((skill): skill is string => typeof skill === "string" && Boolean(skill.trim())) : [],
  };
}

export function summarizeReports(reports: InterviewReportRecord[]) {
  const scored = reports.filter((report) => report.overallScore !== null);
  const average = scored.length ? Math.round(scored.reduce((total, report) => total + (report.overallScore || 0), 0) / scored.length) : null;
  const best = scored.length ? Math.max(...scored.map((report) => report.overallScore || 0)) : null;
  const categoryAverages = Object.keys(categoryWeights).map((name) => {
    const category = name as keyof typeof categoryWeights;
    const observations = reports.map((report) => report.categories.find((item) => item.name === category)?.score).filter((score): score is number => typeof score === "number");
    return { name: category, score: observations.length ? Math.round(observations.reduce((total, score) => total + score, 0) / observations.length) : null };
  });
  const sorted = categoryAverages.filter((item) => item.score !== null).sort((a, b) => (b.score || 0) - (a.score || 0));
  return {
    completedCount: reports.length,
    averageScore: average,
    bestScore: best,
    categoryAverages,
    strongestArea: sorted[0] || null,
    weakestArea: sorted.length ? sorted[sorted.length - 1] : null,
    progress: [...scored].reverse().slice(-8).map((report) => ({ id: report.id, date: report.date, score: report.overallScore })),
  };
}
