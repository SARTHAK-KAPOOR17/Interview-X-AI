import test from "node:test";
import assert from "node:assert/strict";
import { CATALOG, COLLECTION_COUNTS, LEVEL_COUNTS } from "../src/lib/coding-practice/catalog.ts";
import { SHARDS } from "../src/lib/coding-practice/bank/loaders.ts";
import { getProblem, publicProblem } from "../src/lib/coding-practice/bank.ts";
import { sameAnswer, statusOf } from "../src/lib/coding-practice/compare.ts";
import { prepareScript } from "../src/lib/coding-practice/js-execute.ts";
import { harnessFor, supportsLanguage } from "../src/lib/coding-practice/native-runners.ts";
import { starterFor } from "../src/lib/coding-practice/starters.ts";
import { packSlugs, pickProblems, planLevels, PRICE, unpackSlugs } from "../src/lib/coding-practice/timed-rules.ts";
import { buildPracticeProfile } from "../src/lib/coding-practice/runtime.ts";

const problems = (await Promise.all(SHARDS.map((load) => load()))).flatMap((shard) => shard.default);

test("the bank has 2000 different problems in three collections and the catalog matches it", () => {
  assert.ok(problems.length >= 2000, String(problems.length));
  assert.ok(COLLECTION_COUNTS.Classic >= 1000 && COLLECTION_COUNTS.Original >= 450 && COLLECTION_COUNTS.Contest >= 490, JSON.stringify(COLLECTION_COUNTS));
  assert.equal(new Set(problems.map((p) => p.slug)).size, problems.length);
  assert.equal(new Set(problems.map((p) => p.title)).size, problems.length);
  assert.deepEqual(CATALOG.map((item) => item.slug).sort(), problems.map((p) => p.slug).sort());
  assert.equal(LEVEL_COUNTS.Easy + LEVEL_COUNTS.Medium + LEVEL_COUNTS.Hard, problems.length);
  for (const p of problems) { assert.ok(p.examples.length >= 2, p.slug); assert.ok(p.tests.length >= 5, p.slug); assert.ok(p.constraints.length, p.slug); assert.match(p.time, /^O\(.+\)$/, p.slug); assert.match(p.space, /^O\(.+\)$/, p.slug); }
});

test("every reference solution passes every test in the runner the browser uses", () => {
  for (const p of problems) {
    const run = prepareScript(p.solution, "javascript", p);
    for (const [args, expected] of [...p.examples, ...p.tests]) { const out = run(args); assert.ok(!out.error && sameAnswer(p, expected, out.value), `${p.slug}: ${out.error || JSON.stringify(out.value)}`); }
  }
});

test("untouched starters load and never pass", () => {
  for (const p of problems) for (const language of ["javascript", "typescript"]) {
    const run = prepareScript(starterFor(p, language), language, p);
    assert.ok([...p.examples, ...p.tests].some(([args, expected]) => { const out = run(args); return out.error || !sameAnswer(p, expected, out.value); }), `${p.slug}/${language}`);
  }
});

test("problems reach the page without hidden tests, and without the solution in a timed test", async () => {
  const problem = await getProblem("two-sum");
  assert.equal("tests" in publicProblem(problem, true), false);
  assert.ok(publicProblem(problem, true).solution);
  assert.equal("solution" in publicProblem(problem, false), false);
  assert.equal(await getProblem("../two-sum"), null);
});

test("every problem opens with at least six different test cases", () => {
  for (const p of problems) {
    const { examples, samples } = publicProblem(p, false), shown = [...examples, ...samples];
    assert.ok(shown.length >= 6 && shown.length <= 8, `${p.slug}: ${shown.length}`);
    assert.equal(new Set(shown.map(([args]) => JSON.stringify(args))).size, shown.length, p.slug);
    assert.ok(samples.every((item) => p.tests.includes(item)), p.slug);
  }
});

test("errors name the line in the candidate's code", () => {
  const spec = { name: "f", params: [{ name: "x", type: "int" }], result: "int" };
  assert.match(prepareScript("function f(x) {\n  return y.z;\n}", "javascript", spec)([1]).error, /ReferenceError on line 2/);
  assert.throws(() => prepareScript("function f(x) {\n  return (;\n}", "javascript", spec), /SyntaxError.*2:/);
  assert.throws(() => prepareScript("const g = 1;", "javascript", spec), /Define a function named f/);
  const logged = prepareScript("function f(x: number): number { console.log('x', [x]); return x + 1; }", "typescript", spec)([2]);
  assert.equal(logged.value, 3); assert.equal(logged.logs, "x [2]");
});

