import { subscribe } from "node:diagnostics_channel";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { collectDefaultMetrics, Counter, Gauge, Histogram, Registry } from "prom-client";
import { circuitStates } from "@/lib/resilience/circuit-breaker";
import { LIMITS } from "@/lib/resilience/limits";
import { logEvent, onEvent } from "./log";
import { routeLabel } from "./route-label";

const METHODS = new Set(["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]);
const MAX_MODELS = 20;

/**
 * Counts requests, Gemini calls and limits for Prometheus. They are served on their own port, which Nginx does not
 * pass on, so that visitors cannot read them.
 */
export function startMetrics(port: number): Registry {
  const registry = new Registry();
  const registers = [registry];
  collectDefaultMetrics({ register: registry });

  const requests = new Histogram({ name: "http_request_duration_seconds", help: "Time to answer a request, by route and status.", labelNames: ["method", "route", "status"], buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, 30], registers });
  const geminiCalls = new Histogram({ name: "interviewx_gemini_call_duration_seconds", help: "Time of each Gemini call, by model and result.", labelNames: ["model", "result"], buckets: [0.5, 1, 2, 4, 8, 15, 20, 30], registers });
  const geminiTokens = new Counter({ name: "interviewx_gemini_tokens_total", help: "Gemini tokens used, which decide the cost.", labelNames: ["model", "direction"], registers });
  const limited = new Counter({ name: "interviewx_rate_limited_total", help: "Requests refused by the app's own limits.", labelNames: ["rule"], registers });
  // Prometheus only sees an increase when it has read the zero before it.
  for (const rule of Object.keys(LIMITS)) limited.inc({ rule }, 0);
  const localLimits = new Counter({ name: "interviewx_rate_limit_fallback_total", help: "Times a limit was counted by this server alone, because the database did not answer.", registers });
  const errors = new Counter({ name: "interviewx_server_errors_total", help: "Unhandled server errors.", registers });

  new Gauge({
    name: "interviewx_circuit_open", help: "1 while calls to a failing service are paused.", labelNames: ["service"], registers,
    collect() { this.reset(); for (const [service, state] of Object.entries(circuitStates())) this.set({ service }, state === "open" ? 1 : 0); },
  });
  new Gauge({
    name: "interviewx_interviews", help: "Interviews in this server's memory, by status.", labelNames: ["status"], registers,
    collect() {
      this.reset();
      for (const status of ["waiting", "in_progress", "completed"]) this.set({ status }, 0);
      const { __interviewXSessionStore: sessions } = globalThis as { __interviewXSessionStore?: Map<string, { status: string }> };
      for (const { status } of sessions?.values() ?? []) this.inc({ status });
    },
  });

  const models = new Set<string>();
  onEvent((event, fields) => {
    if (event === "rate_limited") limited.inc({ rule: String(fields.rule) });
    else if (event === "rate_limit_fallback") localLimits.inc();
    else if (event === "server_error") errors.inc();
    else if (event === "gemini_call") {
      // A request can name the model, so this list has an end too.
      const name = String(fields.model);
      if (models.size < MAX_MODELS) models.add(name);
      const model = models.has(name) ? name : "other";
      geminiCalls.observe({ model, result: fields.ok ? "ok" : "failed" }, Number(fields.ms) / 1000);
      geminiTokens.inc({ model, direction: "input" }, Number(fields.inputTokens) || 0);
      geminiTokens.inc({ model, direction: "output" }, Number(fields.outputTokens) || 0);
    }
  });

  const metricsServer = createServer(async (_request, response) => {
    try { response.setHeader("Content-Type", registry.contentType).end(await registry.metrics()); }
    catch { response.writeHead(500).end(); }
  });

  // Node reports every request of every server in this process, so no route needs its own code.
  type Exchange = { request: IncomingMessage; response: ServerResponse; server: Server };
  const started = new WeakMap<IncomingMessage, { at: number; url: string }>();
  subscribe("http.server.request.start", (message) => {
    const { request, server } = message as Exchange;
    // Next.js rewrites the address later, so it is kept from the start.
    if (server !== metricsServer) started.set(request, { at: performance.now(), url: request.url || "/" });
  });
  subscribe("http.server.response.finish", (message) => {
    const { request, response } = message as Exchange;
    const start = started.get(request);
    if (!start) return;
    const method = METHODS.has(request.method || "") ? request.method! : "other";
    requests.observe({ method, route: routeLabel(start.url, response.statusCode), status: response.statusCode }, (performance.now() - start.at) / 1000);
  });

  // Metrics must never take the app down, for example when the port is taken.
  metricsServer.on("error", (error) => logEvent("metrics_unavailable", { message: error.message }, "error"));
  metricsServer.listen(port, "0.0.0.0");
  metricsServer.unref();
  return registry;
}
