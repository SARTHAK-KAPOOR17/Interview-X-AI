import test from "node:test";
import assert from "node:assert/strict";
import { codingProblemValidationErrors } from "../src/lib/coding/problem-validation.ts";

const languages = [{ key: "javascript", label: "JavaScript (Node.js)" }];
const validTest = { input: '["abc"]', expectedOutput: '"cba"' };
const validPayload = {
  title: "Reverse a String",
  difficulty: "Easy",
  description: "Reverse the string.",
  inputFormat: "One string argument.",
  outputFormat: "A reversed string.",
  constraints: ["Length is at most 1000."],
  examples: [
    { input: '["abc"]', output: '"cba"', explanation: "Reverse the characters." },
    { input: '["a"]', output: '"a"', explanation: "A one-character string is unchanged." },
  ],
  complexityDiscussion: "Discuss time and space.",
  starterCode: { javascript: "function reverseString(s) { }" },
  executionHarnesses: { javascript: "{{CANDIDATE_CODE}}" },
  validationSolutions: { javascript: "function reverseString(s) { return s.split('').reverse().join(''); }" },
  publicTests: [validTest, validTest, validTest, validTest],
  hiddenTests: [validTest, validTest, validTest, validTest],
};

test("complete Gemini coding problem response passes required-field and test-suite validation", () => {
  assert.deepEqual(codingProblemValidationErrors(validPayload, languages), []);
});

test("missing Gemini fields are reported by exact field name", () => {
  const malformed = { ...validPayload, title: "", examples: [validPayload.examples[0]], publicTests: [] };
  const errors = codingProblemValidationErrors(malformed, languages);
  assert.ok(errors.some((error) => error === "title"));
  assert.ok(errors.some((error) => error.startsWith("examples")));
  assert.ok(errors.some((error) => error.startsWith("publicTests")));
});

test("malformed JSON test arguments and invalid runner markers are rejected", () => {
  const malformed = {
    ...validPayload,
    hiddenTests: [{ input: "not-json", expectedOutput: '"x"' }, ...validPayload.hiddenTests.slice(1)],
    executionHarnesses: { javascript: "missing marker" },
  };
  const errors = codingProblemValidationErrors(malformed, languages);
  assert.ok(errors.some((error) => error.startsWith("hiddenTests")));
  assert.ok(errors.some((error) => error.includes("executionHarnesses.javascript")));
});
