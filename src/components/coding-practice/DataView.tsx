import type { Json, ValueType } from "@/lib/coding-practice/types";

const text = (value: Json) => value === null ? "" : typeof value === "string" ? value : JSON.stringify(value);
const isFlat = (value: Json): value is Json[] => Array.isArray(value) && value.every((item) => !Array.isArray(item));

/** Positions of the nodes of a tree that is written level by level, with null for a missing child. */
function treeNodes(values: Json[]) {
  type Node = { value: Json; depth: number; x: number; left?: Node; right?: Node };
  if (!values.length || values[0] === null) return null;
  const root: Node = { value: values[0], depth: 0, x: 0 }, queue = [root], nodes = [root];
  let i = 1;
  for (const node of queue) for (const side of ["left", "right"] as const) {
    if (i >= values.length) break;
    const value = values[i++];
    if (value !== null) { const child: Node = { value, depth: node.depth + 1, x: 0 }; node[side] = child; queue.push(child); nodes.push(child); }
  }
  // In-order position keeps left children left of their parent.
  let next = 0;
  const place = (node?: Node) => { if (!node) return; place(node.left); node.x = next++; place(node.right); };
  place(root);
  return { root, nodes, width: next, depth: Math.max(...nodes.map((node) => node.depth)) + 1 };
}

function Tree({ values }: { values: Json[] }) {
  const tree = treeNodes(values);
  if (!tree || tree.nodes.length > 31) return null;
  const stepX = 34, stepY = 50, at = (node: { x: number; depth: number }) => [node.x * stepX + 20, node.depth * stepY + 20] as const;
  const width = tree.width * stepX + 8, height = tree.depth * stepY - 8;
  return <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className="max-w-full" aria-hidden>
    {tree.nodes.flatMap((node) => [node.left, node.right].flatMap((child) => { if (!child) return []; const [x1, y1] = at(node), [x2, y2] = at(child); return [<line key={`${x1}-${x2}-${y2}`} x1={x1} y1={y1} x2={x2} y2={y2} className="stroke-slate-400" strokeWidth={1.5} />]; }))}
    {tree.nodes.map((node, i) => { const [x, y] = at(node); return <g key={i}><circle cx={x} cy={y} r={16} className="fill-white stroke-slate-400" strokeWidth={1.5} /><text x={x} y={y + 4} textAnchor="middle" className="fill-slate-900 font-mono text-[12px]">{text(node.value)}</text></g>; })}
  </svg>;
}

const cell = "grid h-9 min-w-9 place-items-center border border-slate-300 bg-white px-2 font-mono text-[13px] text-slate-950";

/** A small drawing of a value: array cells with positions, a grid, linked nodes or a tree. Null when text says it better. */
export default function DataView({ type, value }: { type: ValueType; value: Json }) {
  if (!Array.isArray(value) || !value.length) return null;
  if (type === "tree") return <div className="overflow-x-auto py-1"><Tree values={value} /></div>;
  if (type === "list") return value.length > 12 ? null : <div className="flex flex-wrap items-center gap-y-2 py-1" aria-hidden>{value.map((item, i) => <span key={i} className="flex items-center"><span className={`${cell} rounded-lg`}>{text(item)}</span><svg width="26" height="10" className="stroke-slate-400" fill="none" strokeWidth={1.5}><path d="M3 5h18M17 1.5 21 5l-4 3.5" /></svg></span>)}<span className="font-mono text-[13px] text-slate-600">null</span></div>;
  if (isFlat(value)) {
    if (value.length > 16 || value.some((item) => text(item).length > 8)) return null;
    return <div className="flex flex-wrap gap-y-1 py-1" aria-hidden>{value.map((item, i) => <span key={i} className="-ml-px text-center first:ml-0"><span className={cell}>{text(item)}</span><span className="font-mono text-[11px] text-slate-500">{i}</span></span>)}</div>;
  }
  const rows = value as Json[][], columns = Array.isArray(rows[0]) ? rows[0].length : 0;
  if (columns < 3 || columns > 10 || rows.length < 2 || rows.length > 10 || !rows.every((row) => isFlat(row) && row.length === columns)) return null;
  return <div className="overflow-x-auto py-1" aria-hidden><div className="inline-grid" style={{ gridTemplateColumns: `repeat(${columns}, auto)` }}>{rows.flatMap((row, r) => row.map((item, k) => <span key={`${r}-${k}`} className={`${cell} -mb-px -mr-px`}>{text(item)}</span>))}</div></div>;
}
