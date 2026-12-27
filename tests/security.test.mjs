import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { deflateRawSync } from "node:zlib";
import { registerHooks } from "node:module";
registerHooks({ resolve: (name, context, next) => name.startsWith("./crisis-") ? next(`${name}.ts`, context) : next(name, context) });
const { refusal } = await import("../src/lib/security/request-guard.ts");
const { contentPolicy, EDITOR_CDN, securityHeaders } = await import("../src/lib/security/headers.ts");
const { extractDocxText } = await import("../src/lib/resume/resume-text.ts");
const { readCrisisSubmission } = await import("../src/lib/crisis/crisis-submission.ts");

const ask = (headers, path = "/api/interview/plan", method = "POST") => refusal(method, path, new Headers({ host: "app.example.com", ...headers }))?.status ?? null;
const json = { "content-type": "application/json; charset=utf-8", "content-length": "20" };

test("requests from another website are refused", () => {
  assert.equal(ask({ ...json, "sec-fetch-site": "same-origin", origin: "https://app.example.com" }), null);
  assert.equal(ask({ ...json, "sec-fetch-site": "cross-site", origin: "https://evil.example" }), 403);
  assert.equal(ask({ ...json, "sec-fetch-site": "same-site", origin: "https://other.example.com" }), 403);
  assert.equal(ask({ ...json, origin: "https://app.example.com" }), null, "older browsers send only the origin");
  assert.equal(ask({ ...json, origin: "https://app.example.com.evil.example" }), 403);
  assert.equal(ask({ ...json, origin: "null" }), 403, "a hidden frame has no origin");
  assert.equal(ask({ ...json, origin: "https://public.example", "x-forwarded-host": "public.example" }), null, "behind a proxy");
  assert.equal(ask(json), null, "a program sends neither");
  assert.equal(ask({ "sec-fetch-site": "cross-site" }, "/api/health", "GET"), null, "reading is allowed");
});

test("size and type are checked before a route runs", () => {
  assert.equal(ask({ "content-type": "text/plain", "content-length": "5" }), 415);
  assert.equal(ask({ "content-type": "application/x-www-form-urlencoded", "content-length": "5" }), 415);
  assert.equal(ask({ "content-length": "5" }), 415);
  assert.equal(ask({ "content-length": "0" }), null, "nothing to check");
  assert.equal(ask({}), null);
  assert.equal(ask({ ...json, "content-length": String(257 * 1024) }), 413);
  assert.equal(ask({ ...json, "content-length": "-1" }), 400);
  assert.equal(ask({ "content-type": "application/json", "transfer-encoding": "chunked" }), 411);
  const file = { "content-type": "multipart/form-data; boundary=x", "content-length": String(5 * 1024 * 1024) };
  assert.equal(ask(file, "/api/resumes/upload"), null);
  assert.equal(ask(file), 413);
  assert.equal(ask({ ...file, "content-length": String(7 * 1024 * 1024) }, "/api/resumes/upload"), 413);
  assert.equal(ask(json, "/api/resumes/upload"), 415);
});

test("the content policy names exact sources", () => {
  const policy = contentPolicy({ supabaseUrl: "https://abc.supabase.co" });
  assert.match(policy, /script-src-attr 'none'/); assert.match(policy, /frame-ancestors 'none'/);
  assert.match(policy, / https:\/\/abc\.supabase\.co wss:\/\/abc\.supabase\.co/);
  assert.doesNotMatch(policy, /'unsafe-eval'|\*\.supabase|img-src[^;]*https:/);
  assert.match(contentPolicy({ mayEval: true }), /'unsafe-eval'/);
  assert.ok(securityHeaders().every(({ value }) => value && !/[\r\n]/.test(value)));
  const loader = readFileSync(new URL("../node_modules/@monaco-editor/loader/lib/cjs/config/index.js", import.meta.url), "utf8");
  assert.ok(loader.includes(EDITOR_CDN), "the editor loads the version that the policy allows");
});

const zip = (name, content) => {
  const body = deflateRawSync(content), local = Buffer.alloc(30), entry = Buffer.alloc(46), end = Buffer.alloc(22);
  local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(8, 8); local.writeUInt32LE(body.length, 18); local.writeUInt16LE(name.length, 26);
  entry.writeUInt32LE(0x02014b50, 0); entry.writeUInt16LE(8, 10); entry.writeUInt32LE(body.length, 20); entry.writeUInt16LE(name.length, 28);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 10); end.writeUInt32LE(30 + name.length + body.length, 16);
  return Buffer.concat([local, Buffer.from(name), body, entry, Buffer.from(name), end]);
};
test("a Word file cannot unpack to fill the memory", () => {
  assert.match(extractDocxText(zip("word/document.xml", "<w:p>Demo Student built REST APIs in Node.js for two years.</w:p>")), /Demo Student/);
  const bomb = zip("word/document.xml", Buffer.alloc(60 * 1024 * 1024));
  assert.ok(bomb.length < 100_000);
  assert.throws(() => extractDocxText(bomb));
});

test("an incident answer is reduced to what is expected", () => {
  assert.equal(readCrisisSubmission(null), null); assert.equal(readCrisisSubmission({ scenarioId: "constructor" }), null);
  const read = readCrisisSubmission({ scenarioId: "redis-outage", candidateRootCause: "x".repeat(9_000), mitigationActions: ["a", 5, null], timeTakenSeconds: "NaN", extra: 1 });
  assert.equal(read.candidateRootCause.length, 3_000); assert.deepEqual(read.mitigationActions, ["a"]); assert.deepEqual(read.terminalCommandHistory, []);
  assert.equal(read.timeTakenSeconds, 0); assert.equal("extra" in read, false);
});
