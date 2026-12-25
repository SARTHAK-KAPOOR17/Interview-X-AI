import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { getProblem } from "../src/lib/coding-practice/bank.ts";
import { harnessFor } from "../src/lib/coding-practice/native-runners.ts";
import { starterFor } from "../src/lib/coding-practice/starters.ts";
import { canRunLocally, localLanguages, runLocally } from "../src/lib/coding/local-runner.ts";

const enable = () => { process.env.NODE_ENV = "development"; process.env.CODING_LOCAL_RUNNER = "1"; };
const problem = await getProblem("subarray-sum-equals-k");
const cases = [...problem.examples, ...problem.tests];
const run = (key, code, args = cases[0][0]) => runLocally(key, harnessFor(problem, key).replace("{{CANDIDATE_CODE}}", () => code), JSON.stringify(args), 5);
const installed = (tool) => !spawnSync(tool, ["-version"]).error;
const needs = (tool) => ({ skip: installed(tool) ? false : `${tool} is not installed`, concurrency: 1 });

const SOLUTIONS = {
  c: ["gcc", "int subarraySum(int* nums, int numsSize, int k) { int c = 0; for (int i = 0; i < numsSize; i++) { int s = 0; for (int j = i; j < numsSize; j++) { s += nums[j]; if (s == k) c++; } } return c; }"],
  cpp: ["g++", "class Solution { public: int subarraySum(vector<int>& nums, int k) { unordered_map<int,int> m{{0,1}}; int s = 0, c = 0; for (int n : nums) { s += n; c += m[s-k]; m[s]++; } return c; } };"],
  java: ["javac", "class Solution { public int subarraySum(int[] nums, int k) { HashMap<Integer,Integer> m = new HashMap<>(); int s = 0, c = 0; m.put(0, 1); for (int n : nums) { s += n; c += m.getOrDefault(s - k, 0); m.put(s, m.getOrDefault(s, 0) + 1); } return c; } }"],
};

test("the local runner is off unless development mode and the setting are both on", async () => {
  for (const [mode, flag] of [["production", "1"], ["development", undefined], ["test", "1"]]) {
    process.env.NODE_ENV = mode; if (flag) process.env.CODING_LOCAL_RUNNER = flag; else delete process.env.CODING_LOCAL_RUNNER;
    assert.equal(canRunLocally("java"), false); assert.deepEqual(localLanguages(), []);
    await assert.rejects(run("java", SOLUTIONS.java[1]), /not available/);
  }
  enable(); assert.equal(canRunLocally("java"), true); assert.equal(canRunLocally("rust"), false);
});

for (const [key, [tool, code]] of Object.entries(SOLUTIONS)) test(`${key} solves every case`, needs(tool), async () => {
  enable();
  for (const [args, expected] of cases) { const out = await run(key, code, args); assert.equal(out.status.id, 3, JSON.stringify(out)); assert.deepEqual(JSON.parse(out.stdout), expected); }
});

test("compile errors, crashes and endless loops are reported as such", needs("g++"), async () => {
  enable();
  const body = (text) => `class Solution { public: int subarraySum(vector<int>& nums, int k) { ${text} } };`;
  const [broken, crash, loop] = await Promise.all([run("cpp", body("return x;")), run("cpp", body("volatile int* p = 0; return *p;")), run("cpp", body("volatile int i = 0; while (true) i++;"))]);
  assert.equal(broken.status.description, "Compilation Error"); assert.match(broken.compile_output, /'x' was not declared/);
  assert.equal(crash.status.id, 11); assert.match(crash.message, /crashed/);
  assert.equal(loop.status.description, "Time Limit Exceeded");
});

test("solutions cannot read the app's secrets", needs("g++"), async () => {
  enable(); process.env.GEMINI_API_KEY = "secret";
  const out = await run("cpp", 'class Solution { public: int subarraySum(vector<int>& nums, int k) { return getenv("GEMINI_API_KEY") ? 1 : 0; } };');
  assert.equal(out.stdout, "0");
});

test("the C# starter compiles", { skip: process.platform === "win32" ? false : "needs Windows" }, async () => {
  enable();
  const out = await run("csharp", starterFor(problem, "csharp")); assert.equal(out.status.id, 3, JSON.stringify(out)); assert.equal(out.stdout, "0");
});
