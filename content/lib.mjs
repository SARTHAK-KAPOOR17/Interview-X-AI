/** Shared helpers for the question generators. Everything is seeded, so a rebuild gives the same bank. */
export function rng(seed) {
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  let a = h >>> 0;
  const next = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r = {
    next,
    int: (lo, hi, step = 1) => lo + step * Math.floor(next() * (Math.floor((hi - lo) / step) + 1)),
    pick: (list) => list[Math.floor(next() * list.length)],
    bool: () => next() < 0.5,
    shuffle: (list) => { const o = [...list]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; },
    sample: (list, n) => r.shuffle(list).slice(0, n),
    ints: (n, lo, hi) => Array.from({ length: n }, () => r.int(lo, hi)),
  };
  return r;
}
export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
export const lcm = (a, b) => (a / gcd(a, b)) * b;
export const isInt = (n) => Math.abs(n - Math.round(n)) < 1e-9;
export const num = (n) => String(Math.round(n * 100) / 100);
export const big = (n) => (Math.round(n * 100) / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });
export const inr = (n) => (n < 0 ? "-" : "") + "₹" + big(Math.abs(n));
export const unit = (u) => (n) => `${num(n)} ${u}`;
export const pct = (n) => `${num(n)}%`;
export const frac = (a, b) => { if (b < 0) { a = -a; b = -b; } const g = gcd(a, b) || 1; return b / g === 1 ? String(a / g) : `${a / g}/${b / g}`; };
export const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
export const nCr = (n, k) => { let x = 1; for (let i = 1; i <= k; i++) x = (x * (n - k + i)) / i; return Math.round(x); };
export const nPr = (n, k) => { let x = 1; for (let i = 0; i < k; i++) x *= n - i; return x; };
export const isPrime = (n) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
export const ord = (n) => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
export const L = (i) => String.fromCharCode(65 + (((i % 26) + 26) % 26));
export const cap = (s) => s[0].toUpperCase() + s.slice(1);
export const NAMES = ["Aarav", "Diya", "Kabir", "Meera", "Rohan", "Sana", "Vikram", "Nisha", "Arjun", "Priya", "Farhan", "Leena", "Dev", "Isha", "Karan", "Tara", "Neel", "Riya", "Omar", "Pooja"];

/** Numeric answer. `w` lists answers a common mistake would give; the builder tops up with near values. */
export const N = (q, a, s, w = [], f = num, extra = {}) => (Number.isFinite(a) ? { q, a, s, w, f, ...extra } : null);
/** Text answer with explicit wrong choices. */
export const C = (q, a, w, s, extra = {}) => ({ q, a: String(a), w: w.map(String), s, text: true, ...extra });
/** A template: difficulty, the idea being tested, and a generator that may return null to reject a draw. */
export const t = (d, e, g) => ({ d, e, g });

export function finish(raw, r) {
  if (!raw) return null;
  let options;
  let answer;
  if (raw.text) {
    answer = raw.a;
    const wrong = [...new Set(raw.w)].filter((x) => x !== answer);
    if (wrong.length < 3) return null;
    options = [answer, ...(raw.keep ? wrong.slice(0, 3) : r.sample(wrong, 3))];
    if (raw.order) options = raw.order.filter((x) => options.includes(x));
  } else {
    const { a, f } = raw;
    answer = f(a);
    const pool = [];
    const add = (x) => { if (!Number.isFinite(x) || (a >= 0 && x < 0) || (a > 0 && x === 0)) return; const s = f(x); if (s !== answer && !pool.includes(s)) pool.push(s); };
    raw.w.forEach(add);
    const chosen = r.sample(pool, 3);
    const scale = isInt(a) ? (Math.abs(a) >= 100 ? 10 ** (Math.floor(Math.log10(Math.abs(a))) - 1) : 1) : Math.abs(a) >= 10 ? 1 : 0.5;
    pool.length = 0;
    r.shuffle([1, -1, 2, -2, 3, -3, 4, 5]).forEach((k) => add(a + k * scale));
    for (const x of pool) if (chosen.length < 3 && !chosen.includes(x)) chosen.push(x);
    if (chosen.length < 3) return null;
    options = [answer, ...chosen];
  }
  if (new Set(options).size !== 4) return null;
  if (!raw.order) options = r.shuffle(options);
  return { prompt: raw.q, options, answerIndex: options.indexOf(answer), solution: raw.s, ...(raw.data ? { data: raw.data } : {}), ...(raw.passage ? { passage: raw.passage } : {}) };
}
