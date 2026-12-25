import "./support/app-modules.mjs";
import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { database, resetDatabase } from "./support/fake-supabase.mjs";

process.env.NEXT_PUBLIC_SUPABASE_URL = "https://test.supabase.co";
process.env.SUPABASE_SECRET_KEY = "test-key";
const { generateSystemDesignPlan } = await import("../src/lib/planning/system-design-plan.ts");

/** Loads the session code with its own memory, like a separate server. */
let count = 0;
async function server() {
  for (const key of Object.keys(globalThis)) if (key.startsWith("__interviewX")) delete globalThis[key];
  return (await import(`../src/lib/interview-engine/session-manager.ts?server=${++count}`)).InterviewSessionManager;
}
const plan = () => {
  const made = generateSystemDesignPlan({ candidateResume: { candidateName: "Asha", currentRole: "Engineer", yearsExperience: 2, topSkills: [], summary: "" }, jobRoleId: "full-stack", experienceLevelId: "entry-mid", salaryBandId: "10-15 LPA", durationMinutes: 30, interviewMode: "system-design" });
  made.rounds[0].questions[0].expectedKeyPoints = ["secret answer"];
  return made;
};
const begin = async (manager) => {
  const { session, sessionToken } = await manager.startSession({ plan: plan(), candidateName: "Asha", roleTitle: "Engineer", experienceLevel: "entry-mid" });
  await manager.beginSession(session.sessionId, sessionToken);
  return [session.sessionId, sessionToken];
};
const row = (id) => database.tables.interview_engine_sessions.get(id);
const texts = (id) => row(id).session_state.transcript.map((turn) => turn.text);
beforeEach(resetDatabase);

test("answers sent to two servers in turn are all kept", async () => {
  const a = await server(), b = await server();
  const [id, token] = await begin(a);
  await a.appendLiveTranscript(id, token, "ai", "first line");
  await b.appendLiveTranscript(id, token, "candidate", "second line");
  await a.appendLiveTranscript(id, token, "ai", "third line");
  await b.appendLiveTranscript(id, token, "candidate", "fourth line");
  assert.deepEqual(texts(id), ["first line", "second line", "third line", "fourth line"]);
  assert.equal((await a.getAuthorizedSession(id, token)).transcript.length, 4);
});

test("answers sent to two servers at the same moment never overwrite each other", async () => {
  const servers = [await server(), await server()];
  const [id, token] = await begin(servers[0]);
  await servers[1].getAuthorizedSession(id, token);
  // Slow, uneven retries: one interview may make 40 requests a minute.
  const send = async (manager, text) => {
    for (;;) try { return await manager.appendLiveTranscript(id, token, "candidate", text); }
    catch (error) { if (!/process(ing|ed)/.test(error.message)) throw error; await new Promise((r) => setTimeout(r, 60 + Math.random() * 120)); }
  };
  const lines = Array.from({ length: 8 }, (_, i) => `line number ${i}`);
  await Promise.all(lines.map((line, i) => send(servers[i % 2], line)));
  assert.deepEqual(texts(id).sort(), [...lines].sort());
});

test("another server knows the expected answers, and the row a candidate can read does not", async () => {
  const a = await server(), b = await server();
  const [id, token] = await begin(a);
  assert.deepEqual((await b.getAuthorizedInterviewerContext(id, token)).activePlan.rounds[0].questions[0].expectedKeyPoints, ["secret answer"]);
  assert.doesNotMatch(JSON.stringify(row(id)), /secret answer/);
  assert.doesNotMatch(JSON.stringify(await b.getAuthorizedSession(id, token)), /secret answer/);
});

test("reading a session never breaks into an answer that another server is processing", async () => {
  const a = await server(), b = await server();
  const [id, token] = await begin(a);
  await b.getAuthorizedSession(id, token);
  row(id).locked_until = new Date(Date.now() + 60_000).toISOString();
  row(id).session_state.startedAt -= 12 * 60_000; // The clock has moved on to a later round.
  const before = row(id).updated_at = new Date(Date.parse(row(id).updated_at) + 1).toISOString();
  assert.ok((await b.getAuthorizedSession(id, token)).currentRoundIndex > 0);
  assert.equal(row(id).updated_at, before);
});

test("ending an interview on one server is seen by the other", async () => {
  const a = await server(), b = await server();
  const [id, token] = await begin(a);
  await b.getAuthorizedSession(id, token);
  await a.endSession(id, token);
  await assert.rejects(b.appendLiveTranscript(id, token, "candidate", "too late"), { statusCode: 409 });
});

test("interviews work before the new table exists, and through a short database problem", async () => {
  const a = await server();
  database.fail = (_, table) => table === "interview_session_private" ? { code: "PGRST205", message: "missing" } : null;
  const [id, token] = await begin(a);
  await a.appendLiveTranscript(id, token, "ai", "still works");
  assert.deepEqual(texts(id), ["still works"]);
  assert.equal(database.calls.filter((call) => call === "upsert interview_session_private").length, 1, "a missing table is not asked again and again");
  database.fail = (action) => action === "select" ? { code: "XX000", message: "down" } : null;
  assert.equal((await a.getAuthorizedSession(id, token)).transcript.length, 1);
});

test("Tavus changes wait for a running action and are kept", async () => {
  const a = await server(), b = await server();
  const [id, token] = await begin(a);
  await Promise.all([a.reserveTavusConversation(id, token), b.appendLiveTranscript(id, token, "candidate", "at the same time").catch((error) => assert.equal(error.statusCode, 429))]);
  await b.attachTavusConversation(id, token, "conversation-1", "https://x.daily.co/y");
  assert.equal((await a.getAuthorizedSession(id, token)).tavusConversationStatus, "active");
});
