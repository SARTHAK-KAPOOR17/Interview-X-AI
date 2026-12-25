import index from "./bank/index.json" with { type: "json" };
import type { Level } from "./types";

/** Where a problem comes from. The order matches scripts/build-coding-bank.mjs. */
export const COLLECTIONS = ["Classic", "Original", "Contest"] as const;
export type Collection = (typeof COLLECTIONS)[number];
export interface CatalogItem { slug: string; title: string; level: Level; topics: string[]; shard: number; number: number; collection: Collection; time: string }
const LEVELS: Level[] = ["Easy", "Medium", "Hard"];
const rows = index.problems as unknown as Array<[string, string, number, number[], number, number, number]>;

export const CATALOG: CatalogItem[] = rows.map(([slug, title, level, topics, shard, collection, time], i) => ({ slug, title, level: LEVELS[level], topics: topics.map((t) => index.topics[t]), shard, number: i + 1, collection: COLLECTIONS[collection], time: index.times[time] }));
const bySlug = new Map(CATALOG.map((item) => [item.slug, item]));
export const catalogItem = (slug: string) => bySlug.get(slug) || null;
export const TOPIC_COUNTS = index.topics.map((name) => ({ name, count: CATALOG.filter((item) => item.topics.includes(name)).length })).filter((topic) => topic.count).sort((a, b) => b.count - a.count);
export const LEVEL_COUNTS = Object.fromEntries(LEVELS.map((level) => [level, CATALOG.filter((item) => item.level === level).length])) as Record<Level, number>;
export const COLLECTION_COUNTS = Object.fromEntries(COLLECTIONS.map((name) => [name, CATALOG.filter((item) => item.collection === name).length])) as Record<Collection, number>;
