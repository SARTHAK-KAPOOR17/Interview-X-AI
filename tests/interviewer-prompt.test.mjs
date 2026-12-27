import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildInterviewerInstruction } from "../src/lib/interview-engine/interviewer-prompt.ts";

const session = (overrides = {}) => ({
  interviewType: "role", totalDurationMinutes: 30, currentRoundIndex: 0, currentQuestionIndex: 0, askedQuestionTexts: [], transcript: [],
  activePlan: {
    planMetadata: { candidateName: "Asha", roleName: "Backend", experienceLevel: "entry-mid", salaryBand: "10-15 LPA", difficulty: "Standard", interviewMode: "technical" },
    rounds: [{ name: "Introduction", duration: 30, questions: [{ questionText: "Tell me about yourself", category: "Intro" }] }],
  },
  ...overrides,
});

test("a new interview opens with the planned question and a resumed one does not greet again", () => {
  assert.match(buildInterviewerInstruction(session(), 180), /then ask: "Tell me about yourself"/);
  assert.match(buildInterviewerInstruction(session({ transcript: [{ role: "ai", text: "Hi" }] }), 180), /Do not greet again/);
});

test("resume facts reach the interviewer only for resume interviews", () => {
  const resume = session({ interviewType: "resume" });
  resume.activePlan.planMetadata.candidateContext = { projects: [{ name: "PayFlow" }] };
  assert.match(buildInterviewerInstruction(resume, 180), /PayFlow/);
  assert.match(buildInterviewerInstruction(session(), 180), /Resume: None provided/);
});

test("starting an interview never waits on AI planning", () => {
  for (const route of ["session/route.ts", "resume/start/route.ts"]) {
    assert.doesNotMatch(readFileSync(new URL(`../src/app/api/interview/${route}`, import.meta.url), "utf8"), /generateInterviewPlanWithGemini/);
  }
});

test("the interviewer is told to speak only English", () => {
  assert.match(buildInterviewerInstruction(session(), 180), /Speak only English/);
});

test("a resume interview opens on the candidate's own work, using the full resume text", () => {
  const resume = session({ interviewType: "resume" });
  resume.activePlan.planMetadata.candidateContext = { yearsExperience: 0, resumeText: "Built CampusCart" };
  const prompt = buildInterviewerInstruction(resume, 180);
  assert.match(prompt, /most substantial project or job in their resume/);
  assert.match(prompt, /Resume: "Built CampusCart"/);
  assert.doesNotMatch(prompt, /yearsExperience/);
});

test("an interview for a job asks about what its advert asks for", () => {
  const forJob = session({ interviewType: "resume" });
  forJob.activePlan.job = { title: "Backend Engineer", company: "", requirements: [{ name: "Kafka", need: "must", verdict: "missing", advertQuote: "Kafka", resumeQuote: "", advice: "Learn it.", question: "What is a partition?" }] };
  const text = buildInterviewerInstruction(forJob, 180);
  assert.match(text, /# The job/);
  assert.match(text, /"name":"Kafka","need":"must","resume":"missing"/);
  assert.doesNotMatch(buildInterviewerInstruction(session(), 180), /# The job/);
});
