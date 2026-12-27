import type { InterviewReportRecord } from "@/lib/reports/report-data";
import type { SpeakingStats } from "@/lib/reports/speaking";

const MEASURES: Array<{ key: "fillersPer100" | "typicalWords" | "share"; label: string; unit: string }> = [
  { key: "fillersPer100", label: "Filler words in every 100", unit: "" },
  { key: "typicalWords", label: "Words in a typical answer", unit: "" },
  { key: "share", label: "Your part of the words", unit: "%" },
];
const WIDTH = 260, HEIGHT = 72, EDGE = 10;
const day = (value: string) => new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" }).format(new Date(value));

function Line({ points, unit, label }: { points: Array<{ id: string; date: string; value: number }>; unit: string; label: string }) {
  const values = points.map(({ value }) => value), low = Math.min(...values), high = Math.max(...values), range = high - low || 1;
  const at = points.map((point, index) => ({ ...point, x: EDGE + index * (WIDTH - EDGE * 2) / (points.length - 1), y: high === low ? HEIGHT / 2 : EDGE + (high - point.value) / range * (HEIGHT - EDGE * 2) }));
  return <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="mt-3 w-full overflow-visible" role="img" aria-label={`${label}: ${points.map(({ date, value }) => `${day(date)} ${value}${unit}`).join(", ")}`}>
    <path d={at.map(({ x, y }, index) => `${index ? "L" : "M"}${x},${y}`).join("")} fill="none" stroke="var(--color-series-1)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    {at.map(({ id, date, value, x, y }, index) => <g key={id}><circle cx={x} cy={y} r={index === at.length - 1 ? 5 : 4} fill={index === at.length - 1 ? "var(--color-series-1)" : "var(--color-panel)"} stroke="var(--color-series-1)" strokeWidth="2" /><circle cx={x} cy={y} r="13" fill="transparent"><title>{`${day(date)}: ${value}${unit}`}</title></circle></g>)}
  </svg>;
}

/** How speaking changed over the latest interviews. Each number has its own scale, so each has its own chart. */
export default function SpeakingTrend({ reports }: { reports: InterviewReportRecord[] }) {
  const spoken = reports.filter((report): report is InterviewReportRecord & { speaking: SpeakingStats } => Boolean(report.speaking)).slice(0, 10).reverse();
  if (!spoken.length) return null;
  const last = spoken.at(-1)!;
  return <section className="mt-5 rounded-2xl border border-line bg-panel p-5 shadow-sm">
    <h2 className="font-semibold text-ink">How you speak</h2>
    <p className="mt-1 text-sm text-soft">{spoken.length === 1 ? "From your first interview with enough speech. The next one shows what changed." : `From your last ${spoken.length} interviews with enough speech, oldest on the left.`}</p>
    <div className="mt-5 grid gap-x-10 gap-y-7 sm:grid-cols-3">{MEASURES.map(({ key, label, unit }) => { const now = last.speaking[key], first = spoken[0].speaking[key]; return <div key={key}>
      <p className="text-sm text-soft">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums text-ink">{now}{unit}{spoken.length > 1 && <span className="ml-2 text-sm font-normal text-soft">{now === first ? "no change" : `was ${first}${unit}`}</span>}</p>
      {spoken.length > 1 && <Line label={label} unit={unit} points={spoken.map((report) => ({ id: report.id, date: report.date, value: report.speaking[key] }))} />}
    </div>; })}</div>
  </section>;
}
