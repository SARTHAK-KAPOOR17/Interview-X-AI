import test from "node:test";
import assert from "node:assert/strict";
import { afterFailure, readJob, RETRY_SECONDS, TOPICS } from "../src/lib/queue/jobs.ts";
import { cached, countInRedis, keep } from "../src/lib/cache/redis.ts";

const id = "3f0c8a52-6c1e-4f0b-9d55-0a4c1b7e2d10";

test("reads a message, and nothing that is not one", () => {
  assert.deepEqual(readJob(JSON.stringify({ sessionId: id, attempt: 2, queuedAt: 5, notBefore: 9, again: true, extra: "x" })), { sessionId: id, attempt: 2, queuedAt: 5, notBefore: 9, again: true });
  assert.deepEqual(readJob(JSON.stringify({ sessionId: id, attempt: -3, queuedAt: "now", again: "yes" })), { sessionId: id, attempt: 0, queuedAt: 0 });
  for (const text of [undefined, "", "null", "[]", "not json", "{}", '{"sessionId":"../../etc"}']) assert.equal(readJob(text), null);
});

test("a failed job waits longer each time and ends as a dead letter", () => {
  let job = { sessionId: id, attempt: 0, queuedAt: 1 }; const pauses = [];
  for (let round = 0; round < RETRY_SECONDS.length; round++) { const next = afterFailure(job, "AI is busy", 1_000, 0); assert.equal(next.topic, TOPICS.retry); pauses.push((next.job.notBefore - 1_000) / 1000); job = next.job; }
  assert.deepEqual(pauses, RETRY_SECONDS);
  assert.ok(pauses.every((pause, index) => !index || pause > pauses[index - 1]));
  const last = afterFailure(job, "x".repeat(500));
  assert.equal(last.topic, TOPICS.dead);
  assert.equal(last.job.notBefore, undefined);
  assert.equal(last.job.reason.length, 160);
  assert.equal(readJob(JSON.stringify(last.job)).attempt, 4);
  assert.ok(afterFailure({ sessionId: id, attempt: 0, queuedAt: 1 }, "", 0, 1).job.notBefore <= RETRY_SECONDS[0] * 1200, "the spread stays small");
});

test("without Redis, nothing is known and nothing fails", async () => {
  delete process.env.REDIS_URL;
  assert.equal(await countInRedis("a", 60), null);
  await keep("a", { b: 1 }, 60);
  assert.equal(await cached("a"), null);
});
