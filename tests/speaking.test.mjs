import test from "node:test";
import assert from "node:assert/strict";
import { countWords, spokenSeconds, speakingAdvice, speakingStats } from "../src/lib/reports/speaking.ts";

const you = (text) => ({ role: "candidate", text }), ai = (text) => ({ role: "ai", text });
const words = (count) => Array.from({ length: count }, () => "word").join(" ");
const found = (text) => Object.fromEntries(speakingStats([you(text), you(words(60))]).fillers.map(({ word, count }) => [word, count]));

test("counts words, share and answer length", () => {
  assert.equal(countWords("I'd use Node.js, a well-known tool — twice!"), 7);
  assert.equal(spokenSeconds(140), 60);
  const stats = speakingStats([ai(words(50)), you(words(30)), ai(words(50)), you(words(5)), you(words(65))]);
  assert.deepEqual([stats.words, stats.share, stats.answers, stats.typicalWords, stats.longestWords, stats.short, stats.long], [100, 50, 3, 30, 65, 1, 0]);
});

test("says nothing when there is too little speech", () => {
  assert.equal(speakingStats([]), null);
  assert.equal(speakingStats([ai(words(80)), you(words(39))]), null);
  assert.equal(speakingStats([you("(Answer was not in English)"), you("Architecture diagram snapshot: " + words(90)), you(words(50))]), null, "notes of the app are not speech");
});

test("finds filler words and leaves normal English alone", () => {
  assert.deepEqual(found("Um, so basically the cache, like, was full, you know. I mean, uhm, it kind of worked, right?"), { um: 2, basically: 1, "you know": 1, "I mean": 1, like: 1, "kind of": 1, "right?": 1 });
  assert.deepEqual(found("I like Redis. Do you know the right index? It is a kind of tree, that sort of thing, and tools like Kafka were right. The error in the summer was human."), {});
});

test("gives one piece of advice, the most useful one", () => {
  const advice = (turns) => speakingAdvice(speakingStats(turns)).title;
  assert.equal(advice([ai("Why?"), you("Yes."), you("Not sure."), you(words(60))]), "Say more in each answer");
  assert.equal(advice([ai("Why?"), you(words(300)), you(words(60))]), "Stop earlier");
  assert.equal(advice([ai("Why?"), you("um " + words(20)), you("um um " + words(20))]), "Swap “um” for a pause");
  assert.equal(advice([ai(words(200)), you(words(40)), you(words(40))]), "Take more of the time");
  assert.equal(advice([ai(words(20)), you(words(60)), you(words(60))]), "Keep speaking like this");
});
