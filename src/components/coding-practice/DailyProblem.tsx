import Link from "next/link";
import { connection } from "next/server";
import { CalendarDays } from "lucide-react";
import { getProblem } from "@/lib/coding-practice/bank";
import { CATALOG } from "@/lib/coding-practice/catalog";
import { LEVEL_TEXT, show } from "./client";
import { Rich } from "./Statement";

const FRAME = "flex min-h-[340px] flex-col rounded-2xl border border-slate-200 bg-white";
const DAILY = CATALOG.filter((item) => item.level !== "Hard");

const today = () => Math.floor(Date.now() / 86_400_000);

export function DailyFrame() { return <div className={FRAME} aria-hidden />; }

/** The same problem for everybody on one day (UTC). The step is prime, so each problem comes once before any repeats. */
export default async function DailyProblem() {
  await connection();
  const item = DAILY[today() * 7919 % DAILY.length], problem = await getProblem(item.slug);
  if (!problem) return <DailyFrame />;
  const [args, expected] = problem.examples[0];
  return <section aria-labelledby="daily" className={FRAME}>
    <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3 text-sm text-slate-700"><h2 id="daily" className="inline-flex items-center gap-2 font-medium"><CalendarDays size={16} className="text-blue-700" />Problem of the day</h2><span className={LEVEL_TEXT[item.level]}>{item.level}</span></div>
    <div className="flex flex-1 flex-col px-5 pb-5 pt-4">
      <p className="text-xl font-semibold text-slate-950">{item.title}</p>
      <p className="mt-2 line-clamp-3 leading-7 text-slate-700"><Rich text={problem.statement} /></p>
      <div className="mt-4 space-y-1 overflow-hidden rounded-lg bg-slate-50 px-4 py-3 font-mono text-[13px] leading-6">
        {problem.params.slice(0, 3).map((param, i) => <p key={param.name} className="truncate text-slate-800"><span className="text-slate-600">{param.name} = </span>{show(args[i])}</p>)}
        <p className="truncate text-emerald-700"><span className="text-slate-600">returns </span>{show(expected)}</p>
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5"><p className="text-sm text-slate-700">Aim for <span className="font-mono text-slate-900">{problem.time}</span> time</p><Link href={`/coding-practice/${item.slug}`} className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">Solve it</Link></div>
    </div>
  </section>;
}
