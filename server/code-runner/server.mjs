/**
 * Compiles and runs solutions in C, C++, Java, JavaScript, TypeScript and Python. It speaks the part of the Judge0 API that the app uses,
 * so JUDGE0_API_URL can point here or to a real Judge0.
 *
 * The code comes from strangers. The container has no network and a read-only disk (see compose.yaml), and here
 * every program gets a user of its own, no writable folder, and limits on time, memory, processes and output.
 */
import { spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { chmod, chown, mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { availableParallelism } from "node:os";
import { join } from "node:path";

const PORT = Number(process.env.PORT || 2358), HOME = "/tmp/runs";
const SLOTS = Number(process.env.SLOTS || Math.min(4, availableParallelism())), LINE = 200;
const COMPILE_MS = 20_000, KEEP_MS = 60_000, MAX_BODY = 2_000_000, MAX_OUTPUT = 2_000_000;
const FIRST_USER = 20_000, FIRST_GROUP = 30_000;

const LANGUAGES = [
  { id: 1, name: "C (GCC)", file: "main.c", compile: ["gcc", "-std=gnu11", "-O1", "-w", "main.c", "-o", "solution", "-static", "-lm"], run: ["./solution"], memoryKb: 512_000 },
  // The headers are compiled in advance with the same options. That saves about a second.
  { id: 2, name: "C++ (GCC)", file: "main.cpp", compile: ["g++", "-std=gnu++20", "-O1", "-w", "-I/opt/headers", "main.cpp", "-o", "solution", "-static"], run: ["./solution"], memoryKb: 512_000 },
  // Java reserves far more address space than it uses, so its limit is the size of its heap.
  { id: 3, name: "Java (OpenJDK 21)", file: "Main.java", compile: ["javac", "-J-Xmx256m", "-J-XX:-UsePerfData", "-J-XX:TieredStopAtLevel=1", "-nowarn", "-encoding", "UTF-8", "Main.java"], run: ["java", "-Xmx256m", "-Xss64m", "-XX:+UseSerialGC", "-XX:TieredStopAtLevel=1", "-XX:-UsePerfData", "-Dstdout.encoding=UTF-8", "-cp", ".", "Main"] },
  // The compile step only looks for mistakes in the grammar.
  { id: 4, name: "JavaScript (Node.js 26)", file: "main.js", compile: ["node", "--check", "main.js"], run: ["node", "--max-old-space-size=256", "main.js"] },
  { id: 5, name: "Python (3)", file: "main.py", compile: ["python3", "-c", "compile(open('main.py', encoding='utf-8').read(), 'main.py', 'exec')"], run: ["python3", "-B", "main.py"], memoryKb: 512_000 },
  { id: 6, name: "TypeScript (Node.js 26)", file: "main.ts", compile: ["node", "--no-warnings", "-e", "require('node:module').stripTypeScriptTypes(require('node:fs').readFileSync('main.ts', 'utf8'))"], run: ["node", "--max-old-space-size=256", "--disable-warning=ExperimentalWarning", "main.ts"] },
];

/** Every running program holds one user. Others wait in line, and a full line sends people away. */
const free = Array.from({ length: SLOTS }, (_, index) => FIRST_USER + index), waiting = [];
const takeUser = () => free.length ? Promise.resolve(free.pop()) : new Promise((next) => waiting.push(next));
const giveBack = (user) => { const next = waiting.shift(); if (next) next(user); else free.push(user); };

/** Ends everything that a user still runs, also what a program tried to leave behind. */
const endAll = (user) => new Promise((done) => spawn("kill", ["-9", "-1"], { uid: user, gid: user, stdio: "ignore" }).on("error", done).on("close", done));

/** The shell sets the limits and is then replaced by the program. */
const LIMITS = 'ulimit -c 0; ulimit -t "$1"; ulimit -f 65536; ulimit -u 64; ulimit -s 65536; [ "$2" = 0 ] || ulimit -v "$2"; shift 2; exec "$@"';

function execute(user, group, cwd, command, { input = "", wallMs, cpuSeconds, memoryKb = 0 }) {
  return new Promise((resolve, reject) => {
    const started = performance.now(), out = [], err = [], endings = []; let size = 0, stopped = null;
    const child = spawn("/bin/sh", ["-c", LIMITS, "sh", String(cpuSeconds), String(memoryKb), ...command], { cwd, uid: user, gid: group, env: { PATH: process.env.PATH, TMPDIR: cwd, LANG: "C.UTF-8" } });
    // A clean-up that is still on its way would hit the next program of this user, so all of them are awaited below.
    const stop = (why) => { if (!stopped) { stopped = why; endings.push(endAll(user)); } };
    const timer = setTimeout(() => stop("time"), wallMs);
    const collect = (list) => (data) => { size += data.length; if (size > MAX_OUTPUT) stop("output"); else list.push(data); };
    child.stdout.on("data", collect(out)); child.stderr.on("data", collect(err));
    child.stdin.on("error", () => {}); // The program may end without reading its input.
    child.on("error", (error) => { clearTimeout(timer); reject(error); });
    let ms = 0;
    child.on("exit", () => { ms = performance.now() - started; endings.push(endAll(user)); });
    child.on("close", async (code, signal) => { clearTimeout(timer); await Promise.all(endings); resolve({ code, signal, ms, stopped, out: Buffer.concat(out).toString("utf8"), err: Buffer.concat(err).toString("utf8") }); });
    child.stdin.end(input);
  });
}

/** All cases of one solution share a build. Its folder is deleted a minute after the last use. */
const builds = new Map(); let nextGroup = 0;
async function compile(language, source, user) {
  const dir = join(HOME, randomUUID()), group = FIRST_GROUP + nextGroup++ % 10_000;
  try {
    await mkdir(dir, { mode: 0o700 }); await writeFile(join(dir, language.file), source); await chown(dir, user, group);
    const result = await execute(user, group, dir, language.compile, { wallMs: COMPILE_MS, cpuSeconds: COMPILE_MS / 1000 });
    if (result.stopped) return { dir, error: "The code took too long to compile." };
    if (result.code !== 0) return { dir, error: (result.err || result.out).trim().slice(0, 20_000) || "The code did not compile." };
    // From here on nobody can change the program, and only runs of this build can read it.
    await chown(dir, 0, group); await chmod(dir, 0o750);
    return { dir, group };
  } catch (error) { await rm(dir, { recursive: true, force: true }); throw error; }
}
function buildFor(language, source, user) {
  const id = createHash("sha256").update(`${language.id}\n${source}`).digest("hex");
  let entry = builds.get(id);
  if (!entry) { entry = { result: compile(language, source, user) }; builds.set(id, entry); entry.result.catch(() => builds.delete(id)); }
  clearTimeout(entry.timer);
  entry.timer = setTimeout(() => { builds.delete(id); entry.result.then(({ dir }) => rm(dir, { recursive: true, force: true })).catch(() => {}); }, KEEP_MS + COMPILE_MS);
  entry.timer.unref();
  return entry.result;
}

const answer = (id, description, rest = {}) => ({ status: { id, description }, stdout: null, stderr: null, compile_output: null, message: null, time: null, memory: null, ...rest });
async function judge({ language, source, input, cpuSeconds, wallSeconds }) {
  const user = await takeUser();
  try {
    const build = await buildFor(language, source, user);
    if (build.error) return answer(6, "Compilation Error", { compile_output: build.error });
    const run = await execute(user, build.group, build.dir, language.run, { input, wallMs: wallSeconds * 1000, cpuSeconds, memoryKb: language.memoryKb });
    const rest = { stdout: run.out, stderr: run.err.slice(0, 20_000) || null, time: (run.ms / 1000).toFixed(3) };
    if (run.stopped === "output") return answer(11, "Runtime Error (Output Limit)", { ...rest, stdout: null, message: "The program printed too much output." });
    // The system ends a program that used up its processor time, and also one that took too much memory.
    if (run.signal === "SIGKILL" && !run.stopped && run.ms < cpuSeconds * 900) return answer(11, "Runtime Error (Memory)", { ...rest, message: "The program was stopped, most likely because it used too much memory." });
    if (run.stopped === "time" || ["SIGXCPU", "SIGKILL"].includes(run.signal)) return answer(5, "Time Limit Exceeded", { ...rest, message: "The program ran for too long." });
    if (run.code !== 0) return answer(11, "Runtime Error (NZEC)", { ...rest, message: run.signal ? `The program crashed (${run.signal}).` : `The program crashed (exit code ${run.code}).` });
    return answer(3, "Accepted", rest);
  } finally { await endAll(user); giveBack(user); }
}

const jobs = new Map();
const between = (value, low, high) => Math.min(Math.max(Number(value) || low, low), high);
async function submit(request, url) {
  let size = 0; const parts = [];
  for await (const part of request) { size += part.length; if (size > MAX_BODY) return [413, { error: "The code and its input are too long." }]; parts.push(part); }
  let body; try { body = JSON.parse(Buffer.concat(parts).toString("utf8")); } catch { return [400, { error: "Send JSON." }]; }
  const language = LANGUAGES.find((item) => item.id === body?.language_id);
  if (!language || typeof body.source_code !== "string" || (body.stdin != null && typeof body.stdin !== "string")) return [422, { error: "Send language_id, source_code and stdin." }];
  if (stopping || waiting.length >= LINE) return [503, { error: "The code server is busy." }];
  const read = (text) => url.searchParams.get("base64_encoded") === "true" ? Buffer.from(text, "base64").toString("utf8") : text;
  const token = randomUUID(); jobs.set(token, answer(1, "In Queue"));
  void judge({ language, source: read(body.source_code), input: read(body.stdin || ""), cpuSeconds: Math.ceil(between(body.cpu_time_limit, 1, 10)), wallSeconds: between(body.wall_time_limit, 1, 15) })
    .catch((error) => { console.error("run failed", error.message); return answer(13, "Internal Error", { message: "The code server could not run the program." }); })
    .then((result) => { jobs.set(token, result); setTimeout(() => jobs.delete(token), KEEP_MS).unref(); });
  return [201, { token }];
}

let stopping = false;
async function route(request) {
  const url = new URL(request.url, "http://runner"), path = url.pathname.replace(/\/+$/, "");
  if (path === "/health") return [stopping ? 503 : 200, { status: stopping ? "stopping" : "ok", running: SLOTS - free.length, waiting: waiting.length }];
  // A program that runs here must not start others.
  if (request.socket.remoteAddress === request.socket.localAddress) return [403, { error: "Not allowed." }];
  if (request.method === "GET" && path === "/languages") return [200, LANGUAGES.map(({ id, name }) => ({ id, name }))];
  if (request.method === "POST" && path === "/submissions") return submit(request, url);
  const token = request.method === "GET" && path.match(/^\/submissions\/([\w-]+)$/)?.[1];
  if (token) return jobs.has(token) ? [200, { token, ...jobs.get(token) }] : [404, { error: "Unknown submission." }];
  return [404, { error: "Not found." }];
}

// Programs may pass through /tmp to their own build, but not look around or write there.
for (const [folder, mode] of [["/tmp", 0o711], ["/dev/shm", 0o755]]) await chmod(folder, mode);
await mkdir(HOME, { recursive: true, mode: 0o711 });
for (const name of await readdir(HOME)) await rm(join(HOME, name), { recursive: true, force: true });
const server = createServer((request, response) => {
  route(request).catch((error) => { console.error("request failed", error.message); return [500, { error: "The code server failed." }]; })
    .then(([status, body]) => { response.writeHead(status, { "Content-Type": "application/json", ...(status === 413 ? { Connection: "close" } : {}) }); response.end(JSON.stringify(body)); });
}).listen(PORT, () => console.log(`code runner on ${PORT}, ${SLOTS} programs at once`));

// Finish what is running before leaving.
process.on("SIGTERM", () => {
  stopping = true;
  const check = setInterval(() => { if (free.length === SLOTS) { clearInterval(check); server.close(() => process.exit(0)); server.closeAllConnections(); } }, 100);
  setTimeout(() => process.exit(0), 20_000).unref();
});
