/**
 * Turns the definitions in content/coding into the served bank.
 * Every expected answer is produced by running the reference solution, which is also checked for limits and types.
 *   node scripts/build-coding-bank.mjs [--check] [file.mjs ...]   (--check: validate only, for the files named)
 */
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { constraints, makeInput, problems, rng, TOPICS } from "../content/coding/lib.mjs";
import { JS_RUNTIME } from "../src/lib/coding-practice/js-runtime.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const checkOnly = args.includes("--check");
const wanted = args.filter((arg) => arg.endsWith(".mjs"));
const files = (wanted.length ? wanted : readdirSync(join(root, "content/coding")).filter((name) => name.endsWith(".mjs") && name !== "lib.mjs" && name !== "why.mjs").sort());
const groups = [];
for (const file of files) { const from = problems.length; await import(pathToFileURL(join(root, "content/coding", file))); groups.push({ kind: ["patterns-", "original-", "contest-"].findIndex((start) => file.startsWith(start)), items: problems.slice(from) }); }
// Default order: take turns between the files so that topics mix. The classics come first, then the pattern sets, the original problems and the contest problems.
const mix = (lists) => { const out = []; for (let i = 0; lists.some((l) => i < l.length); i++) for (const l of lists) if (i < l.length) out.push(l[i]); return out; };
const ofKind = (kind) => mix(groups.filter((g) => g.kind === kind).map((g) => g.items));
const [classics, patterns, originals, contests] = [-1, 0, 1, 2].map(ofKind);
problems.splice(0, problems.length, ...classics, ...patterns, ...originals, ...contests);
/** Same order as COLLECTIONS in src/lib/coding-practice/catalog.ts. */
const collectionOf = new Map([...[...classics, ...patterns].map((p) => [p, 0]), ...originals.map((p) => [p, 1]), ...contests.map((p) => [p, 2])]);

const hash = (text) => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const clone = (value) => JSON.parse(JSON.stringify(value));
const runtime = new Function(`${JS_RUNTIME}; return { ListNode, TreeNode, __toArg, __toJson };`)();
const errors = []; const warnings = [];

function typeOk(type, v) {
  if (type === "int") return Number.isInteger(v) && Math.abs(v) <= 2147483647;
  if (type === "double") return typeof v === "number" && Number.isFinite(v);
  if (type === "bool") return typeof v === "boolean";
  if (type === "string") return typeof v === "string";
  if (type === "list") return Array.isArray(v) && v.every((x) => typeOk("int", x));
  if (type === "tree") return Array.isArray(v) && v.every((x) => x === null || typeOk("int", x));
  return Array.isArray(v) && v.every((x) => typeOk(type.slice(0, -2), x));
}
const clean = (v) => typeof v === "number" ? (Object.is(v, -0) ? 0 : v) : Array.isArray(v) ? v.map(clean) : v;

function runner(problem) {
  const fn = new Function("ListNode", "TreeNode", `return (${problem.source});`)(runtime.ListNode, runtime.TreeNode);
  return (input) => clean(clone(runtime.__toJson(problem.result, fn(...clone(input).map((v, i) => runtime.__toArg(problem.params[i].type, v)))) ?? null));
}
const trivial = new Set(["0", "-1", "false", "[]", '""', "null", "[[]]"]);

function build(problem) {
  const run = runner(problem); const r = rng(hash(problem.slug));
  const seen = new Set(); const tests = []; const outputs = new Set();
  const add = (input, list) => {
    const key = JSON.stringify(input); if (seen.has(key)) return null;
    problem.params.forEach(({ name, type }, i) => { if (!typeOk(type, input[i])) throw new Error(`bad input ${name}: ${key.slice(0, 200)}`); });
    const started = performance.now(); const expected = run(input); const took = performance.now() - started;
    if (!typeOk(problem.result, expected)) throw new Error(`bad result ${JSON.stringify(expected)?.slice(0, 120)} for ${key.slice(0, 200)}`);
    if (took > 400) warnings.push(`${problem.slug}: slow test ${Math.round(took)} ms`);
    if (problem.options.brute && key.length < 900) { const want = JSON.stringify(clean(problem.options.brute(...clone(input)))); if (want !== undefined && want !== JSON.stringify(expected)) throw new Error(`brute force disagrees: ${want} vs ${JSON.stringify(expected)} for ${key.slice(0, 200)}`); }
    seen.add(key); outputs.add(JSON.stringify(expected)); const item = [input, expected]; list.push(item); return item;
  };
  const examples = [];
  for (const input of problem.options.ex || []) add(input, examples);
  if ("want" in problem.options && JSON.stringify(examples[0][1]) !== JSON.stringify(problem.options.want)) throw new Error(`first example: solution gives ${JSON.stringify(examples[0][1])}, by hand it is ${JSON.stringify(problem.options.want)}`);
  if (examples.length < 2) {
    const pool = [];
    for (let i = 0; i < 40; i++) { try { const input = makeInput(problem, r, 4 + i % 4, true); const text = JSON.stringify(input); if (seen.has(text) || text.length > 160) continue; const out = JSON.stringify(run(input)); pool.push({ input, out, score: (trivial.has(out) ? 0 : 40) - Math.abs(text.length - 26) + (outputs.has(out) ? -30 : 0) }); } catch (error) { throw new Error(`generator: ${error.message}`); } }
    pool.sort((a, b) => b.score - a.score);
    while (examples.length < 2 && pool.length) { const next = pool.find((item) => !outputs.has(item.out)) || pool[0]; pool.splice(pool.indexOf(next), 1); add(next.input, examples); }
  }
  const caps = [1, 2, 3, 4, 5, 6, 8, 10, 14, 20, 30, 45, 70, 110, 160];
  for (let i = 0, tries = 0; i < caps.length && tries < 60; tries++) if (add(makeInput(problem, r, caps[i], tries % 3 !== 2), tests) || tries % 4 === 3) i++;
  // More small inputs until answers vary, so that a constant return value cannot pass.
  for (let tries = 0; tries < 150 && (outputs.size < 3 && !(problem.result === "bool" && outputs.size === 2)); tries++) { const input = makeInput(problem, r, 3 + tries % 12, tries % 2 === 0); const out = JSON.stringify(run(input)); if (!outputs.has(out)) add(input, tests); }
  if (outputs.size < (problem.result === "bool" ? 2 : 3)) warnings.push(`${problem.slug}: only ${outputs.size} different answers`);
  if (tests.length < 6) warnings.push(`${problem.slug}: only ${tests.length} hidden tests`);
  return { examples, tests, limits: constraints(problem, [...examples, ...tests].map(([input]) => input)) };
}

