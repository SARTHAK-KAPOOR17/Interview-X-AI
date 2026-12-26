"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useInterview } from "@/context/InterviewContext";
import { formatTime } from "@/lib/utils";
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  Clock,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Brain,
  Video,
  FileText,
  Compass,
  ArrowRight,
  Maximize2,
  ChevronRight,
  Filter,
  Flame,
  MessageSquare,
  ShieldCheck,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";

interface ReplayMarker {
  id: string;
  timeSeconds: number;
  label: string;
  speaker: string;
  type: "strength" | "hesitation" | "crisis" | "verdict";
  quote: string;
  feedback: string;
  suggestedImprovement?: string;
  rubricCriterion?: string;
}

interface TranscriptLine {
  id: string;
  timeSeconds: number;
  speaker: string;
  role: "ai" | "candidate" | "crisis";
  text: string;
  linkedFeedbackId?: string;
}

export default function InterviewReplayPage() {
  const { resume, selectedRole } = useInterview();

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(75); // 01:15
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [activeMarkerId, setActiveMarkerId] = useState<string>("m1");
  const [speakerFilter, setSpeakerFilter] = useState<string>("all");

  const totalDuration = 1800; // 30:00

  const markers: ReplayMarker[] = [
    {
      id: "m1",
      timeSeconds: 75, // 01:15
      label: "Raft Quorum Invariants",
      speaker: "Dr. Elena Vance (Software Architect)",
      type: "strength",
      quote:
        "To prevent dual-lease split-brain in Raft, we require a strict majority quorum (n/2 + 1 = 3 nodes). When 2 isolated nodes hold election, they can never reach 3 votes.",
      feedback: "Exceptional clarity on consensus invariants. Proved zero split-brain write commits under partition.",
      suggestedImprovement: "Already top-tier. Could briefly contrast with Paxos ballot numbers or Viewstamped Replication.",
      rubricCriterion: "Distributed Consensus & Partition Tolerance (97%)",
    },
    {
      id: "m2",
      timeSeconds: 295, // 04:55
      label: "Lock-Free Ring Buffer Memory Padding",
      speaker: "Marcus Chen (Tech Lead)",
      type: "strength",
      quote:
        "We implemented an off-heap ring buffer with explicit 64-byte padding to prevent CPU L1/L2 cache-line false sharing between adjacent consumer pointers.",
      feedback: "Deep hands-on systems programming mastery. Demonstrated hardware-level cache architecture literacy.",
      suggestedImprovement: "Explicitly mention acquire/release memory barrier semantics in C++/Go assembly.",
      rubricCriterion: "Concurrency Primitives & Memory Layout (96%)",
    },
    {
      id: "m3",
      timeSeconds: 400, // 06:40
      label: "mTLS Cert Overlap Ambiguity",
      speaker: "Dr. Elena Vance (Software Architect)",
      type: "hesitation",
      quote:
        "We rotated the certificates in the background... uh, using standard Envoy Secret Discovery Service...",
      feedback: "Candidate glossed over dual-cert grace overlap windows during rolling Kubernetes node drains.",
      suggestedImprovement:
        "State explicitly: 'We supported dual-trust bundles during a 48-hour rollover window so in-flight TLS handshakes never dropped.'",
      rubricCriterion: "Service Mesh Overlap Windows (72%)",
    },
    {
      id: "m4",
      timeSeconds: 860, // 14:20
      label: "P0 Crisis Injected: Thread Starvation",
      speaker: "Sarah Jenkins (Incident Lead)",
      type: "crisis",
      quote:
        "PAGERDUTY ALERT: 504 timeout storm on ingress. 2000/2000 database connection pool exhausted. Payment settlement dropping $14k every 10s.",
      feedback: "Instant composure shift. Adapted speech rate to concise operational directives under high-stakes SLA clock.",
      suggestedImprovement: "Quickly declare incident commander role explicitly over voice channel to coordinate responder roles.",
      rubricCriterion: "Incident Command Triage (94%)",
    },
    {
      id: "m5",
      timeSeconds: 944, // 15:44
      label: "Crisis Neutralized (84 Seconds)",
      speaker: "Marcus Chen (Tech Lead)",
      type: "strength",
      quote:
        "Terminated head-of-line blocking transaction PID 8421 and tripped analytics circuit breaker. Ingress error rate dropped to 0.01%.",
      feedback: "Outstanding pragmatic triage. Avoided scaling pods which would have worsened DB pool contention.",
      suggestedImprovement: "Textbook SRE triage execution.",
      rubricCriterion: "Prioritization & Technical Correctness (100%)",
    },
    {
      id: "m6",
      timeSeconds: 1690, // 28:10
      label: "Blameless Culture & Psychological Safety",
      speaker: "Sarah Jenkins (Hiring Manager)",
      type: "strength",
      quote:
        "Post-incident reviews must focus on systemic safety guardrails and automated canary rollbacks, never individual scapegoating.",
      feedback: "Strong cultural maturity, executive empathy, and mentoring focus.",
      suggestedImprovement: "Great leadership framing.",
      rubricCriterion: "Engineering Leadership & Culture (92%)",
    },
  ];

  const transcript: TranscriptLine[] = [
    {
      id: "t1",
      timeSeconds: 5,
      speaker: "Dr. Elena Vance",
      role: "ai",
      text: "Welcome Alex. We have configured an intensive 30-minute evaluation for the Staff Distributed Systems role. Let's begin with Round 1: Core Architecture.",
    },
    {
      id: "t2",
      timeSeconds: 30,
      speaker: "Dr. Elena Vance",
      role: "ai",
      text: "Suppose a network partition isolates 2 of your 5 broker nodes during a raft leader election. Walk me through the exact heartbeat and lease sequence that prevents split-brain writes.",
    },
    {
      id: "t3",
      timeSeconds: 75,
      speaker: resume?.candidateName || "Alex Rivera",
      role: "candidate",
      text: "To prevent dual-lease split-brain in Raft, we require a strict majority quorum (n/2 + 1 = 3 nodes). When 2 isolated nodes hold election, they can never reach 3 votes. The 3 connected nodes maintain leadership via periodic heartbeats. Writes to isolated followers are rejected with NotLeaderOrFollowerException.",
      linkedFeedbackId: "m1",
    },
    {
      id: "t4",
      timeSeconds: 240,
      speaker: "Marcus Chen",
      role: "ai",
      text: "When handling 120k QPS, memory allocation can trigger GC pauses. What lock-free data structures did you utilize to prevent cross-core cache invalidation thrashing?",
    },
    {
      id: "t5",
      timeSeconds: 295,
      speaker: resume?.candidateName || "Alex Rivera",
      role: "candidate",
      text: "We implemented an off-heap ring buffer with explicit 64-byte padding to prevent CPU L1/L2 cache-line false sharing between adjacent consumer pointers.",
      linkedFeedbackId: "m2",
    },
    {
      id: "t6",
      timeSeconds: 380,
      speaker: "Dr. Elena Vance",
      role: "ai",
      text: "How did you handle mTLS certificate rotation across the Envoy data plane without resetting active gRPC keep-alive streams?",
    },
    {
      id: "t7",
      timeSeconds: 400,
      speaker: resume?.candidateName || "Alex Rivera",
      role: "candidate",
      text: "We rotated the certificates in the background... uh, using standard Envoy secret discovery...",
      linkedFeedbackId: "m3",
    },
    {
      id: "t8",
      timeSeconds: 860,
      speaker: "AI INCIDENT COMMANDER",
      role: "crisis",
      text: "PAGERDUTY ALERT: P0 - core-payments thread pool starvation in us-east-1a. Ingress 504 rate spiked to 38.6%. DB connection pool exhausted at 2000/2000.",
      linkedFeedbackId: "m4",
    },
    {
      id: "t9",
      timeSeconds: 944,
      speaker: resume?.candidateName || "Alex Rivera",
      role: "candidate",
      text: "Identified unindexed foreign key lock contention on ledger_accounts. Terminated head-of-line blocking transaction PID 8421 and tripped analytics circuit breaker. Ingress error rate dropped to 0.01%.",
      linkedFeedbackId: "m5",
    },
    {
      id: "t10",
      timeSeconds: 1690,
      speaker: resume?.candidateName || "Alex Rivera",
      role: "candidate",
      text: "Post-incident reviews must focus on systemic safety guardrails and automated canary rollbacks, never individual scapegoating. We gave junior engineers explicit rollback permissions.",
      linkedFeedbackId: "m6",
    },
  ];

  // Playback timer
  useEffect(() => {
    let interval: any;
    if (isPlaying) {
      interval = setInterval(() => {
        setCurrentTime((prev) => {
          if (prev >= totalDuration) {
            setIsPlaying(false);
            return totalDuration;
          }
          return prev + 1;
        });
      }, 1000 / playbackSpeed);
    }
    return () => clearInterval(interval);
  }, [isPlaying, playbackSpeed]);

  const jumpToMarker = (marker: ReplayMarker) => {
    setCurrentTime(marker.timeSeconds);
    setActiveMarkerId(marker.id);
    setIsPlaying(false);
  };

  const activeMarker = markers.find((m) => m.id === activeMarkerId) || markers[0];

  const filteredTranscript = transcript.filter((t) => {
    if (speakerFilter === "all") return true;
    if (speakerFilter === "candidate") return t.role === "candidate";
    if (speakerFilter === "ai") return t.role === "ai";
    if (speakerFilter === "crisis") return t.role === "crisis";
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <Badge variant="cyanOnLight">SYNCHRONIZED AUDIT REPLAY & EVIDENCE EXPLORER</Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
            Recorded Session Playback: {resume?.candidateName || "Alex Rivera"}
          </h1>
          <p className="text-xs text-slate-600 font-mono mt-1">
            Session #7704 • {selectedRole?.title || "Staff Distributed Systems Engineer"} • Evidence-Linked Feedback
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/assessment/report">
            <Button variant="secondary" size="sm" className="text-xs cursor-pointer">
              <FileText className="w-3.5 h-3.5 mr-1" />
              Executive Report
            </Button>
          </Link>
          <Link href="/roadmap">
            <Button variant="primary" size="sm" className="text-xs cursor-pointer">
              <Compass className="w-3.5 h-3.5 mr-1" />
              Adaptive Roadmap &rarr;
            </Button>
          </Link>
        </div>
      </div>

      {/* Main Player & Timeline Arena */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Synchronized Dual Video Screen & Audio Waveform */}
        <div className="lg:col-span-2 space-y-4">
          <div className="relative rounded-2xl bg-[#050814] border border-cyan-500/30 overflow-hidden shadow-2xl flex flex-col justify-between min-h-[440px] p-6">
            {/* Top Playback Banner */}
            <div className="flex items-center justify-between text-xs z-10">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-white font-mono font-semibold">Dual Stream Playback (1080p 60fps)</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="violet" className="text-[10px] font-mono">
                  Audio &amp; Visemes Synced
                </Badge>
              </div>
            </div>

            {/* Video Placeholder Scene with Avatars */}
            <div className="my-auto flex flex-col sm:flex-row items-center justify-center gap-8 py-6 z-10">
              <div className="text-center space-y-2">
                <div className="w-24 h-24 rounded-2xl bg-cyan-950/40 border-2 border-cyan-400 flex items-center justify-center mx-auto shadow-xl shadow-cyan-500/20">
                  <Brain className="w-12 h-12 text-cyan-300 animate-pulse" />
                </div>
                <div className="text-xs font-semibold text-white">Dr. Elena Vance</div>
                <div className="text-[10px] text-cyan-400 font-mono">System Architect AI</div>
              </div>

              {/* Dynamic Sound Wave in Center */}
              <div className="flex items-center gap-1 h-8">
                {[35, 65, 90, 45, 80, 100, 70, 40, 85, 95, 60, 30, 80, 50, 90, 70].map((v, i) => (
                  <div
                    key={i}
                    className="w-1 bg-gradient-to-t from-cyan-500 to-blue-400 rounded-full transition-all duration-150"
                    style={{
                      height: isPlaying ? `${Math.max(8, (v * ((i % 3) + 1)) % 32)}px` : "6px",
                    }}
                  />
                ))}
              </div>

              <div className="text-center space-y-2">
                <div className="w-24 h-24 rounded-2xl bg-slate-900 border-2 border-slate-700 flex items-center justify-center mx-auto text-xl font-bold text-cyan-300">
                  {(resume?.candidateName || "Alex Rivera").split(" ").map((n) => n[0]).join("")}
                </div>
                <div className="text-xs font-semibold text-white">{resume?.candidateName || "Alex Rivera"}</div>
                <div className="text-[10px] text-slate-400 font-mono">Candidate Stream</div>
              </div>
            </div>

            {/* Subtitle / Quote Overlay */}
            <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-slate-200 z-10 mb-2">
              <div className="flex items-center justify-between text-cyan-400 font-mono text-[10px] uppercase mb-1">
                <span>Transcript at {formatTime(currentTime)}</span>
                <span className="text-slate-400">{activeMarker.speaker}</span>
              </div>
              <p className="italic leading-relaxed">&quot;{activeMarker.quote}&quot;</p>
            </div>

            {/* Timeline Scrubber & Player Controls */}
            <div className="space-y-3 z-10 pt-2 border-t border-slate-800/80">
              {/* Interactive Timeline Bar with Markers */}
              <div
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const pos = (e.clientX - rect.left) / rect.width;
                  setCurrentTime(Math.round(pos * totalDuration));
                }}
                className="relative w-full h-3 bg-slate-900 rounded-full cursor-pointer overflow-hidden"
              >
                <div
                  className="h-full bg-gradient-to-r from-cyan-500 via-blue-500 to-violet-500 transition-all duration-200"
                  style={{ width: `${(currentTime / totalDuration) * 100}%` }}
                />

                {/* Marker Dots on Scrubber */}
                {markers.map((m) => (
                  <div
                    key={m.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      jumpToMarker(m);
                    }}
                    className={`absolute top-0 bottom-0 w-2.5 rounded-full cursor-pointer z-20 ${
                      m.type === "crisis"
                        ? "bg-rose-500"
                        : m.type === "hesitation"
                        ? "bg-amber-500"
                        : "bg-cyan-400"
                    }`}
                    style={{ left: `${(m.timeSeconds / totalDuration) * 100}%` }}
                    title={`${m.label} (${formatTime(m.timeSeconds)})`}
                  />
                ))}
              </div>

              {/* Bottom Video Controls */}
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <Button
                    variant="primary"
                    size="sm"
                    className="w-9 h-9 p-0 rounded-full cursor-pointer"
                    onClick={() => setIsPlaying(!isPlaying)}
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setCurrentTime(0)}
                    className="text-xs cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 mr-1" />
                    Reset
                  </Button>
                  <span className="font-mono text-slate-300 font-semibold">
                    {formatTime(currentTime)} / {formatTime(totalDuration)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 font-mono">
                  <span className="text-slate-400 text-[11px] mr-1">Speed:</span>
                  {[1, 1.25, 1.5, 2].map((spd) => (
                    <button
                      key={spd}
                      onClick={() => setPlaybackSpeed(spd)}
                      className={`px-2 py-0.5 rounded text-[11px] cursor-pointer transition-colors ${
                        playbackSpeed === spd
                          ? "bg-cyan-500 text-slate-950 font-bold"
                          : "bg-slate-900 text-slate-400 hover:text-white"
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Synchronized Full Transcript Stream */}
          <Card className="border-cyan-500/20 bg-[#070b1e]/90 p-4 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <span className="font-bold text-white text-xs flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-cyan-400" />
                Synchronized Transcript Stream (Click any turn to jump timeline)
              </span>

              {/* Speaker Filter Pills */}
              <div className="flex items-center gap-1 text-[11px] font-mono">
                {["all", "candidate", "ai", "crisis"].map((f) => (
                  <button
                    key={f}
                    onClick={() => setSpeakerFilter(f)}
                    className={`px-2 py-0.5 rounded capitalize cursor-pointer ${
                      speakerFilter === f
                        ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1 text-xs">
              {filteredTranscript.map((line) => {
                const isActive = currentTime >= line.timeSeconds && currentTime < line.timeSeconds + 60;
                return (
                  <div
                    key={line.id}
                    onClick={() => setCurrentTime(line.timeSeconds)}
                    className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                      isActive
                        ? "bg-cyan-950/40 border-cyan-400/80 shadow-md"
                        : line.role === "candidate"
                        ? "bg-cyan-950/10 border-cyan-500/20 hover:border-cyan-500/40"
                        : line.role === "crisis"
                        ? "bg-rose-950/20 border-rose-500/30"
                        : "bg-slate-900/60 border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className={`font-semibold ${
                          line.role === "candidate"
                            ? "text-cyan-300"
                            : line.role === "crisis"
                            ? "text-rose-400"
                            : "text-violet-300"
                        }`}
                      >
                        {line.speaker}
                      </span>
                      <span className="font-mono text-cyan-400 text-[10px]">
                        {formatTime(line.timeSeconds)}
                      </span>
                    </div>
                    <p className="text-slate-300 text-[11px] leading-relaxed">{line.text}</p>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        {/* Right Col: Evidence-Linked Key Moments & Alternative Rewrites */}
        <div className="space-y-4">
          <Card className="border-cyan-500/20 bg-[#080d22]">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2 text-white">
                <Clock className="w-4 h-4 text-cyan-400" />
                Evidence-Linked Feedback
              </CardTitle>
              <CardDescription className="text-xs">
                Click any key moment to jump to the exact evidence in the timeline:
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {markers.map((marker) => {
                const isSelected = activeMarkerId === marker.id;
                return (
                  <div
                    key={marker.id}
                    onClick={() => jumpToMarker(marker)}
                    className={`p-3 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? "bg-cyan-950/50 border-cyan-400 shadow-md"
                        : "bg-slate-900/70 border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-white">{marker.label}</span>
                      <span className="font-mono text-cyan-400 text-[11px] font-bold">
                        {formatTime(marker.timeSeconds)}
                      </span>
                    </div>

                    {marker.rubricCriterion && (
                      <div className="text-[10px] text-cyan-400 font-mono mb-1">
                        Rubric: {marker.rubricCriterion}
                      </div>
                    )}

                    <div className="text-[11px] text-slate-300 leading-relaxed">{marker.feedback}</div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* AI Recommended Answer Rewrite Box */}
          {activeMarker.suggestedImprovement && (
            <div className="p-4 rounded-2xl bg-gradient-to-br from-[#0c1638] to-[#091024] border border-violet-500/40 space-y-2 shadow-xl">
              <div className="text-xs font-mono font-bold text-violet-300 flex items-center gap-1.5 uppercase">
                <Sparkles className="w-3.5 h-3.5 text-violet-400" />
                Staff-Level Coaching Alternative
              </div>
              <p className="text-xs text-slate-200 leading-relaxed italic">
                &quot;{activeMarker.suggestedImprovement}&quot;
              </p>
              <div className="text-[10px] text-slate-400 font-mono pt-1 border-t border-slate-800/80">
                Linked to {formatTime(activeMarker.timeSeconds)} citation
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
