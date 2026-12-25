import "./support/app-modules.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { Bulkhead } from "../src/lib/resilience/bulkhead.ts";
import { CircuitBreaker, isOutage } from "../src/lib/resilience/circuit-breaker.ts";
import { takeLocal } from "../src/lib/resilience/local-limit.ts";

test("a circuit opens after repeated failures, lets one trial through and closes again", () => {
  let now = 0; const gate = new CircuitBreaker({ failures: 2, coolDownMs: 1000, now: () => now });
  gate.hasFailed(); assert.equal(gate.allows(), true);
  gate.hasFailed(); assert.equal(gate.state, "open"); assert.equal(gate.allows(), false);
  now = 1000; assert.equal(gate.state, "half-open"); assert.equal(gate.allows(), true); assert.equal(gate.allows(), false);
  gate.hasFailed(); assert.equal(gate.state, "open");
  now = 2000; assert.equal(gate.allows(), true); now = 3000; assert.equal(gate.allows(), true, "a lost trial does not block for good");
  gate.succeeded(); assert.equal(gate.state, "closed"); gate.hasFailed(); assert.equal(gate.state, "closed");
});

test("only outages count as failures", () => {
  for (const status of [undefined, 408, 429, 500, 502, 503]) assert.equal(isOutage(status), true);
  for (const status of [400, 401, 403, 404, 422]) assert.equal(isOutage(status), false);
});

test("a bulkhead keeps to its slots, keeps the order and turns away the rest", async () => {
  const hall = new Bulkhead(2, 2, 1000); let running = 0, most = 0; const order = [];
  const job = (id) => hall.run(async () => { most = Math.max(most, ++running); await new Promise((r) => setTimeout(r, 10)); running--; order.push(id); if (id === 1) throw new Error("job failed"); });
  const results = await Promise.allSettled([1, 2, 3, 4, 5].map(job));
  assert.deepEqual(results.map((r) => r.reason?.message || "ok"), ["job failed", "ok", "ok", "ok", "The server is busy. Try again in a few seconds."]);
  assert.equal(most, 2); assert.deepEqual(order, [1, 2, 3, 4]); assert.deepEqual(hall.load, { running: 0, waiting: 0 });
  const slow = new Bulkhead(1, 5, 5); const long = slow.run(() => new Promise((r) => setTimeout(r, 40)));
  await assert.rejects(slow.run(async () => {}), { name: "BusyError" }); await long; assert.deepEqual(slow.load, { running: 0, waiting: 0 });
});

test("the local rate limit counts per key and starts again after the window", () => {
  const take = (key, now) => takeLocal(key, 2, 10, now);
  assert.deepEqual([take("a", 0), take("a", 1000), take("a", 2000), take("b", 2000)], [0, 0, 8, 0]);
  assert.equal(take("a", 10_000), 0);
});
