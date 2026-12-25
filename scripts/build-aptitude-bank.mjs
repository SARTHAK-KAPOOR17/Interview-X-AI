/**
 * Freezes the aptitude question generators in content/aptitude into JSON files.
 * Run: npm run build:aptitude-bank
 * Question ids are "<topic>.<number>", so a changed generator can give an old id to a new question.
 * Only add templates at the end of a topic, or accept that saved history for that topic will shift.
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { rng, finish } from "../content/lib.mjs";
import { APTITUDE_TOPICS, topicByName } from "../src/lib/aptitude/topics.ts";
import { APTITUDE_QUESTIONS } from "../src/lib/aptitude/question-bank.ts";

const TARGET = 120;
const MINIMUM = 100;
const out = join(import.meta.dirname, "../src/lib/aptitude/bank");
const generators = Object.assign({}, ...(await Promise.all(["quant-arithmetic", "quant-advanced", "logical", "verbal", "reasoning"].map((name) => import(`../content/aptitude/${name}.mjs`)))).map((module) => module.default));

const tidy = (text) => text
  .replace(/\d+\.\d{7,}/g, (n) => String(Number(Number(n).toFixed(4))))
  .replace(/(?<![\d.,])1 (year|month|week|day|hour|minute|second|litre|unit|person|member)s\b/g, "1 $1")
  .replace(/\b([Aa]) (?=(?:8\d*|11|18)(?:,\d{3})* ?(?:m|km|cm|kg|litre|minute|hour|day|year)\b)/g, "$1n ")
  .replace(/(^|[\s(=,÷×+[|])-(?=\d)/g, "$1−");
const deepTidy = (question) => ({ ...question, prompt: tidy(question.prompt), options: question.options.map(tidy), solution: tidy(question.solution) });

function build(topic) {
  const templates = generators[topic.id];
  if (!templates) throw new Error(`No generator for ${topic.id}`);
  const seen = new Set();
  const made = [];
  const add = (template, index, question, difficulty) => {
    if (!question) return false;
    const clean = deepTidy(question);
    const key = [clean.prompt, clean.passage, JSON.stringify(clean.data || ""), /^Which (spelling|sentence) is correct\?$/.test(clean.prompt) ? clean.options[clean.answerIndex] : ""].join("|");
    if (seen.has(key)) return false;
    seen.add(key);
    made.push({ ...clean, difficulty, note: template.e, index });
    return true;
  };
  templates.forEach((template, index) => template.list?.forEach((entry, position) => {
    const r = rng(`${topic.id}${index}/${position}`);
    for (let attempt = 0; attempt < 8; attempt++) {
      const raw = template.make(r, entry, position);
      if (add(template, index, finish(raw, r), raw?.d || template.d)) return;
    }
  }));
  for (let round = 0; round < 80 && made.length < TARGET; round++) {
    templates.forEach((template, index) => {
      if (template.list || made.length >= TARGET) return;
      for (let attempt = 0; attempt < 120; attempt++) {
        const r = rng(`${topic.id}${round}/${index}/${attempt}`);
        if (add(template, index, finish(template.g(r), r), template.d)) return;
      }
    });
  }
  // Mix the templates, then go from easy to hard. Questions on one passage stay together.
  const mixed = topic.id === "reading-comprehension" ? made : rng(`order:${topic.id}`).shuffle(made);
  return topic.id === "reading-comprehension" ? mixed : ["e", "m", "h"].flatMap((level) => mixed.filter((question) => question.difficulty === level));
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const index = {};
const legacy = {};
let total = 0;
for (const topic of APTITUDE_TOPICS) {
  const questions = build(topic);
  for (const question of APTITUDE_QUESTIONS.filter((item) => topicByName(item.topic)?.id === topic.id)) {
    legacy[question.id] = `${topic.id}.${questions.length + 1}`;
    questions.push({ prompt: question.prompt, options: question.options, answerIndex: question.answerIndex, solution: question.solution, note: question.explanation, difficulty: question.difficulty[0] });
  }
  const notes = [...new Set(questions.map((question) => question.note))];
  const problems = questions.filter((question) => question.options.length !== 4 || new Set(question.options).size !== 4 || !(question.answerIndex in question.options) || !question.solution || !question.note || /NaN|undefined|Infinity/.test(JSON.stringify(question)));
  if (questions.length < MINIMUM || problems.length) throw new Error(`${topic.id}: ${questions.length} questions, ${problems.length} broken ${JSON.stringify(problems[0] || "")}`);
  const guide = [...new Set(generators[topic.id].map((template) => String(template.e)))];
  index[topic.id] = { levels: questions.map((question) => question.difficulty).join(""), notes: guide };
  writeFileSync(join(out, `${topic.id}.json`), JSON.stringify({ notes, questions: questions.map((question) => ({ p: question.prompt, o: question.options, a: question.answerIndex, s: question.solution, n: notes.indexOf(question.note), ...(question.data ? { data: question.data } : {}), ...(question.passage ? { passage: question.passage } : {}) })) }));
  total += questions.length;
}
if (Object.keys(legacy).length !== APTITUDE_QUESTIONS.length) throw new Error("An authored question has no topic in the catalog.");
writeFileSync(join(out, "index.json"), JSON.stringify({ topics: index, legacy }));
writeFileSync(join(out, "loaders.ts"), `// Generated by scripts/build-aptitude-bank.mjs. Each topic loads only when it is needed.
export type BankFile = { notes: string[]; questions: Array<{ p: string; o: string[]; a: number; s: string; n: number; data?: unknown; passage?: string }> };
export const BANK_LOADERS: Record<string, () => Promise<{ default: unknown }>> = {
${APTITUDE_TOPICS.map((topic) => `  "${topic.id}": () => import("./${topic.id}.json", { with: { type: "json" } }),`).join("\n")}
};
`);
console.log(`${total} questions in ${APTITUDE_TOPICS.length} topics (fewest: ${Math.min(...Object.values(index).map((item) => item.levels.length))}).`);
