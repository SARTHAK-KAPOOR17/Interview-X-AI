import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { rmSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { CodingLanguage, CodingLanguageKey } from "./types";

/**
 * Development only: runs C, C++, Java and C# with the compilers on this computer when Judge0 is down.
 * There is no sandbox, so it needs both `next dev` and CODING_LOCAL_RUNNER=1, and must never be enabled on a server.
 */
type Step = [tool: string, args: string[]];
type Toolchain = { label: string; file: string; compile: Step; run: (dir: string) => Step };
export type LocalResult = { status: { id: number; description: string }; stdout: string; stderr: string; compile_output: string | null; message: string | null; time: string | null; memory: null };

const EXE = "solution.exe"; // The suffix is needed on Windows and harmless elsewhere.
const native = (dir: string): Step => [join(dir, EXE), []];
const TOOLCHAINS: Partial<Record<CodingLanguageKey, Toolchain>> = {
  c: { label: "C (local GCC)", file: "main.c", compile: ["gcc", ["-std=gnu11", "-w", "main.c", "-o", EXE, "-static", "-lm"]], run: native },
  cpp: { label: "C++ (local GCC)", file: "main.cpp", compile: ["g++", ["-std=gnu++1z", "-w", "main.cpp", "-o", EXE, "-static"]], run: native },
  java: { label: "Java (local JDK)", file: "Main.java", compile: ["javac", ["-nowarn", "-encoding", "UTF-8", "Main.java"]], run: (dir) => ["java", ["-Xmx256m", "-XX:+UseSerialGC", "-XX:TieredStopAtLevel=1", "-Dstdout.encoding=UTF-8", "-cp", dir, "Main"]] },
  ...(process.platform === "win32" ? { csharp: { label: "C# (local .NET Framework)", file: "Main.cs", compile: [join(process.env.SystemRoot || "C:\\Windows", "Microsoft.NET", "Framework64", "v4.0.30319", "csc.exe"), ["-nologo", "-warn:0", "-utf8output", "-r:System.Web.Extensions.dll", `-out:${EXE}`, "Main.cs"]], run: native } satisfies Toolchain } : {}),
};
const COMPILE_MS = 30_000, KEEP_MS = 60_000, MAX_OUTPUT = 2_000_000;

export function localRunnerEnabled() {
  return process.env.NODE_ENV === "development" && process.env.CODING_LOCAL_RUNNER === "1";
}
export const canRunLocally = (key: CodingLanguageKey) => localRunnerEnabled() && key in TOOLCHAINS;
/** Used when Judge0 cannot even list its languages. An ID of -1 means "local only". */
export const localLanguages = (): CodingLanguage[] => localRunnerEnabled()
  ? (Object.entries(TOOLCHAINS) as Array<[CodingLanguageKey, Toolchain]>).map(([key, tool]) => ({ key, label: tool.label, judge0Id: -1, editorLanguage: key }))
  : [];

/** Solutions must not see the app's API keys, so only what compilers need is passed on. */
function childEnv(): NodeJS.ProcessEnv {
  const names = ["PATH", "Path", "SystemRoot", "TEMP", "TMP", "TMPDIR"];
  return Object.fromEntries(names.flatMap((name) => process.env[name] ? [[name, process.env[name]]] : [])) as NodeJS.ProcessEnv;
}

type Exit = { code: number | null; out: string; err: string; ms: number; stopped: "time" | "output" | null };
/** Rejects only when the program cannot be started, for example because the compiler is not installed. */
function execute([tool, args]: Step, cwd: string, input: string, limitMs: number): Promise<Exit> {
  return new Promise((resolve, reject) => {
    const started = performance.now(); let stopped: Exit["stopped"] = null; let size = 0;
    const out: Buffer[] = [], err: Buffer[] = [];
    const child = spawn(tool, args, { cwd, env: childEnv(), windowsHide: true });
    const stop = (why: "time" | "output") => { stopped ??= why; child.kill("SIGKILL"); };
    const timer = setTimeout(() => stop("time"), limitMs);
    const collect = (list: Buffer[]) => (data: Buffer) => { size += data.length; if (size > MAX_OUTPUT) stop("output"); else list.push(data); };
    child.stdout.on("data", collect(out)); child.stderr.on("data", collect(err));
    child.stdin.on("error", () => {}); // The program may exit without reading its input.
    child.on("error", (error) => { clearTimeout(timer); reject(error); });
    child.on("close", (code) => { clearTimeout(timer); resolve({ code, out: Buffer.concat(out).toString("utf8"), err: Buffer.concat(err).toString("utf8"), ms: performance.now() - started, stopped }); });
    child.stdin.end(input);
  });
}

type Build = { dir: string; compileError: string | null };
const builds = new Map<string, { build: Promise<Build>; timer?: NodeJS.Timeout }>();
const folders = new Set<string>();
// The timers below do not run when the process stops first.
process.once("exit", () => { for (const dir of folders) try { rmSync(dir, { recursive: true, force: true }); } catch { /* Still in use. The system clears its temporary folder. */ } });

async function compile(tool: Toolchain, source: string): Promise<Build> {
  const dir = await mkdtemp(join(tmpdir(), "ix-local-run-"));
  folders.add(dir);
  try {
    await writeFile(join(dir, tool.file), source, "utf8");
    const result = await execute(tool.compile, dir, "", COMPILE_MS);
    if (result.stopped === "time") throw new Error("The local compiler took too long.");
    return { dir, compileError: result.code === 0 ? null : (result.err.trim() || result.out.trim() || "The code did not compile.") };
  } catch (error) { await rm(dir, { recursive: true, force: true }).catch(() => {}); throw error; }
}

/** All cases of one solution share a build, which is deleted a minute after its last use. */
function buildFor(key: CodingLanguageKey, tool: Toolchain, source: string) {
  const id = createHash("sha256").update(`${key}\n${source}`).digest("hex");
  let entry = builds.get(id);
  if (!entry) {
    entry = { build: compile(tool, source) };
    builds.set(id, entry);
    entry.build.catch(() => builds.delete(id));
  }
  const current = entry;
  clearTimeout(current.timer);
  current.timer = setTimeout(() => {
    builds.delete(id);
    current.build.then(({ dir }) => rm(dir, { recursive: true, force: true, maxRetries: 3 }).then(() => folders.delete(dir))).catch(() => {});
  }, KEEP_MS + COMPILE_MS);
  current.timer.unref();
  return current.build;
}

/** Runs one case and answers in the shape of a Judge0 submission. */
export async function runLocally(key: CodingLanguageKey, source: string, stdin: string, limitSeconds: number): Promise<LocalResult> {
  const tool = TOOLCHAINS[key];
  if (!tool || !localRunnerEnabled()) throw new Error("The local code runner is not available for this language.");
  const result = (id: number, description: string, rest: Partial<LocalResult> = {}): LocalResult => ({ status: { id, description }, stdout: "", stderr: "", compile_output: null, message: null, time: null, memory: null, ...rest });
  const { dir, compileError } = await buildFor(key, tool, source);
  if (compileError) return result(6, "Compilation Error", { compile_output: compileError });
  const run = await execute(tool.run(dir), dir, stdin, limitSeconds * 1000);
  const shared = { stdout: run.out, stderr: run.err, time: (run.ms / 1000).toFixed(3) };
  if (run.stopped === "time") return result(5, "Time Limit Exceeded", { ...shared, message: `The program ran for more than ${limitSeconds} seconds.` });
  if (run.stopped === "output") return result(11, "Runtime Error (Output Limit)", { ...shared, stdout: "", message: "The program printed too much output." });
  if (run.code !== 0) return result(11, "Runtime Error (NZEC)", { ...shared, message: `The program crashed (exit code ${run.code === null ? "unknown" : run.code > 255 ? `0x${run.code.toString(16).toUpperCase()}` : run.code}).` });
  return result(3, "Accepted", shared);
}
