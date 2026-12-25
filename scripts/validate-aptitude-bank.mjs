import assert from "node:assert/strict";
import { loadQuestions, topicQuestionIds } from "../src/lib/aptitude/runtime.ts";
import { APTITUDE_SECTIONS } from "../src/lib/aptitude/sections.ts";
import { APTITUDE_TOPICS } from "../src/lib/aptitude/topics.ts";

const seen = new Set();
let total = 0;
for (const section of APTITUDE_SECTIONS) {
  const topics = APTITUDE_TOPICS.filter((topic) => topic.section === section.id);
  let count = 0;
  for (const topic of topics) {
    const questions = await loadQuestions(topicQuestionIds(topic.id));
    assert.ok(questions.length >= 100, `${topic.name} has only ${questions.length} questions`);
    for (const question of questions) {
      const key = JSON.stringify([topic.id, question.prompt, question.passage, question.data, [...question.options].sort()]);
      assert.ok(!seen.has(key), `${question.id}: repeated question`);
      seen.add(key);
      assert.ok(question.prompt.trim() && question.explanation.trim() && question.solution.trim(), `${question.id}: missing text`);
      assert.equal(new Set(question.options.map((option) => option.trim())).size, 4, `${question.id}: needs four different options`);
      assert.ok(question.correctOption >= 0 && question.correctOption < 4, `${question.id}: invalid answer`);
    }
    count += questions.length;
  }
  total += count;
  console.log(`${section.title}: ${count} questions in ${topics.length} topics`);
}
console.log(`Validated ${total} aptitude questions.`);
