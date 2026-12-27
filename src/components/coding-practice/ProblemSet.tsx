"use client";

import { type ReactNode, useDeferredValue, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronLeft, ChevronRight, CircleDot, Flame, Search, Shuffle, SlidersHorizontal, Timer, X } from "lucide-react";
import { CATALOG, catalogItem, COLLECTION_COUNTS, COLLECTIONS, type Collection, LEVEL_COUNTS, TOPIC_COUNTS } from "@/lib/coding-practice/catalog";
import type { Level } from "@/lib/coding-practice/types";
import { LEVEL_HEX, LEVEL_TEXT } from "./client";
import { useCodingProgress } from "./useCodingProgress";

const LEVELS: Level[] = ["Easy", "Medium", "Hard"];
const PAGE = 50;
/** Salary packages as a rough guide to difficulty. */
const PACKAGES: Record<string, Level[]> = { "0 to 10 LPA": ["Easy", "Medium"], "10 to 20 LPA": ["Easy", "Medium", "Hard"], "20 to 40 LPA": ["Medium", "Hard"], "40 to 50 LPA": ["Hard"] };
const ABOUT: Record<"All" | Collection, string> = {
  All: "Every problem in one list",
  Classic: "The questions interviews ask most, LeetCode style",
  Original: "New problems about shops, logs, clocks and devices",
  Contest: "Story problems, Codeforces and HackerRank style",
};
type State = "all" | "todo" | "tried" | "solved";
const STATES: Array<[State, string]> = [["all", "All"], ["todo", "Not solved"], ["tried", "Tried"], ["solved", "Solved"]];
const number = (value: number) => value.toLocaleString("en-US");
const toggle = <T,>(list: T[], value: T) => list.includes(value) ? list.filter((x) => x !== value) : [...list, value];
const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beam";
const chip = (on: boolean) => `rounded-md px-2.5 py-1.5 text-sm transition-colors ${ring} ${on ? "bg-lamp font-medium text-night" : "bg-raised text-soft hover:bg-line hover:text-ink"}`;
const COLUMNS = "grid grid-cols-[20px_minmax(0,1fr)_auto] items-center gap-x-3 px-4 md:grid-cols-[20px_minmax(0,1.3fr)_minmax(0,1fr)_64px] xl:grid-cols-[20px_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,190px)_64px]";

/** 1 … 4 5 6 … 40 */
function pageList(page: number, pages: number) {
  const keep = [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages);
  return keep.flatMap((n, i) => i && n - keep[i - 1] > 1 ? [0, n] : [n]);
}

