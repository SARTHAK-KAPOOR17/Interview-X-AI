import test from "node:test";
import assert from "node:assert/strict";
import { normalizePackageBand, selectBankQuestions } from "../src/lib/planning/question-bank.ts";
import { normalizeTargetPackage, TARGET_PACKAGE_BANDS } from "../src/lib/planning/package-bands.ts";
import { generateSystemDesignPlan } from "../src/lib/planning/system-design-plan.ts";
import { nextUnaskedQuestionInSection, remainingInterviewSeconds, scheduledRoundIndex } from "../src/lib/planning/section-schedule.ts";

test("question selection is role-aware, difficulty-calibrated, and varies by session seed", () => {
  const fresh = selectBankQuestions({ category: "JavaScript & React", roleId: "frontend", experienceLevel: "fresher", salaryBand: "0-10 LPA", count: 5, seed: 31 });
  const senior = selectBankQuestions({ category: "JavaScript & React", roleId: "frontend", experienceLevel: "senior", salaryBand: "40-50 LPA", count: 5, seed: 97 });
  assert.ok(fresh.length > 0);
  assert.ok(fresh.every((item) => item.roles.includes("*") || item.roles.includes("frontend")));
  assert.ok(fresh.some((item) => item.difficulty === "Easy" || item.difficulty === "Medium"));
  assert.notDeepEqual(fresh.map((item) => item.id), senior.map((item) => item.id));
});

test("package ranges map to the intended difficulty bands", () => {
  assert.equal(normalizePackageBand("0-10 LPA"), "0-10");
  assert.equal(normalizePackageBand("10-15 LPA"), "10-20");
  assert.equal(normalizePackageBand("20-30 LPA"), "20-30");
  assert.equal(normalizePackageBand("pkg-280"), "30-40");
  assert.equal(normalizePackageBand("pkg-420"), "40-50");
});

test("all eight requested LPA package bands normalize to the existing competency bands", () => {
  assert.deepEqual(TARGET_PACKAGE_BANDS.map(({ label }) => label), ["0–5 LPA", "5–10 LPA", "10–15 LPA", "15–20 LPA", "20–25 LPA", "25–30 LPA", "30–40 LPA", "40–50 LPA"]);
  assert.deepEqual(TARGET_PACKAGE_BANDS.map(({ label }) => normalizeTargetPackage(label)), ["0-10", "0-10", "10-20", "10-20", "20-30", "20-30", "30-40", "40-50"]);
});

test("system design plan has staged prompts and exactly preserves interview duration", () => {
  const candidateResume = { candidateName: "Candidate", currentRole: "Engineer", yearsExperience: 2, topSkills: [], summary: "" };
  for (const durationMinutes of [20, 30, 40, 45, 50, 60]) {
    const plan = generateSystemDesignPlan({ candidateResume, jobRoleId: "full-stack", experienceLevelId: "entry-mid", salaryBandId: "10–15 LPA", durationMinutes, interviewMode: "system-design" });
    assert.equal(plan.planMetadata.interviewMode, "system-design");
    assert.equal(plan.rounds.reduce((sum, round) => sum + round.duration, 0), durationMinutes);
    assert.equal(plan.rounds.length, 5);
    assert.ok(plan.rounds.every((round) => !round.codingChallengeAllocation.required && round.questions.length > 0));
    assert.match(plan.rounds[0].questions[0].questionText, /^Design /);
  }
});

test("system design setup selection determines the case study on the generated plan", () => {
  const candidateResume = { candidateName: "Candidate", currentRole: "Engineer", yearsExperience: 2, topSkills: [], summary: "" };
  const plan = generateSystemDesignPlan({ candidateResume, jobRoleId: "full-stack", experienceLevelId: "entry-mid", salaryBandId: "10-15 LPA", durationMinutes: 30, interviewMode: "system-design", systemDesignScenarioId: "design-whatsapp" });
  assert.equal(plan.planMetadata.roleName, "WhatsApp System Design");
  assert.match(plan.rounds[0].questions[0].questionText, /messaging service like WhatsApp/i);
});

test("45-minute sections switch at 10 and 27.5 minutes", () => {
  const rounds = [{ duration: 10 }, { duration: 17.5 }, { duration: 17.5 }];
  assert.equal(rounds.reduce((sum, round) => sum + round.duration, 0), 45);
  assert.equal(scheduledRoundIndex(rounds, 9 * 60 + 59), 0);
  assert.equal(scheduledRoundIndex(rounds, 10 * 60), 1);
  assert.equal(scheduledRoundIndex(rounds, 27 * 60 + 29), 1);
  assert.equal(scheduledRoundIndex(rounds, 27 * 60 + 30), 2);
});

test("question progression stays in its scheduled section and avoids duplicates", () => {
  const round = { name: "Introduction", questions: [{ id: "a", questionText: "Tell me about yourself" }, { id: "b", questionText: "Describe a team disagreement" }] };
  assert.equal(nextUnaskedQuestionInSection(round, 0, 0, ["a"], ["Tell me about yourself"]).question?.id, "b");
  const exhausted = nextUnaskedQuestionInSection(round, 0, 1, ["a", "b"], ["Tell me about yourself", "Describe a team disagreement"]);
  assert.equal(exhausted.roundIndex, 0);
  assert.equal(exhausted.question, null);
});

test("waiting sessions do not consume time and recovered sessions retain the original deadline", () => {
  assert.equal(remainingInterviewSeconds("waiting", 0, 45, 90_000), 2700);
  assert.equal(remainingInterviewSeconds("in_progress", 1_000, 45, 301_000), 2400);
  assert.equal(remainingInterviewSeconds("in_progress", 1_000, 45, 601_000), 2100);
});
