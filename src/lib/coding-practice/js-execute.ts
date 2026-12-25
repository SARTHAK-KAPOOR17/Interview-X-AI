import { transform } from "sucrase";
import { JS_RUNTIME } from "./js-runtime.ts";
import type { CaseOutput, Json, PublicProblem } from "./types";

export type RunSpec = Pick<PublicProblem, "name" | "params" | "result">;
const HEAD = `${JS_RUNTIME}\nreturn (function () {\n`;
// new Function adds two lines before the body.
const OFFSET = HEAD.split("\n").length + 1;

function show(value: unknown): string {
  if (typeof value === "string") return value;
  try { return JSON.stringify(value) ?? String(value); } catch { return String(value); }
}
function describe(error: unknown): string {
  if (!(error instanceof Error)) return `Thrown: ${show(error)}`;
  const line = Number(error.stack?.match(/<anonymous>:(\d+):\d+/)?.[1]) - OFFSET;
  return `${error.name}${line > 0 ? ` on line ${line}` : ""}: ${error.message}`;
}

/** Compiles JavaScript or TypeScript and returns a function that runs one case. Throws an Error with a readable message. */
export function prepareScript(code: string, language: "javascript" | "typescript", spec: RunSpec): (args: Json[]) => CaseOutput {
  let source = code;
  try { source = transform(code, { transforms: language === "typescript" ? ["typescript"] : [], disableESTransforms: true }).code; }
  catch (error) { throw new Error(`SyntaxError: ${(error as Error).message.replace(/^Error transforming [^:]*: /, "")}`); }
  let logs: string[] = [];
  const log = (...values: unknown[]) => { if (logs.length < 100) logs.push(values.map(show).join(" ").slice(0, 1000)); };
  const output = { log, info: log, debug: log, warn: log, error: log, table: log };
  let parts: { fn: unknown; toArg: (type: string, value: unknown) => unknown; toJson: (type: string, value: unknown) => unknown };
  try { parts = new Function("console", `${HEAD}${source}\nreturn { fn: typeof ${spec.name} === "undefined" ? undefined : ${spec.name}, toArg: __toArg, toJson: __toJson }; })();`)(output); }
  catch (error) { throw new Error(describe(error)); }
  const { fn, toArg, toJson } = parts;
  if (typeof fn !== "function") throw new Error(`Define a function named ${spec.name}.`);
  return (args) => {
    logs = [];
    const input = (JSON.parse(JSON.stringify(args)) as Json[]).map((value, i) => toArg(spec.params[i].type, value));
    const started = performance.now();
    try {
      const raw = fn(...input); const ms = performance.now() - started;
      return { value: JSON.parse(JSON.stringify(toJson(spec.result, raw) ?? null)) as Json, logs: logs.join("\n"), ms };
    } catch (error) { return { error: describe(error), logs: logs.join("\n"), ms: performance.now() - started }; }
  };
}
