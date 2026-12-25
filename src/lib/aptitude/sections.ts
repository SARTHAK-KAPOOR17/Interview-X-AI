import type { AptitudeSection } from "./types.ts";

export const APTITUDE_SECTIONS: ReadonlyArray<{ id: AptitudeSection; title: string; description: string }> = [
  { id: "quantitative", title: "Quantitative Aptitude", description: "Number system, percentages, interest, progressions, geometry, data interpretation and more." },
  { id: "logical", title: "Logical Reasoning", description: "Series, coding, arrangements, puzzles, syllogisms, clocks and calendars." },
  { id: "verbal", title: "Verbal Ability", description: "Vocabulary, grammar, sentence skills and reading comprehension." },
  { id: "verbal-reasoning", title: "Verbal Reasoning", description: "Analogies, statements, arguments, cause and effect, critical reasoning." },
];
