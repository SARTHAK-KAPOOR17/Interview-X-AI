/**
 * How the interview adapts. The live interviewer grades each answer through a tool call, and the reply
 * tells it the level and stage for its next question. The browser answers the call so that the
 * conversation does not wait, and the server keeps the same notes for the report.
 */
import { normalizeTargetPackage } from "../planning/package-bands.ts";
import { scheduledRoundIndex } from "../planning/section-schedule.ts";

export const LEVELS = [
  { name: "Foundation", ask: "one basic idea in plain words, or a very small example" },
  { name: "Core", ask: "how a concept works and when to use it, in a small practical case" },
  { name: "Applied", ask: "a realistic task or bug: the approach, the edge cases, and why this option over another" },
  { name: "Deep", ask: "internals, failure modes, performance and trade-offs, with numbers" },
  { name: "Expert", ask: "an ambiguous problem at scale with conflicting constraints, and a challenge to their decision" },
] as const;

export const ANSWER_AREAS = ["Technical knowledge", "Problem solving", "Projects and ownership", "Behavioural", "Communication", "Confidence"] as const;
export type AnswerArea = (typeof ANSWER_AREAS)[number];

export interface AnswerNote {
  area: AnswerArea;
  skill: string;
  /** 1 no idea, 2 weak, 3 acceptable, 4 good, 5 excellent. */
  score: number;
  evidence: string;
  gap: string;
  /** Level from 1 to 5 at which the question was asked. */
  level: number;
  round: number;
  atSeconds: number;
}

export const RECORD_ANSWER = "record_answer";
export const RECORD_ANSWER_TOOL = {
  name: RECORD_ANSWER,
  description: "Must be called first in every one of your turns after the candidate speaks, before any speech. It privately grades what they said and returns the level, stage and advice for your next question.",
  parameters: {
    type: "OBJECT",
    properties: {
      kind: { type: "STRING", enum: ["answer", "question", "unclear"], description: "answer: they answered, including a weak answer or I don't know. question: they asked you something or asked you to repeat. unclear: you could not make it out." },
      area: { type: "STRING", enum: [...ANSWER_AREAS], description: "What the answer showed most." },
      skill: { type: "STRING", description: "The specific skill or topic, in one to four words, such as SQL indexes or handling conflict." },
      score: { type: "INTEGER", description: "For the current level: 1 no idea, 2 weak or vague, 3 acceptable, 4 good, 5 excellent. Use 3 if kind is not answer." },
      evidence: { type: "STRING", description: "What they said that earned this score, in one short sentence." },
      gap: { type: "STRING", description: "What was missing or wrong, in one short sentence. Empty if nothing." },
    },
    required: ["kind", "area", "skill", "score", "evidence"],
  },
} as const;

const clamp = (value: number) => Math.min(LEVELS.length, Math.max(1, value));

/** The level of the first questions, from experience, target package and the chosen difficulty. */
export function startingLevel(input: { experienceLevel?: string; years?: number; salaryBand?: string; difficulty?: string }): number {
  const text = (input.experienceLevel || "").toLowerCase();
  const byYears = typeof input.years === "number" ? (input.years < 2 ? 2 : input.years < 6 ? 3 : 4) : null;
  const base = byYears ?? (/staff|principal|exec|director|lead/.test(text) ? 4 : /senior/.test(text) ? 3 : 2);
  const byPackage = { "0-10": -1, "10-20": 0, "20-30": 0, "30-40": 1, "40-50": 1 }[normalizeTargetPackage(input.salaryBand || "10-15")];
  const byDifficulty = ({ Advanced: 1, Extreme: 2, Principal: 2 } as Record<string, number>)[input.difficulty || ""] || 0;
  return clamp(base + byPackage + byDifficulty);
}

const CHANGE: Record<number, number> = { 1: -1, 2: -0.5, 3: 0, 4: 0.5, 5: 1 };

