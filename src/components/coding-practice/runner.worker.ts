/** Runs JavaScript and TypeScript off the page's main thread, so an endless loop can be stopped by ending the worker. */
import { prepareScript, type RunSpec } from "@/lib/coding-practice/js-execute";
import type { CaseOutput, Json } from "@/lib/coding-practice/types";

export type ScriptJob = { id: number; language: "javascript" | "typescript"; code: string; spec: RunSpec; cases: Json[][] };
export type WorkerReply = { id: number } & ({ type: "ready" } | { type: "fatal" | "broken"; error: string } | { type: "case"; index: number; output: CaseOutput } | { type: "done" });

const post = (reply: WorkerReply) => (self as unknown as { postMessage: (value: unknown) => void }).postMessage(reply);

self.onmessage = ({ data }: MessageEvent<ScriptJob>) => {
  const { id, code, language, spec, cases } = data;
  let runCase: (args: Json[]) => CaseOutput;
  try { runCase = prepareScript(code, language, spec); }
  catch (error) { post({ id, type: "fatal", error: (error as Error).message }); return; }
  post({ id, type: "ready" });
  cases.forEach((args, index) => post({ id, type: "case", index, output: runCase(args) }));
  post({ id, type: "done" });
};
