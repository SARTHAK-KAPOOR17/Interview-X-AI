"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Plus, Send, Trash2 } from "lucide-react";

type DiagramNode = { id: string; label: string; kind: "service" | "database" | "queue" | "client" };
type DiagramEdge = { id: string; from: string; to: string; label: string };
type SavedDiagram = { nodes: DiagramNode[]; edges: DiagramEdge[] };

const nodeKinds: Array<DiagramNode["kind"]> = ["client", "service", "database", "queue"];
const storageKey = (sessionId: string) => `interviewx-system-design-board:${sessionId}`;

export default function SystemDesignBoard({ sessionId, sessionToken, sendToInterviewer }: { sessionId: string; sessionToken: string; sendToInterviewer: (text: string) => boolean }) {
  const [nodes, setNodes] = useState<DiagramNode[]>([]);
  const [edges, setEdges] = useState<DiagramEdge[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [label, setLabel] = useState("");
  const [kind, setKind] = useState<DiagramNode["kind"]>("service");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [edgeLabel, setEdgeLabel] = useState("request / event");
  const [message, setMessage] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const saved = localStorage.getItem(storageKey(sessionId));
        if (saved) {
          const parsed = JSON.parse(saved) as Partial<SavedDiagram>;
          if (Array.isArray(parsed.nodes)) setNodes(parsed.nodes.filter((node) => typeof node.id === "string" && typeof node.label === "string" && nodeKinds.includes(node.kind as DiagramNode["kind"])));
          if (Array.isArray(parsed.edges)) setEdges(parsed.edges.filter((edge) => typeof edge.id === "string" && typeof edge.from === "string" && typeof edge.to === "string"));
        }
      } catch {
        setMessage("This session's saved diagram could not be restored.");
      } finally {
        setLoaded(true);
      }
    });
    return () => { active = false; };
  }, [sessionId]);

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(storageKey(sessionId), JSON.stringify({ nodes, edges }));
  }, [edges, loaded, nodes, sessionId]);

  const nodeIndex = useMemo(() => new Map(nodes.map((node, index) => [node.id, index])), [nodes]);
  const diagramSummary = useMemo(() => {
    const components = nodes.map((node) => `${node.label} (${node.kind})`);
    const connections = edges.flatMap((edge) => {
      const source = nodes.find((node) => node.id === edge.from)?.label;
      const destination = nodes.find((node) => node.id === edge.to)?.label;
      return source && destination ? [`${source} -> ${destination}${edge.label ? ` (${edge.label})` : ""}`] : [];
    });
    return `Components: ${components.length ? components.join(", ") : "none added"}. Connections: ${connections.length ? connections.join("; ") : "none added"}.`;
  }, [edges, nodes]);

  const addNode = () => {
    const cleanLabel = label.trim().slice(0, 50);
    if (!cleanLabel) return;
    if (nodes.length >= 20) { setMessage("The board supports up to 20 components."); return; }
    const id = crypto.randomUUID();
    setNodes((current) => [...current, { id, label: cleanLabel, kind }]);
    setLabel("");
    setMessage(null);
  };

  const connectNodes = () => {
    if (!from || !to || from === to) { setMessage("Choose two different components to connect."); return; }
    if (edges.some((edge) => edge.from === from && edge.to === to)) { setMessage("That connection is already on the diagram."); return; }
    if (edges.length >= 30) { setMessage("The board supports up to 30 connections."); return; }
    setEdges((current) => [...current, { id: crypto.randomUUID(), from, to, label: edgeLabel.trim().slice(0, 40) }]);
    setMessage(null);
  };

  const shareDiagram = async () => {
    if (sharing) return;
    const sent = sendToInterviewer(`The candidate has updated their system design diagram. Treat this as their proposed architecture, not as verified implementation: ${diagramSummary} Ask one focused follow-up about a meaningful design assumption, bottleneck, or failure mode. Do not provide a full solution.`);
    if (!sent) { setMessage("Connect Gemini Live before sharing the diagram."); return; }
    setSharing(true);
    setMessage("Diagram sent to the interviewer. Saving this design snapshot…");
    try {
      const response = await fetch("/api/interview/session/transcript", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionToken}` },
        body: JSON.stringify({ sessionId, speaker: "candidate", text: `Architecture diagram snapshot: ${diagramSummary}` }),
      });
      if (!response.ok) throw new Error("save failed");
      setMessage("Diagram shared with Gemini and saved to this interview transcript.");
    } catch {
      setMessage("Gemini received the diagram, but it could not be saved to the interview transcript.");
    } finally {
      setSharing(false);
    }
  };

  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" aria-labelledby="system-design-board-title">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 id="system-design-board-title" className="text-base font-semibold text-slate-950">Architecture diagram</h2><p className="mt-1 text-sm text-slate-600">Add components, connect their data flow, then share the current design for a focused follow-up.</p></div><button type="button" onClick={() => void shareDiagram()} disabled={!loaded || sharing} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"><Send size={15} />{sharing ? "Saving diagram…" : "Share with interviewer"}</button></div>

    <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto_auto]"><label className="text-xs font-medium text-slate-700">Component name<input value={label} maxLength={50} onChange={(event) => setLabel(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") addNode(); }} placeholder="e.g. API Gateway" className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></label><label className="text-xs font-medium text-slate-700">Type<select value={kind} onChange={(event) => setKind(event.target.value as DiagramNode["kind"])} className="mt-1 h-10 rounded-lg border border-slate-300 px-3 text-sm">{nodeKinds.map((item) => <option key={item} value={item}>{item}</option>)}</select></label><button type="button" onClick={addNode} className="mt-auto inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-blue-200 px-3 text-sm font-medium text-blue-700 hover:bg-blue-50"><Plus size={15} />Add component</button></div>

    <div className="mt-3 grid gap-3 md:grid-cols-[1fr_1fr_1fr_auto]"><label className="text-xs font-medium text-slate-700">From<select value={from} onChange={(event) => setFrom(event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"><option value="">Choose component</option>{nodes.map((node) => <option key={node.id} value={node.id}>{node.label}</option>)}</select></label><label className="text-xs font-medium text-slate-700">To<select value={to} onChange={(event) => setTo(event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"><option value="">Choose component</option>{nodes.map((node) => <option key={node.id} value={node.id}>{node.label}</option>)}</select></label><label className="text-xs font-medium text-slate-700">Flow label<input value={edgeLabel} maxLength={40} onChange={(event) => setEdgeLabel(event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm" /></label><button type="button" onClick={connectNodes} className="mt-auto inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"><ArrowRight size={15} />Connect</button></div>

    {message && <p role="status" className="mt-3 text-sm text-slate-600">{message}</p>}
    <div className="mt-4 min-h-52 overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-3">
      {nodes.length === 0 ? <p className="grid min-h-44 place-items-center text-sm text-slate-500">Your diagram is empty. Add a client, service, database, or queue to begin.</p> : <svg role="img" aria-label="Candidate system design diagram" viewBox={`0 0 760 ${Math.max(220, Math.ceil(nodes.length / 4) * 120)}`} className="min-w-[700px] w-full">
        <defs><marker id="system-design-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#2563eb" /></marker></defs>
        {edges.map((edge) => {
          const fromIndex = nodeIndex.get(edge.from); const toIndex = nodeIndex.get(edge.to);
          if (fromIndex === undefined || toIndex === undefined) return null;
          const x1 = 95 + (fromIndex % 4) * 185; const y1 = 52 + Math.floor(fromIndex / 4) * 120;
          const x2 = 95 + (toIndex % 4) * 185; const y2 = 52 + Math.floor(toIndex / 4) * 120;
          return <g key={edge.id}><line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#2563eb" strokeWidth="2" markerEnd="url(#system-design-arrow)" /><text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 8} textAnchor="middle" fontSize="10" fill="#334155">{edge.label}</text></g>;
        })}
        {nodes.map((node, index) => {
          const x = 20 + (index % 4) * 185; const y = 25 + Math.floor(index / 4) * 120;
          return <g key={node.id}><rect x={x} y={y} width="150" height="56" rx="10" fill="white" stroke={node.kind === "database" ? "#7c3aed" : node.kind === "queue" ? "#d97706" : "#2563eb"} strokeWidth="2" /><text x={x + 75} y={y + 24} textAnchor="middle" fontSize="12" fontWeight="600" fill="#0f172a">{node.label.slice(0, 22)}</text><text x={x + 75} y={y + 42} textAnchor="middle" fontSize="10" fill="#64748b">{node.kind}</text><foreignObject x={x + 130} y={y - 5} width="24" height="24"><button title={`Remove ${node.label}`} onClick={() => { setNodes((current) => current.filter((item) => item.id !== node.id)); setEdges((current) => current.filter((edge) => edge.from !== node.id && edge.to !== node.id)); }} className="grid h-6 w-6 place-items-center rounded-full bg-white text-slate-500 hover:text-red-600"><Trash2 size={12} /></button></foreignObject></g>;
        })}
      </svg>}
    </div>
    <p className="mt-2 text-xs text-slate-500">Saved on this device for this interview session. {nodes.length} components · {edges.length} connections.</p>
  </section>;
}
