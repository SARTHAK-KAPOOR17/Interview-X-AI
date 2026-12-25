"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, FileText, FlaskConical, History as HistoryIcon, Lightbulb, List, LoaderCircle, Play, Plus, RotateCcw, Send, SquareTerminal, X } from "lucide-react";
import { CATALOG, catalogItem } from "@/lib/coding-practice/catalog";
import { sameAnswer } from "@/lib/coding-practice/compare";
import { supportsLanguage } from "@/lib/coding-practice/native-runners";
import { BROWSER_LANGUAGES, isBrowserLanguage, LANGUAGE_LABEL, starterFor } from "@/lib/coding-practice/starters";
import { MAX_CASES, type CaseOutput, type Json, type PublicProblem, type SubmitResult, type TimedTest } from "@/lib/coding-practice/types";
import type { CodingLanguageKey } from "@/lib/coding/types";
import { api, ApiError, clock, messageOf, parseValue, show, STATUS_LABEL } from "./client";
import { CodeRunner } from "./runner";
import Statement, { Rich } from "./Statement";

const Editor = dynamic(() => import("@monaco-editor/react"), { ssr: false, loading: () => <p className="p-5 text-sm text-slate-600">Loading the editor.</p> });
const ring = "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600";
const none = () => () => {};
const useMounted = () => useSyncExternalStore(none, () => true, () => false);
const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key: string, value: string | null) => { try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); } catch { /* Drafts are a convenience only. */ } };

type Shown = { args: Json[]; expected?: Json; output: CaseOutput; passed: boolean | null };
type Panel = { kind: "idle" } | { kind: "busy"; text: string } | { kind: "error"; text: string; signIn?: boolean } | { kind: "fatal"; text: string } | { kind: "run"; cases: Shown[] } | { kind: "submit"; result: SubmitResult };

const FRAME = "overflow-hidden rounded-xl border border-slate-200 bg-white";
const tabClass = (on: boolean) => `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${ring} ${on ? "bg-slate-100 text-slate-950" : "text-slate-600 hover:text-slate-950"}`;
function Value({ label, children, tone = "text-slate-900" }: { label: string; children: ReactNode; tone?: string }) {
  return <div><p className="text-xs text-slate-600">{label}</p><pre className={`mt-1 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-slate-50 px-3 py-2 font-mono text-[13px] ${tone}`}>{children}</pre></div>;
}

