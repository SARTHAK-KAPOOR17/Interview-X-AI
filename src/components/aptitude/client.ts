import type { AptitudeSection, PublicAptitudeQuestion } from "@/lib/aptitude/types";

export type Answer = { correctOption: number; explanation: string; solution: string };
export type TopicProgress = { attempts: number; right: number; tried: number; solved: number; timeMs: number };
export type Profile = {
  profile: { attempts: number; correct: number; accuracy: number; streakDays: number; topics: Record<string, TopicProgress>; latest: Record<string, boolean>; weakTopics: string[]; lastTopicId: string | null };
  bookmarks: string[];
  assessments: Array<{ assessmentId: string; status: string; score: number | null; total: number; createdAt: string; minutes: number; topicIds: string[] }>;
};
export type Tally = { correct: number; total: number; skipped: number; accuracy: number };
export type Assessment = {
  assessmentId: string; status: "in_progress" | "completed" | "expired"; minutes: number; startsAt: string; deadlineAt: string; completedAt: string | null; serverNow: number;
  answers: Record<string, number>; marked: string[]; questions: PublicAptitudeQuestion[];
  results?: {
    total: number; correctCount: number; incorrectCount: number; unansweredCount: number; score: number;
    sectionScores: Array<Tally & { section: AptitudeSection; title: string }>;
    topicScores: Array<Tally & { topicId: string; name: string }>;
    outcomes: Array<Answer & { questionId: string; topicId: string; selectedOption: number | null; correct: boolean }>;
  };
};

export class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

/** Calls an aptitude API and turns every failure into a message a person can act on. */
export async function api<T>(path: string, options: { body?: unknown; signal?: AbortSignal; keepalive?: boolean } = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/aptitude/${path}`, {
      signal: options.signal, keepalive: options.keepalive,
      ...(options.body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(options.body) }),
    });
  } catch (cause) {
    if (options.signal?.aborted) throw cause;
    throw new ApiError("Could not reach the server. Check your connection and retry.", 0);
  }
  const value = await response.json().catch(() => null);
  if (!response.ok || !value) throw new ApiError(value?.error || `The request failed (${response.status}). Retry in a moment.`, response.status);
  return value as T;
}

export const messageOf = (cause: unknown) => cause instanceof Error ? cause.message : "Something went wrong. Retry in a moment.";

/** One accent per section, used for bubbles, tabs and progress. */
export const ACCENT: Record<AptitudeSection, { text: string; fill: string; soft: string; border: string; hex: string }> = {
  quantitative: { text: "text-blue-700", fill: "bg-blue-600", soft: "bg-blue-50", border: "border-blue-600", hex: "#2563eb" },
  logical: { text: "text-violet-700", fill: "bg-violet-600", soft: "bg-violet-50", border: "border-violet-600", hex: "#7c3aed" },
  verbal: { text: "text-teal-700", fill: "bg-teal-600", soft: "bg-teal-50", border: "border-teal-600", hex: "#0d9488" },
  "verbal-reasoning": { text: "text-orange-700", fill: "bg-orange-600", soft: "bg-orange-50", border: "border-orange-600", hex: "#ea580c" },
};

export const LETTERS = ["A", "B", "C", "D"];
export const LEVEL_STYLE = { easy: "bg-emerald-50 text-emerald-700", medium: "bg-amber-50 text-amber-800", hard: "bg-rose-50 text-rose-700" };
export const clock = (seconds: number) => {
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3600);
  const rest = `${String(Math.floor(total / 60) % 60).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
  return hours ? `${hours}:${rest}` : rest;
};
