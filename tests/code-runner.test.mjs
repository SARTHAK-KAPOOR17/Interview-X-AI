import assert from "node:assert/strict";
import test from "node:test";
import { SHARDS } from "../src/lib/coding-practice/bank/loaders.ts";
import { harnessFor, ownLines, supportsLanguage } from "../src/lib/coding-practice/native-runners.ts";
import { starterFor } from "../src/lib/coding-practice/starters.ts";

const problems = (await Promise.all(SHARDS.map((load) => load()))).flatMap((shard) => shard.default);

test("every problem can be solved in Java and C++", () => {
  for (const p of problems) for (const language of ["java", "cpp"]) {
    assert.ok(supportsLanguage(p, language), p.slug); assert.ok(harnessFor(p, language), p.slug);
    assert.match(starterFor(p, language), /class Solution/, p.slug); assert.doesNotMatch(starterFor(p, language), /undefined/, p.slug);
  }
});

test("a problem with a list or a tree shows how its nodes look", () => {
  const list = problems.find((p) => p.result === "list"), tree = problems.find((p) => p.result === "tree");
  assert.match(starterFor(list, "java"), /^\/\/ class ListNode/); assert.match(starterFor(tree, "cpp"), /^\/\/ struct TreeNode/);
});

test("error messages count lines from the start of the candidate's code", () => {
  const harness = "a\nb\nc\n{{CANDIDATE_CODE}}\nend", code = "one\ntwo";
  assert.equal(ownLines("main.cpp:5:7: error: 'x'\n    5 | two", harness, code), "line 2: error: 'x'\n    2 | two");
  assert.equal(ownLines("at Solution.f(Main.java:4)", harness, code), "at Solution.f(line 1)");
  // A line of the surrounding program is not the candidate's.
  assert.equal(ownLines("main.c:2: error", harness, code), "main.c:2: error"); assert.equal(ownLines("main.c:6: error", harness, code), "main.c:6: error");
});
