/**
 * Checks a running code runner: node --experimental-strip-types server/code-runner/check.mjs [url] [--all]
 * It tries to break out, sends every value type there and back, and solves real problems.
 * With --all it also compiles the starting code for every combination of types in the problem bank.
 */
import assert from "node:assert/strict";
import { SHARDS } from "../../src/lib/coding-practice/bank/loaders.ts";
import { harnessFor } from "../../src/lib/coding-practice/native-runners.ts";
import { starterFor } from "../../src/lib/coding-practice/starters.ts";

const all = process.argv.includes("--all"), base = process.argv.slice(2).find((item) => item.startsWith("http")) || "http://localhost:2358";
const ID = { c: 1, cpp: 2, java: 3, javascript: 4, python: 5, typescript: 6 };
const post = (body) => fetch(`${base}/submissions/?wait=false`, { method: "POST", body: JSON.stringify(body) });
async function run(language, source, stdin = "", limits = {}) {
  const reply = await post({ language_id: ID[language], source_code: source, stdin, cpu_time_limit: 3, wall_time_limit: 5, ...limits });
  assert.equal(reply.status, 201); const { token } = await reply.json();
  for (;;) { await new Promise((done) => setTimeout(done, 60)); const result = await (await fetch(`${base}/submissions/${token}`)).json(); if (result.status.id > 2) return result; }
}
const solve = (problem, language, code, args) => run(language, harnessFor(problem, language).replace("{{CANDIDATE_CODE}}", () => code), JSON.stringify(args));
let failed = 0, passed = 0;
async function check(name, work) { try { await work(); passed++; if (!name.startsWith("starter")) console.log(`ok    ${name}`); } catch (error) { failed++; console.log(`FAIL  ${name}: ${String(error.message).slice(0, 700)}`); } }
/** Four at a time, like the runner itself. */
async function together(jobs) { await Promise.all(Array.from({ length: 4 }, async () => { for (let job = jobs.shift(); job; job = jobs.shift()) await check(...job); })); }

