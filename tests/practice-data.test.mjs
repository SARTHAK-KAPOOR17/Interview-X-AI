import test from "node:test";
import assert from "node:assert/strict";
import { buildResumeMap, buildRoadmap, secondsOf, turnAt } from "../src/lib/reports/practice-data.ts";
import { toInterviewReport } from "../src/lib/reports/report-data.ts";

const note = (skill, score, gap = "", atSeconds = 60) => ({ area: "Technical knowledge", skill, score, evidence: `Said something about ${skill}.`, gap, level: 2, round: 0, atSeconds });
const report = (id, day, state = {}) => toInterviewReport({
  session_id: id, interview_type: "resume", source_label: `Interview ${id}`, status: "completed", started_at: `2026-12-${day}T10:00:00Z`,
  session_state: { ...state },
});
const withSkills = (topSkills) => ({ activePlan: { planMetadata: { candidateContext: { topSkills } } } });

test("nothing is invented for a person without interviews or answers", () => {
  assert.deepEqual(buildRoadmap([]), { toPractise: [], improved: [], findings: [], advice: [] });
  assert.deepEqual(buildRoadmap([report("a", "01")]), { toPractise: [], improved: [], findings: [], advice: [] });
  assert.deepEqual(buildResumeMap(report("a", "01")), { skills: [], otherTopics: [] });
});

test("a resume skill is judged only by answers about it", () => {
  const map = buildResumeMap(report("a", "01", { ...withSkills(["Java", "SQL", "Node.js", "Docker"]), answerNotes: [note("JavaScript closures", 5), note("SQL indexes", 2), note("SQL joins", 4), note("NodeJS streams", 3)] }));
  assert.deepEqual(map.skills.map((item) => [item.skill, item.status]), [["Java", "not_asked"], ["SQL", "shown"], ["Node.js", "partly"], ["Docker", "not_asked"]]);
  assert.deepEqual(map.skills[1].answers.map((item) => item.score), [4, 2]);
  assert.deepEqual(map.otherTopics.map((item) => item.skill), ["JavaScript closures"]);
});

test("skills with special characters and damaged saved data are handled", () => {
  const map = buildResumeMap(report("a", "01", { ...withSkills(["C++", "C#", 7, null, " "]), answerNotes: [note("C++ templates", 1)] }));
  assert.deepEqual(map.skills.map((item) => [item.skill, item.status]), [["C++", "not_shown"], ["C#", "not_asked"]]);
});

test("the latest interview decides what to practise and what improved", () => {
  const older = report("old", "01", { answerNotes: [note("Caching", 2, "No expiry time."), note("REST", 5)] });
  const newer = report("new", "05", { answerNotes: [note("caching", 4), note("Indexes", 1, "Did not know them."), note("Indexes", 2, "Did not know them."), note("Queues", 3)] });
  const roadmap = buildRoadmap([older, newer]);
  assert.deepEqual(roadmap.toPractise.map((item) => [item.topic, item.score, item.reportId]), [["Indexes", 1.5, "new"], ["Queues", 3, "new"]]);
  assert.deepEqual(roadmap.toPractise[0].gaps, ["Did not know them."]);
  assert.deepEqual(roadmap.improved.map((item) => [item.topic, item.previousScore, item.score]), [["caching", 2, 4]]);
});

test("findings without a concept are left out and repeats are shown once", () => {
  const finding = (conceptToReview, gap) => ({ question: "Q", answerEvidence: "E", gap, conceptToReview, recommendedPractice: "" });
  const roadmap = buildRoadmap([report("a", "01", { evaluationFindings: [finding("Locks", "Old gap")] }), report("b", "02", { evaluationFindings: [finding("locks", "New gap"), finding("", "x"), finding("Empty", "")] })]);
  assert.deepEqual(roadmap.findings, [{ concept: "locks", gap: "New gap", practice: "", reportId: "b" }]);
});

test("a graded answer points to what was said at that time", () => {
  const turns = [["1", "ai", "00:05"], ["2", "candidate", "00:20"], ["3", "ai", "00:40"], ["4", "candidate", "01:10"], ["5", "candidate", ""]].map(([id, role, timestamp]) => ({ id, role, timestamp, speaker: "", text: "x" }));
  assert.equal(turnAt(turns, 30), "2");
  assert.equal(turnAt(turns, 75), "4");
  assert.equal(turnAt(turns, 2), "2");
  assert.equal(turnAt([], 2), null);
  assert.equal(secondsOf("1:02:03"), 3723);
  assert.equal(secondsOf("soon"), null);
});
