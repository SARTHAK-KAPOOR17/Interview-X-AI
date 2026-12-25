/**
 * Compact problem definitions.
 * P(title, "E A,H", "nums:int[](1,1000;-100,100) k:int(1,nums.length) > int", statement, hint, "n|1", solution, options)
 * The signature gives parameter types, limits (shown as constraints) and the random test generator in one place.
 * Options: ex (hand-picked examples), why (explains the first example), fix(r, args) adjusts generated input,
 *          any ("outer" or "deep": order does not matter), brute (slow check), note (extra constraints).
 */
export const TOPICS = { A: "Arrays", S: "Strings", H: "Hashing", TP: "Two Pointers", SW: "Sliding Window", PS: "Prefix Sum", SO: "Sorting", BS: "Binary Search", ST: "Stack", Q: "Queue", LL: "Linked List", T: "Trees", BST: "Binary Search Tree", HP: "Heap", G: "Graphs", BFS: "Breadth-First Search", DFS: "Depth-First Search", UF: "Union Find", TS: "Topological Sort", SP: "Shortest Path", DP: "Dynamic Programming", GR: "Greedy", BT: "Backtracking", BIT: "Bit Manipulation", M: "Math", MX: "Matrix", SIM: "Simulation", IV: "Intervals", DS: "Design", GEO: "Geometry", TR: "Trie", GM: "Game Theory", R: "Recursion", SM: "String Matching" };
const LEVELS = { E: "Easy", M: "Medium", H: "Hard" };
export const problems = [];
export const slugify = (title) => title.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function P(title, meta, signature, statement, hint, cost, solution, options = {}) {
  const [level, codes] = meta.split(" ");
  const [input, result] = signature.split(" > ");
  const params = [...input.matchAll(/(\w+):([a-z]+(?:\[\])*)\(([^)]*)\)/g)].map(([, name, type, spec]) => ({ name, kind: type, type: type === "edges" ? "int[][]" : type, spec: spec.split(";") }));
  const source = typeof solution === "string" ? solution.trim() : solution.toString();
  const name = source.match(/function\s+(\w+)/)?.[1];
  const names = source.match(/\(([^)]*)\)/)?.[1].split(",").map((item) => item.trim()).filter(Boolean) || [];
  if (!LEVELS[level]) throw new Error(`${title}: level`);
  const topics = codes.split(",").map((code) => { if (!TOPICS[code]) throw new Error(`${title}: topic ${code}`); return TOPICS[code]; });
  if (!name || !result || !params.length || names.join() !== params.map((item) => item.name).join()) throw new Error(`${title}: signature ${names} / ${params.map((item) => item.name)}`);
  const [time, space] = cost.split("|").map((part) => `O(${part})`);
  problems.push({ slug: options.slug || slugify(title), title, level: LEVELS[level], topics, params, result, statement: statement.trim(), hint, time, space, name, source, options });
}

export function rng(seed) {
  let state = seed >>> 0;
  const next = () => { state = (state + 0x6d2b79f5) >>> 0; let t = state; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r = {
    next, int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)), pick: (list) => list[Math.floor(next() * list.length)], chance: (p) => next() < p,
    shuffle: (list) => { const copy = [...list]; for (let i = copy.length - 1; i > 0; i--) { const j = r.int(0, i); [copy[i], copy[j]] = [copy[j], copy[i]]; } return copy; },
    ints: (n, lo, hi) => Array.from({ length: n }, () => r.int(lo, hi)),
    word: (n, alphabet = "abcdefghijklmnopqrstuvwxyz") => Array.from({ length: n }, () => alphabet[r.int(0, alphabet.length - 1)]).join(""),
  };
  return r;
}

const NAMED = { parens: "()", brackets: "()[]{}", text: "abcdefghijklmnopqrstuvwxyz    ", digits: "0123456789" };
export function alphabet(spec) { return NAMED[spec] || spec.replace(/(\w)-(\w)/g, (_, a, b) => { let out = ""; for (let i = a.charCodeAt(0); i <= b.charCodeAt(0); i++) out += String.fromCharCode(i); return out; }).replace(/_/g, " "); }
const evaluate = (text, scope) => Function(...Object.keys(scope), `return (${text})`)(...Object.values(scope));
const range = (text, scope) => { const [lo, hi] = text.split(","); return [evaluate(lo, scope), evaluate(hi ?? lo, scope)]; };
const narrow = ([lo, hi], small) => !small || hi - lo <= 10 ? [lo, hi] : lo < 0 && hi > 0 ? [Math.max(lo, -5), Math.min(hi, 5)] : [lo, lo + 9];
const size = (r, [lo, hi], cap) => r.int(lo, Math.max(lo, Math.min(hi, cap)));