/** Explanations of the first example: written by hand in explanations.txt, or worked out by the problem's template. */
const written = new Map(readFileSync(join(root, "content/coding/explanations.txt"), "utf8").split(/\r?\n/).filter((line) => line && !line.startsWith("#")).map((line) => [line.slice(0, line.indexOf("|")), line.slice(line.indexOf("|") + 1)]));
/** Recomputes every calculation such as "2 + 3 = 5" in a text. */
function checkSums(text) {
  for (const [, left, right] of text.replaceAll("`", "").matchAll(/(?<![\w.^|(]|[-+=×/%^] )(\(*-?\d[\d.]*(?: ?\)*(?: (?:[-+×/%]|XOR|AND|OR) )\(*-?\d[\d.]*\)*)+\)*) = (-?\d+(?:\.\d+)?)(?! [-+×/%] )/g)) {
    if ((left.split("(").length !== left.split(")").length)) continue;
    const value = Function(`return ${left.replaceAll("×", "*").replaceAll("XOR", "^").replaceAll("AND", "&").replaceAll("OR", "|").replaceAll("- -", "- (-1) * ")};`)();
    if (Math.abs(value - Number(right)) > .006) throw new Error(`explanation says ${left} = ${right}, but it is ${value}`);
    sumsChecked++;
  }
}
let sumsChecked = 0; const unexplained = [];
function explain(problem, [args, result]) {
  const why = written.get(problem.slug) || (typeof problem.options.why === "function" ? problem.options.why(args, result) : problem.options.why);
  if (!why) { unexplained.push(problem.slug); return undefined; }
  checkSums(why); return why;
}

const started = performance.now(); const built = []; const slugs = new Set(); const titles = new Set();
for (const problem of problems) {
  try {
    if (slugs.has(problem.slug) || titles.has(problem.title)) throw new Error("duplicate slug or title");
    slugs.add(problem.slug); titles.add(problem.title);
    const made = build(problem); built.push({ problem, ...made, why: explain(problem, made.examples[0]) });
  } catch (error) { errors.push(`${problem.slug}: ${error.message}`); }
}
console.log(`${problems.length} problems, ${unexplained.length} without an explanation, ${sumsChecked} calculations checked, ${errors.length} errors, ${warnings.length} warnings, ${Math.round(performance.now() - started)} ms`);
console.log(Object.entries(Object.groupBy(problems, (p) => p.level)).map(([k, v]) => `${k} ${v.length}`).join(", "));
for (const line of [...errors.map((e) => `ERROR ${e}`), ...warnings.slice(0, 40)]) console.log(line);
if (errors.length) process.exitCode = 1;

if (!checkOnly && !errors.length) {
  const { format } = await import("prettier");
  const out = join(root, "src/lib/coding-practice/bank"); rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
  /** One spelling for all: O(n log(n)) becomes O(n log n). */
  const tidy = (cost) => cost.replace(/\blog\((\w+)\)/g, "log $1");
  const topicNames = Object.values(TOPICS); const SIZE = 20;
  const rows = await Promise.all(built.map(async ({ problem, examples, tests, limits, why }) => ({
    slug: problem.slug, title: problem.title, level: problem.level, topics: problem.topics, statement: problem.statement, hint: problem.hint, time: tidy(problem.time), space: tidy(problem.space),
    name: problem.name, params: problem.params.map(({ name, type }) => ({ name, type })), result: problem.result, ...(problem.options.any ? { any: problem.options.any } : {}),
    constraints: limits, ...(why ? { why } : {}), examples, tests, solution: (await format(problem.source, { parser: "babel", printWidth: 90 })).trim(),
  })));
  const times = [...new Set(rows.map((row) => row.time))];
  const index = rows.map((row, i) => [row.slug, row.title, "EMH".indexOf(row.level[0]), row.topics.map((t) => topicNames.indexOf(t)), Math.floor(i / SIZE), collectionOf.get(built[i].problem), times.indexOf(row.time)]);
  writeFileSync(join(out, "index.json"), JSON.stringify({ topics: topicNames, times, problems: index }).replace(/\],\["/g, '],\n["') + "\n");
  const shards = Math.ceil(rows.length / SIZE);
  for (let s = 0; s < shards; s++) writeFileSync(join(out, `${s}.json`), `[${rows.slice(s * SIZE, (s + 1) * SIZE).map((row) => JSON.stringify(row)).join(",\n")}]\n`);
  writeFileSync(join(out, "loaders.ts"), `/** Generated by scripts/build-coding-bank.mjs. Do not edit. */\nexport const SHARDS: Array<() => Promise<{ default: unknown }>> = [\n${Array.from({ length: shards }, (_, s) => `  () => import("./${s}.json", { with: { type: "json" } }),`).join("\n")}\n];\n`);
  console.log(`Wrote ${rows.length} problems in ${shards} files`);
}
