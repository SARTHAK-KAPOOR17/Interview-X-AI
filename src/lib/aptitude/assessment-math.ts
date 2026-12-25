import type { AptitudeTopic } from "./topics.ts";
import type { AptitudeDifficulty } from "./types.ts";

export type AssessmentLevel = "easy" | "balanced" | "hard";
export const MAX_ASSESSMENT_QUESTIONS = 150;
export const LEVEL_MIX: Record<AssessmentLevel, AptitudeDifficulty[]> = {
  easy: ["easy", "medium", "easy", "easy", "medium"],
  balanced: ["easy", "medium", "hard", "medium", "easy", "medium", "hard", "medium", "easy", "medium"],
  hard: ["hard", "medium", "hard", "hard", "medium"],
};
const LEVEL_TIME: Record<AptitudeDifficulty, number> = { easy: 0.75, medium: 1, hard: 1.35 };

export const questionSeconds = (topicSeconds: number, difficulty: AptitudeDifficulty) => Math.round(topicSeconds * LEVEL_TIME[difficulty] / 5) * 5;

/** How many questions fit the time. The server picks the exact set, so this is close, not exact. */
export function estimateQuestions(topics: readonly AptitudeTopic[], minutes: number, level: AssessmentLevel, pace: number) {
  if (!topics.length) return 0;
  const mix = LEVEL_MIX[level];
  const perTopic = topics.map((topic) => mix.reduce((sum, difficulty) => sum + questionSeconds(topic.seconds, difficulty), 0) / mix.length);
  const average = perTopic.reduce((sum, seconds) => sum + seconds, 0) / perTopic.length * pace;
  return Math.max(1, Math.min(MAX_ASSESSMENT_QUESTIONS, Math.round(minutes * 60 / average)));
}
