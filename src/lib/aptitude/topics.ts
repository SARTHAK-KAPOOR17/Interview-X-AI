import type { AptitudeSection } from "./types.ts";

/** seconds = time a medium question of this topic should take in an exam. */
export type AptitudeTopic = { id: string; name: string; section: AptitudeSection; group: string; seconds: number };

const CATALOG: Record<AptitudeSection, Record<string, string>> = {
  quantitative: {
    "Number basics": "number-system|Number System|60, hcf-lcm|HCF and LCM|60, simplification|Simplification|45, surds-indices|Surds and Indices|55, decimals-fractions|Decimals and Fractions|50, square-cube-roots|Square and Cube Roots|50, logarithms|Logarithms|60",
    "Percentages and money": "percentage|Percentage|60, profit-loss|Profit and Loss|65, discount|Discount|60, simple-interest|Simple Interest|60, compound-interest|Compound Interest|75",
    "Ratios and averages": "ratio-proportion|Ratio and Proportion|60, partnership|Partnership|70, average|Average|60, mixture-allegation|Mixture and Allegation|75, ages|Problems on Ages|60",
    "Time, work and speed": "time-work|Time and Work|70, pipes-cisterns|Pipes and Cisterns|70, speed-distance|Time, Speed and Distance|70, trains|Problems on Trains|70, boats-streams|Boats and Streams|70, races-games|Races and Games|70",
    "Algebra and progressions": "linear-equations|Linear Equations|65, quadratic-equations|Quadratic Equations|70, arithmetic-progression|Arithmetic Progression (AP)|65, geometric-progression|Geometric Progression (GP)|65, harmonic-progression-means|Harmonic Progression and Means|65",
    "Counting and chance": "permutation-combination|Permutation and Combination|70, probability|Probability|70, sets-venn|Sets and Venn Diagrams|65",
    "Geometry and measurement": "geometry|Geometry|65, mensuration-2d|Mensuration: Area|65, mensuration-3d|Mensuration: Volume|70, trigonometry-heights|Trigonometry and Heights|65, coordinate-geometry|Coordinate Geometry|65",
    "Data handling": "statistics|Statistics|60, data-interpretation|Data Interpretation: Charts|75, data-tables|Data Interpretation: Tables|75",
  },
  logical: {
    "Series and patterns": "number-series|Number Series|50, missing-number|Missing Number|60, alphabet-series|Alphabet Series|50, coding-decoding|Coding and Decoding|60, number-letter-analogy|Number and Letter Analogy|45, odd-one-out|Odd One Out|45",
    "Relations and order": "blood-relations|Blood Relations|60, direction-sense|Direction Sense|60, ranking-order|Ranking and Order|55",
    "Arrangements and puzzles": "seating-arrangement|Seating Arrangement: Rows|110, circular-seating|Seating Arrangement: Circles|120, puzzles|Puzzles|120",
    "Deduction": "syllogism|Syllogism|60, inequalities|Inequalities|50, input-output|Input and Output|90, data-sufficiency|Data Sufficiency|75",
    "Time, shapes and symbols": "clocks|Clocks|60, calendars|Calendars|60, cubes-dice|Cubes and Dice|60, mathematical-operations|Mathematical Operations|55",
  },
  verbal: {
    "Vocabulary": "synonyms|Synonyms|25, antonyms|Antonyms|25, idioms-phrases|Idioms and Phrases|30, one-word-substitution|One-Word Substitution|30, spelling|Spelling|25, commonly-confused-words|Commonly Confused Words|30, phrasal-verbs|Phrasal Verbs|30",
    "Grammar": "articles|Articles|25, prepositions|Prepositions|25, tenses|Tenses|35, subject-verb-agreement|Subject-Verb Agreement|35, connectors-conjunctions|Connectors and Conjunctions|35, active-passive-voice|Active and Passive Voice|40, direct-indirect-speech|Direct and Indirect Speech|45",
    "Sentence skills": "sentence-completion|Sentence Completion|35, sentence-correction|Sentence Correction|40, error-spotting|Error Spotting|40, para-jumbles|Para Jumbles|80",
    "Reading": "reading-comprehension|Reading Comprehension|70",
  },
  "verbal-reasoning": {
    "Words and order": "verbal-analogy|Verbal Analogy|35, verbal-classification|Verbal Classification|35, logical-word-order|Logical Order of Words|45, dictionary-order|Dictionary Order and Word Building|50",
    "Statements": "statement-conclusion|Statement and Conclusion|55, statement-assumption|Statement and Assumption|60, statement-argument|Statement and Argument|60, course-of-action|Course of Action|55",
    "Reasoning": "cause-effect|Cause and Effect|50, if-then-logic|If-Then Logic|45, critical-reasoning|Critical Reasoning|75",
  },
};

export const APTITUDE_TOPICS: readonly AptitudeTopic[] = Object.entries(CATALOG).flatMap(([section, groups]) =>
  Object.entries(groups).flatMap(([group, list]) => list.split(/, (?=[a-z0-9-]+\|)/).map((entry) => {
    const [id, name, seconds] = entry.split("|");
    return { id, name, section: section as AptitudeSection, group, seconds: Number(seconds) };
  })));

const BY_ID = new Map(APTITUDE_TOPICS.map((topic) => [topic.id, topic]));
export const topicById = (id: string) => BY_ID.get(id);

/** Names used by the first authored questions and accepted by the import script. */
export const LEGACY_TOPIC_NAMES: Record<string, string> = {
  "Time, speed and distance": "speed-distance",
  "Fill in the blanks": "sentence-completion",
  "Vocabulary": "synonyms",
  "Synonyms and antonyms": "synonyms",
  "Algebra": "linear-equations",
  "Trains": "trains",
  "Ages": "ages",
  "Mensuration": "mensuration-2d",
  "Data interpretation": "data-interpretation",
  "Analogy": "number-letter-analogy",
  "Classification": "odd-one-out",
  "Seating arrangement": "seating-arrangement",
};

export function topicByName(name: string) {
  const key = name.trim().toLowerCase();
  const alias = Object.entries(LEGACY_TOPIC_NAMES).find(([legacy]) => legacy.toLowerCase() === key)?.[1];
  const plain = (value: string) => value.toLowerCase().replace(/ and |[^a-z]+/g, "");
  return (alias && BY_ID.get(alias)) || APTITUDE_TOPICS.find((topic) => topic.name.toLowerCase() === key || plain(topic.name) === plain(name)) || BY_ID.get(key);
}