function Description({ problem, timed }: { problem: PublicProblem; timed: boolean }) {
  const [tab, setTab] = useState<"task" | "solution" | "history">("task");
  const [hint, setHint] = useState(false);
  const [solution, setSolution] = useState(false);
  const tabs = ([["task", "Problem", FileText], ["solution", "Solution", Lightbulb], ["history", "My submissions", HistoryIcon]] as const).slice(0, timed ? 1 : 3);
  return <div className="flex h-full flex-col">
    <div role="tablist" aria-label="Problem information" className="flex h-12 shrink-0 items-center gap-1 border-b border-slate-200 px-2">{tabs.map(([id, label, Icon]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={tabClass(tab === id)}><Icon size={15} />{label}</button>)}</div>
    <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-6">
      {tab === "task" && <>
        <Statement problem={problem} />
        {!timed && <div className="mt-8">{hint ? <p className="max-w-[78ch] rounded-xl bg-slate-100 p-4 leading-7 text-slate-800"><span className="font-semibold text-slate-950">Hint: </span><Rich text={problem.hint} /></p> : <button type="button" onClick={() => setHint(true)} className={`inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-950 hover:border-slate-500 ${ring}`}><Lightbulb size={16} />Show a hint</button>}</div>}
      </>}
      {tab === "solution" && <>
        <h2 className="text-lg font-semibold text-slate-950">How to solve it</h2><p className="mt-2 leading-7 text-slate-800"><Rich text={problem.hint} /></p>
        <p className="mt-3 text-sm text-slate-700">Time {problem.time}, extra space {problem.space}</p>
        {solution ? <pre className="mt-4 overflow-x-auto rounded-lg bg-slate-50 p-4 font-mono text-[13px] leading-6 text-slate-800">{problem.solution}</pre> : <button type="button" onClick={() => setSolution(true)} className={`mt-4 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-950 hover:border-slate-500 ${ring}`}>Show the JavaScript solution</button>}
      </>}
      {tab === "history" && <History slug={problem.slug} />}
    </div>
  </div>;
}

type SavedRow = { submission_id: string; language: string; submitted_code: string; submission_status: string; public_tests_passed: number; public_tests_total: number; hidden_tests_passed: number; hidden_tests_total: number; created_at: string };
function History({ slug }: { slug: string }) {
  const [rows, setRows] = useState<SavedRow[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { const c = new AbortController(); api<{ submissions: SavedRow[] }>(`submissions?slug=${slug}`, { signal: c.signal }).then((value) => setRows(value.submissions)).catch((cause) => { if (!c.signal.aborted) setError(cause instanceof ApiError && cause.status === 401 ? "Sign in to see your saved submissions." : messageOf(cause)); }); return () => c.abort(); }, [slug]);
  if (error) return <p className="text-slate-700">{error}</p>;
  if (!rows) return <p role="status" className="text-slate-600">Loading your submissions.</p>;
  if (!rows.length) return <p className="text-slate-700">Nothing here yet. Submit a solution and it will be saved.</p>;
  return <ul className="space-y-2">{rows.map((row) => <li key={row.submission_id}><details className="rounded-lg border border-slate-200 bg-slate-50"><summary className="flex cursor-pointer flex-wrap justify-between gap-2 px-4 py-3 text-sm"><span className={row.submission_status === "accepted" ? "font-semibold text-emerald-700" : "font-semibold text-rose-700"}>{STATUS_LABEL[row.submission_status]}</span><span className="text-slate-700">{LANGUAGE_LABEL[row.language as CodingLanguageKey] || row.language}, {row.public_tests_passed + row.hidden_tests_passed} of {row.public_tests_total + row.hidden_tests_total} tests</span><span className="text-slate-600">{new Date(row.created_at).toLocaleString()}</span></summary><pre className="overflow-x-auto border-t border-slate-200 p-4 font-mono text-[13px] text-slate-800">{row.submitted_code}</pre></details></li>)}</ul>;
}

function CasePicker({ count, active, onPick, mark, children }: { count: number; active: number; onPick: (i: number) => void; mark?: (i: number) => boolean | null; children?: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2">{Array.from({ length: count }, (_, i) => { const state = mark?.(i); return <button key={i} type="button" aria-pressed={active === i} onClick={() => onPick(i)} className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm ${ring} ${active === i ? "bg-slate-200 text-slate-950" : "text-slate-700 hover:bg-slate-100"}`}>{state !== undefined && state !== null && <span className={`size-2 rounded-full ${state ? "bg-emerald-500" : "bg-rose-500"}`} />}Case {i + 1}{state === undefined || state === null ? "" : <span className="sr-only">{state ? "passed" : "failed"}</span>}</button>; })}{children}</div>;
}

function Results({ panel, problem }: { panel: Panel; problem: PublicProblem }) {
  const [active, setActive] = useState(0);
  const inputs = (args: Json[]) => <Value label="Input">{problem.params.map((p, i) => `${p.name} = ${show(args[i])}`).join("\n")}</Value>;
  if (panel.kind === "idle") return <p className="text-sm text-slate-600">Run your code to see results here.</p>;
  if (panel.kind === "busy") return <p role="status" className="flex items-center gap-2 text-sm text-slate-800"><LoaderCircle size={16} className="animate-spin" />{panel.text}</p>;
  if (panel.kind === "error") return <p role="alert" className="text-sm leading-6 text-amber-800">{panel.text}{panel.signIn && <> <Link href={`/login?next=/coding-practice/${problem.slug}`} className="underline underline-offset-4">Sign in</Link></>}</p>;
  if (panel.kind === "fatal") return <div role="alert"><p className="font-semibold text-rose-700">Your code did not start</p><pre className="mt-2 whitespace-pre-wrap break-words font-mono text-[13px] text-rose-800">{panel.text}</pre></div>;
  if (panel.kind === "submit") {
    const r = panel.result, ok = r.status === "accepted";
    return <div className="space-y-4" role="status">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1"><p className={`text-xl font-bold ${ok ? "text-emerald-700" : "text-rose-700"}`}>{STATUS_LABEL[r.status]}</p><p className="text-sm text-slate-700">{r.passed} of {r.total} tests passed{r.runtimeMs !== null ? `, ${r.runtimeMs} ms in total` : ""}</p></div>
      <div className="flex gap-1" aria-hidden>{Array.from({ length: r.total }, (_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${ok || i < r.passed ? "bg-emerald-500" : "bg-slate-200"}`} />)}</div>
      {r.note && <p className="text-sm text-amber-800">{r.note}</p>}
      {r.failure && (r.status === "compile_error" ? <pre className="whitespace-pre-wrap break-words font-mono text-[13px] text-rose-800">{r.failure.error}</pre> : <><p className="text-sm font-semibold text-slate-950">First test that failed</p>{inputs(r.failure.args)}{r.failure.error ? <Value label="Error" tone="text-rose-800">{r.failure.error}</Value> : <Value label="Your result" tone="text-rose-800">{show(r.failure.actual)}</Value>}<Value label="Expected" tone="text-emerald-800">{show(r.failure.expected)}</Value></>)}
    </div>;
  }
  const at = Math.min(active, panel.cases.length - 1), item = panel.cases[at];
  if (!item) return null;
  const judged = panel.cases.filter((c) => c.passed !== null), good = judged.filter((c) => c.passed).length;
  return <div className="space-y-4">
    <p role="status" className={`font-semibold ${good === judged.length ? "text-emerald-700" : "text-rose-700"}`}>{good} of {judged.length} cases passed</p>
    <CasePicker count={panel.cases.length} active={at} onPick={setActive} mark={(i) => panel.cases[i].passed} />
    {inputs(item.args)}
    {item.output.error ? <Value label={item.output.timedOut ? "Too slow" : "Error"} tone="text-rose-800">{item.output.error}</Value> : <Value label="Your result" tone={item.passed === false ? "text-rose-800" : "text-emerald-800"}>{show(item.output.value)}</Value>}
    {item.expected !== undefined && <Value label="Expected">{show(item.expected)}</Value>}
    {item.output.logs && <Value label="Printed by your code">{item.output.logs}</Value>}
  </div>;
}

function CodePane({ problem, timed, onSubmitted }: { problem: PublicProblem; timed: { id: string } | null; onSubmitted: (result: SubmitResult) => void }) {
  const [language, setLanguage] = useState<CodingLanguageKey>(() => { const saved = read("ix:code:language") as CodingLanguageKey | null; return saved && LANGUAGE_LABEL[saved] && (isBrowserLanguage(saved) || supportsLanguage(problem, saved)) ? saved : "javascript"; });
  const draftKey = `ix:code:${timed?.id || "practice"}:${problem.slug}:${language}`;
  const [code, setCode] = useState(() => read(draftKey) ?? starterFor(problem, language));
  const [serverLanguages, setServerLanguages] = useState<string[]>([]);
  const [inputs, setInputs] = useState<string[][]>(() => [...problem.examples, ...problem.samples].map(([args]) => args.map((v) => JSON.stringify(v))));
  const [active, setActive] = useState(0);
  const [tab, setTab] = useState<"cases" | "result">("cases");
  const [panel, setPanel] = useState<Panel>({ kind: "idle" });
  const [split, setSplit] = useState(58);
  const box = useRef<HTMLDivElement>(null);
  const runner = useRef<CodeRunner | null>(null);
  const actions = useRef({ run: () => {}, submit: () => {} });
  const busy = panel.kind === "busy";

  useEffect(() => () => { runner.current?.dispose(); runner.current = null; }, []);
  useEffect(() => { if (language === "python") (runner.current ??= new CodeRunner()).warmPython(); }, [language]);
  useEffect(() => { const c = new AbortController(); api<{ languages: string[] }>("languages", { signal: c.signal, cached: true }).then((value) => setServerLanguages(value.languages)).catch(() => {}); return () => c.abort(); }, []);

  const choices = (Object.keys(LANGUAGE_LABEL) as CodingLanguageKey[]).filter((key) => isBrowserLanguage(key) || key === language || (serverLanguages.includes(key) && supportsLanguage(problem, key)));
  const edit = (value: string) => { setCode(value); write(draftKey, value); };
  const switchTo = (next: CodingLanguageKey) => { setLanguage(next); write("ix:code:language", next); setCode(read(`ix:code:${timed?.id || "practice"}:${problem.slug}:${next}`) ?? starterFor(problem, next)); };
  const reset = () => { if (code === starterFor(problem, language) || confirm("Replace your code with the starting code?")) { write(draftKey, null); setCode(starterFor(problem, language)); } };
  const failure = (cause: unknown): Panel => ({ kind: "error", text: messageOf(cause), signIn: cause instanceof ApiError && cause.status === 401 });

  async function run() {
    if (busy) return;
    setTab("result");
    const cases: Json[][] = [];
    for (const [i, texts] of inputs.entries()) {
      const args: Json[] = [];
      for (const [k, param] of problem.params.entries()) { const parsed = parseValue(texts[k], param.type); if (!parsed) { setActive(i); setPanel({ kind: "error", text: `Case ${i + 1}: ${param.name} must be ${param.type === "list" ? "a list of whole numbers" : param.type === "tree" ? "a list of whole numbers and null" : `a value of type ${param.type}`}, such as ${show(problem.examples[0][0][k])}.` }); return; } args.push(parsed.value); }
      cases.push(args);
    }
    setPanel({ kind: "busy", text: "Running your cases." });
    try {
      const engine = (runner.current ??= new CodeRunner());
      let outputs: CaseOutput[];
      if (isBrowserLanguage(language)) {
        const outcome = await engine.run(language, code, problem, cases);
        if (outcome.fatal) return setPanel({ kind: "fatal", text: outcome.fatal });
        if (outcome.broken) return setPanel({ kind: "error", text: outcome.broken });
        outputs = outcome.outputs;
      } else {
        const outcome = await api<{ outputs: CaseOutput[]; compileError?: string }>("run", { body: { slug: problem.slug, language, code, cases } });
        if (outcome.compileError) return setPanel({ kind: "fatal", text: outcome.compileError });
        outputs = outcome.outputs;
      }
      // Expected answers: stored for the visible cases, computed from the reference solution for custom cases.
      const known = new Map([...problem.examples, ...problem.samples].map(([args, expected]) => [JSON.stringify(args), expected]));
      const custom = cases.filter((args) => !known.has(JSON.stringify(args)));
      if (custom.length && problem.solution) { const answers = await engine.run("javascript", problem.solution, problem, custom); answers.outputs.forEach((output, i) => { if (!output.error && output.value !== undefined) known.set(JSON.stringify(custom[i]), output.value); }); }
      setPanel({ kind: "run", cases: outputs.map((output, i) => { const expected = known.get(JSON.stringify(cases[i])); return { args: cases[i], expected, output, passed: output.error ? false : expected === undefined ? null : sameAnswer(problem, expected, output.value) }; }) });
    } catch (cause) { setPanel(failure(cause)); }
  }

  async function submit() {
    if (busy) return;
    setTab("result"); setPanel({ kind: "busy", text: "Checking all tests." });
    try {
      const body: Record<string, unknown> = { slug: problem.slug, language, code, requestId: crypto.randomUUID(), ...(timed ? { assessmentId: timed.id } : {}) };
      if (isBrowserLanguage(language)) {
        const { inputs: hidden } = await api<{ inputs: Json[][] }>(`problem/${problem.slug}`, { cached: true });
        const all = [...problem.examples.map(([args]) => args), ...hidden];
        const outcome = await (runner.current ??= new CodeRunner()).run(language, code, problem, all, (index) => setPanel({ kind: "busy", text: `Test ${index + 1} of ${all.length}` }));
        if (outcome.broken) return setPanel({ kind: "error", text: outcome.broken });
        if (outcome.fatal) body.fatal = outcome.fatal; else body.outputs = outcome.outputs.map(({ value, error, timedOut, ms }) => ({ value, error, timedOut, ms }));
      }
      const result = await api<SubmitResult>("submit", { body });
      setPanel({ kind: "submit", result }); onSubmitted(result);
      if (result.status === "accepted" && !matchMedia("(prefers-reduced-motion: reduce)").matches) void import("canvas-confetti").then(({ default: confetti }) => confetti({ particleCount: 90, spread: 75, origin: { y: 0.75 }, colors: ["#2563eb", "#10b981", "#f59e0b", "#f43f5e"] }));
    } catch (cause) { setPanel(failure(cause)); }
  }
  useEffect(() => { actions.current = { run: () => void run(), submit: () => void submit() }; });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (!(event.ctrlKey || event.metaKey)) return; if (event.key === "Enter") { event.preventDefault(); event.stopPropagation(); actions.current.submit(); } else if (event.key === "'") { event.preventDefault(); actions.current.run(); } };
    window.addEventListener("keydown", onKey, true); return () => window.removeEventListener("keydown", onKey, true);
  }, []);

  const drag = (event: React.PointerEvent) => { event.currentTarget.setPointerCapture(event.pointerId); const area = box.current!.getBoundingClientRect(); const move = (e: PointerEvent) => setSplit(Math.min(85, Math.max(20, (e.clientY - area.top) / area.height * 100))); const target = event.currentTarget as HTMLElement; target.addEventListener("pointermove", move); target.addEventListener("pointerup", () => target.removeEventListener("pointermove", move), { once: true }); };
  return <div ref={box} className="flex h-[760px] flex-col lg:h-full">
    <div className={`flex min-h-[220px] flex-col ${FRAME}`} style={{ height: `${split}%` }}>
    <div className="flex h-12 shrink-0 items-center gap-2 border-b border-slate-200 px-2">
      <label className="sr-only" htmlFor="language">Language</label>
      <select id="language" value={language} onChange={(event) => switchTo(event.target.value as CodingLanguageKey)} className={`h-9 rounded-lg border border-slate-300 bg-slate-50 px-2 text-sm text-slate-950 ${ring}`}><optgroup label="Runs in your browser">{BROWSER_LANGUAGES.map((key) => <option key={key} value={key}>{LANGUAGE_LABEL[key]}</option>)}</optgroup>{choices.some((key) => !isBrowserLanguage(key)) && <optgroup label="Runs on the code server">{choices.filter((key) => !isBrowserLanguage(key)).map((key) => <option key={key} value={key}>{LANGUAGE_LABEL[key]}</option>)}</optgroup>}</select>
      <button type="button" onClick={reset} aria-label="Reset the code" title="Reset the code" className={`grid size-9 place-items-center rounded-lg text-slate-700 hover:bg-slate-100 hover:text-slate-950 ${ring}`}><RotateCcw size={16} /></button>
      <div className="ml-auto flex gap-2">
        <button type="button" disabled={busy} onClick={() => void run()} title="Ctrl + '" className={`inline-flex h-9 items-center gap-2 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-950 hover:border-slate-500 disabled:opacity-50 ${ring}`}><Play size={15} />Run</button>
        <button type="button" disabled={busy} onClick={() => void submit()} title="Ctrl + Enter" className={`inline-flex h-9 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 ${ring}`}><Send size={15} />Submit</button>
      </div>
    </div>
    <div className="min-h-0 flex-1"><Editor key={language} height="100%" theme="interviewx" language={language} path={`${problem.slug}.${language}`} value={code} onChange={(value) => edit(value ?? "")} beforeMount={(monaco) => { monaco.editor.defineTheme("interviewx", { base: "vs", inherit: true, rules: [], colors: { "editor.background": "#ffffff", "editorGutter.background": "#ffffff", "editor.lineHighlightBackground": "#f1f5f9", "editor.lineHighlightBorder": "#00000000", "editorLineNumber.foreground": "#94a3b8", "editorLineNumber.activeForeground": "#0f172a" } }); for (const defaults of [monaco.languages.typescript?.typescriptDefaults, monaco.languages.typescript?.javascriptDefaults]) { defaults?.setDiagnosticsOptions({ noSemanticValidation: false, diagnosticCodesToIgnore: [2355, 7027, 6133, 2393, 2451] }); defaults?.setCompilerOptions({ target: 99, allowNonTsExtensions: true, strict: true, noImplicitAny: false }); defaults?.addExtraLib("declare class ListNode { val: number; next: ListNode | null; constructor(val?: number, next?: ListNode | null); }\ndeclare class TreeNode { val: number; left: TreeNode | null; right: TreeNode | null; constructor(val?: number, left?: TreeNode | null, right?: TreeNode | null); }", "nodes.d.ts"); } }} options={{ minimap: { enabled: false }, fontSize: 14, lineHeight: 22, padding: { top: 12 }, scrollBeyondLastLine: false, automaticLayout: true, tabSize: language === "javascript" || language === "typescript" ? 2 : 4, fixedOverflowWidgets: true, ariaLabel: "Code editor" }} /></div>
    </div>
    <div role="separator" aria-orientation="horizontal" aria-label="Resize the editor" tabIndex={0} onPointerDown={drag} onKeyDown={(event) => { if (event.key === "ArrowUp") setSplit((v) => Math.max(20, v - 5)); if (event.key === "ArrowDown") setSplit((v) => Math.min(85, v + 5)); }} className="group grid h-2 shrink-0 cursor-row-resize touch-none place-items-center focus-visible:outline-none"><span className="h-1 w-10 rounded-full bg-slate-300 transition-colors group-hover:bg-blue-500 group-focus-visible:bg-blue-500" /></div>
    <div className={`flex min-h-0 flex-1 flex-col ${FRAME}`}>
      <div role="tablist" aria-label="Test cases and results" className="flex h-12 shrink-0 items-center gap-1 border-b border-slate-200 px-2">{([["cases", "Test cases", FlaskConical], ["result", "Result", SquareTerminal]] as const).map(([id, label, Icon]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={tabClass(tab === id)}><Icon size={15} />{label}</button>)}<p className="ml-auto hidden pr-2 text-xs text-slate-500 xl:block">Run: Ctrl and apostrophe. Submit: Ctrl and Enter.</p></div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {tab === "result" ? <Results panel={panel} problem={problem} /> : <div className="space-y-4">
          <CasePicker count={inputs.length} active={active} onPick={setActive}>{inputs.length < MAX_CASES && <button type="button" aria-label="Add a case" onClick={() => { setInputs([...inputs, [...inputs[active]]]); setActive(inputs.length); }} className={`grid size-8 place-items-center rounded-lg text-slate-700 hover:bg-slate-100 ${ring}`}><Plus size={16} /></button>}{inputs.length > 1 && <button type="button" onClick={() => { setInputs(inputs.filter((_, i) => i !== active)); setActive(Math.max(0, active - 1)); }} className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm text-slate-600 hover:text-slate-950 ${ring}`}><X size={14} />Remove case {active + 1}</button>}</CasePicker>
          {problem.params.map((param, k) => <label key={param.name} className="block"><span className="text-sm text-slate-700">{param.name} <span className="text-slate-500">{param.type}</span></span><textarea rows={1} spellCheck={false} value={inputs[active][k]} onChange={(event) => setInputs(inputs.map((list, i) => i === active ? list.map((v, j) => j === k ? event.target.value : v) : list))} className="mt-1 block min-h-10 w-full resize-y rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-[13px] text-slate-900 outline-none [field-sizing:content] focus:border-blue-600" /></label>)}
        </div>}
      </div>
    </div>
  </div>;
}

function TestBar({ id, slug, test, setTest }: { id: string; slug: string; test: TimedTest | null; setTest: (test: TimedTest) => void }) {
  const router = useRouter();
  const [left, setLeft] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const deadline = useRef(0);
  const report = `/coding-practice/assessments?id=${id}`;
  useEffect(() => { const c = new AbortController(); api<{ tests: TimedTest[]; serverNow: number }>(`assessment?id=${id}`, { signal: c.signal }).then(({ tests: [found], serverNow }) => { if (found.status !== "in_progress") { router.replace(report); return; } deadline.current = Date.now() + Date.parse(found.deadlineAt) - serverNow; setTest(found); }).catch((cause) => { if (!c.signal.aborted) setError(messageOf(cause)); }); return () => c.abort(); }, [id, report, router, setTest]);
  useEffect(() => { if (!test) return; const tick = () => { const seconds = (deadline.current - Date.now()) / 1000; setLeft(seconds); if (seconds <= 0) router.replace(report); }; const first = setTimeout(tick, 0), timer = setInterval(tick, 500); return () => { clearTimeout(first); clearInterval(timer); }; }, [test, report, router]);
  const finish = async () => { if (!confirm("Finish the test now? You cannot submit after that.")) return; setBusy(true); try { await api("assessment", { method: "PATCH", body: { id } }); router.push(report); } catch (cause) { setError(messageOf(cause)); setBusy(false); } };
  return <div className="flex shrink-0 flex-wrap items-center gap-3 px-2 py-0.5">
    <nav aria-label="Problems in this test" className="flex flex-wrap gap-1.5">{test?.slugs.map((item, i) => { const result = test.results[item]; return <Link key={item} href={`/coding-practice/${item}?assessmentId=${id}`} aria-current={item === slug ? "page" : undefined} title={catalogItem(item)?.title} className={`grid h-8 min-w-8 place-items-center rounded-lg border px-2 text-sm font-semibold ${ring} ${result?.status === "accepted" ? "border-emerald-600 bg-emerald-50 text-emerald-800" : result ? "border-amber-500 text-amber-800" : "border-slate-300 text-slate-800"} ${item === slug ? "outline-2 outline-offset-2 outline-slate-900" : ""}`}>{i + 1}</Link>; })}</nav>
    {error && <p role="alert" className="text-sm text-amber-800">{error}</p>}
    <p className={`ml-auto font-mono text-lg font-semibold tabular-nums ${left !== null && left < 300 ? "text-rose-700" : "text-slate-950"}`}><span className="sr-only">Time left </span>{left === null ? "--:--" : clock(left)}</p>
    <button type="button" disabled={busy} onClick={() => void finish()} className={`rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-950 hover:border-slate-500 disabled:opacity-50 ${ring}`}>Finish test</button>
  </div>;
}

export default function Workspace({ problem, assessmentId }: { problem: PublicProblem; assessmentId?: string }) {
  const mounted = useMounted();
  const [test, setTest] = useState<TimedTest | null>(null);
  const [width, setWidth] = useState(42);
  const box = useRef<HTMLDivElement>(null);
  const at = catalogItem(problem.slug)!.number - 1;
  const onSubmitted = useCallback((result: SubmitResult) => setTest((current) => { if (!current) return current; const old = current.results[problem.slug]; return old && old.passed >= result.passed ? current : { ...current, results: { ...current.results, [problem.slug]: { status: result.status, passed: result.passed, total: result.total } } }; }), [problem.slug]);
  const drag = (event: React.PointerEvent) => { const target = event.currentTarget as HTMLElement; target.setPointerCapture(event.pointerId); const area = box.current!.getBoundingClientRect(); const move = (e: PointerEvent) => setWidth(Math.min(70, Math.max(22, (e.clientX - area.left) / area.width * 100))); target.addEventListener("pointermove", move); target.addEventListener("pointerup", () => target.removeEventListener("pointermove", move), { once: true }); };
  const step = (offset: number, label: string, icon: ReactNode) => { const item = CATALOG[at + offset]; return item ? <Link href={`/coding-practice/${item.slug}`} aria-label={`${label}: ${item.title}`} title={item.title} className={`grid size-8 place-items-center rounded-lg text-slate-700 hover:bg-slate-100 hover:text-slate-950 ${ring}`}>{icon}</Link> : null; };
  return <div className="flex flex-col gap-2 p-2 lg:h-[calc(100dvh-4.1rem)] lg:min-h-[560px]">
    {assessmentId ? <TestBar id={assessmentId} slug={problem.slug} test={test} setTest={setTest} /> : <div className="flex shrink-0 items-center gap-1 px-1"><Link href="/coding-practice" className={`inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-slate-700 hover:text-slate-950 ${ring}`}><List size={16} />All problems</Link>{step(-1, "Previous", <ChevronLeft size={18} />)}{step(1, "Next", <ChevronRight size={18} />)}<span className="ml-1 text-sm tabular-nums text-slate-600">{at + 1} of {CATALOG.length}</span></div>}
    <div ref={box} className="flex min-h-0 flex-1 flex-col lg:flex-row" style={{ ["--left" as string]: `${width}%` }}>
      <section className={`min-h-0 ${FRAME} lg:w-[var(--left)]`}><Description problem={problem} timed={Boolean(assessmentId)} /></section>
      <div role="separator" aria-orientation="vertical" aria-label="Resize the problem text" tabIndex={0} onPointerDown={drag} onKeyDown={(event) => { if (event.key === "ArrowLeft") setWidth((v) => Math.max(22, v - 4)); if (event.key === "ArrowRight") setWidth((v) => Math.min(70, v + 4)); }} className="group hidden w-2 shrink-0 cursor-col-resize touch-none place-items-center focus-visible:outline-none lg:grid"><span className="h-10 w-1 rounded-full bg-slate-300 transition-colors group-hover:bg-blue-500 group-focus-visible:bg-blue-500" /></div>
      <section className="mt-2 min-h-0 min-w-0 flex-1 lg:mt-0">{mounted ? <CodePane problem={problem} timed={assessmentId ? { id: assessmentId } : null} onSubmitted={onSubmitted} /> : <p className="p-5 text-sm text-slate-600">Loading the editor.</p>}</section>
    </div>
  </div>;
}
