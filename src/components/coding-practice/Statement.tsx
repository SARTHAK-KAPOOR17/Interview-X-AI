import type { PublicProblem, ValueType } from "@/lib/coding-practice/types";
import { LEVEL_TEXT, show } from "./client";
import DataView from "./DataView";

/** Text with `code` marks. */
export function Rich({ text }: { text: string }) {
  return <>{text.split("`").map((part, i) => i % 2 ? <code key={i} className="rounded bg-raised px-1.5 py-0.5 font-mono text-[0.88em] text-beam">{part}</code> : part)}</>;
}

export const TYPE_TEXT: Record<ValueType, string> = {
  int: "whole number", double: "decimal number", bool: "true or false", string: "text",
  "int[]": "list of whole numbers", "double[]": "list of decimal numbers", "bool[]": "list of true and false", "string[]": "list of texts",
  "int[][]": "list of lists of whole numbers", "string[][]": "list of lists of texts",
  list: "linked list of whole numbers", tree: "binary tree, written level by level, with null for a missing child",
};

/** "Return 0 if there is none" is a rule, not the task. */
const asks = (sentence: string) => /\b(return|decide)\b/i.test(sentence) && !/^Return (0|-1|an empty \w+|`\[[^`]*`) if\b/.test(sentence);
const isTask = (sentence: string) => /^(Return|Decide|Find|Count|Compute|Give|Sort|Remove|Reverse|Move|Merge|Rotate|Write|Build|Split|Convert|Check)\b/.test(sentence);
/** Puts the background first and the actual task in its own paragraph. */
function split(statement: string) {
  const sentences = statement.match(/[^.?!]+(?:[.?!](?!\s+[A-Z`]|$)[^.?!]*)*[.?!]*\s*/g)?.map((item) => item.trim()).filter(Boolean) || [statement];
  const wanted = sentences.findIndex(asks), at = wanted < 0 ? sentences.findIndex(isTask) : wanted;
  if (at < 0) return { background: "", task: statement, rules: "" };
  return { background: sentences.slice(0, at).join(" "), task: sentences[at], rules: sentences.slice(at + 1).join(" ") };
}
/** Limits written like code, for example 1 ≤ nums.length ≤ 100. */
const isFormula = (line: string) => /[≤<=]/.test(line);

const heading = "mt-8 text-base font-semibold text-ink";
const label = "w-16 shrink-0 text-sm text-soft";

export default function Statement({ problem }: { problem: PublicProblem }) {
  const { background, task, rules } = split(problem.statement);
  return <article className="max-w-[78ch]">
    <h1 className="text-2xl font-bold tracking-tight text-ink">{problem.title}</h1>
    <div className="mt-3 flex flex-wrap items-center gap-2 text-sm"><span className={`rounded-full bg-raised px-2.5 py-0.5 font-medium ${LEVEL_TEXT[problem.level]}`}>{problem.level}</span>{problem.topics.map((topic) => <span key={topic} className="rounded-full bg-raised px-2.5 py-0.5 text-soft">{topic}</span>)}</div>
    <p className="mt-3 text-sm text-soft">Aim for <span className="font-mono text-ink">{problem.time}</span> time and <span className="font-mono text-ink">{problem.space}</span> extra space.</p>

    <div className="mt-6 space-y-4 text-[16px] leading-7 text-ink">
      {background && <p><Rich text={background} /></p>}
      <p className="font-medium text-ink"><Rich text={task} /></p>
      {rules && <p><Rich text={rules} /></p>}
    </div>

    {problem.examples.map(([args, expected], i) => <section key={i}>
      <h2 className={heading}>Example {i + 1}</h2>
      <div className="mt-3 space-y-3 rounded-xl border border-line bg-well p-4">
        <div className="flex gap-3"><p className={label}>Input</p><div className="min-w-0 flex-1 space-y-2">{problem.params.map((param, k) => <div key={param.name}><p className="break-words font-mono text-[13.5px] leading-6 text-ink"><span className="text-soft">{param.name} = </span>{show(args[k])}</p><DataView type={param.type} value={args[k]} /></div>)}</div></div>
        <div className="flex gap-3 border-t border-line pt-3"><p className={label}>Output</p><div className="min-w-0 flex-1"><p className="break-words font-mono text-[13.5px] font-semibold leading-6 text-good">{show(expected)}</p>{(problem.result === "tree" || problem.result === "list" || problem.result === "int[][]") && <DataView type={problem.result} value={expected} />}</div></div>
        {i === 0 && problem.why && <div className="flex gap-3 border-t border-line pt-3"><p className={label}>Why</p><p className="min-w-0 flex-1 text-[15px] leading-7 text-ink"><Rich text={problem.why} /></p></div>}
      </div>
    </section>)}

    <h2 className={heading}>What your function gets</h2>
    <dl className="mt-3 divide-y divide-line rounded-xl border border-line">
      {problem.params.map((param) => <div key={param.name} className="grid gap-x-4 gap-y-1 px-4 py-3 sm:grid-cols-[minmax(80px,auto)_minmax(0,1fr)]"><dt className="font-mono text-[14px] font-semibold text-beam">{param.name}</dt><dd className="text-sm leading-6 text-ink">{TYPE_TEXT[param.type]}</dd></div>)}
    </dl>
    <h2 className={heading}>What it returns</h2>
    <p className="mt-2 text-[15px] leading-7 text-ink">A {TYPE_TEXT[problem.result].replace(/^true/, "value that is true")}.{problem.any === "deep" ? " Any order is accepted, also inside the inner lists." : problem.any ? " The items can be in any order." : ""}</p>
    <h2 className={heading}>Constraints</h2>
    <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px] leading-7 text-ink marker:text-faint">{problem.constraints.map((line) => <li key={line} className={isFormula(line) ? "font-mono text-[14px]" : ""}>{line}</li>)}</ul>
    <h2 className={heading}>Speed and memory</h2>
    <dl className="mt-3 grid gap-px overflow-hidden rounded-xl border border-line bg-raised sm:grid-cols-3">{[["Target time", problem.time], ["Target extra space", problem.space], ["Limit per test", "4 seconds"]].map(([name, value]) => <div key={name} className="bg-well px-4 py-3"><dt className="text-sm text-soft">{name}</dt><dd className="mt-1 font-mono text-[14px] font-semibold text-ink">{value}</dd></div>)}</dl>
    <p className="mt-2 text-sm leading-6 text-soft">An interviewer would expect the target. The tests check your answers and the time limit, so a slower solution can still pass.</p>
  </article>;
}