const main = (body) => `#include <bits/stdc++.h>\n#include <unistd.h>\n#include <signal.h>\n#include <sys/socket.h>\n#include <arpa/inet.h>\n#include <netdb.h>\nusing namespace std; int main(){ ${body} }`;
const says = async (source, text, language = "cpp") => { const result = await run(language, source); assert.equal(result.stdout?.trim(), text, JSON.stringify(result)); };
const reach = (address, port) => main(`int s=socket(AF_INET,SOCK_STREAM,0); struct timeval t{1,0}; setsockopt(s,SOL_SOCKET,SO_SNDTIMEO,&t,sizeof t); setsockopt(s,SOL_SOCKET,SO_RCVTIMEO,&t,sizeof t); sockaddr_in a{}; a.sin_family=AF_INET; a.sin_port=htons(${port}); inet_pton(AF_INET,"${address}",&a.sin_addr); cout<<(connect(s,(sockaddr*)&a,sizeof a)==0?"open":"closed");`);
await together([
  ["it is not root", () => says(main("cout<<(getuid()>=20000&&setuid(0)!=0);"), "1")],
  ["no internet", () => says(reach("1.1.1.1", 443), "closed")],
  ["it cannot start other programs through the runner", () => says(main(`int s=socket(AF_INET,SOCK_STREAM,0); sockaddr_in a{}; a.sin_family=AF_INET; a.sin_port=htons(2358); inet_pton(AF_INET,"127.0.0.1",&a.sin_addr); connect(s,(sockaddr*)&a,sizeof a); string q="GET /languages HTTP/1.1\\r\\nHost: x\\r\\nConnection: close\\r\\n\\r\\n"; write(s,q.data(),q.size()); char b[64]={}; read(s,b,12); cout<<b;`), "HTTP/1.1 403")],
  ["no writable place", () => says(main(`for(string p:{"/tmp/x","/tmp/runs/x","./x","/dev/shm/x","/app/x","/opt/headers/x","/var/tmp/x"}){ofstream f(p);if(f<<1&&f.flush())cout<<p;} cout<<"none";`), "none")],
  ["other solutions stay hidden", () => says(main(`error_code e; int n=0; for(auto&x:filesystem::directory_iterator("/tmp/runs",e)){(void)x;n++;} cout<<n<<(e?" denied":"");`), "0 denied")],
  ["the server's settings stay hidden", () => says(main(`ifstream f("/proc/1/environ"); string s; cout<<(getline(f,s)?"seen":"hidden");`), "hidden")],
  ["it cannot stop the server", () => says(main(`cout<<kill(1,9);`), "-1")],
  ["an endless loop is stopped", async () => assert.equal((await run("cpp", main("volatile int i=0; while(true)i++;"))).status.id, 5)],
  ["waiting forever is stopped", async () => assert.equal((await run("cpp", main("sleep(60);"))).status.id, 5)],
  ["too much memory is refused", async () => assert.equal((await run("cpp", main("vector<char> v(2000000000,1); cout<<v[5];"))).status.id, 11)],
  ["too much output is stopped", async () => assert.match((await run("cpp", main(`while(true)cout<<"xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx";`))).status.description, /Output/)],
  ["a compiler error is reported", async () => { const result = await run("java", "public class Main { int x = ; }"); assert.equal(result.status.id, 6); assert.match(result.compile_output, /Main.java:1/); }],
  ["a crash is reported", async () => assert.equal((await run("cpp", main("volatile int*p=0; *p=1;"))).status.id, 11)],
  ["bad requests are refused", async () => { assert.equal((await post({ language_id: 99, source_code: "" })).status, 422); assert.equal((await post({ language_id: 1, source_code: "x".repeat(2_100_000) })).status, 413); }],
]);
// These two look at all processes, so they run alone.
for (const job of [
  ["a program that copies itself is stopped", async () => { await run("cpp", main("while(true)fork();")); await says(main(`cout<<"alive";`), "alive"); }],
  ["nothing stays behind", async () => { await run("cpp", main(`if(!fork()){setsid();if(!fork()){close(0);close(1);close(2);sleep(60);}}cout<<1;`)); await says(main(`string all; for(auto&x:filesystem::directory_iterator("/proc")){string id=x.path().filename();if(!isdigit(id[0])||stoi(id)==getpid())continue;ifstream f(x.path()/"status");string s,about;bool other=false;while(getline(f,s)){if(s.rfind("Name",0)==0||s.rfind("State",0)==0)about+=s+" ";if(s.rfind("Uid:\\t2",0)==0)other=true;}if(other)all+=about;} cout<<(all.empty()?"empty":all);`), "empty"); }],
]) await check(...job);

const VALUES = { int: [0, -7, 2147483647], double: [0.5, -3, 1e-7], bool: [true, false], string: ["", "a \"b\" \\ \n x"], "int[]": [[], [1, -2]], "bool[]": [[true, false], []], "double[]": [[0.25, 3], []], "string[]": [["a", ""], []], "int[][]": [[[1], []], []], "string[][]": [[["x", "y"], []]], list: [[], [4, 5, 6]], tree: [[], [1, null, 2, 3], [5, 3, 8, null, 4]] };
const CPP = { int: "int", double: "double", bool: "bool", string: "string", "int[]": "vector<int>", "bool[]": "vector<bool>", "double[]": "vector<double>", "string[]": "vector<string>", "int[][]": "vector<vector<int>>", "string[][]": "vector<vector<string>>", list: "ListNode*", tree: "TreeNode*" };
const JAVA = { int: "int", double: "double", bool: "boolean", string: "String", "int[]": "int[]", "bool[]": "boolean[]", "double[]": "double[]", "string[]": "String[]", "int[][]": "int[][]", "string[][]": "String[][]", list: "ListNode", tree: "TreeNode" };
await together(Object.entries(VALUES).flatMap(([type, values]) => [["cpp", `class Solution { public: ${CPP[type]} same(${CPP[type]} x) { return x; } };`], ["java", `class Solution { public ${JAVA[type]} same(${JAVA[type]} x) { return x; } }`]].map(([language, code]) => [`${type} arrives and returns unchanged in ${language}`, async () => {
  const problem = { name: "same", params: [{ name: "x", type }], result: type };
  for (const value of values) { const result = await solve(problem, language, code, [value]); assert.equal(result.status.id, 3, JSON.stringify(result)); assert.deepEqual(JSON.parse(result.stdout), value); }
}])));

