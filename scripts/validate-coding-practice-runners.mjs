/** Runs small solutions through the C, C++ and Java harnesses with the local compilers. Needs gcc, g++ and javac. */
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SHARDS } from "../src/lib/coding-practice/bank/loaders.ts";
import { harnessFor, supportsLanguage } from "../src/lib/coding-practice/native-runners.ts";
import { starterFor } from "../src/lib/coding-practice/starters.ts";

const problems = (await Promise.all(SHARDS.map((load) => load()))).flatMap((shard) => shard.default);
// One problem for every combination of parameter and result types.
const shapes = new Map(problems.map((p) => [[...p.params.map((x) => x.type).sort(), p.result].join(), p]));
const build = { c: (d) => ["gcc", ["-std=c11", "-w", join(d, "a.c"), "-o", join(d, "a.exe"), "-lm"]], cpp: (d) => ["g++", ["-std=c++14", "-w", join(d, "a.cpp"), "-o", join(d, "a.exe")]], java: (d) => ["javac", ["-nowarn", "-d", d, join(d, "Main.java")]] };
const wanted = process.argv.slice(2); const failures = []; let count = 0;
const jobs = (wanted.length ? wanted : Object.keys(build)).flatMap((language) => [...shapes.values()].filter((p) => supportsLanguage(p, language)).map((p) => ({ language, p })));
const start = (tool, args, input = "") => new Promise((resolve, reject) => {
  const child = spawn(tool, args); let out = "", err = "";
  child.stdout.on("data", (d) => { out += d; }); child.stderr.on("data", (d) => { err += d; }); child.on("error", reject);
  child.on("close", (code) => code ? reject(new Error(`exit ${code}: ${err}`)) : resolve(out)); child.stdin.on("error", () => {}); child.stdin.end(input);
});
async function worker() {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const { language, p } = job; const dir = mkdtempSync(join(tmpdir(), "ix-runner-")); count++;
    try {
      writeFileSync(join(dir, language === "java" ? "Main.java" : `a.${language}`), harnessFor(p, language).replace("{{CANDIDATE_CODE}}", () => starterFor(p, language)));
      await start(...build[language](dir));
      const input = JSON.stringify(p.examples[0][0]);
      JSON.parse(await (language === "java" ? start("java", ["-cp", dir, "Main"], input) : start(join(dir, "a.exe"), [], input)));
    } catch (error) { failures.push(`${p.slug}/${language}: ${error.message.slice(0, 500)}`); }
    finally { rmSync(dir, { recursive: true, force: true }); }
  }
}
await Promise.all(Array.from({ length: 4 }, worker));
console.log(`${count} harnesses compiled and run, ${failures.length} failed`); failures.slice(0, 10).forEach((line) => console.log(line));
if (failures.length) process.exitCode = 1;
