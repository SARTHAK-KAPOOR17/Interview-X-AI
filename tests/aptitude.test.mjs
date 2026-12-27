import test from "node:test";
import assert from "node:assert/strict";
import { APTITUDE_QUESTIONS } from "../src/lib/aptitude/question-bank.ts";
import { aptitudeTotals, buildAptitudeProfile, evaluateAptitudeAnswers, loadQuestion, loadQuestions, locateQuestion, pickAssessment, publicQuestion, topicCounts, topicQuestionIds } from "../src/lib/aptitude/runtime.ts";
import { estimateQuestions, MAX_ASSESSMENT_QUESTIONS, questionSeconds } from "../src/lib/aptitude/assessment-math.ts";
import { minutesBetween, packQuestionIds, storedCount, unpackQuestionIds } from "../src/lib/aptitude/assessment-storage.ts";
import { APTITUDE_SECTIONS } from "../src/lib/aptitude/sections.ts";
import { APTITUDE_TOPICS, topicByName } from "../src/lib/aptitude/topics.ts";

test("every topic has at least 100 complete, different questions", async () => {
  const counts = topicCounts();
  assert.ok(APTITUDE_TOPICS.length >= 80);
  for (const section of APTITUDE_SECTIONS) assert.ok(APTITUDE_TOPICS.some((topic) => topic.section === section.id));
  for (const topic of APTITUDE_TOPICS) {
    const questions = await loadQuestions(topicQuestionIds(topic.id));
    assert.ok(questions.length >= 100, `${topic.id} has ${questions.length}`);
    assert.equal(counts[topic.id].total, questions.length);
    assert.equal(counts[topic.id].easy + counts[topic.id].medium + counts[topic.id].hard, questions.length);
    const seen = new Set();
    for (const question of questions) {
      assert.equal(question.topicId, topic.id);
      assert.equal(new Set(question.options).size, 4, question.id);
      assert.ok(question.correctOption >= 0 && question.correctOption < 4 && question.explanation && question.solution, question.id);
      assert.doesNotMatch(JSON.stringify(question), /NaN|undefined|Infinity/);
      seen.add(JSON.stringify([question.prompt, question.passage, question.data, question.options.toSorted()]));
    }
    assert.equal(seen.size, questions.length, `${topic.id} repeats a question`);
  }
});

test("questions sent to the browser never contain the answer", async () => {
  const visible = publicQuestion(await loadQuestion("percentage.1"));
  for (const key of ["correctOption", "explanation", "solution"]) assert.equal(key in visible, false);
});

test("ids of the first authored questions still work", async () => {
  for (const original of APTITUDE_QUESTIONS) {
    const question = await loadQuestion(original.id);
    assert.equal(question.prompt, original.prompt);
    assert.equal(question.correctOption, original.answerIndex);
  }
  assert.equal(locateQuestion("qa-percent-01").topic.id, "percentage");
  for (const bad of ["percentage.0", "percentage.9999", "nope.1", "constructor", "__proto__", ""]) assert.equal(locateQuestion(bad), null);
  assert.equal(topicByName("Blood relations").id, "blood-relations");
});

test("the chosen time decides how many questions a test has", () => {
  const time = (ids) => ids.reduce((sum, id) => { const place = locateQuestion(id); return sum + questionSeconds(place.topic.seconds, place.difficulty); }, 0) / 60;
  const every = APTITUDE_TOPICS.map((topic) => topic.id);
  let previous = 0;
  for (const minutes of [5, 10, 20, 45, 90]) {
    const ids = pickAssessment({ topicIds: every, minutes, level: "balanced", pace: 1, seed: 7 });
    assert.equal(new Set(ids).size, ids.length);
    assert.ok(time(ids) <= minutes * 1.03 && time(ids) >= minutes * 0.75, `${minutes} minutes gave ${time(ids)}`);
    assert.ok(Math.abs(estimateQuestions(APTITUDE_TOPICS, minutes, "balanced", 1) - ids.length) <= Math.max(2, ids.length * 0.15));
    assert.ok(ids.length > previous);
    previous = ids.length;
  }
  assert.ok(pickAssessment({ topicIds: every, minutes: 180, level: "easy", pace: 0.6, seed: 1 }).length <= MAX_ASSESSMENT_QUESTIONS);
});