/** One excellent answer or two good ones raise the level. One failed or two weak ones lower it. */
export function levelAfter(start: number, scores: readonly number[]): number {
  let exact = clamp(start), level = Math.round(exact);
  for (const score of scores) {
    exact = clamp(exact + (CHANGE[score] ?? 0));
    if (exact >= level + 1) level = Math.floor(exact);
    else if (exact <= level - 1) level = Math.ceil(exact);
  }
  return level;
}

/** A score from 0 to 100, or null. The model sometimes writes 80 as "80". */
export function readScore(value: unknown): number | null {
  const score = typeof value === "string" && value.trim() ? Number(value) : value;
  return typeof score === "number" && Number.isFinite(score) ? Math.round(Math.max(0, Math.min(100, score))) : null;
}

/** Checks a tool call from the model. Returns null when there is no answer to grade. */
export function readAnswer(value: unknown): Pick<AnswerNote, "area" | "skill" | "score" | "evidence" | "gap"> | null {
  if (!value || typeof value !== "object") return null;
  const input = value as Record<string, unknown>;
  if (input.kind === "question" || input.kind === "unclear") return null;
  const score = Math.round(Number(input.score));
  if (!Number.isFinite(score) || score < 1 || score > 5) return null;
  const line = (item: unknown, max: number) => typeof item === "string" ? item.replace(/\s+/g, " ").trim().slice(0, max) : "";
  const gap = line(input.gap, 240);
  return {
    area: ANSWER_AREAS.find((area) => area === input.area) || "Technical knowledge",
    skill: line(input.skill, 60) || "General",
    score,
    evidence: line(input.evidence, 240),
    gap: /^(none|n\/a|nothing|no gap)\b/i.test(gap) ? "" : gap,
  };
}

type Stage = { name: string; duration: number; goal?: string };

/** The reply to a graded answer: what the interviewer should do next. */
export function nextStep(input: { stages: readonly Stage[]; start: number; notes: readonly AnswerNote[]; elapsedSeconds: number; /** Stage the interviewer is in now. */ stageNow: number }) {
  const { stages, start, notes } = input;
  const scores = notes.map((note) => note.score);
  const before = levelAfter(start, scores.slice(0, -1)), level = levelAfter(start, scores);
  const total = stages.reduce((sum, stage) => sum + stage.duration, 0) * 60;
  const elapsed = Math.min(total, Math.max(0, input.elapsedSeconds));
  const index = scheduledRoundIndex(stages, elapsed);
  const stage = stages[index], isLast = index === stages.length - 1;
  const stageEnds = stages.slice(0, index + 1).reduce((sum, item) => sum + item.duration, 0) * 60;
  const last = notes.at(-1);
  const moved = input.stageNow !== index;
  let sameSkill = 0;
  for (let i = notes.length - 1; i >= 0 && notes[i].skill.toLowerCase() === last?.skill.toLowerCase(); i--) sameSkill++;
  const left = total - elapsed;
  const advice = isLast && left < 75
    ? "Time is almost over. Thank the candidate, give two specific strengths and two specific improvements from their answers, and say goodbye. Do not ask another question."
    : moved ? `Move to the stage "${stage.name}" now, with one short sentence that links to what they said.`
    : isLast ? "Answer the candidate's question briefly, or invite one. Then give two specific strengths and two specific improvements."
    : last && last.score <= 2 ? (sameSkill >= 2 ? "They are stuck on this. Explain it in one sentence, then change to an easier topic." : "Give one small hint or ask a simpler version.")
    : sameSkill >= 3 ? "This topic is covered. Change to a different one in the same stage."
    : last && last.gap ? "Probe the gap you noted, without giving the answer."
    : "Go one step further on what they said, or open a new topic in this stage.";
  return {
    level: `${level} of ${LEVELS.length}, ${LEVELS[level - 1].name}`,
    level_change: level > before ? "raised" : level < before ? "lowered" : "same",
    ask_for: LEVELS[level - 1].ask,
    stage: stage.name,
    stage_goal: stage.goal || "",
    seconds_left_in_stage: Math.max(0, Math.round(stageEnds - elapsed)),
    seconds_left_in_interview: Math.round(left),
    not_covered_yet: ANSWER_AREAS.filter((area) => !notes.some((note) => note.area === area)),
    advice,
  };
}
