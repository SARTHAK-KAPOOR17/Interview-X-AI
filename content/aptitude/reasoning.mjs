import { t, C, cap } from "../lib.mjs";
import * as D from "./reasoning-data.mjs";

const each = (list, e, make) => ({ list, d: 0, e, make });
/** Combines two valid and two invalid items into the four classic "I / II" question shapes. */
const pairs = (rows, head, ask, noun, verb, tip) => [0, 1, 2, 3].map((k) => each(rows, tip, (r, x, i) => {
  const [s, v1, v2, n1, n2] = x, [v, w] = i % 2 ? [v1, v2] : [v2, v1], [n, m] = i % 2 ? [n1, n2] : [n2, n1];
  const [a, b] = k === 0 ? [v, n] : k === 1 ? [m, w] : k === 2 ? [v1, v2] : [n1, n2];
  const o = [`Only ${noun} I ${verb}`, `Only ${noun} II ${verb}`, `Both I and II ${verb.replace(/^follows$/, "follow").replace(/^is /, "are ")}`, `Neither I nor II ${verb}`];
  const ok = [k === 0 || k === 2, k === 1 || k === 2];
  return { d: "emmh"[k], ...C(`${head}: ${s}\n${cap(noun)} I: ${a}\n${cap(noun)} II: ${b}\n${ask}`, o[k], o.filter((_, j) => j !== k), `${cap(noun)} I ${ok[0] ? verb : tip.no}. ${cap(noun)} II ${ok[1] ? verb : tip.no}. ${tip.why}`, { order: o }) };
}));
const mk = (rows, head, ask, noun, verb, e, no, why) => pairs(rows, head, ask, noun, verb, Object.assign(new String(e), { no, why })).map((x) => ({ ...x, e }));

const dictKey = (a, b) => (a < b ? -1 : 1);
const has = (w, base) => { const c = {}; for (const l of base) c[l] = (c[l] || 0) + 1; for (const l of w) if (!c[l]--) return false; return true; };