test("a test uses only the chosen topics, shares them fairly and avoids recent questions", () => {
  const topicIds = ["arithmetic-progression", "geometric-progression"];
  const first = pickAssessment({ topicIds, minutes: 30, level: "balanced", pace: 1, seed: 1 });
  const count = (id) => first.filter((item) => locateQuestion(item).topic.id === id).length;
  assert.equal(count(topicIds[0]) + count(topicIds[1]), first.length);
  assert.ok(Math.abs(count(topicIds[0]) - count(topicIds[1])) <= 1);
  const second = pickAssessment({ topicIds, minutes: 30, level: "balanced", pace: 1, seed: 1, avoid: new Set(first) });
  assert.equal(second.filter((id) => first.includes(id)).length, 0);
  const share = (level) => { const ids = pickAssessment({ topicIds, minutes: 60, level, pace: 1, seed: 3 }); return ids.filter((id) => locateQuestion(id).difficulty === "hard").length / ids.length; };
  assert.ok(share("hard") > share("easy"));
  assert.ok(pickAssessment({ topicIds: ["circular-seating"], minutes: 180, level: "easy", pace: 0.6, seed: 5 }).length >= 100);
});

test("tests of any length fit the 30 stored slots", () => {
  for (const size of [1, 7, 30, 31, 64, 150]) {
    const ids = Array.from({ length: size }, (_, index) => `percentage.${index + 1}`);
    const slots = packQuestionIds(ids);
    assert.equal(slots.length, 30);
    assert.deepEqual(unpackQuestionIds(slots), ids);
  }
  const old = APTITUDE_QUESTIONS.slice(0, 30).map((question) => question.id);
  assert.deepEqual(unpackQuestionIds(old), old);
  assert.equal(storedCount(12, 30), 12);
  assert.equal(storedCount(12, 31), null);
  assert.equal(minutesBetween("2026-01-01T00:00:00Z", "2026-01-01T00:45:00Z"), 45);
});

test("grading counts right, wrong and skipped answers", async () => {
  const questions = await loadQuestions(["percentage.1", "percentage.2", "synonyms.1", "cause-effect.3"]);
  const result = await evaluateAptitudeAnswers(questions.map((question) => question.id), { [questions[0].id]: questions[0].correctOption, [questions[1].id]: (questions[1].correctOption + 1) % 4 });
  assert.deepEqual([result.total, result.correctCount, result.incorrectCount, result.unansweredCount, result.score], [4, 1, 1, 2, 25]);
  assert.equal(result.topicScores.find((topic) => topic.topicId === "percentage").accuracy, 50);
  assert.deepEqual(result.sectionScores.map((section) => section.section), ["quantitative", "verbal", "verbal-reasoning"]);
});

test("the profile reports progress per topic, streaks and weak topics", () => {
  const now = Date.parse("2026-05-10T12:00:00Z");
  const row = (question_id, is_correct, daysAgo) => ({ question_id, is_correct, time_spent_ms: 1000, created_at: new Date(now - daysAgo * 86_400_000).toISOString() });
  const profile = buildAptitudeProfile(aptitudeTotals([row("qa-percent-01", true, 0), row("qa-percent-01", false, 1), row("percentage.2", false, 1), row("percentage.3", false, 1), row("percentage.4", false, 3)]), now);
  assert.deepEqual(profile.topics.percentage, { attempts: 5, right: 1, tried: 4, solved: 1, timeMs: 5000 });
  assert.equal(profile.latest["qa-percent-01"], true);
  assert.equal(profile.streakDays, 2);
  assert.deepEqual(profile.weakTopics, ["percentage"]);
  assert.equal(profile.lastTopicId, "percentage");
  assert.equal(buildAptitudeProfile(aptitudeTotals([])).accuracy, 0);
});
