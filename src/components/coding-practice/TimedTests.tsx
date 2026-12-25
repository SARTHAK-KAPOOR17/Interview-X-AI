"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CATALOG, catalogItem, TOPIC_COUNTS } from "@/lib/coding-practice/catalog";
import { MINUTES, pickProblems, planLevels } from "@/lib/coding-practice/timed-rules";
import type { Level, TimedTest } from "@/lib/coding-practice/types";
import { api, ApiError, LEVEL_HEX, LEVEL_TEXT, messageOf, STATUS_LABEL } from "./client";

const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";
const chip = (on: boolean) => `rounded-lg border px-3 py-1.5 text-sm transition-colors ${ring} ${on ? "border-blue-600 bg-blue-600 font-semibold text-white" : "border-slate-300 text-slate-700 hover:border-slate-500 hover:text-slate-950"}`;
const scoreOf = (test: TimedTest) => test.slugs.filter((slug) => test.results[slug]?.status === "accepted").length;
const NONE = new Set<string>();

function Report({ test }: { test: TimedTest }) {
  return <section className="rounded-xl border border-slate-200 bg-white p-6">
    <h2 className="text-2xl font-bold text-slate-950">You solved {scoreOf(test)} of {test.slugs.length}</h2>
    <p className="mt-1 text-slate-700">{test.minutes}-minute test from {new Date(test.startsAt).toLocaleString()}{test.status === "expired" ? ". The time ran out." : "."}</p>
    <ul className="mt-5 divide-y divide-slate-200">{test.slugs.map((slug) => { const item = catalogItem(slug), result = test.results[slug]; return <li key={slug} className="grid gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_80px_170px_140px] sm:items-center"><Link href={`/coding-practice/${slug}`} className={`font-medium text-slate-950 underline decoration-slate-300 underline-offset-4 hover:decoration-blue-600 ${ring}`}>{item?.title || slug}</Link><span className={`text-sm ${item ? LEVEL_TEXT[item.level] : ""}`}>{item?.level}</span><span className={`text-sm font-medium ${result?.status === "accepted" ? "text-emerald-700" : result ? "text-rose-700" : "text-slate-600"}`}>{result ? STATUS_LABEL[result.status] : "Not submitted"}</span><span className="text-sm tabular-nums text-slate-700">{result ? `${result.passed} of ${result.total} tests` : ""}</span></li>; })}</ul>
    <p className="mt-4 text-sm text-slate-600">Open a problem to see its hint and solution.</p>
  </section>;
}

