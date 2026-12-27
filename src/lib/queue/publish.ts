import "server-only";
import type { Producer } from "@platformatic/kafka";
import { isInterviewPersistenceConfigured } from "@/lib/interview-engine/session-manager";
import { logEvent } from "@/lib/observability/log";
import { circuit } from "@/lib/resilience/circuit-breaker";
import { TOPICS, type ScoreJob } from "./jobs";

type TextProducer = Producer<string, string, string, string>;
const runtime = globalThis as typeof globalThis & { __interviewXProducer?: Promise<TextProducer> };

async function connect(brokers: string[]): Promise<TextProducer> {
  const { Producer, stringSerializers } = await import("@platformatic/kafka");
  return new Producer({ clientId: "interviewx-web", bootstrapBrokers: brokers, serializers: stringSerializers, timeout: 4_000, retries: 1 });
}

/**
 * Asks the worker to score a finished interview, so that its report is ready before somebody opens it. Kafka is
 * optional, and a lost message costs nothing but time: a report without scores is scored when it is opened.
 */
export async function askForScore(sessionId: string): Promise<void> {
  const brokers = (process.env.KAFKA_BROKERS || "").split(",").map((broker) => broker.trim()).filter(Boolean);
  if (!brokers.length || !isInterviewPersistenceConfigured()) return;
  const kafka = circuit("kafka", { failures: 2, coolDownMs: 30_000 });
  if (!kafka.allows()) return;
  try {
    const producer = await (runtime.__interviewXProducer ??= connect(brokers));
    const job: ScoreJob = { sessionId, attempt: 0, queuedAt: Date.now() };
    await producer.send({ messages: [{ topic: TOPICS.score, key: sessionId, value: JSON.stringify(job) }] });
    kafka.succeeded();
    logEvent("job_queued", { topic: TOPICS.score });
  } catch (error) {
    kafka.hasFailed();
    logEvent("queue_unavailable", { reason: error instanceof Error ? error.message.slice(0, 160) : "unknown" }, "warn");
  }
}