function makeInts(r, n, [lo, hi], flags) {
  if (flags.includes("perm")) return r.shuffle(Array.from({ length: n }, (_, i) => flags.includes("perm0") ? i : i + 1));
  let list;
  if (flags.includes("distinct")) { const top = Math.max(hi, lo + n); const seen = new Set(); while (seen.size < n) seen.add(r.int(lo, top)); list = [...seen]; }
  else list = r.ints(n, lo, hi);
  if (flags.includes("sorted")) list.sort((a, b) => a - b);
  if (flags.includes("desc")) list.sort((a, b) => b - a);
  return list;
}
function makeTree(r, n, bounds, flags) {
  if (!n) return [];
  const values = makeInts(r, n, bounds, flags.includes("bst") ? "distinct" : flags);
  const nodes = values.map((v) => ({ v, l: null, r: null }));
  for (let i = 1; i < n; i++) {
    let at = nodes[flags.includes("bst") ? 0 : r.int(Math.max(0, i - 6), i - 1)];
    for (;;) { const side = flags.includes("bst") ? (nodes[i].v < at.v ? "l" : "r") : r.pick(["l", "r"]); if (!at[side]) { at[side] = nodes[i]; break; } at = at[side]; }
  }
  const out = []; const queue = [nodes[0]];
  while (queue.length) { const node = queue.shift(); out.push(node ? node.v : null); if (node) queue.push(node.l, node.r); }
  while (out.at(-1) === null) out.pop();
  return out;
}
function makeEdges(r, n, flags, weights) {
  const directed = /directed|dag/.test(flags); const seen = new Set(); const out = []; const order = r.shuffle(Array.from({ length: n }, (_, i) => i));
  const add = (a, b) => { const key = directed ? `${a},${b}` : `${Math.min(a, b)},${Math.max(a, b)}`; if (a === b || seen.has(key)) return; seen.add(key); out.push(weights ? [a, b, r.int(...weights)] : [a, b]); };
  if (/tree|connected/.test(flags)) for (let i = 1; i < n; i++) { const parent = order[r.int(0, i - 1)]; if (directed || r.chance(.5)) add(parent, order[i]); else add(order[i], parent); }
  if (!flags.includes("tree")) for (let k = r.int(0, Math.ceil(n * 1.4)); k > 0; k--) { let i = r.int(0, n - 1), j = r.int(0, n - 1); if (flags.includes("dag") && i > j) [i, j] = [j, i]; add(order[i], order[j]); }
  return r.shuffle(out);
}

/** One random input for a problem. `cap` limits sizes and `small` keeps values close together so that ties occur. */
export function makeInput(problem, r, cap, small) {
  const scope = {}; const args = [];
  for (const { name, kind, spec } of problem.params) {
    const a = range(spec[0], scope); const flags = spec.at(-1);
    let value;
    if (kind === "int") value = r.int(...(small && !/[a-z]/i.test(spec[0].replace(/\de\d/g, "")) ? narrow(a, true) : a));
    else if (kind === "double") value = r.int(a[0] * 4, a[1] * 4) / 4;
    else if (kind === "bool") value = r.chance(.5);
    else if (kind === "string") value = r.word(size(r, a, cap), alphabet(spec[1]));
    else if (kind === "int[]" || kind === "list") value = makeInts(r, size(r, a, cap), narrow(range(spec[1], scope), small), spec[2] || "");
    else if (kind === "string[]") { const n = size(r, a, cap); const width = range(spec[1], scope); value = []; const seen = new Set(); const grid = flags === "grid"; const w = size(r, width, grid ? Math.min(cap, 12) : 12); let tries = 0; while (value.length < n && tries++ < n * 20) { const word = r.word(grid ? w : size(r, width, Math.min(cap + 1, 12)), alphabet(spec[2])); if (flags === "distinct" && seen.has(word)) continue; seen.add(word); value.push(word); } }
    else if (kind === "int[][]") { const n = size(r, a, Math.min(cap, 40)); const [lo, hi] = range(spec[1], { ...scope, rows: n }); const w = flags === "square" ? n : size(r, [lo, hi], Math.min(cap, 12)); const bounds = narrow(range(spec[2], scope), small); value = Array.from({ length: n }, () => makeInts(r, w, bounds, flags === "interval" ? "distinct sorted" : flags === "sorted" ? "sorted" : "")); }
    else if (kind === "string[][]") { const n = size(r, a, Math.min(cap, 12)); const w = size(r, range(spec[1], scope), Math.min(cap, 12)); value = Array.from({ length: n }, () => [...r.word(w, alphabet(spec[2]))]); }
    else if (kind === "tree") value = makeTree(r, size(r, a, cap), narrow(range(spec[1], scope), small), spec[2] || "");
    else if (kind === "edges") value = makeEdges(r, a[0], spec[1] || "", spec[2] ? range(spec[2], scope) : null);
    else throw new Error(`${problem.slug}: kind ${kind}`);
    scope[name] = value; args.push(value);
  }
  return problem.options.fix ? problem.options.fix(r, args, small) || args : args;
}

