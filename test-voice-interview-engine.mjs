// Live integration test for the server-backed voice interview flow.
// Requires `npm run dev` and a real GEMINI_API_KEY in the server environment.

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import ts from "typescript";

const baseUrl = process.env.INTERVIEWX_TEST_BASE_URL || "http://localhost:3000";

const blueprintSource = await readFile(new URL("./src/lib/planning/duration-templates.ts", import.meta.url), "utf8");
const compiledBlueprint = ts.transpileModule(blueprintSource, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const blueprintModule = { exports: {} };
vm.runInNewContext(compiledBlueprint, { exports: blueprintModule.exports });
const blueprints = blueprintModule.exports.DURATION_BLUEPRINTS;
for (const duration of [20, 30, 40, 45, 50, 60]) {
  const blueprint = blueprints[duration];
  assert.ok(blueprint, `Missing ${duration}-minute interview blueprint`);
  assert.equal(blueprint.rounds.reduce((total, round) => total + round.durationMinutes, 0), duration,
    `${duration}-minute round allocations must sum exactly to the session duration`);
}
assert.deepEqual(Array.from(blueprints[30].rounds, (round) => round.durationMinutes), [3, 5, 8, 7, 5, 2]);
if (process.argv.includes("--durations-only")) {
  console.log("PASS: 20, 30, 40, 45, 50, and 60-minute blueprint allocations sum exactly.");
  process.exit(0);
}

async function request(path, { method = "GET", body, token } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const text = await response.text();
  let data;
  try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text }; }
  return { response, data };
}

const start = await request("/api/interview/start", {
  method: "POST",
  body: {
    durationMinutes: 30,
    jobRoleId: "full-stack",
    experienceLevelId: "entry",
    salaryBandId: "pkg-180",
    targetPackage: "10-15 LPA",
    candidateResume: {
      candidateName: "Interview Engine Test",
      currentRole: "Full Stack Developer",
      yearsExperience: 0,
      topSkills: ["JavaScript", "React", "Node.js"],
      summary: "Built a React and Node.js task tracker with REST APIs and PostgreSQL.",
    },
  },
});
assert.equal(start.response.status, 200, `Start failed: ${JSON.stringify(start.data)}`);
assert.ok(start.data.success);
assert.ok(start.data.greeting.length > 20, "Expected a real Gemini-generated greeting");
assert.doesNotMatch(start.data.greeting, /Dr\.|Marcus Chen|Sarah Jenkins|Engineering Core|panelists?/i);

const { session, sessionToken } = start.data;
assert.equal(session.totalDurationMinutes, 30);
assert.deepEqual(session.activePlan.rounds.map((round) => round.duration), [3, 5, 8, 7, 5, 2]);
assert.deepEqual(session.activePlan.rounds.map((round) => round.name), [
  "Introduction", "Resume & Project Deep Dive", "Full-Stack Technical", "DSA Coding", "Engineering Crisis", "Final Discussion",
]);

const unauthorized = await request(`/api/interview/${session.sessionId}/status`);
assert.equal(unauthorized.response.status, 404, "Status must require the session capability token");

const invalidAnswer = await request("/api/interview/respond", {
  method: "POST", token: sessionToken, body: { sessionId: session.sessionId, candidateResponseText: "  " },
});
assert.equal(invalidAnswer.response.status, 400, "Incomplete answers must not be submitted");

const statusBefore = await request(`/api/interview/${session.sessionId}/status`, { token: sessionToken });
assert.equal(statusBefore.response.status, 200);
assert.equal(statusBefore.data.session.sessionId, session.sessionId, "Refresh recovery should return the same session");

const answerText = "I used React state to keep the task list responsive. The Node.js API validates each request, and PostgreSQL stores tasks with an index on user_id. I would test pagination and authorization at the API boundary.";
const turn = await request("/api/interview/respond", {
  method: "POST",
  token: sessionToken,
  body: {
    sessionId: session.sessionId,
    questionId: session.activePlan.rounds[session.currentRoundIndex].questions[session.currentQuestionIndex].id,
    candidateResponseText: answerText,
    elapsedSeconds: 1799,
  },
});
assert.equal(turn.response.status, 200, `Gemini response failed: ${JSON.stringify(turn.data)}`);
assert.ok(turn.data.aiResponseText.length > 20);
assert.ok(turn.data.session.transcript.some((item) => item.role === "candidate" && item.text === answerText));
assert.ok(turn.data.session.elapsedSeconds < 120, "Client-supplied elapsed time must be ignored");
assert.equal(new Set(turn.data.session.askedQuestionTexts).size, turn.data.session.askedQuestionTexts.length, "Asked questions must be unique");

const assessment = await request("/api/assessment/evaluate", {
  method: "POST", token: sessionToken, body: { sessionId: session.sessionId },
});
assert.equal(assessment.response.status, 200);
assert.deepEqual(assessment.data.assessment.categories.map(({ category, weight }) => [category, weight]), [
  ["JavaScript and React", 20], ["Backend and APIs", 20], ["Database", 15],
  ["DSA", 20], ["Projects", 15], ["Communication", 10],
]);
assert.equal(assessment.data.assessment.proctoringEventsIncluded, false);
for (const category of assessment.data.assessment.categories) {
  if (category.score !== null) assert.ok(answerText.includes(category.evidence), `Evidence must quote the answer for ${category.category}`);
}

const ended = await request("/api/interview/end", {
  method: "POST", token: sessionToken, body: { sessionId: session.sessionId },
});
assert.equal(ended.response.status, 200);
assert.equal(ended.data.session.status, "completed");

console.log("PASS: all six duration blueprints sum exactly; 30-minute template allocation; live Gemini greeting and answer; capability-token access; incomplete-answer rejection; server-authoritative timer; refresh recovery; unique questions; evidence-weighted assessment; end session.");
