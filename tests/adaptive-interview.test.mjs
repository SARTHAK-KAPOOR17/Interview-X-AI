import test from "node:test";
import assert from "node:assert/strict";
import { ANSWER_AREAS, levelAfter, nextStep, readAnswer, readScore, startingLevel } from "../src/lib/interview-engine/adaptive.ts";
import { DURATION_BLUEPRINTS } from "../src/lib/planning/duration-templates.ts";

const note = (score, over = {}) => ({ area: "Technical knowledge", skill: "SQL", score, evidence: "x", gap: "", level: 2, round: 0, atSeconds: 0, ...over });
const stages = [{ name: "Introduction", duration: 2 }, { name: "Technical knowledge", duration: 8 }, { name: "Your questions and feedback", duration: 2 }];

test("every interview length runs through all stages in the order of a real interview", () => {
  for (const [minutes, plan] of Object.entries(DURATION_BLUEPRINTS)) {
    const names = plan.rounds.map((round) => round.name);
    assert.equal(plan.rounds.reduce((sum, round) => sum + round.durationMinutes, 0), Number(minutes));
    assert.equal(names[0], "Introduction");
    assert.equal(names.at(-1), "Your questions and feedback");
    for (const name of ["Experience and projects", "Technical knowledge", "Problem solving", "Behavioural"]) assert.ok(names.includes(name), `${minutes}: ${name}`);
    assert.equal(names.includes("Practical scenario"), Number(minutes) >= 40);
  }
});

test("good answers raise the level and weak ones lower it", () => {
  assert.equal(levelAfter(2, []), 2);
  assert.equal(levelAfter(2, [5]), 3);
  assert.equal(levelAfter(2, [4]), 2);
  assert.equal(levelAfter(2, [4, 4]), 3);
  assert.equal(levelAfter(3, [1]), 2);
  assert.equal(levelAfter(3, [2, 2]), 2);
  assert.equal(levelAfter(3, [4, 2, 4, 2]), 3);
  assert.equal(levelAfter(3, [3, 3, 3]), 3);
});

test("the level stays between 1 and 5", () => {
  assert.equal(levelAfter(5, [5, 5, 5]), 5);
  assert.equal(levelAfter(1, [1, 1, 1]), 1);
  assert.equal(levelAfter(5, [5, 5, 1]), 4);
});

test("experience, package and difficulty set the first level", () => {
  assert.ok(startingLevel({ years: 1 }) < startingLevel({ years: 8 }));
  assert.ok(startingLevel({ years: 3, difficulty: "Extreme" }) > startingLevel({ years: 3 }));
  for (const years of [0, 3, 20]) for (const difficulty of ["", "Principal"]) { const level = startingLevel({ years, difficulty, salaryBand: "40-50" }); assert.ok(level >= 1 && level <= 5); }
});

test("only real answers with a valid score are graded", () => {
  assert.equal(readAnswer({ kind: "question", score: 3 }), null);
  assert.equal(readAnswer({ kind: "answer", score: 9 }), null);
  assert.equal(readAnswer("5"), null);
  const answer = readAnswer({ kind: "answer", area: "Behavioural", skill: " team  conflict ", score: 4, evidence: "Named the case", gap: "None" });
  assert.deepEqual(answer, { area: "Behavioural", skill: "team conflict", score: 4, evidence: "Named the case", gap: "" });
});

test("the next step follows the clock, helps after weak answers and closes in time", () => {
  const at = (elapsedSeconds, stageNow, notes) => nextStep({ stages, start: 2, notes, elapsedSeconds, stageNow });
  const weak = at(200, 1, [note(2)]);
  assert.match(weak.advice, /hint|simpler/);
  assert.equal(at(200, 1, [note(5)]).level_change, "raised");
  assert.equal(at(200, 1, [note(1)]).level_change, "lowered");
  const moved = at(150, 0, [note(3)]);
  assert.equal(moved.stage, "Technical knowledge");
  assert.match(moved.advice, /Move to the stage/);
  assert.match(at(700, 2, [note(4)]).advice, /say goodbye/);
  assert.deepEqual(at(200, 1, [note(3)]).not_covered_yet, ANSWER_AREAS.filter((area) => area !== "Technical knowledge"));
});

test("scores written as text count, and unusable ones are left out", () => {
  assert.deepEqual([80, "80", " 72.6 ", 140, -5].map(readScore), [80, 80, 73, 100, 0]);
  assert.deepEqual([null, undefined, "", "good", NaN, [], true].map(readScore), [null, null, null, null, null, null, null]);
});
