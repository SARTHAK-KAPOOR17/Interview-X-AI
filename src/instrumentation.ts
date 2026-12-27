import type { Instrumentation } from "next";
import { logEvent } from "@/lib/observability/log";

export async function register() {
  // The Windows DNS lookup can stall for 10+ seconds, which makes Supabase and
  // Gemini requests time out during local development. Production is unaffected.
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NODE_ENV === "development" && process.platform === "win32") {
    const { installDirectDns } = await import("@/lib/net/direct-dns");
    installDirectDns();
  }
  if (process.env.NEXT_RUNTIME === "nodejs" && Number(process.env.METRICS_PORT)) {
    const { startMetrics } = await import("@/lib/observability/metrics");
    startMetrics(Number(process.env.METRICS_PORT));
  }
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.REDIS_URL) (await import("@/lib/cache/redis")).redis();
}

/** Every unhandled server error becomes one searchable log line, without headers, cookies or query values. */
export const onRequestError: Instrumentation.onRequestError = (error, request, context) => {
  const digest = typeof error === "object" && error !== null && "digest" in error ? String(error.digest) : null;
  logEvent("server_error", { message: error instanceof Error ? error.message.slice(0, 300) : "unknown", digest, method: request.method, path: request.path.split("?")[0], route: context.routePath, type: context.routeType }, "error");
};
