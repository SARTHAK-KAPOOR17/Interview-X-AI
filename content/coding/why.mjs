/** Explanations of the first example that are worked out from its data, for the problems made from templates. */
const show = (v) => "`" + (typeof v === "string" ? v : Array.isArray(v) ? JSON.stringify(v).replaceAll(",", ", ") : num(v)) + "`";
const num = (v) => String(typeof v === "number" ? Math.round(v * 1e5) / 1e5 : v).replace(/^-/, "-");
const and = (list) => list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`;
const adds = (list) => list.map((v, i) => i ? (v < 0 ? `- ${-v}` : `+ ${v}`) : String(v)).join(" ");
const sum = (list) => list.reduce((a, b) => a + b, 0);
const some = (list, max = 8) => list.length <= max ? and(list) : `${list.slice(0, max - 2).join(", ")} and so on`;

/** Subarrays or substrings. `rule` has state, step and ok; `names` are the parameters; `v` is what the step calls the element. */
export function runsWhy(op, rule, names, v = "v") {
  const find = Function(...names, `const all = ${names[0]}, hits = []; for (let i = 0; i < all.length; i++) { let ${rule.state}; for (let j = i; j < all.length; j++) { const ${v} = all[j]; ${rule.step} if (${rule.ok}) hits.push([i, j]); } } return hits;`);
  return (args) => {
    const all = args[0], word = typeof all === "string" ? "substring" : "subarray", hits = find(...args), part = ([i, j]) => all.slice(i, j + 1);
    if (!hits.length) return `No ${word} fits the rule.`;
    if (op === "C") {
      const total = all.length * (all.length + 1) / 2;
      if (hits.length === total) return `Every ${word} fits. A length of ${all.length} gives ${all.length} × ${all.length + 1} / 2 = ${total} of them.`;
      if (hits.length === 1) return `Only ${show(part(hits[0]))} fits.`;
      if (hits.length <= 8) return `These ${hits.length} fit: ${and(hits.map((h) => show(part(h))))}.`;
      const by = [...Map.groupBy(hits, ([i]) => i)].map(([i, list]) => [i, list.length]);
      return `Count them by the index where they start: ${and(by.map(([i, n]) => `${n} from index ${i}`))}. Together that is ${by.map(([, n]) => n).join(" + ")} = ${hits.length}.`;
    }
    const best = hits.reduce((a, b) => (op === "L" ? b[1] - b[0] > a[1] - a[0] : b[1] - b[0] < a[1] - a[0]) ? b : a), size = best[1] - best[0] + 1, cut = part(best);
    let fact = "";
    if (/^sum/.test(rule.state)) fact = ` Its sum is ${adds(cut)}${cut.length > 1 ? ` = ${sum(cut)}` : ""}.`;
    if (/^product/.test(rule.state)) fact = ` Its product is ${cut.join(" × ")}${cut.length > 1 ? ` = ${cut.reduce((a, b) => a * b, 1)}` : ""}.`;
    if (/^x = 0/.test(rule.state) && cut.length > 1) fact = ` Its XOR is ${cut.join(" XOR ")} = ${cut.reduce((a, b) => a ^ b, 0)}.`;
    if (/^bits = -1/.test(rule.state)) fact = ` The AND of its values is ${cut.reduce((a, b) => a & b, -1)}.`;
    if (/^bits = 0/.test(rule.state)) fact = ` The OR of its values is ${cut.reduce((a, b) => a | b, 0)}.`;
    if (/^low = /.test(rule.state)) fact = ` Its largest value ${Math.max(...cut)} minus its smallest value ${Math.min(...cut)} is ${Math.max(...cut) - Math.min(...cut)}.`;
    if (/^top = /.test(rule.state)) fact = ` Its largest value is ${Math.max(...cut)}.`;
    if (/^seen/.test(rule.state) && names.length > 1) fact = ` Its different ${word === "substring" ? "letters" : "values"} are ${and([...new Set(cut)].map(String))}.`;
    if (/^vowels/.test(rule.state)) fact = ` Its vowels are ${and([...cut].filter((c) => "aeiou".includes(c)))}.`;
    if (/^odd = 0/.test(rule.state) && word === "subarray") fact = ` Its odd values are ${and(cut.filter((n) => n % 2).map(String))}.`;
    const ties = hits.filter(([i, j]) => j - i + 1 === size).length > 1;
    return `${ties ? "A" : "The"} ${op === "L" ? "longest" : "shortest"} one is ${show(cut)}, from index ${best[0]} to ${best[1]}, with length ${size}.${fact}${op === "X" && size > 1 ? " Nothing shorter fits." : ""}`;
  };
}

const median = (w) => { const s = [...w].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const WINDOWS = {
  "Maximum Sum of a Window of Size K": [sum, "sums", (r) => `The largest is ${r}.`],
  "Minimum Sum of a Window of Size K": [sum, "sums", (r) => `The smallest is ${r}.`],
  "Maximum Average Subarray": [sum, "sums", (r, [, k]) => `The largest sum divided by ${k} gives ${num(r)}.`],
  "Window Sums": [sum, "sums"], "Sliding Window Minimum": [(w) => Math.min(...w), "smallest values"], "Sliding Window Median": [median, "medians"],
  "Windows with a High Average": [sum, "sums", (r, [, k, t]) => `The sum must be at least ${k} × ${t} = ${k * t}, which is true for ${r} of them.`],
  "Different Values in Every Window": [(w) => new Set(w).size, "numbers of different values"],
  "First Negative Value in Every Window": [(w) => w.find((v) => v < 0) ?? 0, "first negative values"],
  "Range of Every Window": [(w) => Math.max(...w) - Math.min(...w), "ranges"],
  "Minimum Recolors for K in a Row": [(w) => w.filter((v) => !v).length, "numbers of white blocks", (r) => `The smallest is ${r}.`],
};
export function windowsWhy(title) {
  return (args, result) => {
    const [nums, k] = args, cut = (list) => Array.from({ length: list.length - k + 1 }, (_, i) => list.slice(i, i + k));
    if (WINDOWS[title]) { const [stat, name, end] = WINDOWS[title]; return `The groups of ${k} have these ${name}: ${some(cut(nums).map((w) => `${show(w)} gives ${num(stat(w))}`), 7)}.${end ? " " + end(result, args) : ""}`; }
    if (title.startsWith("Smallest Difference")) { const sorted = [...nums].sort((a, b) => a - b), w = cut(sorted).find((x) => x.at(-1) - x[0] === result); return `Sorted, the values are ${show(sorted)}. The closest group of ${k} is ${show(w)}, and ${w.at(-1)} - ${w[0]} = ${result}.`.replaceAll("- -", "+ "); }
    if (title.startsWith("Maximum Sum of Different")) { const good = cut(nums).filter((w) => new Set(w).size === k); return good.length ? `The groups of ${k} without a repeated value are ${some(good.map((w) => `${show(w)} with sum ${sum(w)}`), 6)}. The largest sum is ${result}.` : `Every group of ${k} has a repeated value.`; }
    if (title === "K Radius Averages") { const i = result.findIndex((v) => v >= 0); if (i < 0) return `Each average needs ${2 * k + 1} values, and the array has only ${nums.length}.`; const w = nums.slice(i - k, i + k + 1); return `Each average needs ${2 * k + 1} values. The first index with enough neighbours is ${i}: (${adds(w)}) / ${w.length} = ${num(sum(w) / w.length)}, rounded down to ${result[i]}.${result.includes(-1) ? " Indices too close to an end get -1." : ""}`; }
  };
}

export function pairsWhy(test) {
  const fits = Function("a", "b", "i", "j", "k", `return ${test};`);
  return ([nums, k], result) => {
    const hits = []; for (let i = 0; i < nums.length; i++) for (let j = i + 1; j < nums.length; j++) if (fits(nums[i], nums[j], i, j, k)) hits.push([i, j]);
    const total = nums.length * (nums.length - 1) / 2;
    if (!hits.length) return `None of the ${total} pairs fits.`;
    if (hits.length === total) return `All ${nums.length} × ${nums.length - 1} / 2 = ${total} pairs fit.`;
    if (hits.length <= 7) return `Of ${total} pairs, ${hits.length === 1 ? "this one fits" : `these ${hits.length} fit`}: ${and(hits.map(([i, j]) => `indices ${i} and ${j} (values ${nums[i]} and ${nums[j]})`))}.`;
    const by = [...Map.groupBy(hits, ([i]) => i)].map(([i, list]) => [i, list.length]);
    return `Count the pairs by their first index: ${and(by.map(([i, n]) => `${n} with index ${i} (value ${nums[i]})`))}. Together that is ${result}.`;
  };
}
export function bestWhy(expression, how) {
  const value = Function("a", "b", "i", "j", `return ${expression};`);
  const p = (v) => v < 0 ? `(${v})` : v;
  const text = { "a * b": (a, b) => `${p(a)} × ${p(b)}`, "b - a": (a, b) => `${b} - ${p(a)}`, "Math.abs(a - b)": (a, b) => `${Math.max(a, b)} - ${p(Math.min(a, b))}`, "a + b + j - i": (a, b, i, j) => `${a} + ${p(b)} + (${j} - ${i})`, "Math.abs(a - b) + j - i": (a, b, i, j) => `|${a} - ${p(b)}| + (${j} - ${i})`, "Math.abs(a + b)": (a, b) => `|${a} + ${p(b)}|`, "a ^ b": (a, b) => `${a} XOR ${b}` }[expression];
  return ([nums], result) => { for (let i = 0; i < nums.length; i++) for (let j = i + 1; j < nums.length; j++) if (value(nums[i], nums[j], i, j) === result) return `Indices ${i} and ${j} hold ${nums[i]} and ${nums[j]}: ${text(nums[i], nums[j], i, j)} = ${result}. No other pair gives a ${how === "max" ? "larger" : "smaller"} result.`; };
}
export const queriesWhy = ([nums, queries], result) => `${some(queries.map(([l, r], i) => `query ${show([l, r])} covers ${show(nums.slice(l, r + 1))} and gives ${result[i]}`), 4)}.`.replace(/^q/, "Q");
export function kindsWhy(test, kind) {
  const fits = Function("v", test);
  return (args) => {
    const [low, high] = kind === "K" ? [1, Infinity] : args, hits = [];
    for (let v = low; v <= high && !(kind === "K" && hits.length === args[0]); v++) if (fits(v)) hits.push(v);
    if (kind === "K") return hits.length <= 12 ? `The sequence starts with ${and(hits.map(String))}. The last of these is number ${args[0]}.` : `The sequence starts with ${hits.slice(0, 8).join(", ")} and so on. Number ${args[0] - 1} is ${hits.at(-2)} and number ${args[0]} is ${hits.at(-1)}.`;
    return !hits.length ? `No number from ${low} to ${high} fits.` : hits.length === 1 ? `Only ${hits[0]} fits.` : hits.length <= 14 ? `These ${hits.length} numbers fit: ${and(hits.map(String))}.` : `The first ones are ${hits.slice(0, 6).join(", ")} and the last one is ${hits.at(-1)}. There are ${hits.length} in total.`;
  };
}

/** Builds the nodes of a tree that is written level by level. */
function nodes(values) {
  if (!values.length) return []; const root = { val: values[0], depth: 0 }, all = [root]; let i = 1;
  for (const n of all) for (const side of ["left", "right"]) { const val = values[i++]; if (val !== null && val !== undefined) { n[side] = { val, depth: n.depth + 1, parent: n, side }; all.push(n[side]); } }
  return all;
}
export function foldWhy(rule, how) {
  const fits = Function("node", "parent", "depth", "side", `return ${rule};`);
  return ([values], result) => {
    const hits = nodes(values).filter((n) => fits(n, n.parent, n.depth, n.side));
    if (how === "1") return !hits.length ? "No node fits." : hits.length === 1 ? `Only the node with value ${hits[0].val} counts.` : `The ${hits.length} nodes that count have the values ${and(hits.map((n) => String(n.val)))}.`;
    if (!hits.length) return "No node fits, so the sum is 0.";
    if (how === "node.val") return hits.length === 1 ? `Only the node with value ${hits[0].val} counts.` : `Add the ${hits.length} nodes that count: ${adds(hits.map((n) => n.val))} = ${result}.`;
    return `Add value × depth for every node: ${hits.map((n) => `${n.val < 0 ? `(${n.val})` : n.val} × ${n.depth + 1}`).join(" + ")} = ${result}.`;
  };
}
export function levelsWhy(title) {
  return (args, result) => {
    const rows = [...Map.groupBy(nodes(args[0]), (n) => n.depth).values()].map((row) => row.map((n) => n.val)), sums = rows.map(sum), start = `The levels are ${and(rows.map(show))}.`, last = rows.at(-1);
    const end = {
      "Largest Value in Each Level": () => "Take the largest value of each.", "Smallest Value in Each Level": () => "Take the smallest value of each.", "Sum of Each Level": () => "Add up each one.",
      "Average of Levels": () => `Their sums are ${and(sums.map(String))}. Divide each by the number of nodes on that level.`, "Level with the Largest Sum": () => `Their sums are ${and(sums.map(String))}, and level ${result} has the largest one.`,
      "Deepest Leaves Sum": () => last.length > 1 ? `The deepest one adds up to ${adds(last)} = ${result}.` : `The deepest one has only the value ${result}.`, "Bottom Left Value": () => `The deepest one starts with ${result}.`, "Left Side View": () => "From the left you see the first value of each.",
      "Kth Largest Level Sum": () => `Sorted from large to small, their sums are ${and([...sums].sort((a, b) => b - a).map(String))}. ${result === -1 ? `There is no number ${args[1]}.` : `Number ${args[1]} is ${result}.`}`,
      "Reverse Odd Levels of a Tree": () => `Turn around every second one: ${and(rows.filter((_, i) => i % 2).map((row) => `${show(row)} becomes ${show([...row].reverse())}`))}.`,
    }[title];
    return end && `${start} ${end()}`;
  };
}
