/** Messages about finished interviews. They carry an id and never what somebody said. */
export const TOPICS = { score: "interview.completed", retry: "interview.completed.retry", dead: "interview.completed.dead" } as const;

export interface ScoreJob {
  sessionId: string;
  /** How often it was tried before. */
  attempt: number;
  queuedAt: number;
  /** For a retry: not earlier than this. */
  notBefore?: number;
  /** Also score an interview whose earlier attempts all failed. */
  again?: boolean;
  reason?: string;
}

export const RETRY_SECONDS = [15, 90, 600];
/** Up to a fifth more, so that jobs that failed together do not all come back together. */
const spread = (seconds: number, random: number) => Math.round(seconds * 1000 * (1 + random * 0.2));

export function readJob(text: string | undefined): ScoreJob | null {
  let value: Partial<ScoreJob> | null;
  try { value = JSON.parse(text || "") as Partial<ScoreJob> | null; } catch { return null; }
  if (typeof value?.sessionId !== "string" || !/^[0-9a-f-]{36}$/i.test(value.sessionId)) return null;
  const count = (number: unknown) => typeof number === "number" && Number.isFinite(number) && number >= 0 ? number : 0;
  return { sessionId: value.sessionId, attempt: Math.floor(count(value.attempt)), queuedAt: count(value.queuedAt), ...(value.notBefore ? { notBefore: count(value.notBefore) } : {}), ...(value.again === true ? { again: true } : {}) };
}

/** Where a failed job goes: back in line after a growing pause, and after the last pause to the dead letters. */
export function afterFailure(job: ScoreJob, reason: string, now = Date.now(), random = Math.random()): { topic: string; job: ScoreJob } {
  const pause = RETRY_SECONDS[job.attempt], failed = { ...job, attempt: job.attempt + 1, reason: reason.slice(0, 160) };
  if (pause === undefined) { delete failed.notBefore; return { topic: TOPICS.dead, job: failed }; }
  return { topic: TOPICS.retry, job: { ...failed, notBefore: now + spread(pause, random) } };
}
