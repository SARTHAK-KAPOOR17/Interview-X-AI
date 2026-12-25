export type CodingLanguageKey = "c" | "cpp" | "java" | "javascript" | "python" | "typescript" | "go" | "csharp" | "rust" | "php";

export interface CodingLanguage {
  key: CodingLanguageKey;
  label: string;
  judge0Id: number;
  editorLanguage: string;
}

export interface CodingCase {
  input: string;
  expectedOutput: string;
}

export interface CodingProblem {
  problemId: string;
  title: string;
  difficulty: "Easy" | "Medium" | "Hard";
  description: string;
  inputFormat: string;
  outputFormat: string;
  constraints: string[];
  examples: Array<{ input: string; output: string; explanation: string }>;
  complexityDiscussion: string;
  suggestedTimeLimitMinutes: number;
  starterCode: Partial<Record<CodingLanguageKey, string>>;
  /** Server-only code that wraps a function solution in the Judge0 stdin/stdout runner. */
  executionHarnesses: Partial<Record<CodingLanguageKey, string>>;
  publicTests: CodingCase[];
  hiddenTests: CodingCase[];
}

export interface CodingAssessment {
  assessmentId: string;
  version: 1;
  totalDurationMinutes: 30;
  questions: [CodingProblem, CodingProblem];
}

export interface CodingCaseResult {
  index: number;
  passed: boolean;
  status: string;
  runtimeMs: number | null;
  memoryKb: number | null;
  input?: string;
  expectedOutput?: string;
  actualOutput?: string;
  error?: string;
}
