import type { Level } from "./types";

/** Minutes planned per problem. The number of problems follows from the time. */
export const PRICE: Record<Level, number> = { Easy: 15, Medium: 25, Hard: 40 };
export const MINUTES = { min: 15, max: 180 };
type Item = { slug: string; level: Level; topics: string[]; collection?: string };

export function planLevels(minutes: number, level: Level | "Mixed"): Level[] {
  if (level !== "Mixed") return Array.from({ length: Math.max(1, Math.min(9, Math.floor(minutes / PRICE[level]))) }, () => level);
  const cycle: Level[] = ["Easy", "Medium", "Medium", "Hard"]; const plan: Level[] = []; let left = minutes;
  for (let i = 0; plan.length < 9; i++) {
    const want = cycle[i % cycle.length];
    const next = PRICE[want] <= left ? want : PRICE.Medium <= left ? "Medium" : PRICE.Easy <= left ? "Easy" : null;
    if (!next) break;
    plan.push(next); left -= PRICE[next];
  }
  const rank = { Easy: 0, Medium: 1, Hard: 2 };
  return plan.sort((a, b) => rank[a] - rank[b]);
}

/**
 * Random problems for the plan, without repeats. `seen` lists the problems of earlier tests, newest test first.
 * New problems come first (unsolved before solved). Only when none are left does the one seen longest ago return.
 */
export function pickProblems(catalog: Item[], minutes: number, topics: string[], level: Level | "Mixed", solved: Set<string>, random = Math.random, seen: string[] = []): string[] {
  const age = new Map<string, number>();
  seen.forEach((slug, i) => { if (!age.has(slug)) age.set(slug, i); });
  const oldest = (list: Item[]) => list.length ? [list.reduce((a, b) => age.get(b.slug)! > age.get(a.slug)! ? b : a)] : [];
  const pool = topics.length ? catalog.filter((item) => item.topics.some((topic) => topics.includes(topic))) : catalog;
  const taken = new Set<string>(); const usedTopics = new Set<string>(); const usedCollections: Record<string, number> = {};
  for (const want of planLevels(minutes, level)) {
    const free = pool.filter((item) => !taken.has(item.slug));
    const atLevel = free.filter((item) => item.level === want), rest = level === "Mixed" ? free : [];
    const unseen = (list: Item[]) => list.filter((item) => !age.has(item.slug));
    let choices = [unseen(atLevel).filter((item) => !solved.has(item.slug)), unseen(atLevel), unseen(rest), oldest(atLevel), oldest(rest)].find((list) => list.length);
    if (!choices) continue;
    // Different kinds of problems within one test: the collection used least so far, then a main topic that is still new.
    const fewest = Math.min(...choices.map((item) => usedCollections[item.collection || ""] || 0));
    choices = choices.filter((item) => (usedCollections[item.collection || ""] || 0) === fewest);
    const newTopic = choices.filter((item) => !usedTopics.has(item.topics[0]));
    if (newTopic.length) choices = newTopic;
    const next = choices[Math.floor(random() * choices.length)];
    taken.add(next.slug); usedTopics.add(next.topics[0]); usedCollections[next.collection || ""] = (usedCollections[next.collection || ""] || 0) + 1;
  }
  return [...taken];
}

/** The table holds exactly three text values per test, so slugs are spread over them, joined by "|". */
export const packSlugs = (slugs: string[]) => [0, 1, 2].map((slot) => slugs.filter((_, i) => i % 3 === slot).join("|"));
export function unpackSlugs(slots: string[]) {
  const lists = slots.map((slot) => slot.split("|").filter(Boolean)); const out: string[] = [];
  for (let i = 0; lists.some((list) => i < list.length); i++) for (const list of lists) if (i < list.length) out.push(list[i]);
  return out;
}
