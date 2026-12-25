import test from "node:test";
import assert from "node:assert/strict";
import { createCodingAssessment, createFallbackCodingProblem } from "../src/lib/coding/problem-bank.ts";

const session = {
  currentRoundIndex: 0,
  codingRoundActivation: null,
  totalDurationMinutes: 30,
  activePlan: {
    planMetadata: { roleName: "Full Stack Developer", experienceLevel: "L1 Fresher" },
    rounds: [{ duration: 7, codingChallengeAllocation: { durationMinutes: 5 } }],
  },
};
const languages = [
  ["c", "C (GCC)"], ["cpp", "C++ (GCC)"], ["java", "Java (OpenJDK)"],
  ["javascript", "JavaScript (Node.js)"], ["python", "Python 3"], ["typescript", "TypeScript"],
].map(([key, label], index) => ({ key, label, judge0Id: index + 1, editorLanguage: key }));

test("deterministic fallback contains public and private cases plus valid language harness slots", () => {
  const { problem, validationSolutions } = createFallbackCodingProblem(session, languages);
  assert.equal(problem.title, "Reverse a String");
  assert.equal(problem.publicTests.length, 4);
  assert.equal(problem.hiddenTests.length, 4);
  assert.deepEqual(Object.keys(problem.starterCode).sort(), languages.map(({ key }) => key).sort());
  for (const language of languages) {
    assert.equal(problem.executionHarnesses[language.key].split("{{CANDIDATE_CODE}}").length, 2);
    assert.ok(validationSolutions[language.key]);
  }
  assert.match(problem.starterCode.java, /class Solution/);
  assert.match(problem.executionHarnesses.java, /new Solution\(\)\.reverseString/);
});

test("fallback only advertises language runners supplied by Judge0 discovery", () => {
  const subset = languages.filter(({ key }) => ["java", "javascript"].includes(key));
  const { problem } = createFallbackCodingProblem(session, subset);
  assert.deepEqual(Object.keys(problem.starterCode).sort(), ["java", "javascript"]);
});

test("the assessment contains exactly one easy and one medium problem with public and hidden cases for each supported language", () => {
  const { assessment, validationSolutions } = createCodingAssessment(session, languages);
  assert.equal(assessment.totalDurationMinutes, 30);
  assert.equal(assessment.questions.length, 2);
  assert.deepEqual(assessment.questions.map(({ difficulty }) => difficulty), ["Easy", "Medium"]);
  assert.equal(assessment.questions[0].title, "Reverse a String");
  assert.equal(assessment.questions[1].title, "Balanced Brackets");
  for (const [index, question] of assessment.questions.entries()) {
    assert.ok(question.examples.length >= 2);
    assert.ok(question.publicTests.length >= 4);
    assert.ok(question.hiddenTests.length >= 4);
    for (const language of languages) {
      assert.ok(question.starterCode[language.key]);
      assert.equal(question.executionHarnesses[language.key].split("{{CANDIDATE_CODE}}").length, 2);
      assert.ok(validationSolutions[index][language.key]);
    }
  }
});
