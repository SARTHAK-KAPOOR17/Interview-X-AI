import test from "node:test";
import assert from "node:assert/strict";
import { CODING_ASSESSMENT_DURATION_MINUTES, codingContinuationInstruction, codingRoundExpiryAction, createCodingAssessmentWindow, createScheduledCodingWindow, isAllowedCodingStartSource, isCodingRound, isCodingRoundEligible, nextRoundIndex, shouldAutoOpenCodingWorkspace } from "../src/lib/coding/round-transition.ts";

test("coding activation follows the scheduled round flag", () => {
  assert.equal(isCodingRound({ codingChallengeAllocation: { required: true } }), true);
  assert.equal(isCodingRound({ codingChallengeAllocation: { required: false } }), false);
  assert.equal(isCodingRound(undefined), false);
});

test("the workspace opens only after an interviewer authorization is confirmed by the server", () => {
  assert.equal(shouldAutoOpenCodingWorkspace(true, true, false), true);
  assert.equal(shouldAutoOpenCodingWorkspace(true, true, true), false);
  assert.equal(shouldAutoOpenCodingWorkspace(false, true, false), false);
});

test("candidate and structured Gemini starts are permitted while manual/dev payloads are rejected", () => {
  assert.equal(isAllowedCodingStartSource("candidate"), true);
  assert.equal(isAllowedCodingStartSource("gemini_signal"), true);
  assert.equal(isAllowedCodingStartSource("resume"), true);
  assert.equal(isAllowedCodingStartSource("manual"), false);
  assert.equal(isAllowedCodingStartSource("development"), false);
  assert.equal(isAllowedCodingStartSource(undefined), false);
});

test("server entry eligibility rejects early, skipped, completed, and expired coding rounds", () => {
  const base = { inProgress: true, currentRoundIndex: 3, targetRoundIndex: 3, codingRequired: true, alreadyCompleted: false, now: 100, roundEndsAt: 200, interviewEndsAt: 500 };
  assert.equal(isCodingRoundEligible(base), true);
  assert.equal(isCodingRoundEligible({ ...base, currentRoundIndex: 2 }), false);
  assert.equal(isCodingRoundEligible({ ...base, alreadyCompleted: true }), false);
  assert.equal(isCodingRoundEligible({ ...base, now: 200 }), false);
  assert.equal(isCodingRoundEligible({ ...base, codingRequired: false }), false);
});

test("scheduled coding timer starts on Gemini signal and is bounded independently by its coding and overall deadlines", () => {
  const now = 5 * 60_000;
  const codingWindow = createScheduledCodingWindow(now, 7, now + 8 * 60_000, now + 25 * 60_000);
  assert.deepEqual(codingWindow, { startedAt: now, endsAt: now + 7 * 60_000 });
  assert.deepEqual(createScheduledCodingWindow(now, 7, now + 4 * 60_000, now + 25 * 60_000), { startedAt: now, endsAt: now + 4 * 60_000 });
  assert.equal(createScheduledCodingWindow(now, 7, now, now + 25 * 60_000), null);
});

test("both approved entry methods share one 30-minute assessment deadline capped at interview expiry", () => {
  const now = 2_000_000;
  assert.equal(CODING_ASSESSMENT_DURATION_MINUTES, 30);
  assert.deepEqual(createCodingAssessmentWindow(now, now + 45 * 60_000), { startedAt: now, endsAt: now + 30 * 60_000 });
  assert.deepEqual(createCodingAssessmentWindow(now, now + 20 * 60_000), { startedAt: now, endsAt: now + 20 * 60_000 });
  assert.equal(createCodingAssessmentWindow(now, now), null);
  assert.equal(shouldAutoOpenCodingWorkspace(true, true, true), false);
});

test("coding completion advances only to an existing next round", () => {
  assert.equal(nextRoundIndex(6, 3), 4);
  assert.equal(nextRoundIndex(6, 5), null);
});

test("coding timer expiry finishes coding but interview deadline ends the interview", () => {
  assert.equal(codingRoundExpiryAction(0, 90), "finish-coding");
  assert.equal(codingRoundExpiryAction(90, 0), "end-interview");
  assert.equal(codingRoundExpiryAction(90, 90), null);
});

test("return continuation acknowledges the saved result and resumes the next round", () => {
  const instruction = codingContinuationInstruction("TypeScript solution failed; 2/4 public cases passed.", "Engineering Crisis");
  assert.match(instruction, /TypeScript solution failed/);
  assert.match(instruction, /Engineering Crisis/);
  assert.match(instruction, /do not reveal hidden test inputs/i);
});