test("answers follow the order and rounding rules", () => {
  assert.equal(sameAnswer({ result: "int[][]", any: "deep" }, [[1, 2], [3]], [[3], [2, 1]]), true);
  assert.equal(sameAnswer({ result: "int[][]", any: "outer" }, [[1, 2], [3]], [[3], [2, 1]]), false);
  assert.equal(sameAnswer({ result: "int[]" }, [1, 2], [2, 1]), false);
  assert.equal(sameAnswer({ result: "double" }, 0.3, 0.1 + 0.2), true);
  assert.equal(sameAnswer({ result: "int" }, 1, true), false);
  assert.equal(statusOf([{ passed: true }, { passed: false, timedOut: true, error: "x" }]), "time_limit");
  assert.equal(statusOf([{ passed: true }]), "accepted");
});

test("code-server languages get a starter and a harness, or are not offered", () => {
  for (const p of problems) for (const language of ["c", "cpp", "java", "csharp"]) {
    const offered = supportsLanguage(p, language), harness = harnessFor(p, language);
    assert.equal(Boolean(harness), offered); assert.equal(Boolean(starterFor(p, language)), offered);
    if (offered) assert.equal(harness.split("{{CANDIDATE_CODE}}").length, 2);
  }
});

test("Go, Rust and PHP are not offered", () => {
  for (const p of problems) for (const language of ["go", "rust", "php"]) {
    assert.equal(supportsLanguage(p, language), false); assert.equal(harnessFor(p, language), null); assert.equal(starterFor(p, language), "");
  }
});

test("timed tests fit their time, avoid solved problems and survive storage", () => {
  for (let minutes = 15; minutes <= 180; minutes += 5) {
    const plan = planLevels(minutes, "Mixed");
    assert.ok(plan.length >= 1 && plan.reduce((sum, level) => sum + PRICE[level], 0) <= minutes, String(minutes));
    const slugs = pickProblems(CATALOG, minutes, [], "Mixed", new Set());
    assert.equal(new Set(slugs).size, plan.length);
    const stored = packSlugs(slugs); assert.equal(stored.length, 3); assert.deepEqual(unpackSlugs(stored), slugs);
  }
  const easy = CATALOG.filter((item) => item.topics.includes("Trie") && item.level === "Medium");
  assert.deepEqual(pickProblems(CATALOG, 25, ["Trie"], "Medium", new Set(easy.slice(1).map((i) => i.slug))), [easy[0].slug]);
  assert.deepEqual(unpackSlugs(["two-sum", "maximum-subarray", "trapping-rain-water"]), ["two-sum", "maximum-subarray", "trapping-rain-water"]);
});

test("the same person gets other problems in every timed test", () => {
  let seen = [];
  for (let round = 0; round < 60; round++) {
    const slugs = pickProblems(CATALOG, 90, [], "Mixed", new Set(), Math.random, seen);
    assert.ok(slugs.length >= 3 && slugs.every((slug) => !seen.includes(slug)), `test ${round + 1} repeats a problem`);
    seen = [...slugs, ...seen];
  }
  const kinds = new Set(pickProblems(CATALOG, 90, [], "Mixed", new Set()).map((slug) => CATALOG.find((item) => item.slug === slug).collection));
  assert.equal(kinds.size, 3);
  // A small topic runs out: first every problem once, then the one seen longest ago.
  const small = CATALOG.filter((item) => item.topics.includes("Trie") && item.level === "Medium").map((item) => item.slug);
  let used = [];
  for (let i = 0; i < small.length; i++) used = [...pickProblems(CATALOG, 25, ["Trie"], "Medium", new Set(), Math.random, used), ...used];
  assert.deepEqual([...used].sort(), [...small].sort());
  assert.deepEqual(pickProblems(CATALOG, 25, ["Trie"], "Medium", new Set(), Math.random, used), [used.at(-1)]);
});

test("streaks count days with an accepted solution", () => {
  const row = (day, status = "accepted") => ({ problem_slug: "two-sum", submission_status: status, created_at: `2026-12-${day}T10:00:00Z` });
  const profile = buildPracticeProfile([row(25), row(24), row(23, "wrong_answer"), row(22)], new Date("2026-12-25T12:00:00Z"));
  assert.equal(profile.currentStreak, 2); assert.equal(profile.totalSolved, 1); assert.equal(profile.acceptanceRate, 75);
});
