import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { topicByName } from "../src/lib/aptitude/topics.ts";

const inputPath = process.argv[2];
const dryRun = process.argv.includes("--dry-run");
if (!inputPath) {
  console.error("Usage: npm run import:aptitude-bank -- path/to/authored-questions.jsonl");
  process.exit(2);
}

const bankFile = resolve("src/lib/aptitude/question-bank.ts");
const existingSource = readFileSync(bankFile, "utf8");
const existingIds = new Set([...existingSource.matchAll(/q\(\"([^\"]+)\"/g)].map((match) => match[1]));
const allowedBands = new Set(["0-10", "10-20", "20-30", "30-40", "40-50"]);
const lines = readFileSync(resolve(inputPath), "utf8").replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim());
const incomingIds = new Set();
const imported = lines.map((line, index) => {
  let item;
  try { item = JSON.parse(line); } catch { throw new Error(`Line ${index + 1}: invalid JSON.`); }
  const fail = (message) => { throw new Error(`Line ${index + 1}: ${message}`); };
  if (!item || typeof item !== "object" || Array.isArray(item)) fail("expected a question object.");
  if (typeof item.id !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id)) fail("id must be a stable lowercase slug.");
  if (existingIds.has(item.id) || incomingIds.has(item.id)) fail(`duplicate question id '${item.id}'.`);
  incomingIds.add(item.id);
  if (topicByName(String(item.topic))?.section !== item.section) fail("section/topic is not in the supported aptitude catalog.");
  if (!item.difficulty || !["easy", "medium", "hard"].includes(item.difficulty)) fail("difficulty must be easy, medium, or hard.");
  if (typeof item.prompt !== "string" || item.prompt.trim().length < 15) fail("prompt must contain at least 15 characters.");
  if (!Array.isArray(item.options) || item.options.length !== 4 || item.options.some((option) => typeof option !== "string" || !option.trim())) fail("options must contain four non-empty strings.");
  if (new Set(item.options.map((option) => option.trim().toLowerCase())).size !== 4) fail("answer options must be distinct.");
  if (!Number.isInteger(item.answerIndex) || item.answerIndex < 0 || item.answerIndex > 3) fail("answerIndex must be an integer from 0 to 3.");
  if (typeof item.explanation !== "string" || item.explanation.trim().length < 20) fail("explanation must explain why the answer is correct.");
  if (typeof item.solution !== "string" || item.solution.trim().length < 10) fail("solution must contain a worked answer or reasoning.");
  if (!Number.isInteger(item.timeTargetSeconds) || item.timeTargetSeconds < 15 || item.timeTargetSeconds > 3600) fail("timeTargetSeconds must be from 15 to 3600.");
  if (!Array.isArray(item.packageBands) || !item.packageBands.length || item.packageBands.some((band) => !allowedBands.has(band))) fail("packageBands must use supported package bands.");
  return { ...item, prompt: item.prompt.trim(), options: item.options.map((option) => option.trim()), explanation: item.explanation.trim(), solution: item.solution.trim() };
});

const output = resolve("src/lib/aptitude/imported-questions.json");
if (!dryRun) writeFileSync(output, `${JSON.stringify(imported, null, 2)}\n`, "utf8");
console.log(`${dryRun ? "Validated" : "Imported"} ${imported.length} authored aptitude questions${dryRun ? " (dry run; no files changed)" : ` into ${output}`}.`);
console.log("Run npm run build:aptitude-bank to add them to the app, then the aptitude tests.");
