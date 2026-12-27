import { setTimeout as sleep } from "node:timers/promises";
import { Admin, Consumer, Producer, stringDeserializers, stringSerializers, type Message } from "@platformatic/kafka";
import { Counter, Gauge, Histogram } from "prom-client";
import { InterviewSessionManager } from "@/lib/interview-engine/session-manager";
import { logEvent } from "@/lib/observability/log";
import { startMetrics } from "@/lib/observability/metrics";
import { afterFailure, readJob, TOPICS, type ScoreJob } from "@/lib/queue/jobs";

/**
 * Scores finished interviews in the background. Each lane takes one message at a time and asks for the next one only
 * when it is done, so a rush makes the line longer and never the worker slower. A message is ticked off after its work
 * is saved: when the worker dies in between, another one gets the message again, and scoring twice changes nothing.
 */
const brokers = (process.env.KAFKA_BROKERS || "").split(",").map((broker) => broker.trim()).filter(Boolean);
if (!brokers.length) { logEvent("worker_stopped", { reason: "KAFKA_BROKERS is not set." }, "error"); process.exit(1); }
const lanes = Math.min(8, Math.max(1, Number(process.env.WORKER_LANES) || 2));
const PARTITIONS = 6;
const base = { clientId: "interviewx-worker", bootstrapBrokers: brokers };
const reasonOf = (error: unknown) => error instanceof Error ? error.message || error.name : "unknown";

const stop = new AbortController();
const producer = new Producer({ ...base, serializers: stringSerializers, retries: 5 });
const send = (topic: string, job: ScoreJob) => producer.send({ messages: [{ topic, key: job.sessionId, value: JSON.stringify(job) }] });
const connect = (groupId: string) => new Consumer({ ...base, groupId, deserializers: stringDeserializers, sessionTimeout: 30_000, heartbeatInterval: 3_000, rebalanceTimeout: 120_000 });
type Text = Message<string, string, string, string>;

async function prepareTopics() {
  const admin = new Admin({ ...base, retries: 10, retryDelay: 2_000 });
  try {
    const present = new Set(await admin.listTopics());
    for (const topic of Object.values(TOPICS)) if (!present.has(topic)) {
      // Another copy of the worker may create it at the same moment.
      await admin.createTopics({ topics: [topic], partitions: topic === TOPICS.score ? PARTITIONS : 1, replicas: Number(process.env.KAFKA_REPLICAS) || 1, ...(topic === TOPICS.dead ? { configs: [{ name: "retention.ms", value: String(30 * 86_400_000) }] } : {}) })
        .catch(async (error: unknown) => { if (!(await admin.listTopics()).includes(topic)) throw error; });
    }
  } finally { await admin.close(); }
}

