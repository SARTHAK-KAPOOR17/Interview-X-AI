"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useInterview } from "@/context/InterviewContext";
import {
  Compass,
  CheckCircle2,
  Circle,
  Clock,
  BookOpen,
  Terminal,
  Zap,
  ArrowRight,
  Sparkles,
  AlertTriangle,
  Award,
  Video,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";

interface RoadmapItem {
  id: string;
  title: string;
  phase: number;
  category: string;
  difficulty: "Hard" | "Extreme" | "Principal";
  estimatedHours: number;
  format: "Hands-on Lab" | "RFC Whitepaper" | "Mock Crisis Drill";
  description: string;
  completed: boolean;
}

export default function PersonalizedRoadmapPage() {
  const { resume, selectedRole } = useInterview();

  const [items, setItems] = useState<RoadmapItem[]>([
    {
      id: "rm-1",
      title: "Envoy SDS Dual-Trust Certificate Rotation",
      phase: 1,
      category: "Truth Map Remediation",
      difficulty: "Hard",
      estimatedHours: 2.5,
      format: "Hands-on Lab",
      description: "Master zero-downtime certificate rollover in Kubernetes service meshes without resetting live gRPC keep-alive streams.",
      completed: true,
    },
    {
      id: "rm-2",
      title: "Raft Consensus Split-Brain Invariants",
      phase: 1,
      category: "Truth Map Remediation",
      difficulty: "Principal",
      estimatedHours: 3.0,
      format: "RFC Whitepaper",
      description: "Deep dive into Diego Ongaro's Raft thesis on leader lease safety, asymmetric network partitions, and pre-vote phases.",
      completed: false,
    },
    {
      id: "rm-3",
      title: "High-Scale GPU Vector Quantization (SQ8 vs HNSW)",
      phase: 2,
      category: "Architectural Depth",
      difficulty: "Extreme",
      estimatedHours: 4.0,
      format: "Hands-on Lab",
      description: "Derive memory formulas and latency trade-offs for 50M+ vector indexes running on memory-constrained GPU clusters.",
      completed: false,
    },
    {
      id: "rm-4",
      title: "Cascading P0 Thread Pool Starvation Drills",
      phase: 2,
      category: "Incident Command",
      difficulty: "Extreme",
      estimatedHours: 2.0,
      format: "Mock Crisis Drill",
      description: "Practice sub-60s incident mitigation with interactive Envoy ingress shedding and dynamic connection pool jitter.",
      completed: true,
    },
    {
      id: "rm-5",
      title: "Executive Cross-Functional Negotiation Under Outage Stress",
      phase: 3,
      category: "Leadership Acumen",
      difficulty: "Hard",
      estimatedHours: 1.5,
      format: "RFC Whitepaper",
      description: "How Staff and Principal engineers align with VP of Product and Finance during multi-million dollar SLA breaches.",
      completed: false,
    },
  ]);

  const toggleComplete = (id: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item))
    );
  };

  const completedCount = items.filter((i) => i.completed).length;
  const progressPercent = Math.round((completedCount / items.length) * 100);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top Banner */}
      <div className="relative rounded-3xl bg-gradient-to-r from-[#0c1432] via-[#091024] to-[#141940] border border-cyan-500/30 p-6 sm:p-10 shadow-2xl">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Badge variant="cyan">AI-SYNTHESIZED SKILL ACCELERATOR</Badge>
              <Badge variant="violet">ESTIMATED: 14 DAYS TO PEAK L6</Badge>
            </div>
            <h1 className="text-3xl font-extrabold text-white flex items-center gap-2">
              <Compass className="w-8 h-8 text-cyan-400" />
              Adaptive Learning Roadmap: {resume.candidateName}
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
              Curated specifically to address the architectural ambiguities and partial depth areas identified during your simulation for{" "}
              <span className="text-white font-semibold">{selectedRole.title}</span>.
            </p>
          </div>

          {/* Progress Box */}
          <div className="w-full lg:w-72 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shrink-0 space-y-3">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-white">Roadmap Completion</span>
              <span className="font-mono text-cyan-400 font-bold">{progressPercent}%</span>
            </div>
            <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-cyan-400 to-violet-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-400 font-mono flex justify-between">
              <span>{completedCount} of {items.length} Modules Finished</span>
              <span className="text-emerald-400">+8.5 pts estimated</span>
            </div>
          </div>
        </div>
      </div>

      {/* Roadmap Items by Phase */}
      {[1, 2, 3].map((phaseNum) => {
        const phaseItems = items.filter((i) => i.phase === phaseNum);
        const phaseTitles = [
          "Phase 1: Resume Truth Map Remediation (Highest Yield)",
          "Phase 2: High-Concurrency & System Failure Mastery",
          "Phase 3: Executive Composure & Strategic Incidents",
        ];

        return (
          <div key={phaseNum} className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-xs font-mono font-bold text-cyan-400">
                0{phaseNum}
              </div>
              <h2 className="text-lg font-bold text-white">{phaseTitles[phaseNum - 1]}</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {phaseItems.map((item) => (
                <div
                  key={item.id}
                  className={`p-5 rounded-2xl border transition-all duration-200 flex flex-col justify-between ${
                    item.completed
                      ? "bg-slate-900/40 border-slate-800/80 opacity-75"
                      : "bg-[#090e24] border-cyan-500/20 hover:border-cyan-500/40 shadow-lg"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <Badge variant="cyan">{item.format}</Badge>
                        <Badge variant="default">{item.difficulty}</Badge>
                      </div>

                      <button
                        onClick={() => toggleComplete(item.id)}
                        className="text-xs flex items-center gap-1.5 font-mono cursor-pointer transition-colors"
                      >
                        {item.completed ? (
                          <span className="text-emerald-400 flex items-center gap-1">
                            <CheckCircle2 className="w-4 h-4" /> Finished
                          </span>
                        ) : (
                          <span className="text-slate-400 hover:text-white flex items-center gap-1">
                            <Circle className="w-4 h-4" /> Mark Complete
                          </span>
                        )}
                      </button>
                    </div>

                    <div>
                      <h3
                        className={`text-base font-bold ${
                          item.completed ? "line-through text-slate-400" : "text-white"
                        }`}
                      >
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-300 leading-relaxed mt-1">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-4 mt-4 border-t border-slate-800/80 text-xs">
                    <span className="text-slate-400 font-mono flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-cyan-400" />
                      {item.estimatedHours} hrs estimated
                    </span>

                    <Link href="/interview/crisis-simulation">
                      <Button variant="ghost" size="sm" className="text-xs text-cyan-400 hover:text-cyan-300">
                        Launch Practice Module &rarr;
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {/* Retake Simulation CTA */}
      <div className="p-8 rounded-3xl bg-gradient-to-r from-cyan-950/40 via-blue-950/40 to-violet-950/40 border border-cyan-500/30 text-center space-y-4">
        <h3 className="text-xl font-bold text-white">Finished Your Roadmap Preparation?</h3>
        <p className="text-xs text-slate-300 max-w-md mx-auto">
          Take another simulated round with Dr. Elena Vance and Marcus Chen to verify your updated Truth Map index.
        </p>
        <div className="pt-2">
          <Link href="/resume-analysis">
            <Button variant="gradient" size="lg" className="px-8">
              <Sparkles className="w-4 h-4 mr-1.5" />
              Retake AI Interview Simulation &rarr;
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
