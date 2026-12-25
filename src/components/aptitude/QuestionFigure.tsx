"use client";

import { useId, useState } from "react";
import type { AptitudeData } from "@/lib/aptitude/types";

const SERIES = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"];
const WIDTH = 560;
const HEIGHT = 260;
const BASE = 216;
const TOP = 26;

function niceStep(max: number) {
  const rough = max / 4;
  const size = 10 ** Math.floor(Math.log10(rough));
  return ([1, 2, 5, 10].find((factor) => factor * size >= rough) || 10) * size;
}

function DataTable({ data }: { data: AptitudeData }) {
  const grid = data.type === "grid";
  const head = grid ? ["", ...data.columns] : [data.label, "Value"];
  const rows = grid ? data.rows : data.values.map((value) => [value]);
  return <div className="overflow-x-auto"><table className="w-full min-w-72 border-collapse text-sm tabular-nums">
    <thead><tr>{head.map((cell, index) => <th key={index} scope="col" className={`border-b-2 border-slate-300 px-3 py-2 font-semibold text-slate-700 ${index ? "text-right" : "text-left"}`}>{cell}</th>)}</tr></thead>
    <tbody>{data.labels.map((label, row) => <tr key={label} className="hover:bg-slate-50"><th scope="row" className="border-b border-slate-200 px-3 py-2 text-left font-medium text-slate-800">{label}</th>{rows[row].map((value, index) => <td key={index} className="border-b border-slate-200 px-3 py-2 text-right text-slate-700">{value}</td>)}</tr>)}</tbody>
  </table></div>;
}

function AxisChart({ data }: { data: Extract<AptitudeData, { values: number[] }> }) {
  const [active, setActive] = useState<number | null>(null);
  const step = niceStep(Math.max(...data.values));
  const max = Math.ceil(Math.max(...data.values) / step) * step;
  const left = 46;
  const band = (WIDTH - left - 10) / data.values.length;
  const x = (index: number) => left + band * (index + 0.5);
  const y = (value: number) => BASE - (value / max) * (BASE - TOP);
  return <>
    {Array.from({ length: Math.round(max / step) + 1 }, (_, index) => index * step).map((tick) => <g key={tick}><line x1={left} x2={WIDTH - 10} y1={y(tick)} y2={y(tick)} stroke={tick ? "#e8edf3" : "#94a3b8"} /><text x={left - 8} y={y(tick) + 4} textAnchor="end" fontSize="12" fill="#64748b">{tick}</text></g>)}
    {data.type === "line" && <polyline points={data.values.map((value, index) => `${x(index)},${y(value)}`).join(" ")} fill="none" stroke={SERIES[0]} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />}
    {data.values.map((value, index) => {
      const top = y(value);
      const dim = active !== null && active !== index;
      return <g key={data.labels[index]} onPointerEnter={() => setActive(index)} onPointerLeave={() => setActive(null)} opacity={dim ? 0.45 : 1} className="transition-opacity">
        <title>{`${data.labels[index]}: ${value}`}</title>
        <rect x={x(index) - band / 2} y={TOP - 20} width={band} height={BASE - TOP + 46} fill="transparent" />
        {data.type === "line"
          ? <circle cx={x(index)} cy={top} r="5" fill={SERIES[0]} stroke="#fff" strokeWidth="2" />
          : <path d={`M${x(index) - 12} ${BASE}V${top + 4}q0 -4 4 -4h16q4 0 4 4V${BASE}Z`} fill={SERIES[0]} />}
        <text x={x(index)} y={top - 10} textAnchor="middle" fontSize="13" fontWeight="600" fill="#1e293b">{value}</text>
        <text x={x(index)} y={BASE + 20} textAnchor="middle" fontSize="12" fill="#475569">{data.labels[index]}</text>
      </g>;
    })}
  </>;
}

function PieChart({ data }: { data: Extract<AptitudeData, { values: number[] }> }) {
  const [active, setActive] = useState<number | null>(null);
  const total = data.values.reduce((sum, value) => sum + value, 0);
  const point = (share: number, radius: number) => [150 + radius * Math.sin(share * 2 * Math.PI), 130 - radius * Math.cos(share * 2 * Math.PI)];
  const starts = data.values.map((_, index) => data.values.slice(0, index).reduce((sum, value) => sum + value, 0) / total);
  return <>{data.values.map((value, index) => {
    const share = value / total;
    const [x1, y1] = point(starts[index], 100);
    const [x2, y2] = point(starts[index] + share, 100);
    const [tx, ty] = point(starts[index] + share / 2, 116);
    return <g key={data.labels[index]} onPointerEnter={() => setActive(index)} onPointerLeave={() => setActive(null)} opacity={active !== null && active !== index ? 0.45 : 1} className="transition-opacity">
      <title>{`${data.labels[index]}: ${value}%`}</title>
      <path d={`M150 130L${x1} ${y1}A100 100 0 ${share > 0.5 ? 1 : 0} 1 ${x2} ${y2}Z`} fill={SERIES[index]} stroke="#fff" strokeWidth="2" />
      <text x={tx} y={ty + 4} textAnchor={tx > 156 ? "start" : tx < 144 ? "end" : "middle"} fontSize="13" fontWeight="600" fill="#1e293b">{value}%</text>
      <rect x="330" y={36 + index * 34} width="14" height="14" rx="3" fill={SERIES[index]} />
      <text x="354" y={48 + index * 34} fontSize="14" fill="#334155">{data.labels[index]}</text>
      <text x="530" y={48 + index * 34} textAnchor="end" fontSize="14" fontWeight="600" fill="#1e293b">{value}%</text>
    </g>;
  })}</>;
}

export default function QuestionFigure({ data }: { data: AptitudeData }) {
  const [asTable, setAsTable] = useState(false);
  const titleId = useId();
  const chart = data.type === "bar" || data.type === "line" || data.type === "pie";
  return <figure className="my-5 rounded-xl border border-slate-200 bg-white p-4">
    <figcaption id={titleId} className="mb-3 flex items-center justify-between gap-3 text-sm font-semibold text-slate-800">{data.title}
      {chart && <button type="button" onClick={() => setAsTable((value) => !value)} className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50">{asTable ? "Show chart" : "Show table"}</button>}
    </figcaption>
    {!chart || asTable ? <DataTable data={data} /> : <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-labelledby={titleId} className="mx-auto block w-full max-w-xl">{data.type === "pie" ? <PieChart data={data} /> : <AxisChart data={data} />}</svg>}
  </figure>;
}