export default {
  "verbal-analogy": [
    t("e", "Name the link between the first two words, then apply the same link.", (r) => { const [n, p] = r.pick(D.RELATIONS), [a, b, ...o] = r.sample(p, 5); return C(`${cap(a[0])} : ${cap(a[1])} :: ${cap(b[0])} : ?`, cap(b[1]), o.map((x) => cap(x[1])), `The link is ${n}. ${cap(a[0])} goes with ${a[1]}, and ${b[0]} goes with ${b[1]}.`); }),
    t("m", "Put the given pair into a sentence and test each option with it.", (r) => { const k = r.sample(D.RELATIONS, 4), [n, p] = k[0], [a, b] = r.sample(p, 2), f = (x) => `${cap(x[0])} : ${cap(x[1])}`; return C(`Choose the pair with the same relationship as ${f(a)}.`, f(b), k.slice(1).map((y) => f(r.pick(y[1]))), `The link in both pairs is ${n}.`); }),
    t("h", "Check the direction of the link as well as its kind.", (r) => { const [n, p] = r.pick(D.RELATIONS.filter((x) => !/opposite/.test(x[0]))), [a, b, c, d] = r.sample(p, 4), f = (x, y) => `${cap(x)} : ${cap(y)}`; return C(`Which pair is related in the same way and in the same order as ${f(a[1], a[0])}?`, f(b[1], b[0]), [f(b[0], b[1]), f(c[0], c[1]), f(d[0], c[1])], `The link is ${n}, written in reverse order: ${f(b[1], b[0])}.`); }),
    t("m", "The missing word may be the first of the pair.", (r) => { const [n, p] = r.pick(D.RELATIONS), [a, b, ...o] = r.sample(p, 5); return C(`${cap(a[0])} : ${cap(a[1])} :: ? : ${cap(b[1])}`, cap(b[0]), o.map((x) => cap(x[0])), `The link is ${n}, so ${b[0]} goes with ${b[1]}.`); }),
  ],
  "verbal-classification": [
    t("e", "Find what three of the words share.", (r) => { const [a, b] = r.sample(D.CLASSES, 2); if (a[2] === b[2]) return null; const m = r.sample(a[1], 3), o = r.pick(b[1]); return C(`Choose the odd one out: ${r.shuffle([...m, o]).map(cap).join(", ")}`, cap(o), m.map(cap), `The other three are ${a[0]}. ${cap(o)} belongs to ${b[0]}.`); }),
    t("m", "When all the words seem alike, look for a smaller group inside.", (r) => { const g = r.pick([1, 9, 10, 20]), [a, b] = r.sample(D.CLASSES.filter((c) => c[2] === g), 2), m = r.sample(a[1], 3), o = r.pick(b[1]); return C(`Which word does not belong with the others: ${r.shuffle([...m, o]).map(cap).join(", ")}?`, cap(o), m.map(cap), `The other three are ${a[0]}. ${cap(o)} belongs to ${b[0]}.`); }),
    t("m", "Name the group as exactly as you can.", (r) => { const [a, ...o] = r.sample(D.CLASSES, 4), m = r.sample(a[1], 3); return C(`What do these have in common: ${m.map(cap).join(", ")}?`, `They are ${a[0]}`, o.map((x) => `They are ${x[0]}`), `${m.map(cap).join(", ")} are all ${a[0]}.`); }),
    t("h", "Find the pair whose link differs from the rest.", (r) => { const [a, b] = r.sample(D.RELATIONS, 2), f = (x) => `${cap(x[0])} – ${cap(x[1])}`, m = r.sample(a[1], 3).map(f), o = f(r.pick(b[1])); return C(`Three of these pairs share the same link. Choose the odd pair.\n${r.shuffle([...m, o]).join("; ")}`, o, m, `In the other three the link is ${a[0]}. In ${o} it is ${b[0]}.`); }),
  ],
  "logical-word-order": [0, 1, 2].map((k) => each(D.ORDERS, "Fix the first and last items, then place the rest between them.", (r, x, i) => {
    const m = r.shuffle([0, 1, 2, 3, 4]), note = D.ORDER_NOTE[i] || "the natural sequence", list = m.map((j, n) => `${n + 1}. ${x[j]}`).join("  "), at = (j) => m.indexOf(j) + 1, a = [0, 1, 2, 3, 4].map(at);
    const full = `The order is ${x.join(" → ")}.`;
    if (k === 0) { const w = new Set(); while (w.size < 3) { const z = [...a], p = r.int(0, 3); [z[p], z[p + 1]] = [z[p + 1], z[p]]; if (r.bool()) { const q = r.int(0, 3); [z[q], z[q + 1]] = [z[q + 1], z[q]]; } const s = z.join(", "); if (s !== a.join(", ")) w.add(s); } return { d: "m", ...C(`Arrange these in order (${note}).\n${list}`, a.join(", "), [...w], full) }; }
    const j = k === 1 ? 2 : r.pick([1, 3]);
    return { d: k === 1 ? "e" : "h", ...C(`These are arranged in order (${note}).\n${list}\nWhich one comes ${["first", "second", "third", "fourth", "last"][j]}?`, x[j], x.filter((_, q) => q !== j), full) };
  })),
  "dictionary-order": [
    t("e", "Compare the words letter by letter from the left.", (r) => { const k = r.int(0, D.DICT.length - 14), w = r.sample(D.DICT.slice(k, k + 14), 5), s = [...w].sort(dictKey), j = r.pick([0, 1, 2, 3, 4]); return C(`Arranged as in a dictionary, which word comes ${["first", "second", "third", "fourth", "last"][j]}?\n${w.map(cap).join(", ")}`, cap(s[j]), s.filter((_, i) => i !== j).map(cap), `Order: ${s.join(", ")}.`); }),
    t("h", "Number the words, sort them, then read off the numbers.", (r) => { const k = r.int(0, D.DICT.length - 14), w = r.sample(D.DICT.slice(k, k + 14), 5), s = [...w].sort(dictKey), a = s.map((x) => w.indexOf(x) + 1); const o = new Set(); while (o.size < 3) { const z = [...a], p = r.int(0, 3); [z[p], z[p + 1]] = [z[p + 1], z[p]]; if (r.bool()) z.push(z.shift()); if (z.join() !== a.join()) o.add(z.join(", ")); } return C(`Arrange as in a dictionary: ${w.map((x, i) => `${i + 1}. ${cap(x)}`).join("  ")}`, a.join(", "), [...o], `Order: ${s.join(", ")}.`); }),
    t("m", "Count each letter of the long word. A letter may be used only as often as it appears.", (r) => { const b = r.pick(D.BASE), y = D.SUBWORDS.filter((w) => has(w, b)), n = D.SUBWORDS.filter((w) => !has(w, b)); if (y.length < 3) return null; const o = r.pick(n), miss = [...new Set(o)].find((l) => o.split(l).length > b.split(l).length); return C(`Which word CANNOT be formed from the letters of ${b}?`, o, r.sample(y, 3), `${o} needs ${o.split(miss).length - 1} × ${miss}, but ${b} has only ${b.split(miss).length - 1}.`); }),
    t("m", "Check the letters of each option one by one.", (r) => { const b = r.pick(D.BASE), y = D.SUBWORDS.filter((w) => has(w, b)), n = D.SUBWORDS.filter((w) => !has(w, b)); if (!y.length) return null; return C(`Which word CAN be formed from the letters of ${b}?`, r.pick(y), r.sample(n, 3), "Each letter of the word appears often enough in the given word."); }),
  ],
  "statement-conclusion": mk(D.CONCLUSIONS, "Statement", "Which conclusion follows?", "conclusion", "follows", "Accept only what must be true from the statement. Do not add outside knowledge.", "does not follow", "A conclusion follows only if the statement makes it certain."),
  "statement-assumption": mk(D.ASSUMPTIONS, "Statement", "Which assumption is implicit?", "assumption", "is implicit", "An assumption is something the speaker must take for granted. Deny it and see if the statement still makes sense.", "is not implicit", "An implicit assumption is one the statement depends on. Words such as 'all', 'only' and 'never' usually go too far."),
  "statement-argument": mk(D.ARGUMENTS, "Question", "Which argument is strong?", "argument", "is strong", "A strong argument is relevant and gives a real, important reason.", "is weak", "A weak argument is trivial, only an opinion, or an appeal to habit or example."),
  "course-of-action": mk(D.ACTIONS, "Situation", "Which course of action should be taken?", "action", "is suitable", "A good action is practical and deals with the problem without creating a bigger one.", "is not suitable", "Extreme steps, or steps that ignore the problem, are not suitable."),
  "cause-effect": [
    each(D.CAUSES, "Ask which event had to happen first.", (r, x, i) => { const o = ["I is the cause and II is its effect", "II is the cause and I is its effect", "Both are effects of a common cause", "Both are effects of independent causes"], k = i % 2; return { d: "e", ...C(`I. ${x[k]}\nII. ${x[1 - k]}\nHow are the two statements related?`, o[k], o.filter((_, j) => j !== k), `"${x[0]}" led to "${x[1]}"`, { order: o }) }; }),
    each(D.COMMON, "If neither event causes the other, look for one event behind both.", (r, x) => { const o = ["I is the cause and II is its effect", "II is the cause and I is its effect", "Both are effects of a common cause", "Both are effects of independent causes"]; return { d: "h", ...C(`I. ${x[0]}\nII. ${x[1]}\nHow are the two statements related?`, o[2], [o[0], o[1], o[3]], `Both were probably the result of ${x[2]}.`, { order: o }) }; }),
    each(D.CAUSES, "The right effect must follow directly from the cause.", (r, x, i) => ({ d: "m", ...C(`${x[0]}\nWhich of these is the most likely effect?`, x[1], [11, 17, 26].map((k) => D.CAUSES[(i + k) % D.CAUSES.length][1]), `${x[1]} This follows directly from the event.`) })),
    each(D.CAUSES, "The right cause must explain the whole event.", (r, x, i) => ({ d: "m", ...C(`${x[1]}\nWhich of these is the most likely cause?`, x[0], [7, 15, 29].map((k) => D.CAUSES[(i + k) % D.CAUSES.length][0]), `${x[0]} This best explains the event.`) })),
  ],
  "if-then-logic": [0, 1, 2, 3].map((k) => each(D.IFTHEN, "From 'if P then Q': P gives Q, and not-Q gives not-P. Nothing follows from Q alone or from not-P.", (r, x) => {
    const [p, q, pt, pf, qt, qf] = x, given = [pt, qf, qt, pf][k], none = "Nothing certain can be concluded", a = [qt, pf, none, none][k];
    const w = [[qf, pf, none], [pt, qt, none], [pt, pf, qf], [qf, qt, pt]][k];
    return { d: "emhh"[k], ...C(`Rule: If ${p}, ${q}.\nFact: ${given}\nWhat follows?`, a, w, ["The 'if' part is true, so the 'then' part must be true.", "The 'then' part is false, so the 'if' part must be false.", "The 'then' part can be true for other reasons, so nothing certain follows.", "The rule says nothing about what happens when the 'if' part is false."][k]) };
  })),
  "critical-reasoning": [0, 1, 2, 3].map((k) => each(D.CRITICAL, "Separate the evidence from the conclusion, then ask what links them.", (r, x) => {
    const [pr, co, st, we, as, i1, i2] = x, arg = `${pr} Therefore, ${/^(I |India)/.test(co) ? co : co[0].toLowerCase() + co.slice(1)}`;
    if (k === 0) return { d: "e", ...C(`${arg}\nWhat is the main conclusion of this argument?`, co, [pr, i1, we], `The word 'therefore' introduces the conclusion: ${co}`) };
    if (k === 1) return { d: "m", ...C(`${arg}\nWhich statement, if true, most strengthens the argument?`, st, [we, i1, i2], `${st} This supports the link between the evidence and the conclusion.`) };
    if (k === 2) return { d: "m", ...C(`${arg}\nWhich statement, if true, most weakens the argument?`, we, [st, i1, i2], `${we} This gives another explanation or removes the support.`) };
    return { d: "h", ...C(`${arg}\nWhich assumption does the argument depend on?`, as, [we, i1, i2], `${as} If this were false, the conclusion would no longer follow.`) };
  })),
};
