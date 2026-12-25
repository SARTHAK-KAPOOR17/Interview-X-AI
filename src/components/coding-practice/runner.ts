import type { RunSpec } from "@/lib/coding-practice/js-execute";
import { PY_RUNTIME } from "@/lib/coding-practice/py-runtime";
import { snake, type BrowserLanguage } from "@/lib/coding-practice/starters";
import type { CaseOutput, Json } from "@/lib/coding-practice/types";
import type { ScriptJob, WorkerReply } from "./runner.worker";

export const CASE_LIMIT_MS = 4000;
const LOAD_LIMIT_MS = 60000;
export type RunOutcome = { outputs: CaseOutput[]; fatal?: string; broken?: string };
type Kind = "script" | "python";

/** Owns one worker for scripts and one for Python. After a time limit a worker is ended and the next run starts a new one. */
export class CodeRunner {
  private workers: Partial<Record<Kind, Worker>> = {};
  private next = 0;
  private stop: ((reason: string) => void) | null = null;

  private open(kind: Kind) {
    return (this.workers[kind] ??= kind === "python"
      ? new Worker(`${location.origin}/coding/python-worker.mjs`, { type: "module" })
      : new Worker(new URL("./runner.worker.ts", import.meta.url), { type: "module" }));
  }
  private kill(kind: Kind) { this.workers[kind]?.terminate(); delete this.workers[kind]; }
  dispose() { this.stop?.("The run was stopped."); this.kill("script"); this.kill("python"); }

  /** Loads Python early, so that the first run does not have to wait for it. */
  warmPython() { if (!this.workers.python) this.open("python").postMessage({ id: ++this.next, warm: true, runtime: PY_RUNTIME }); }

  run(language: BrowserLanguage, code: string, spec: RunSpec, cases: Json[][], onCase?: (index: number, output: CaseOutput) => void): Promise<RunOutcome> {
    this.stop?.("The run was stopped.");
    const kind: Kind = language === "python" ? "python" : "script";
    const worker = this.open(kind), id = ++this.next, outputs: CaseOutput[] = [];
    return new Promise((resolve) => {
      let timer = 0;
      const finish = (outcome: RunOutcome) => { clearTimeout(timer); worker.removeEventListener("message", onMessage); worker.removeEventListener("error", onError); this.stop = null; resolve(outcome); };
      const fail = (broken: string) => { this.kill(kind); finish({ outputs, broken }); };
      const limit = (ms: number, then: () => void) => { clearTimeout(timer); timer = window.setTimeout(then, ms); };
      const tooSlow = () => {
        const output: CaseOutput = { timedOut: true, error: `Stopped after ${CASE_LIMIT_MS / 1000} seconds.`, ms: CASE_LIMIT_MS };
        this.kill(kind); onCase?.(outputs.length, output); outputs.push(output); finish({ outputs });
      };
      const onError = () => fail("The code runner stopped. Run again.");
      const onMessage = ({ data }: MessageEvent<WorkerReply>) => {
        if (data.id !== id) return;
        if (data.type === "fatal") finish({ outputs, fatal: data.error });
        else if (data.type === "broken") fail(data.error);
        else if (data.type === "done") finish({ outputs });
        else { if (data.type === "case") { outputs.push(data.output); onCase?.(data.index, data.output); } limit(CASE_LIMIT_MS, tooSlow); }
      };
      this.stop = fail;
      worker.addEventListener("message", onMessage); worker.addEventListener("error", onError);
      if (language === "python") {
        limit(LOAD_LIMIT_MS, () => fail("Python did not finish loading. Run again."));
        worker.postMessage({ id, runtime: PY_RUNTIME, code, names: [snake(spec.name), spec.name], kinds: JSON.stringify(spec.params.map((p) => p.type)), result: spec.result, cases });
      } else {
        // Code at the top level can also loop forever, so scripts get a short limit from the start.
        limit(CASE_LIMIT_MS + 6000, () => fail("The code did not start in time. Look for an endless loop outside your function."));
        worker.postMessage({ id, language, code, spec, cases } satisfies ScriptJob);
      }
    });
  }
}