const pretty = (text) => text.trim().replace(/^(-?)(\d)e(\d+)$/, (_, sign, digit, zeros) => `${sign}${digit}${"0".repeat(Number(zeros))}`).replace(/-/g, "-").replace(/\*/g, " × ");
const between = (text, subject) => { const [lo, hi] = text.split(","); return hi === undefined || lo === hi ? `${subject} = ${pretty(lo)}` : `${pretty(lo)} ≤ ${subject} ≤ ${pretty(hi)}`; };
function letters(spec) {
  const fixed = { parens: "only ( and )", brackets: "only the characters ()[]{}", text: "lowercase letters and spaces", "01": "only 0 and 1" }[spec];
  if (fixed) return fixed;
  const chars = alphabet(spec); if (/^[A-Z]{2,7}$/.test(chars) && !/^ABCD?$/.test(chars)) return `only the letters ${[...chars].join(", ")}`;
  const lower = /[a-z]/.test(chars), upper = /[A-Z]/.test(chars);
  const parts = [lower && upper ? "English letters" : lower ? "lowercase letters" : upper ? "uppercase letters" : "", /\d/.test(chars) ? "digits" : "", chars.includes(" ") ? "spaces" : "", ...[...chars].filter((c) => /[^\w ]/.test(c))].filter(Boolean);
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0];
}

const roundUp = (x) => { if (Math.abs(x) <= 20) return x; const unit = 10 ** (String(Math.abs(x)).length - 2); return Math.sign(x) * Math.ceil(Math.abs(x) / unit) * unit; };
/**
 * The limits as they hold for the real data. Hand-picked examples and `fix` can leave the generator's limits:
 * then the range is widened, the letters are listed from the data, and a property that is not true is dropped.
 */
export function settle(problem, inputs) {
  const scopes = inputs.map(() => ({}));
  return problem.params.map(({ name, kind, spec }, i) => {
    const next = [...spec], values = inputs.map((args) => args[i]), flat = (v) => [].concat(v).flat(2).filter((x) => x !== null);
    values.forEach((v, k) => { scopes[k][name] = v; scopes[k].rows = Array.isArray(v) ? v.length : 0; });
    const fit = (at, listOf) => {
      const lists = values.map(listOf);
      if (lists.every((list, k) => { const [lo, hi] = range(spec[at], scopes[k]); return list.every((x) => x >= lo && x <= hi); })) return;
      const all = lists.flat(), own = spec[at].split(",").map(Number), literal = own.every((x) => !Number.isNaN(x));
      const lo = Math.min(...all), hi = Math.max(...all);
      next[at] = `${literal ? Math.min(own[0], roundUp(lo)) : lo > 0 && lo <= 20 ? lo : Math.min(0, roundUp(lo))},${literal ? Math.max(own[1] ?? own[0], roundUp(hi)) : roundUp(hi)}`;
    };
    const spell = (at) => {
      const allowed = new Set(alphabet(spec[at])), used = new Set(values.flatMap(flat).join(""));
      if ([...used].some((c) => !allowed.has(c))) next[at] = [...used].sort().filter((c) => c !== "-").join("").replaceAll(" ", "_") + (used.has("-") ? "-" : "");
    };
    const last = spec.length - 1, keep = (word, ok) => { if (last && next[last].includes(word) && !values.every(ok)) next[last] = next[last].replace(word, "").trim(); };
    const different = (l) => new Set(l.map((x) => JSON.stringify(x))).size === l.length, rising = (l) => l.every((x, k) => !k || x >= l[k - 1]);
    if (kind === "int" || kind === "double") fit(0, (v) => [v]);
    else if (kind === "string") { fit(0, (v) => [v.length]); spell(1); }
    else if (kind === "int[]" || kind === "list") { fit(0, (v) => [v.length]); if (/perm/.test(spec[last])) { const from = /perm0/.test(spec[last]) ? 0 : 1; if (!values.every((v) => [...v].sort((a, b) => a - b).every((x, k) => x === k + from))) throw new Error(`${name} is not a permutation`); } else { fit(1, (v) => v); if (last > 1) { keep("sorted", rising); keep("desc", (v) => rising([...v].reverse())); keep("distinct", different); } } }
    else if (kind === "tree") { fit(0, (v) => [flat(v).length]); fit(1, flat); if (last > 1 && !values.every((v) => different(flat(v)))) throw new Error(`${name} has equal values`); }
    else if (kind === "string[]" || kind === "string[][]") { fit(0, (v) => [v.length]); fit(1, (v) => v.map((x) => x.length)); spell(2); if (last > 2) { keep("distinct", different); keep("grid", (v) => v.every((x) => x.length === v[0].length)); } }
    else if (kind === "int[][]") { fit(0, (v) => [v.length]); fit(2, flat); const square = spec[last] === "square"; if (square && !values.every((v) => v.every((x) => x.length === v.length))) throw new Error(`${name} is not square`); if (!square) fit(1, (v) => v.map((x) => x.length)); if (last > 2) { keep("interval", (v) => v.every((x) => x[0] < x[1])); keep("sorted", (v) => v.every(rising)); } }
    else if (kind === "edges" && spec[2]) fit(2, (v) => v.map((e) => e[2]));
    return { name, kind, spec: next };
  });
}