const problems = (await Promise.all(SHARDS.map((load) => load()))).flatMap((shard) => shard.default), bySlug = (slug) => problems.find((item) => item.slug === slug);
const SOLUTIONS = [
  ["two-sum", "cpp", "class Solution { public: vector<int> twoSum(vector<int>& nums, int target) { unordered_map<int,int> m; for (int i = 0; i < (int)nums.size(); i++) { auto it = m.find(target - nums[i]); if (it != m.end()) return {it->second, i}; m[nums[i]] = i; } return {}; } };"],
  ["two-sum", "java", "class Solution { public int[] twoSum(int[] nums, int target) { Map<Integer,Integer> m = new HashMap<>(); for (int i = 0; i < nums.length; i++) { Integer j = m.get(target - nums[i]); if (j != null) return new int[]{j, i}; m.put(nums[i], i); } return new int[0]; } }"],
  ["reverse-linked-list", "cpp", "class Solution { public: ListNode* NAME(ListNode* head) { ListNode* back = nullptr; while (head) { ListNode* next = head->next; head->next = back; back = head; head = next; } return back; } };"],
  ["reverse-linked-list", "java", "class Solution { public ListNode NAME(ListNode head) { ListNode back = null; while (head != null) { ListNode next = head.next; head.next = back; back = head; head = next; } return back; } }"],
  ["invert-binary-tree", "cpp", "class Solution { public: TreeNode* NAME(TreeNode* root) { if (root) { swap(root->left, root->right); NAME(root->left); NAME(root->right); } return root; } };"],
  ["invert-binary-tree", "java", "class Solution { public TreeNode NAME(TreeNode root) { if (root != null) { TreeNode t = root.left; root.left = NAME(root.right); root.right = NAME(t); } return root; } }"],
];
await together(SOLUTIONS.map(([slug, language, code]) => [`${slug} is solved in ${language}`, async () => {
  const problem = bySlug(slug), cases = [...problem.examples, ...problem.tests];
  const results = await Promise.all(cases.map(([args]) => solve(problem, language, code.replaceAll("NAME", problem.name), args)));
  results.forEach((result, index) => { assert.equal(result.status.id, 3, JSON.stringify(result)); assert.deepEqual(JSON.parse(result.stdout), cases[index][1]); });
}]));
// The coding round of an interview runs these languages here as well.
const SCRIPTS = {
  javascript: ["const input = JSON.parse(require('fs').readFileSync(0, 'utf8')); process.stdout.write(JSON.stringify(input[0].map((x) => x * 2)));", "const = ;", "while (true) {}"],
  typescript: ["declare const require: any; const input: number[][] = JSON.parse(require('fs').readFileSync(0, 'utf8')); process.stdout.write(JSON.stringify(input[0].map((x: number): number => x * 2)));", "const = ;", "while (true) {}"],
  python: ["import json, sys\nprint(json.dumps([x * 2 for x in json.load(sys.stdin)[0]]))", "def x(:", "while True: pass"],
};
await together(Object.entries(SCRIPTS).flatMap(([language, [good, broken, endless]]) => [
  [`${language} runs`, async () => { const result = await run(language, good, "[[1,2]]"); assert.equal(result.status.id, 3, JSON.stringify(result)); assert.deepEqual(JSON.parse(result.stdout), [2, 4]); }],
  [`${language} mistakes and endless loops are reported`, async () => { assert.equal((await run(language, broken)).status.id, 6); assert.equal((await run(language, endless)).status.id, 5); }],
]));
if (all) {
  const shapes = new Map(problems.map((p) => [[...p.params.map((x) => x.type).sort(), p.result].join(), p]));
  // The names differ in every problem, so their clashes with C++ and Java words are found as well.
  const names = new Map(problems.flatMap((p) => [p.name, ...p.params.map((x) => x.name)].map((name) => [name, p])));
  const wanted = [...new Set([...shapes.values(), ...names.values()])];
  if (process.argv.includes("--names") === false) wanted.length = Math.min(wanted.length, shapes.size);
  console.log(`starting code of ${wanted.length} problems`);
  await together(wanted.flatMap((problem) => ["cpp", "java"].map((language) => [`starter ${problem.slug} ${language}`, async () => { const result = await solve(problem, language, starterFor(problem, language), problem.examples[0][0]); assert.equal(result.status.id, 3, JSON.stringify(result)); JSON.parse(result.stdout); }])));
}
console.log(`${passed} passed, ${failed} failed`); process.exitCode = failed ? 1 : 0;