export default function ProblemSet({ daily }: { daily: ReactNode }) {
  const router = useRouter();
  const { status, data, error, solved, tried } = useCodingProgress();
  const [query, setQuery] = useState("");
  const [collection, setCollection] = useState<"All" | Collection>("All");
  const [levels, setLevels] = useState<Level[]>([]);
  const [topics, setTopics] = useState<string[]>([]);
  const [state, setState] = useState<State>("all");
  const [allTopics, setAllTopics] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const listTop = useRef<HTMLElement>(null);
  const search = useDeferredValue(query.trim().toLowerCase());
  const items = useMemo(() => CATALOG.filter((item) => (!search || item.title.toLowerCase().includes(search) || String(item.number) === search || item.topics.some((t) => t.toLowerCase().includes(search)))
    && (collection === "All" || item.collection === collection) && (!levels.length || levels.includes(item.level)) && topics.every((t) => item.topics.includes(t))
    && (state === "all" || (state === "solved" ? solved.has(item.slug) : state === "tried" ? tried.has(item.slug) : !solved.has(item.slug)))), [search, collection, levels, topics, state, solved, tried]);
  const pages = Math.max(1, Math.ceil(items.length / PAGE)), current = Math.min(page, pages);
  const active = levels.length + topics.length + (state === "all" ? 0 : 1);
  const pack = Object.keys(PACKAGES).find((name) => PACKAGES[name].length === levels.length && PACKAGES[name].every((level) => levels.includes(level))) || "";
  const change = (run: () => void) => { setPage(1); run(); };
  const clear = () => change(() => { setQuery(""); setCollection("All"); setLevels([]); setTopics([]); setState("all"); });
  const turnTo = (next: number) => { setPage(next); listTop.current?.scrollIntoView({ block: "start" }); };
  const surprise = () => { const open = items.filter((item) => !solved.has(item.slug)); const pool = open.length ? open : items; if (pool.length) router.push(`/coding-practice/${pool[Math.floor(Math.random() * pool.length)].slug}`); };
  const last = data?.recent?.[0] ? catalogItem(data.recent[0].problem_slug) : null;
  const done = data?.totalSolved || 0;
  const shownTopics = allTopics ? TOPIC_COUNTS : TOPIC_COUNTS.filter(({ name }, i) => i < 14 || topics.includes(name));

  return <main className="mx-auto max-w-[1320px] px-4 pb-24 pt-8 sm:px-6 lg:px-8 lg:pt-12">
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_460px] lg:gap-14">
      <section className="flex flex-col">
        <h1 className="max-w-[20ch] text-balance text-4xl font-bold leading-[1.1] tracking-tight text-ink sm:text-5xl">Practise the code you will be asked to write</h1>
        <p className="mt-4 max-w-[52ch] text-lg leading-8 text-soft">{number(CATALOG.length)} problems in three collections. Each one tells you the time and space your solution should aim for.</p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button type="button" onClick={surprise} className={`inline-flex items-center gap-2 rounded-lg bg-lamp px-5 py-3 font-semibold text-night transition-colors hover:bg-lamp-bright ${ring}`}><Shuffle size={18} />Pick one for me</button>
          <Link href="/coding-practice/assessments" className={`inline-flex items-center gap-2 rounded-lg border border-edge px-5 py-3 font-semibold text-ink transition-colors hover:border-edge ${ring}`}><Timer size={18} />Take a timed test</Link>
          {last && <Link href={`/coding-practice/${last.slug}`} className={`px-2 py-2 text-soft underline decoration-edge underline-offset-4 hover:text-ink ${ring}`}>Back to {last.title}</Link>}
        </div>
        <div className="mt-10 max-w-[620px] lg:mt-auto lg:pt-10">
          <p className="text-soft"><span className="text-2xl font-semibold tabular-nums text-ink">{number(done)}</span> of {number(CATALOG.length)} solved</p>
          <div className="mt-3 flex h-2.5 gap-1" aria-hidden>{LEVELS.map((level) => <div key={level} className="overflow-hidden rounded-full bg-raised" style={{ flexGrow: LEVEL_COUNTS[level] }}><div className="h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${(data?.solvedByDifficulty?.[level] || 0) / LEVEL_COUNTS[level] * 100}%`, background: LEVEL_HEX[level] }} /></div>)}</div>
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-soft">{LEVELS.map((level) => <span key={level} className="tabular-nums"><span className={LEVEL_TEXT[level]}>{level}</span> {data?.solvedByDifficulty?.[level] || 0} of {number(LEVEL_COUNTS[level])}</span>)}</div>
          <p className="mt-4 flex items-start gap-2 text-sm leading-6 text-soft"><Flame size={17} className="mt-0.5 shrink-0 text-warn" />{status === "ready" ? data!.currentStreak ? `${data!.currentStreak}-day streak. Solve one problem a day to keep it.` : "Solve a problem today to start a streak." : status === "signed-out" ? <span>You can solve everything without an account. <Link href="/login?next=/coding-practice" className="text-beam underline underline-offset-4">Sign in</Link> to save progress.</span> : status === "error" ? `Your progress could not load. ${error}` : "Loading your progress."}</p>
        </div>
      </section>
      {daily}
    </div>

    <div role="group" aria-label="Collection" className="mt-12 grid overflow-hidden rounded-2xl border border-line bg-panel sm:grid-cols-2 xl:grid-cols-4">
      {(["All", ...COLLECTIONS] as const).map((name) => { const on = collection === name; return <button key={name} type="button" aria-pressed={on} onClick={() => change(() => setCollection(name))} className={`border-b border-line px-5 py-4 text-left transition-colors last:border-b-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-beam xl:border-b-0 xl:border-r xl:last:border-r-0 ${on ? "bg-glow shadow-[inset_0_3px_0_var(--color-lamp)]" : "hover:bg-raised"}`}>
        <span className="flex items-baseline justify-between gap-3"><span className="text-lg font-semibold text-ink">{name}</span><span className="tabular-nums text-soft">{number(name === "All" ? CATALOG.length : COLLECTION_COUNTS[name])}</span></span>
        <span className={`mt-1 block text-sm leading-6 ${on ? "text-ink" : "text-soft"}`}>{ABOUT[name]}</span>
      </button>; })}
    </div>

    <section ref={listTop} className="mt-6 grid scroll-mt-20 gap-6 lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-8" aria-label="Problem list">
      <div>
        <button type="button" aria-expanded={filtersOpen} aria-controls="filters" onClick={() => setFiltersOpen(!filtersOpen)} className={`flex w-full items-center justify-between rounded-lg border border-edge px-4 py-3 text-ink lg:hidden ${ring}`}><span className="inline-flex items-center gap-2"><SlidersHorizontal size={17} />Filters</span><span className="text-sm text-soft">{active ? `${active} in use` : "None in use"}</span></button>
        <div id="filters" className={`${filtersOpen ? "mt-5 block" : "hidden"} space-y-7 lg:block`}>
          <div role="group" aria-label="Level"><p className="font-medium text-ink">Level</p><div className="mt-2.5 flex flex-wrap gap-1.5">{LEVELS.map((level) => <button type="button" key={level} aria-pressed={levels.includes(level)} onClick={() => change(() => setLevels(toggle(levels, level)))} className={chip(levels.includes(level))}>{level}</button>)}</div>
            <label className="mt-3 block text-sm text-soft">or by salary package<select value={pack} onChange={(event) => change(() => setLevels(PACKAGES[event.target.value] || []))} className={`mt-1.5 h-10 w-full rounded-md border border-edge bg-panel px-2.5 text-ink ${ring}`}><option value="">Any package</option>{Object.keys(PACKAGES).map((name) => <option key={name}>{name}</option>)}</select></label></div>
          <div role="group" aria-label="Status"><p className="font-medium text-ink">Status</p><div className="mt-2.5 flex flex-wrap gap-1.5">{STATES.map(([value, label]) => <button type="button" key={value} aria-pressed={state === value} onClick={() => change(() => setState(value))} className={chip(state === value)}>{label}</button>)}</div></div>
          <div role="group" aria-label="Topics"><p className="font-medium text-ink">Topics</p><ul className="mt-2">{shownTopics.map(({ name, count }) => { const on = topics.includes(name); return <li key={name}><button type="button" aria-pressed={on} onClick={() => change(() => setTopics(toggle(topics, name)))} className={`flex w-full items-center justify-between gap-3 rounded-md px-2.5 py-1.5 text-left text-sm transition-colors ${ring} ${on ? "bg-lamp font-medium text-night" : "text-soft hover:bg-raised hover:text-ink"}`}><span>{name}</span><span className={`tabular-nums ${on ? "text-beam" : "text-soft"}`}>{count}</span></button></li>; })}</ul>
            <button type="button" onClick={() => setAllTopics(!allTopics)} className={`mt-2 px-2.5 py-1 text-sm text-beam underline underline-offset-4 ${ring}`}>{allTopics ? "Show fewer topics" : `Show all ${TOPIC_COUNTS.length} topics`}</button></div>
        </div>
      </div>

      <div className="min-w-0">
        <label className="flex items-center gap-3 rounded-lg border border-edge bg-panel px-4 transition-colors focus-within:border-beam"><Search size={18} className="shrink-0 text-soft" /><span className="sr-only">Search problems</span><input value={query} onChange={(event) => change(() => setQuery(event.target.value))} placeholder="Search by title, number or topic" className="h-12 w-full bg-transparent text-ink outline-none placeholder:text-soft" /></label>
        <div className="mt-4 flex min-h-7 flex-wrap items-center justify-between gap-2 text-sm text-soft"><p role="status">{number(items.length)} {items.length === 1 ? "problem" : "problems"}{pages > 1 ? `, page ${current} of ${pages}` : ""}</p>{(active > 0 || query || collection !== "All") && <button type="button" onClick={clear} className={`inline-flex items-center gap-1.5 text-ink hover:text-ink ${ring}`}><X size={15} />Clear filters</button>}</div>
        <div className="mt-2 overflow-hidden rounded-xl border border-line bg-panel">
          {items.length > 0 && <div aria-hidden className={`${COLUMNS} border-b border-line py-2.5 text-sm text-soft`}><span /><span>Problem</span><span className="hidden md:block">Topics</span><span className="hidden xl:block">Target time</span><span className="text-right">Level</span></div>}
          <ul>{items.slice((current - 1) * PAGE, current * PAGE).map((item) => <li key={item.slug} className="border-b border-line last:border-0"><Link href={`/coding-practice/${item.slug}`} prefetch={false} className={`${COLUMNS} group py-3 transition-colors hover:bg-raised focus-visible:bg-raised focus-visible:outline-none`}>
            {solved.has(item.slug) ? <Check size={18} className="text-good" aria-label="Solved" /> : tried.has(item.slug) ? <CircleDot size={16} className="text-warn" aria-label="Tried" /> : <span />}
            <span className="flex min-w-0 items-baseline gap-3"><span className="w-10 shrink-0 text-right text-sm tabular-nums text-soft">{item.number}</span><span className="truncate font-medium text-ink group-hover:text-ink">{item.title}</span></span>
            <span className="hidden truncate text-sm text-soft md:block">{item.topics.join(", ")}</span>
            <span className="hidden truncate font-mono text-[13px] text-soft xl:block"><span className="sr-only">Target time </span>{item.time}</span>
            <span className={`text-right text-sm ${LEVEL_TEXT[item.level]}`}>{item.level}</span>
          </Link></li>)}</ul>
          {!items.length && <p className="p-10 text-center text-soft">No problem matches these filters. <button type="button" onClick={clear} className={`text-beam underline underline-offset-4 ${ring}`}>Clear filters</button></p>}
        </div>
        {pages > 1 && <nav aria-label="Pages" className="mt-6 flex items-center justify-center gap-1.5">
          <button type="button" aria-label="Previous page" disabled={current === 1} onClick={() => turnTo(current - 1)} className={`grid size-10 place-items-center rounded-md text-ink hover:bg-line disabled:opacity-30 ${ring}`}><ChevronLeft size={18} /></button>
          {pageList(current, pages).map((n, i) => n ? <button key={n} type="button" aria-label={`Page ${n}`} aria-current={n === current ? "page" : undefined} onClick={() => turnTo(n)} className={`h-10 min-w-10 rounded-md px-2 tabular-nums ${ring} ${n === current ? "bg-lamp font-semibold text-night" : "text-soft hover:bg-line hover:text-ink"}`}>{n}</button> : <span key={`gap${i}`} className="px-1 text-soft">…</span>)}
          <button type="button" aria-label="Next page" disabled={current === pages} onClick={() => turnTo(current + 1)} className={`grid size-10 place-items-center rounded-md text-ink hover:bg-line disabled:opacity-30 ${ring}`}><ChevronRight size={18} /></button>
        </nav>}
      </div>
    </section>
  </main>;
}