export function constraints(problem, inputs) {
  const out = [];
  for (const { name, kind, spec } of settle(problem, inputs)) {
    const flags = spec.slice(1).at(-1) || "";
    if (kind === "int" || kind === "double") out.push(between(spec[0], name));
    else if (kind === "string") out.push(between(spec[0], `${name}.length`), `${name} has ${letters(spec[1])}`);
    else if (kind === "int[]") { out.push(between(spec[0], `${name}.length`)); if (/perm0/.test(flags)) out.push(`${name} holds every number from 0 to ${name}.length - 1 once`); else if (/perm/.test(flags)) out.push(`${name} is a permutation of 1 to ${name}.length`); else { out.push(between(spec[1], `${name}[i]`)); if (/sorted/.test(flags)) out.push(`${name} is sorted in ascending order`); if (/desc/.test(flags)) out.push(`${name} is sorted in descending order`); if (/distinct/.test(flags)) out.push(`All values in ${name} are different`); } }
    else if (kind === "list") { out.push(between(spec[0], `length of ${name}`), between(spec[1], "node value")); if (/sorted/.test(flags)) out.push(`${name} is sorted in ascending order`); }
    else if (kind === "tree") { out.push(between(spec[0], `nodes in ${name}`), between(spec[1], "node value")); if (/bst/.test(flags)) out.push(`${name} is a valid binary search tree with different values`); else if (/distinct/.test(flags)) out.push("All node values are different"); }
    else if (kind === "string[]") { out.push(between(spec[0], `${name}.length`), between(spec[1], `${name}[i].length`), `${name}[i] has ${letters(spec[2])}`); if (flags === "distinct") out.push(`All strings in ${name} are different`); if (flags === "grid") out.push("All rows have the same length"); }
    else if (kind === "int[][]") { out.push(between(spec[0], `${name}.length`)); if (flags === "square") out.push(`${name} is a square grid`); else out.push(between(spec[1].replace(/\brows\b/g, `${name}.length`), `${name}[i].length`)); out.push(between(spec[2], `${name}[i][j]`)); if (flags === "interval") out.push(`${name}[i][0] < ${name}[i][1]`); if (flags === "sorted") out.push("Every row is sorted in ascending order"); }
    else if (kind === "string[][]") out.push(between(spec[0], `${name}.length`), between(spec[1], `${name}[i].length`), `Every cell has ${letters(spec[2])}`);
    else if (kind === "edges") { const f = spec[1] || ""; out.push(`${name}[i] = [${/directed|dag/.test(f) ? "from, to" : "a, b"}${spec[2] ? ", weight" : ""}], with nodes numbered from 0`); if (/tree/.test(f)) out.push("The edges form a tree"); else if (/dag/.test(f)) out.push("There are no directed cycles"); else out.push("No repeated edges and no self-loops"); if (/connected/.test(f)) out.push("The graph is connected"); if (spec[2]) out.push(between(spec[2], "weight")); }
  }
  return [...new Set([...out, ...[].concat(problem.options.note || [])])];
}

/** P with the first example, its answer worked out by hand (checked against the solution) and its explanation written next to it. */
export const N = (title, meta, signature, statement, hint, cost, solution, example, want, why, options = {}) => P(title, meta, signature, statement, hint, cost, solution, { ...options, ex: [example, ...(options.ex || [])], want, why });
