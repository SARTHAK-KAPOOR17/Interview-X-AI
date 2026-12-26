import "./support/app-modules.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";

const { routeLabel } = await import("../src/lib/observability/route-label.ts");
const { logEvent } = await import("../src/lib/observability/log.ts");
const { startMetrics } = await import("../src/lib/observability/metrics.ts");

test("ids and queries do not become new route names", () => {
  assert.equal(routeLabel("/api/interview/8f1c/status?x=1", 200), "/api/interview/[id]/status");
  assert.equal(routeLabel("/api/interview/session/8f1c", 200), "/api/interview/session/[id]");
  assert.equal(routeLabel("/api/interview/session/start", 200), "/api/interview/session/start");
  assert.equal(routeLabel("/coding-practice/two-sum", 200), "/coding-practice/[slug]");
  assert.equal(routeLabel("/coding-practice/progress/", 200), "/coding-practice/progress");
  assert.equal(routeLabel("/reports/8f1c", 200), "/reports/[id]");
  assert.equal(routeLabel("/api/reports/8f1c", 200), "/api/reports/[id]");
  assert.equal(routeLabel("/_next/static/chunks/a.js", 200), "/_next/*");
  assert.equal(routeLabel("/", 200), "/");
  assert.equal(routeLabel("/wp-admin.php", 404), "not found");
  assert.equal(routeLabel("/dashboard/made-up", 307), "redirect");
});

test("requests and events are counted and served on the metrics port", async () => {
  const free = createServer().listen(0); await once(free, "listening");
  const port = free.address().port; free.close(); await once(free, "close");
  startMetrics(port);
  const app = createServer((_request, response) => response.writeHead(503).end()).listen(0); await once(app, "listening");
  await fetch(`http://127.0.0.1:${app.address().port}/api/health`).then((response) => response.text());
  logEvent("rate_limited", { rule: "ai-test", wait: 3 });
  logEvent("gemini_call", { model: "m", ok: true, ms: 1500, inputTokens: 10, outputTokens: 4 });
  const text = await fetch(`http://127.0.0.1:${port}/metrics`).then((response) => response.text());
  app.close();
  assert.match(text, /http_request_duration_seconds_count\{method="GET",route="\/api\/health",status="503"\} 1/);
  assert.match(text, /interviewx_rate_limited_total\{rule="ai-test"\} 1/);
  assert.match(text, /interviewx_gemini_call_duration_seconds_sum\{model="m",result="ok"\} 1.5/);
  assert.match(text, /interviewx_gemini_tokens_total\{model="m",direction="input"\} 10/);
  assert.doesNotMatch(text, /route="\/metrics"/);
});

// Last, because it fills the list that the other tests use.
test("the list of route names has an end", () => {
  const names = new Set(Array.from({ length: 1000 }, (_, i) => routeLabel(`/made-up-${i}`, 200)));
  assert.ok(names.size <= 151);
  assert.ok(names.has("other"));
});
