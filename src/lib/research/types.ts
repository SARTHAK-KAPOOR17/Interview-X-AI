/** Kept with the private interview plan. The candidate sees it in the report, never during the interview. */
export interface ResumeResearch {
  status: "waiting" | "ready";
  links: ResumeLink[];
  sources: ResearchSource[];
  passages: Passage[];
  firstLook: { point: string; quote: string }[];
  probes: Probe[];
}
export type ResumeLink = { kind: "profile" | "repo" | "site"; url: string; owner?: string; repo?: string };
export interface ResearchSource { label: string; url: string; read: boolean; note: string }
export interface Passage {
  source: string;
  text: string;
  /** The meaning of the text as 256 small numbers, one byte each. Empty when the AI service could not be reached. */
  vector?: string;
}
/** One claim of the resume, what the links show about it, and how to question it. */
export interface Probe {
  id: string;
  claim: string;
  verdict: "shown" | "partly" | "not_found" | "resume_only";
  finding: string;
  source: string;
  question: string;
  /** For an answer without detail. */
  ifVague: string;
  /** For a good answer. It goes to where only the person who built it can follow. */
  ifStrong: string;
}

/** What the waiting room is told while the resume is read, one JSON object per line. */
export type ResearchEvent =
  | { type: "resume"; lines: string[]; stops: Array<{ line: number; what: string }> }
  | { type: "source"; url: string; label: string; state: "opening" | "read" | "failed"; note?: string }
  | { type: "thinking" }
  | { type: "ready"; probes: number; sources: number }
  | { type: "failed"; message: string };
