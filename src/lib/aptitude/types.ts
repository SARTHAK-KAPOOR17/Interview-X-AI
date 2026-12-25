export type AptitudeSection = "quantitative" | "logical" | "verbal" | "verbal-reasoning";
export type AptitudeDifficulty = "easy" | "medium" | "hard";

/** Table or chart shown with a data-interpretation question. */
export type AptitudeData =
  | { type: "table" | "bar" | "line" | "pie"; title: string; labels: string[]; values: number[]; label: string }
  | { type: "grid"; title: string; columns: string[]; labels: string[]; rows: number[][] };

/** What the browser receives before a question is answered. */
export type PublicAptitudeQuestion = {
  id: string;
  topicId: string;
  difficulty: AptitudeDifficulty;
  prompt: string;
  options: string[];
  seconds: number;
  data?: AptitudeData;
  passage?: string;
};

export type AptitudeAnswer = { correctOption: number; explanation: string; solution: string };
export type AptitudeQuestionFull = PublicAptitudeQuestion & AptitudeAnswer;
