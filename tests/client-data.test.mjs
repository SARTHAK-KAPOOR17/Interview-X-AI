import test from "node:test";
import assert from "node:assert/strict";
import { belongsTo, EMPTY, expire, getJson, load, peek, RequestError } from "../src/lib/client/data.ts";

test("pages that ask at the same time share one request", async () => {
  let calls = 0; const get = async () => { calls++; return { n: calls }; };
  await Promise.all([load("/a", { get }), load("/a", { get }), load("/a", { get })]);
  assert.equal(calls, 1); assert.deepEqual(peek("/a").value, { n: 1 });
  await load("/a", { get }); assert.equal(calls, 1, "fresh data is not loaded again");
  expire("/a"); assert.deepEqual(peek("/a").value, { n: 1 }, "old data stays on the screen");
  await load("/a", { get }); assert.equal(calls, 2);
  await load("/a", { get, force: true }); assert.equal(calls, 3);
});

test("an error keeps the known data, but not after signing out", async () => {
  await load("/b", { get: async () => "known" });
  await load("/b", { force: true, get: async () => { throw new RequestError("down", 503); } });
  assert.equal(peek("/b").value, "known"); assert.equal(peek("/b").error.message, "down");
  await load("/b", { force: true, get: async () => { throw new RequestError("sign in", 401); } });
  assert.equal(peek("/b").value, undefined);
});

test("nothing of one person is left for the next", async () => {
  belongsTo("asha"); await load("/c", { get: async () => "asha's" });
  let answer; const late = load("/d", { get: () => new Promise((resolve) => { answer = resolve; }) });
  belongsTo("asha"); assert.equal(peek("/c").value, "asha's");
  belongsTo("ben"); assert.equal(peek("/c"), EMPTY);
  answer("asha's late answer"); await late;
  assert.equal(peek("/d"), EMPTY, "an answer that was on its way is dropped");
});

test("a short outage is tried again, a clear answer is not", async () => {
  const real = globalThis.fetch, replies = []; let calls = 0;
  globalThis.fetch = async () => { calls++; const next = replies.shift(); if (!next) throw new TypeError("offline"); return new Response(JSON.stringify(next.body), { status: next.status }); };
  try {
    replies.push({ status: 503, body: {} }, { status: 200, body: { ok: 1 } });
    assert.deepEqual(await getJson("/x", undefined, 1), { ok: 1 }); assert.equal(calls, 2);
    calls = 0; replies.push({ status: 401, body: { error: "Sign in", code: "not_authenticated" } });
    await assert.rejects(getJson("/x", undefined, 1), (error) => error.status === 401 && error.message === "Sign in" && error.code === "not_authenticated"); assert.equal(calls, 1);
    calls = 0; replies.push({ status: 503, body: { error: "Set it up", code: "database_not_configured" } });
    await assert.rejects(getJson("/x", undefined, 1), /Set it up/); assert.equal(calls, 1);
    calls = 0; await assert.rejects(getJson("/x", undefined, 1), /Could not reach/); assert.equal(calls, 3);
  } finally { globalThis.fetch = real; }
});
