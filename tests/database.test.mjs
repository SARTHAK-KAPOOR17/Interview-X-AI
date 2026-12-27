import test from "node:test";
import assert from "node:assert/strict";
import { listReports, outdated, SUMMARY_VERSION } from "../src/lib/reports/report-store.ts";
import { replicaFetch } from "../src/lib/supabase/replica.ts";

const session = (id, updated_at) => ({ session_id: id, user_id: "u", interview_type: "role", source_label: `Interview ${id}`, status: "completed", started_at: "2026-12-01T10:00:00Z", updated_at, session_state: { transcript: [{ id: "1", role: "candidate", text: "Hello there" }] } });
const summary = (id, source_updated_at, version = SUMMARY_VERSION) => ({ session_id: id, source_updated_at, version, report: { id, title: `Stored ${id}` } });

/** Answers like the database client, and notes what was read. */
function database(sessions, summaries, reads = []) {
  return { reads, from(table) {
    let columns = "", ids = null;
    const query = { select(value) { columns = value; return query; }, eq: () => query, order: () => query, limit: () => query, in(_, value) { ids = value; return query; },
      then(done) {
        reads.push(ids ? `${table}:${ids.join("+")}` : `${table}:${columns.includes("session_state") ? "everything" : "short"}`);
        done(table === "interview_reports" ? (summaries ? { data: summaries, error: null } : { data: null, error: { code: "PGRST205" } }) : { data: ids ? sessions.filter((row) => ids.includes(row.session_id)) : sessions, error: null });
      } };
    return query;
  } };
}

test("a list reads only the interviews that changed since their summary", async () => {
  const a = session("a", "2026-12-01T11:00:00+00:00"), b = session("b", "2026-12-02T11:00:00Z"), c = session("c", "2026-12-03T11:00:00Z");
  const store = database([c, b, a], [summary("a", "2026-12-01T11:00:00.000Z"), summary("b", "2026-12-01T09:00:00Z")]);
  const { reports, renew } = await listReports(store, "u");
  assert.deepEqual(reports.map(({ title }) => title), ["Interview c", "Interview b", "Stored a"], "in the order of the interviews");
  assert.deepEqual(store.reads, ["interview_engine_sessions:short", "interview_reports:short", "interview_engine_sessions:c+b"]);
  assert.deepEqual(renew.map(({ session_id, source_updated_at }) => [session_id, source_updated_at]), [["c", c.updated_at], ["b", b.updated_at]]);
  assert.ok(renew.every(({ report }) => report.turns.length === 0), "conversations are not copied");
  assert.deepEqual(outdated([a], new Map([["a", summary("a", a.updated_at, SUMMARY_VERSION - 1)]])), ["a"], "an older way of reading counts as outdated");
});

test("without the summaries table everything still works, and it is not asked for each time", async () => {
  const store = database([session("a", "2026-12-01T11:00:00Z")], null), now = Date.now();
  const first = await listReports(store, "u", now);
  assert.equal(first.reports.length, 1); assert.deepEqual(first.renew, []);
  await listReports(store, "u", now + 1000);
  assert.equal(store.reads.filter((read) => read.startsWith("interview_reports")).length, 1);
});

test("a read goes to the copy, and to the main database when the copy fails", async () => {
  const asked = []; let copyWorks = true;
  const send = async (input) => { const { host, pathname, search } = new URL(String(input)); asked.push(host + pathname + search); return host === "copy.test" && !copyWorks ? new Response("", { status: 503 }) : new Response("[]"); };
  const read = replicaFetch("https://main.test", "https://copy.test", send);
  await read("https://copy.test/rest/v1/a?x=1"); assert.deepEqual(asked, ["copy.test/rest/v1/a?x=1"]);
  copyWorks = false; asked.length = 0;
  for (let i = 0; i < 3; i++) assert.equal((await read("https://copy.test/rest/v1/a?x=1")).status, 200);
  assert.deepEqual(asked.slice(0, 2), ["copy.test/rest/v1/a?x=1", "main.test/rest/v1/a?x=1"]);
  asked.length = 0; await read("https://copy.test/rest/v1/a"); assert.deepEqual(asked, ["main.test/rest/v1/a"], "after three failures it pauses");
});