export default function TimedTests({ id }: { id?: string }) {
  const router = useRouter();
  const [tests, setTests] = useState<TimedTest[] | null>(null);
  const [error, setError] = useState<{ text: string; signIn: boolean } | null>(null);
  const [turn, setTurn] = useState(0);
  const [minutes, setMinutes] = useState(60);
  const [level, setLevel] = useState<Level | "Mixed">("Mixed");
  const [topics, setTopics] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const fail = (cause: unknown) => setError({ text: messageOf(cause), signIn: cause instanceof ApiError && cause.status === 401 });
  useEffect(() => { const c = new AbortController(); api<{ tests: TimedTest[] }>("assessment", { signal: c.signal }).then((value) => { setTests(value.tests); setError(null); }).catch((cause) => { if (!c.signal.aborted) fail(cause); }); return () => c.abort(); }, [turn]);
  const plan = useMemo(() => planLevels(minutes, level), [minutes, level]);
  const available = useMemo(() => pickProblems(CATALOG, minutes, topics, level, NONE, () => 0).length, [minutes, topics, level]);
  const earlier = useMemo(() => new Set(tests?.flatMap((test) => test.slugs)), [tests]);
  const left = useMemo(() => CATALOG.filter((item) => !earlier.has(item.slug) && (level === "Mixed" || item.level === level) && (!topics.length || item.topics.some((topic) => topics.includes(topic)))).length, [earlier, level, topics]);
  const running = tests?.find((test) => test.status === "in_progress");
  const chosen = id ? tests?.find((test) => test.id === id && test.status !== "in_progress") : null;
  const open = (test: TimedTest) => router.push(`/coding-practice/${test.slugs[0]}?assessmentId=${test.id}`);
  const start = async () => { setBusy(true); setError(null); try { open((await api<{ test: TimedTest }>("assessment", { body: { minutes, topics, level } })).test); } catch (cause) { fail(cause); if (cause instanceof ApiError && cause.status === 409) setTurn((v) => v + 1); } finally { setBusy(false); } };
  return <main className="mx-auto max-w-[1000px] space-y-6 px-4 pb-20 pt-8 sm:px-6">
    <header><h1 className="text-3xl font-bold text-slate-950">Timed test</h1><p className="mt-2 max-w-xl leading-7 text-slate-700">Choose your time and topics. The number of problems follows from the time. Hints and solutions stay hidden until you finish. Every test is new: it leaves out the problems from your earlier tests.</p></header>
    {error && <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-amber-900">{error.signIn ? <>Tests are saved to your account. <Link href="/login?next=/coding-practice/assessments" className="underline underline-offset-4">Sign in</Link> to take one.</> : <>{error.text} <button type="button" onClick={() => setTurn((v) => v + 1)} className="underline underline-offset-4">Retry</button></>}</div>}
    {chosen && <Report test={chosen} />}
    {running ? <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-blue-300 bg-blue-50 p-6"><div><h2 className="text-xl font-semibold text-slate-950">Your test is running</h2><p className="mt-1 text-slate-800">{running.slugs.length} problems. It ends at {new Date(running.deadlineAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.</p></div><button type="button" onClick={() => open(running)} className={`rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700 ${ring}`}>Continue the test</button></section>
      : <section className="space-y-7 rounded-xl border border-slate-200 bg-white p-6">
        <div><label htmlFor="minutes" className="font-semibold text-slate-950">Time</label><div className="mt-3 flex items-center gap-4"><input id="minutes" type="range" min={MINUTES.min} max={MINUTES.max} step={5} value={minutes} onChange={(event) => setMinutes(Number(event.target.value))} className="w-full accent-blue-600" /><output htmlFor="minutes" className="w-28 text-right text-xl font-bold tabular-nums text-slate-950">{minutes} min</output></div></div>
        <div role="group" aria-label="Difficulty"><p className="font-semibold text-slate-950">Difficulty</p><div className="mt-3 flex flex-wrap gap-2">{(["Mixed", "Easy", "Medium", "Hard"] as const).map((value) => <button key={value} type="button" aria-pressed={level === value} onClick={() => setLevel(value)} className={chip(level === value)}>{value}</button>)}</div></div>
        <div role="group" aria-label="Topics"><p className="font-semibold text-slate-950">Topics <span className="font-normal text-slate-600">{topics.length ? `${topics.length} chosen` : "all, unless you choose some"}</span></p><div className="mt-3 flex flex-wrap gap-2">{TOPIC_COUNTS.map(({ name }) => <button key={name} type="button" aria-pressed={topics.includes(name)} onClick={() => setTopics(topics.includes(name) ? topics.filter((t) => t !== name) : [...topics, name])} className={chip(topics.includes(name))}>{name}</button>)}</div></div>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-5"><div><div className="flex gap-1.5" aria-hidden>{plan.slice(0, available).map((item, i) => <span key={i} className="h-2.5 w-8 rounded-full" style={{ background: LEVEL_HEX[item] }} />)}</div><p className="mt-2 text-slate-800">{available ? `${available} ${available === 1 ? "problem" : "problems"} in ${minutes} minutes` : "No problem matches this choice"}</p>{available > 0 && <p className="mt-1 text-sm text-slate-600">{left >= available ? `Drawn from ${left.toLocaleString("en-US")} problems that were not in your latest tests` : "You have had almost all of these in earlier tests, so some will come back"}</p>}</div><button type="button" disabled={busy || !available} onClick={() => void start()} className={`rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50 ${ring}`}>{busy ? "Starting" : "Start the test"}</button></div>
      </section>}
    {tests && tests.some((test) => test.status !== "in_progress") && <section><h2 className="text-lg font-semibold text-slate-950">Earlier tests</h2><ul className="mt-3 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">{tests.filter((test) => test.status !== "in_progress").map((test) => <li key={test.id}><Link href={`/coding-practice/assessments?id=${test.id}`} className={`flex justify-between gap-4 px-4 py-3 hover:bg-slate-50 ${ring}`}><span className="text-slate-800">{new Date(test.startsAt).toLocaleDateString()}, {test.minutes} minutes</span><span className="font-medium text-slate-950">{scoreOf(test)} of {test.slugs.length} solved</span></Link></li>)}</ul></section>}
  </main>;
}
