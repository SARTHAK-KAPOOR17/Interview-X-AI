import "server-only";
import type { CodingCase, CodingCaseResult, CodingLanguage, CodingLanguageKey } from "./types";
import { Bulkhead, BusyError } from "@/lib/resilience/bulkhead";
import { circuit, isOutage } from "@/lib/resilience/circuit-breaker";
import { canRunLocally, localLanguages, runLocally } from "./local-runner";
import { isJudge0ExecutionResponse } from "@/lib/coding-practice/api-response";

type ProviderLanguage = { id: number; name: string };
type JudgeSubmission = {
  token?: string;
  stdout?: string | null;
  stderr?: string | null;
  compile_output?: string | null;
  message?: string | null;
  time?: string | null;
  memory?: number | null;
  status?: { id?: number; description?: string };
};

let supportedLanguageCache: { expiresAt: number; languages: CodingLanguage[] } | null = null;
let languageDiscovery: Promise<CodingLanguage[]> | null = null;

const languageMatchers: Array<{ key: CodingLanguageKey; editorLanguage: string; match: (name: string) => boolean }> = [
  { key: "c", editorLanguage: "c", match: (name) => /^C\s*\(GCC/i.test(name) },
  { key: "cpp", editorLanguage: "cpp", match: (name) => /^C\+\+\s*\(/i.test(name) },
  { key: "java", editorLanguage: "java", match: (name) => /^Java\s*\(/i.test(name) },
  { key: "javascript", editorLanguage: "javascript", match: (name) => /^JavaScript\s*\(Node\.js/i.test(name) },
  { key: "python", editorLanguage: "python", match: (name) => /^Python\s*\(3/i.test(name) },
  { key: "typescript", editorLanguage: "typescript", match: (name) => /^TypeScript\s*\(/i.test(name) },
  { key: "csharp", editorLanguage: "csharp", match: (name) => /^C#\s*\(/i.test(name) },
];

function config() {
  const baseUrl = process.env.JUDGE0_API_URL?.trim().replace(/\/+$/, "");
  if (!baseUrl) throw new Error("Code execution is not configured. Set JUDGE0_API_URL to your Judge0 CE endpoint.");
  let parsed: URL;
  try { parsed = new URL(baseUrl); } catch { throw new Error("JUDGE0_API_URL must be a valid HTTP or HTTPS URL."); }
  if (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && (["localhost", "127.0.0.1"].includes(parsed.hostname) || /^[^.]+$|\.svc$/.test(parsed.hostname)))) {
    throw new Error("JUDGE0_API_URL must use HTTPS (HTTP is allowed only for localhost and for a service in the same private network).");
  }
  const headers: Record<string, string> = { Accept: "application/json" };
  const key = process.env.JUDGE0_API_KEY?.trim();
  const rapidHost = process.env.JUDGE0_RAPIDAPI_HOST?.trim();
  if (key && rapidHost) {
    headers["X-RapidAPI-Key"] = key;
    headers["X-RapidAPI-Host"] = rapidHost;
  } else if (key) {
    headers["X-Auth-Token"] = key;
  }
  return { baseUrl, headers };
}

export function isJudge0Configured() {
  try { config(); return true; } catch { return false; }
}

export async function getSupportedCodingLanguages(): Promise<CodingLanguage[]> {
  if (supportedLanguageCache && supportedLanguageCache.expiresAt > Date.now()) return supportedLanguageCache.languages;
  if (languageDiscovery) return languageDiscovery;
  languageDiscovery = discoverSupportedCodingLanguages();
  try {
    return await languageDiscovery;
  } catch (error) {
    const local = localLanguages();
    if (local.length) return local;
    throw error;
  } finally {
    languageDiscovery = null;
  }
}

async function discoverSupportedCodingLanguages(): Promise<CodingLanguage[]> {
  const { baseUrl, headers } = config();
  let response: Response;
  try {
    response = await fetch(new URL("languages/", `${baseUrl}/`), { headers, signal: AbortSignal.timeout(8000), cache: "no-store" });
  } catch (error) {
    const cause = error && typeof error === "object" && "cause" in error ? error.cause : null;
    const causeCode = cause && typeof cause === "object" && "code" in cause && typeof cause.code === "string" ? cause.code : null;
    const timeout = error instanceof Error && error.name === "TimeoutError";
    throw new Error(`Judge0 language discovery ${timeout ? "timed out" : "network request failed"}${causeCode ? ` (${causeCode})` : ""}.`);
  }
  if (!response.ok) throw new Error(`Judge0 language discovery failed (HTTP ${response.status}).`);
  let payload: unknown;
  try { payload = await response.json(); }
  catch { throw new Error("Judge0 language discovery returned invalid JSON."); }
  if (!Array.isArray(payload)) throw new Error("Judge0 returned an invalid language list (expected a JSON array).");
  const providerLanguages = payload.filter((item): item is ProviderLanguage => Boolean(
    item && typeof item === "object" && Number.isInteger((item as ProviderLanguage).id) && typeof (item as ProviderLanguage).name === "string"
  ));
  if (!providerLanguages.length) throw new Error("Judge0 returned no valid language records.");
  const supported: CodingLanguage[] = [];
  for (const matcher of languageMatchers) {
    const matches = providerLanguages.filter((language) => Number.isInteger(language.id) && matcher.match(language.name));
    // Use the latest version advertised by the configured Judge0 instance.
    matches.sort((a, b) => b.name.localeCompare(a.name, undefined, { numeric: true }));
    const selected = matches[0];
    if (selected) supported.push({ key: matcher.key, label: selected.name, judge0Id: selected.id, editorLanguage: matcher.editorLanguage });
  }
  supportedLanguageCache = { languages: supported, expiresAt: Date.now() + 5 * 60_000 };
  return supported;
}

function normalizedOutput(value: string | null | undefined) {
  const text = (value || "").replace(/\r\n/g, "\n").trim();
  try { return JSON.stringify(JSON.parse(text)); } catch { return text; }
}

function executableSource(language: CodingLanguage, candidateCode: string, harness: string) {
  const marker = "{{CANDIDATE_CODE}}";
  if (!harness || harness.split(marker).length !== 2) throw new Error(`The ${language.label} execution harness is missing or invalid.`);
  const source = harness.replace(marker, () => candidateCode);
  if (source.length > 50000) throw new Error("Combined solution and test harness exceed the Judge0 source limit.");
  return source;
}

/** Two failures in a row pause Judge0 for a minute, so that later cases do not wait for it to fail again. */
const judge0 = () => circuit("judge0", { failures: 2, coolDownMs: 60_000 });
/** Protects Judge0, and this server, when many people run code at once. */
const judge0Slots = new Bulkhead(16, 200, 20_000);
const localSlots = new Bulkhead(4, 100, 30_000);

class Judge0Error extends Error {
  readonly status?: number;
  constructor(message: string, status?: number) { super(message); this.status = status; }
}

/** One case on Judge0. Reports to the circuit breaker whether the service itself works. */
async function runGuarded(languageId: number, sourceCode: string, test: CodingCase, timeLimitSeconds: number): Promise<JudgeSubmission> {
  return judge0Slots.run(async () => {
    if (!judge0().allows()) throw new Judge0Error("Judge0 is not answering.");
    try {
      const result = await runOnJudge0(languageId, sourceCode, test, timeLimitSeconds);
      if (result.status?.id === 0) judge0().hasFailed(); else judge0().succeeded();
      return result;
    } catch (error) {
      if (isOutage(error instanceof Judge0Error ? error.status : undefined)) judge0().hasFailed(); else judge0().succeeded();
      throw error;
    }
  });
}

/** Uses Judge0, or the local compilers during development when Judge0 is down. */
async function runOne(language: CodingLanguage, sourceCode: string, test: CodingCase, timeLimitSeconds: number): Promise<JudgeSubmission> {
  if (!canRunLocally(language.key)) return runGuarded(language.judge0Id, sourceCode, test, timeLimitSeconds);
  let failure: unknown = new Error("Judge0 is not answering.");
  if (language.judge0Id >= 0 && judge0().state !== "open") {
    try {
      const result = await runGuarded(language.judge0Id, sourceCode, test, timeLimitSeconds);
      if (result.status?.id !== 0) return result;
      failure = new Error(result.message || "Judge0 did not finish.");
    } catch (error) { failure = error; }
    console.warn("[coding] Judge0 failed, using the local compilers", { message: failure instanceof Error ? failure.message : "unknown" });
  }
  try { return await localSlots.run(() => runLocally(language.key, sourceCode, test.input, Math.min(Math.max(timeLimitSeconds + 2, 3), 8))); }
  catch (error) {
    if (error instanceof BusyError) throw error;
    console.error("[coding] local runner failed", { message: error instanceof Error ? error.message : "unknown" });
    throw failure;
  }
}

async function runOnJudge0(languageId: number, sourceCode: string, test: CodingCase, timeLimitSeconds: number): Promise<JudgeSubmission> {
  const { baseUrl, headers } = config();
  const createResponse = await fetch(`${baseUrl}/submissions/?base64_encoded=true&wait=false`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(8000),
    body: JSON.stringify({
      language_id: languageId,
      source_code: Buffer.from(sourceCode, "utf8").toString("base64"),
      stdin: Buffer.from(test.input, "utf8").toString("base64"),
      cpu_time_limit: Math.min(Math.max(timeLimitSeconds, 1), 4),
      wall_time_limit: Math.min(Math.max(timeLimitSeconds + 2, 3), 8),
      memory_limit: 128000,
    }),
  });
  if (!createResponse.ok) throw new Judge0Error(`Judge0 rejected the execution request (HTTP ${createResponse.status}).`, createResponse.status);
  const createdPayload: unknown = await createResponse.json().catch(() => null);
  // Without waiting, Judge0 answers with the token only.
  const token = createdPayload && typeof createdPayload === "object" && "token" in createdPayload ? createdPayload.token : null;
  if (typeof token !== "string" || !token) throw new Error("Judge0 returned a malformed submission response.");

  const deadline = Date.now() + 10000;
  let result: JudgeSubmission = { token };
  let delay = 120;
  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, delay));
    const poll = await fetch(`${baseUrl}/submissions/${encodeURIComponent(token)}?base64_encoded=false&fields=stdout,stderr,compile_output,message,time,memory,status,token`, {
      headers,
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    if (!poll.ok) throw new Judge0Error(`Judge0 execution polling failed (HTTP ${poll.status}).`, poll.status);
    const pollPayload: unknown = await poll.json().catch(() => null);
    if (!isJudge0ExecutionResponse(pollPayload)) throw new Error("Judge0 returned a malformed execution response.");
    result = pollPayload as JudgeSubmission;
    if ((result.status?.id || 0) > 2) return result;
    delay = Math.min(900, Math.round(delay * 1.45));
  }
  return { ...result, status: { id: 0, description: "Judge0 Provider Timeout" }, message: "Judge0 did not finish polling before the service timeout; no execution result was inferred." };
}

function summarizeResult(index: number, result: JudgeSubmission, test: CodingCase, revealDetails: boolean): CodingCaseResult {
  const status = result.status?.description || "Unknown status";
  const actual = result.stdout || "";
  const isAccepted = result.status?.id === 3 && normalizedOutput(actual) === normalizedOutput(test.expectedOutput);
  const error = result.compile_output || result.stderr || result.message || undefined;
  return {
    index,
    passed: isAccepted,
    status: result.status?.id === 3 && !isAccepted ? "Wrong Answer" : status,
    runtimeMs: result.time && Number.isFinite(Number(result.time)) ? Math.round(Number(result.time) * 1000) : null,
    memoryKb: typeof result.memory === "number" ? result.memory : null,
    ...(revealDetails ? { input: test.input, expectedOutput: test.expectedOutput, actualOutput: actual } : {}),
    ...(error ? { error: error.slice(0, 2000) } : {}),
  };
}

export async function executeTestCases(
  language: CodingLanguage,
  sourceCode: string,
  harness: string,
  tests: CodingCase[],
  timeLimitSeconds: number,
  revealDetails: boolean,
  maxConcurrentCases = 6,
) {
  const results: CodingCaseResult[] = [];
  let executable: string;
  try { executable = executableSource(language, sourceCode, harness); }
  catch (error) {
    return tests.map((_, index) => ({ index: index + 1, passed: false, status: "Harness Error", runtimeMs: null, memoryKb: null, ...(revealDetails ? { input: tests[index].input, expectedOutput: tests[index].expectedOutput } : {}), error: error instanceof Error ? error.message : "Execution harness is invalid." }));
  }
  // Run independent cases concurrently while bounding provider load.
  const concurrency = Number.isFinite(maxConcurrentCases) ? Math.max(1, Math.min(6, Math.floor(maxConcurrentCases))) : 6;
  for (let start = 0; start < tests.length; start += concurrency) {
    const group = tests.slice(start, start + concurrency);
    const runs = await Promise.all(group.map(async (test, offset) => {
      const index = start + offset + 1;
      try {
        const result = await runOne(language, executable, test, timeLimitSeconds);
        return summarizeResult(index, result, test, revealDetails);
      } catch (error) {
        return { index, passed: false, status: "Provider Error", runtimeMs: null, memoryKb: null, ...(revealDetails ? { input: test.input, expectedOutput: test.expectedOutput } : {}), error: error instanceof Error ? error.message : "Execution provider failed." } satisfies CodingCaseResult;
      }
    }));
    results.push(...runs);
  }
  return results;
}

export async function executeCustomInput(language: CodingLanguage, sourceCode: string, harness: string, input: string) {
  const executable = executableSource(language, sourceCode, harness);
  const result = await runOne(language, executable, { input, expectedOutput: "" }, 3);
  return {
    status: result.status?.description || "Unknown status",
    output: result.status?.id === 3 ? result.stdout || "" : "",
    runtimeMs: result.time && Number.isFinite(Number(result.time)) ? Math.round(Number(result.time) * 1000) : null,
    memoryKb: typeof result.memory === "number" ? result.memory : null,
    error: result.compile_output || result.stderr || result.message || null,
  };
}