async function work() {
  const registry = startMetrics(Number(process.env.METRICS_PORT) || 9464), registers = [registry];
  const jobs = new Counter({ name: "interviewx_jobs_total", help: "Messages handled, by result. dead means given up after the last try.", labelNames: ["result"], registers });
  for (const result of ["scored", "nothing", "retry", "dead"]) jobs.inc({ result }, 0);
  const duration = new Histogram({ name: "interviewx_job_duration_seconds", help: "Time to handle one message.", buckets: [0.1, 0.5, 1, 2, 5, 10, 20, 40, 80], registers });
  const age = new Histogram({ name: "interviewx_job_wait_seconds", help: "Time between the end of an interview and the start of its scoring.", buckets: [0.1, 0.5, 1, 5, 15, 60, 300, 1800], registers });
  const lag = new Gauge({ name: "interviewx_queue_waiting", help: "Messages that no worker has finished yet, by topic.", labelNames: ["topic"], registers });
  const ready = new Gauge({ name: "interviewx_worker_ready", help: "1 while the worker is connected and takes messages.", registers });

  async function handle(message: Text) {
    const job = readJob(message.value);
    if (!job) { jobs.inc({ result: "dead" }); logEvent("job_unreadable", { topic: message.topic, offset: String(message.offset) }, "error"); await producer.send({ messages: [{ topic: TOPICS.dead, key: message.key, value: message.value }] }); return true; }
    if (job.notBefore && job.notBefore > Date.now()) {
      // A stop during the pause leaves the message in the line.
      try { await sleep(Math.min(job.notBefore - Date.now(), 900_000), undefined, { signal: stop.signal }); } catch { return false; }
    }
    if (job.queuedAt && !job.attempt) age.observe(Math.max(0, Date.now() - job.queuedAt) / 1000);
    const end = duration.startTimer();
    let result: string;
    try { result = await InterviewSessionManager.scoreFromQueue(job.sessionId, job.again); }
    catch (error) {
      const next = afterFailure(job, reasonOf(error));
      // Kafka must have the new message before the old one is ticked off.
      await send(next.topic, next.job);
      result = next.topic === TOPICS.dead ? "dead" : "retry";
    }
    const seconds = end();
    jobs.inc({ result });
    logEvent("job_done", { result, attempt: job.attempt + 1, ms: Math.round(seconds * 1000) }, result === "dead" ? "error" : result === "retry" ? "warn" : "info");
    return true;
  }

  const lane = async (topic: string, groupId: string) => {
    const consumer = connect(groupId);
    const stream = await consumer.consume({ topics: [topic], autocommit: false, mode: "committed", fallbackMode: "earliest", highWaterMark: 1, maxWaitTime: 1_000 });
    let busy = false;
    const leave = () => { if (!busy) void stream.close(); };
    stop.signal.addEventListener("abort", leave);
    try {
      for await (const message of stream) {
        busy = true;
        if (await handle(message)) await message.commit();
        busy = false;
        if (stop.signal.aborted) break;
      }
    } finally { stop.signal.removeEventListener("abort", leave); await consumer.close(true).catch(() => undefined); }
    if (!stop.signal.aborted) throw new Error(`The line ${topic} ended by itself.`);
  };

  await prepareTopics();
  const watcher = new Consumer({ ...base, groupId: "interviewx-scoring", deserializers: stringDeserializers }), retryWatcher = new Consumer({ ...base, groupId: "interviewx-retry", deserializers: stringDeserializers });
  const measure = async () => {
    for (const [consumer, topic] of [[watcher, TOPICS.score], [retryWatcher, TOPICS.retry]] as const) {
      const waiting = await consumer.getLag({ topics: [topic] }).catch(() => null);
      if (waiting) lag.set({ topic }, (waiting.get(topic) || []).reduce((sum, count) => sum + Math.max(0, Number(count)), 0));
    }
  };
  const timer = setInterval(() => void measure(), 15_000);
  const running = [...Array.from({ length: lanes }, () => lane(TOPICS.score, "interviewx-scoring")), lane(TOPICS.retry, "interviewx-retry")];
  ready.set(1); logEvent("worker_ready", { lanes });
  void measure();
  try { await Promise.all(running); }
  finally {
    ready.set(0); clearInterval(timer);
    stop.abort();
    await Promise.allSettled(running);
    await Promise.allSettled([watcher.close(true), retryWatcher.close(true), producer.close()]);
  }
}

/** Puts the dead letters back into the line, for example after a longer outage of the AI service. */
async function replay() {
  await prepareTopics();
  const consumer = connect("interviewx-replay");
  const stream = await consumer.consume({ topics: [TOPICS.dead], autocommit: false, mode: "committed", fallbackMode: "earliest", maxWaitTime: 1_000 });
  let count = 0, unreadable = 0;
  const finish = () => void stream.close();
  let idle = setTimeout(finish, 15_000);
  for await (const message of stream) {
    clearTimeout(idle);
    const job = readJob(message.value);
    if (job) { await send(TOPICS.score, { sessionId: job.sessionId, attempt: 0, queuedAt: Date.now(), again: true }); count++; } else unreadable++;
    await message.commit();
    idle = setTimeout(finish, 3_000);
  }
  await consumer.close(true); await producer.close();
  logEvent("dead_letters_replayed", { count, unreadable });
}

for (const signal of ["SIGTERM", "SIGINT"] as const) process.on(signal, () => { logEvent("worker_stopping", { signal }); stop.abort(); });
(process.argv[2] === "replay" ? replay() : work()).then(
  () => { logEvent("worker_stopped", { reason: "asked to" }); process.exit(0); },
  (error: unknown) => { logEvent("worker_stopped", { reason: reasonOf(error).slice(0, 300) }, "error"); process.exit(1); },
);
