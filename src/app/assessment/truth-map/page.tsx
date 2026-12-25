"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useInterview } from "@/context/InterviewContext";
import { ResumeClaim, ClaimClassification, ConsolidatedAssessment } from "@/lib/assessment/multi-agent-evaluator";
import {
  Map,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Search,
  Filter,
  ArrowRight,
  ShieldCheck,
  TrendingUp,
  Brain,
  Quote,
  Layers,
  HelpCircle,
  RefreshCw,
  ExternalLink,
  Sliders,
  Check,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";

export default function ResumeTruthMapPage() {
  const { resume, selectedRole, crisisStatus } = useInterview();
  const [activeFilter, setActiveFilter] = useState<"all" | ClaimClassification>("all");
  const [selectedClaim, setSelectedClaim] = useState<ResumeClaim | null>(null);
  const [assessment, setAssessment] = useState<ConsolidatedAssessment | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch or re-hydrate evaluated claims from multi-agent evaluator API
  const fetchAssessment = async () => {
    setIsLoading(true);
    try {
      const storedSessionId = typeof window !== "undefined" ? sessionStorage.getItem("interviewx_session_id") : null;
      const res = await fetch("/api/assessment/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: storedSessionId,
          candidateName: resume?.candidateName || "Alex Rivera",
          roleTitle: selectedRole?.title || "Staff Distributed Systems Engineer",
          resumeSummary: resume?.summary,
          crisisPerformance: {
            resolved: crisisStatus?.resolved ?? true,
            mitigationTimeSec: crisisStatus?.mitigationTimeSec || 42,
            stressScore: crisisStatus?.stressScore || 28,
          },
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setAssessment(data.assessment);
        if (data.assessment.truthMap?.length > 0) {
          setSelectedClaim(data.assessment.truthMap[0]);
        }
      }
    } catch (err) {
      console.warn("Error fetching assessment:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAssessment();
  }, []);

  const claims: ResumeClaim[] = assessment?.truthMap || [
    {
      id: "claim-1",
      claim: "Architected multi-region payment settlement engine handling 120,000 QPS with p99.9 latency under 18ms.",
      sourceCategory: "Distributed Architecture",
      linkedQuestionId: "q-raft-consensus",
      linkedQuestionText:
        "Suppose a network partition isolates 2 of your 5 broker nodes during a raft leader election. Walk me through the exact heartbeat and lease sequence that prevents split-brain writes.",
      linkedRoundName: "Core Architecture & Scalability",
      candidateAnswerEvidence:
        "Articulated Raft majority quorum calculation (3 of 5 nodes required), leader heartbeat lease expiration, and follower write rejections with NotLeaderException.",
      missingConcepts: ["Cross-region clock skew mitigation via TrueTime or Hybrid Logical Clocks"],
      demonstratedDepthScore: 97,
      status: "Demonstrated",
      evaluationRationale:
        "Candidate demonstrated authentic mastery of distributed consensus mechanics and partition tolerance. Low-level details matched production implementation reality.",
    },
    {
      id: "claim-2",
      claim: "Led zero-downtime migration of 400+ microservices to Kubernetes service mesh with strict mTLS.",
      sourceCategory: "Infrastructure & Mesh",
      linkedQuestionId: "q-mesh-mtls",
      linkedQuestionText:
        "How did you execute mTLS certificate rotation across the Envoy data plane without severing active gRPC client streams?",
      linkedRoundName: "Domain Architecture & System Design",
      candidateAnswerEvidence:
        "Candidate accurately referenced Envoy Secret Discovery Service (SDS) and graceful reload signals.",
      missingConcepts: [
        "Dual-certificate trust chain overlap configuration during staged node drains",
        "Automated CRL propagation latency mitigation",
      ],
      demonstratedDepthScore: 72,
      status: "Partially demonstrated",
      evaluationRationale:
        "Candidate possesses a clear conceptual understanding of service mesh proxies, but specific zero-drop TLS rotation plumbing appears to have been executed in tandem with the platform infrastructure team.",
    },
    {
      id: "claim-3",
      claim: "Rewrote high-concurrency order-matching engine in Rust/Go, cutting memory allocation by 68%.",
      sourceCategory: "Concurrency & Systems",
      linkedQuestionId: "q-memory-buffers",
      linkedQuestionText:
        "What lock-free data structures did you utilize to prevent cross-core cache invalidation thrashing under sustained write load?",
      linkedRoundName: "Core Architecture & Scalability",
      candidateAnswerEvidence:
        "Detailed custom circular ring buffer utilizing CPU cache-line padding (64 bytes) to eliminate false sharing, and off-heap memory pooling to bypass JVM/Go garbage collection pauses.",
      missingConcepts: ["Formal acquire/release memory barrier ordering in hardware models"],
      demonstratedDepthScore: 94,
      status: "Demonstrated",
      evaluationRationale:
        "Candidate demonstrated exceptional technical mastery of hardware CPU caches, false sharing, and off-heap memory buffering.",
    },
    {
      id: "claim-4",
      claim: "Primary incident commander for Tier-1 P0 outages, achieving 99.999% SLA across 4 quarters.",
      sourceCategory: "Engineering Leadership",
      linkedQuestionId: "q-p0-outage",
      linkedQuestionText:
        "Describe your mitigation runbook when a database connection pool starvation triggers cascading 503 errors across public ingress APIs.",
      linkedRoundName: "Crisis Response & Incident Command",
      candidateAnswerEvidence:
        "Successfully isolated downstream database overload within 42 seconds in live simulator, enabled rate-limiting shedding, and established blameless retrospective protocol.",
      missingConcepts: ["Automated circuit-breaking threshold tuning based on predictive error budgets"],
      demonstratedDepthScore: 92,
      status: "Demonstrated",
      evaluationRationale:
        "Candidate proved battle-tested composure and decisive incident triage under live simulated pressure.",
    },
    {
      id: "claim-5",
      claim: "Engineered real-time vector search pipeline indexing 50M embeddings with Sub-50ms retrieval.",
      sourceCategory: "Data & Storage",
      linkedQuestionId: "q-vector-index",
      linkedQuestionText:
        "What graph quantization and partitioning trade-offs did you evaluate when deploying HNSW indexes at that scale?",
      linkedRoundName: "Domain Architecture & System Design",
      candidateAnswerEvidence:
        "Discussed cosine similarity distance metrics and general vector indexing workflows.",
      missingConcepts: [
        "Scalar Quantization (SQ8) vs Product Quantization (PQ) memory trade-off calculations",
        "Hierarchical Navigable Small World (HNSW) parameter tuning",
      ],
      demonstratedDepthScore: 58,
      status: "Partially demonstrated",
      evaluationRationale:
        "Candidate demonstrated foundational understanding of vector search concepts, but high-scale graph quantization tuning was likely managed via off-the-shelf vector database primitives rather than custom algorithm engineering.",
    },
    {
      id: "claim-6",
      claim: "Architected multi-datacenter active-active database replication with zero data divergence.",
      sourceCategory: "Distributed Architecture",
      linkedQuestionId: "q-multi-dc-sync",
      linkedQuestionText:
        "How did your architecture resolve concurrent asynchronous write conflicts across geographically disparate datacenters?",
      linkedRoundName: "Core Architecture & Scalability",
      candidateAnswerEvidence:
        "Briefly mentioned Last-Write-Wins timestamps and CRDT concepts during opening remarks, but detailed conflict resolution mechanisms were not explored in depth due to session time constraints.",
      missingConcepts: [
        "Conflict-Free Replicated Data Types (CRDT) state vs operation convergence",
        "Vector clock causality tracking across cross-region nodes",
      ],
      demonstratedDepthScore: 40,
      status: "Not yet demonstrated",
      evaluationRationale:
        "Topic was not explored in sufficient technical detail during this interview session to conclusively verify low-level conflict resolution mechanics. Recommend a dedicated follow-up probe on distributed state convergence.",
    },
  ];

  const demonstratedCount = claims.filter((c) => c.status === "Demonstrated").length;
  const partialCount = claims.filter((c) => c.status === "Partially demonstrated").length;
  const notYetCount = claims.filter((c) => c.status === "Not yet demonstrated").length;

  const filteredClaims = claims.filter((c) => {
    if (activeFilter === "all") return true;
    return c.status === activeFilter;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top Banner: Resume Truth Map Audit Matrix */}
      <div className="relative rounded-3xl bg-gradient-to-r from-[#0c132f] via-[#091024] to-[#12163b] border border-cyan-500/30 p-6 sm:p-10 shadow-2xl overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="cyan">EVIDENCE-BASED RESUME TRUTH MAP</Badge>
              <Badge variant="emerald">
                {demonstratedCount} OF {claims.length} DEMONSTRATED
              </Badge>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white flex items-center gap-3">
              <Map className="w-8 h-8 text-cyan-400" />
              Resume Truth Map™: {resume?.candidateName || "Alex Rivera"}
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
              Every bullet point on your resume is cross-examined against your real-time interview answers. Claims are classified objectively into{" "}
              <span className="text-emerald-400 font-semibold">Demonstrated</span>,{" "}
              <span className="text-cyan-400 font-semibold">Partially demonstrated</span>, or{" "}
              <span className="text-violet-400 font-semibold">Not yet demonstrated</span>—identifying verified evidence and missing concepts without subjective assumptions.
            </p>
          </div>

          <div className="flex items-center gap-4 bg-slate-900/90 border border-cyan-500/30 rounded-2xl p-5 shrink-0 shadow-xl">
            <div className="text-center px-2">
              <div className="text-3xl font-extrabold font-mono text-emerald-400">{demonstratedCount}</div>
              <div className="text-[10px] font-mono text-slate-400 uppercase mt-1">Demonstrated</div>
            </div>
            <div className="w-[1px] h-10 bg-slate-800" />
            <div className="text-center px-2">
              <div className="text-3xl font-extrabold font-mono text-cyan-400">{partialCount}</div>
              <div className="text-[10px] font-mono text-slate-400 uppercase mt-1">Partial Depth</div>
            </div>
            <div className="w-[1px] h-10 bg-slate-800" />
            <div className="text-center px-2">
              <div className="text-3xl font-extrabold font-mono text-violet-400">{notYetCount}</div>
              <div className="text-[10px] font-mono text-slate-400 uppercase mt-1">Not Yet Probed</div>
            </div>
          </div>
        </div>

        {/* Filter Bar & Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 mt-8 pt-6 border-t border-slate-800 relative z-10">
          <div className="flex flex-wrap items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <span className="text-xs text-slate-400 font-mono">Filter by Demonstrated Status:</span>

            <button
              onClick={() => setActiveFilter("all")}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-all cursor-pointer ${
                activeFilter === "all"
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 shadow-md shadow-cyan-950/40"
                  : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
              }`}
            >
              All Claims ({claims.length})
            </button>

            <button
              onClick={() => setActiveFilter("Demonstrated")}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-all cursor-pointer ${
                activeFilter === "Demonstrated"
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/50"
                  : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
              }`}
            >
              Demonstrated ({demonstratedCount})
            </button>

            <button
              onClick={() => setActiveFilter("Partially demonstrated")}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-all cursor-pointer ${
                activeFilter === "Partially demonstrated"
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/50"
                  : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
              }`}
            >
              Partially Demonstrated ({partialCount})
            </button>

            <button
              onClick={() => setActiveFilter("Not yet demonstrated")}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-all cursor-pointer ${
                activeFilter === "Not yet demonstrated"
                  ? "bg-violet-500/20 text-violet-300 border border-violet-500/50"
                  : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
              }`}
            >
              Not Yet Demonstrated ({notYetCount})
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchAssessment}
              disabled={isLoading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-300 font-mono transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${isLoading ? "animate-spin" : ""}`} />
              <span>Re-Evaluate Matrix</span>
            </button>

            <Link href="/assessment/panel">
              <Button variant="outline" size="sm" className="text-xs cursor-pointer">
                <Brain className="w-3.5 h-3.5 mr-1 text-cyan-400" />
                Panel Deliberation
              </Button>
            </Link>

            <Link href="/assessment/report">
              <Button variant="primary" size="sm" className="text-xs cursor-pointer">
                <FileText className="w-3.5 h-3.5 mr-1" />
                Executive Report &rarr;
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Matrix Layout: Claims List (Left) & Deep Dive Drawer (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Claims List Cards */}
        <div className="lg:col-span-2 space-y-4">
          {filteredClaims.map((item) => {
            const isSelected = selectedClaim?.id === item.id;
            const statusConfig = {
              Demonstrated: {
                border: "border-emerald-500/30 hover:border-emerald-500/60",
                bg: "bg-[#080f24]",
                badge: "emerald",
                icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" />,
                label: "Demonstrated",
                scoreColor: "text-emerald-400",
              },
              "Partially demonstrated": {
                border: "border-cyan-500/30 hover:border-cyan-500/60",
                bg: "bg-[#091128]",
                badge: "cyan",
                icon: <AlertTriangle className="w-4 h-4 text-cyan-400" />,
                label: "Partially Demonstrated",
                scoreColor: "text-cyan-400",
              },
              "Not yet demonstrated": {
                border: "border-violet-500/30 hover:border-violet-500/60",
                bg: "bg-[#0e0c24]",
                badge: "default",
                icon: <HelpCircle className="w-4 h-4 text-violet-400" />,
                label: "Not Yet Demonstrated",
                scoreColor: "text-violet-400",
              },
            }[item.status];

            return (
              <div
                key={item.id}
                onClick={() => setSelectedClaim(item)}
                className={`p-5 rounded-2xl border transition-all duration-200 cursor-pointer ${statusConfig.bg} ${
                  isSelected ? "ring-2 ring-cyan-400 border-cyan-400" : statusConfig.border
                }`}
              >
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0">
                      {statusConfig.icon}
                    </div>
                    <div>
                      <span className="text-xs font-mono text-cyan-400 font-medium">{item.sourceCategory}</span>
                      <span className="mx-2 text-slate-600">•</span>
                      <span className="text-[11px] text-slate-400 font-mono">{item.linkedRoundName}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Badge variant={statusConfig.badge as any}>{statusConfig.label}</Badge>
                    <div className="flex items-center gap-1 text-xs font-mono">
                      <span className="text-slate-400">Depth:</span>
                      <span className={`font-bold ${statusConfig.scoreColor}`}>{item.demonstratedDepthScore}%</span>
                    </div>
                  </div>
                </div>

                {/* Claim Quote */}
                <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800/80 text-xs mb-3">
                  <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-0.5">
                    Resume Claim
                  </span>
                  <p className="text-white font-medium italic">&quot;{item.claim}&quot;</p>
                </div>

                {/* Candidate Evidence Snapshot */}
                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/70 text-xs space-y-1">
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="text-emerald-400 uppercase font-semibold">Demonstrated Evidence</span>
                    <span className="text-slate-500">Click to inspect breakdown &rarr;</span>
                  </div>
                  <p className="text-slate-300 line-clamp-2">{item.candidateAnswerEvidence}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Col: Deep Dive Forensic Inspection Panel */}
        <div className="space-y-4">
          {selectedClaim ? (
            <Card className="sticky top-6 p-6 border-cyan-500/30 bg-[#080d22] shadow-2xl space-y-5">
              <CardHeader className="p-0 pb-3 border-b border-slate-800">
                <div className="flex items-center justify-between">
                  <Badge variant="cyan" className="font-mono text-[10px]">
                    CLAIM AUDIT DEEP DIVE
                  </Badge>
                  <span className="text-xs font-mono text-cyan-400">ID: {selectedClaim.id}</span>
                </div>
                <CardTitle className="text-base text-white mt-2 leading-snug">
                  {selectedClaim.sourceCategory}
                </CardTitle>
                <CardDescription className="text-xs text-slate-400">
                  Linked to {selectedClaim.linkedRoundName}
                </CardDescription>
              </CardHeader>

              {/* Status & Depth Score */}
              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-mono">Demonstrated Depth Score:</span>
                  <span className="font-mono font-bold text-cyan-300 text-sm">
                    {selectedClaim.demonstratedDepthScore}%
                  </span>
                </div>
                <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      selectedClaim.status === "Demonstrated"
                        ? "bg-gradient-to-r from-emerald-500 to-cyan-400"
                        : selectedClaim.status === "Partially demonstrated"
                        ? "bg-gradient-to-r from-cyan-400 to-blue-500"
                        : "bg-gradient-to-r from-violet-500 to-slate-500"
                    }`}
                    style={{ width: `${selectedClaim.demonstratedDepthScore}%` }}
                  />
                </div>
              </div>

              {/* Linked Interview Probe */}
              <div className="space-y-1.5 text-xs">
                <span className="text-[10px] font-mono uppercase text-cyan-400 font-semibold block">
                  Linked Technical Probe Question
                </span>
                <p className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 leading-relaxed italic">
                  &quot;{selectedClaim.linkedQuestionText}&quot;
                </p>
              </div>

              {/* Spoken Evidence */}
              <div className="space-y-1.5 text-xs">
                <span className="text-[10px] font-mono uppercase text-emerald-400 font-semibold block">
                  Demonstrated Candidate Evidence
                </span>
                <p className="p-3 rounded-xl bg-slate-950 border border-emerald-500/20 text-slate-300 leading-relaxed">
                  {selectedClaim.candidateAnswerEvidence}
                </p>
              </div>

              {/* Missing Concepts / Uncovered Areas */}
              <div className="space-y-1.5 text-xs">
                <span className="text-[10px] font-mono uppercase text-amber-400 font-semibold block">
                  Missing Concepts & Uncovered Sub-topics
                </span>
                {selectedClaim.missingConcepts && selectedClaim.missingConcepts.length > 0 ? (
                  <ul className="space-y-1.5 p-3 rounded-xl bg-slate-950 border border-amber-500/20 text-slate-300">
                    {selectedClaim.missingConcepts.map((gap, i) => (
                      <li key={i} className="flex items-start gap-1.5 text-[11px]">
                        <span className="text-amber-400 font-bold">•</span>
                        <span>{gap}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-400 text-[11px]">
                    No critical conceptual omissions detected.
                  </p>
                )}
              </div>

              {/* Objective Technical Rationale */}
              <div className="space-y-1.5 text-xs">
                <span className="text-[10px] font-mono uppercase text-violet-400 font-semibold block">
                  Objective Evaluation Rationale
                </span>
                <p className="p-3 rounded-xl bg-slate-950 border border-violet-500/20 text-slate-300 text-[11px] leading-relaxed">
                  {selectedClaim.evaluationRationale}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                <span className="flex items-center gap-1">
                  <Info className="w-3.5 h-3.5 text-cyan-400" />
                  Objective Forensic Audit
                </span>
                <span className="text-emerald-400 font-mono">Zero subjective bias</span>
              </div>
            </Card>
          ) : (
            <Card className="p-8 text-center text-slate-400 border-slate-800 bg-slate-900/50">
              Select any claim on the left to inspect linked technical evidence and missing concepts.
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
