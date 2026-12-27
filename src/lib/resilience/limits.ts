/** Requests per window for each caller. Everything that costs money or runs code belongs here. */
export const LIMITS = {
  "practice-run": { limit: 20, seconds: 60 },
  "practice-submit": { limit: 10, seconds: 60 },
  "interview-code-run": { limit: 6, seconds: 60 },
  "interview-code-submit": { limit: 4, seconds: 60 },
  "interview-start": { limit: 6, seconds: 60 },
  "resume-upload": { limit: 6, seconds: 60 },
  "resume-research": { limit: 6, seconds: 60 },
  "job-match": { limit: 6, seconds: 60 },
  "interview-plan": { limit: 20, seconds: 60 },
  "crisis-evaluate": { limit: 20, seconds: 60 },
  "ai-introduction": { limit: 10, seconds: 60 },
  "ai-test": { limit: 5, seconds: 60 },
} as const;
export type LimitName = keyof typeof LIMITS;
