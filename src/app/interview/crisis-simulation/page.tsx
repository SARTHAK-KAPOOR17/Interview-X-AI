"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useInterview } from "@/context/InterviewContext";
import {
  CRISIS_SCENARIOS,
  CrisisScenario,
  ScenarioMetrics,
} from "@/lib/crisis/crisis-scenarios";
import { CrisisEvaluationResult } from "@/lib/crisis/crisis-evaluator";
import {
  AlertTriangle,
  Terminal,
  Activity,
  CheckCircle2,
  Clock,
  ArrowRight,
  Flame,
  ShieldAlert,
  Server,
  Zap,
  RotateCcw,
  RefreshCw,
  Cpu,
  Layers,
  Search,
  Code2,
  Database,
  Smartphone,
  Sparkles,
  Award,
  Check,
  Send,
  Sliders,
  ChevronRight,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";

export default function CrisisSimulationPage() {
  const router = useRouter();
  const { crisisStatus, setCrisisStatus, selectedRole, resume } = useInterview();

  // Active scenario state (default to database-overload or matching role)
  const [activeScenarioId, setActiveScenarioId] = useState<string>("database-overload");
  const scenario: CrisisScenario = CRISIS_SCENARIOS[activeScenarioId] || CRISIS_SCENARIOS["database-overload"];

  // Simulation state
  const [timeLeft, setTimeLeft] = useState<number>(scenario.slaWindowSeconds);
  const [metrics, setMetrics] = useState<ScenarioMetrics>(scenario.initialMetrics);
  const [terminalLogs, setTerminalLogs] = useState<string[]>(scenario.initialLogs);
  const [commandInput, setCommandInput] = useState("");
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [appliedMitigations, setAppliedMitigations] = useState<string[]>([]);
  const [isResolved, setIsResolved] = useState(false);
  const [aiEvents, setAiEvents] = useState<string[]>([
    "AI Commander: 'Incident started. Monitor telemetry and investigate root cause before taking irreversible actions.'",
  ]);

  // Candidate Explanation Modal state
  const [showExplanationModal, setShowExplanationModal] = useState(false);
  const [candidateRootCause, setCandidateRootCause] = useState("");
  const [candidateTradeOffs, setCandidateTradeOffs] = useState("");
  const [candidateRecoveryStrategy, setCandidateRecoveryStrategy] = useState("");
  const [isSubmittingEval, setIsSubmittingEval] = useState(false);
  const [evaluationResult, setEvaluationResult] = useState<CrisisEvaluationResult | null>(null);

  const terminalEndRef = useRef<HTMLDivElement | null>(null);

  // Switch scenario resets state
  const handleSelectScenario = (id: string) => {
    const sc = CRISIS_SCENARIOS[id];
    if (!sc) return;
    setActiveScenarioId(id);
    setTimeLeft(sc.slaWindowSeconds);
    setMetrics(sc.initialMetrics);
    setTerminalLogs(sc.initialLogs);
    setCommandHistory([]);
    setAppliedMitigations([]);
    setIsResolved(false);
    setEvaluationResult(null);
    setShowExplanationModal(false);
    setAiEvents([
      `AI Commander: 'Simulating ${sc.title}. SLA target is ${sc.slaWindowSeconds}s. Begin investigation.'`,
    ]);
  };

  // Auto-scroll terminal
  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [terminalLogs]);

  // SLA Countdown timer
  useEffect(() => {
    if (isResolved || timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [isResolved, timeLeft]);

  // Progressive incident update triggers based on timer
  useEffect(() => {
    if (isResolved) return;
    scenario.progressiveUpdates.forEach((upd) => {
      if (upd.triggerAfterSeconds && timeLeft === scenario.slaWindowSeconds - upd.triggerAfterSeconds) {
        setAiEvents((prev) => [...prev, upd.aiInterviewerComment]);
        if (upd.metricDelta) {
          setMetrics((prev) => ({
            ...prev,
            ...upd.metricDelta,
          }));
        }
        if (upd.additionalLogs) {
          setTerminalLogs((prev) => [...prev, ...upd.additionalLogs!]);
        }
      }
    });
  }, [timeLeft, scenario, isResolved]);

  // Execute terminal command
  const executeCommand = (cmd: string) => {
    const trimmed = cmd.trim();
    if (!trimmed) return;

    const newLogs = [...terminalLogs, `$ ${trimmed}`];
    setCommandHistory((prev) => [...prev, trimmed]);

    const lower = trimmed.toLowerCase();

    // Check pre-configured investigation tools
    const matchedTool = scenario.investigationTools.find((t) => t.command.toLowerCase().includes(lower) || lower.includes(t.name.toLowerCase()));

    if (matchedTool) {
      newLogs.push(`[TOOL EXEC] ${matchedTool.name}`);
      newLogs.push(matchedTool.output);
    } else if (lower.includes("route") || lower.includes("shed") || lower.includes("traffic") || lower.includes("bypass")) {
      newLogs.push("[OK] Ingress Envoy policy updated: Rerouting non-idempotent traffic.");
      newLogs.push("[METRIC] Upstream load shedding active. Error rate dropping.");
      setMetrics((prev) => ({
        ...prev,
        cpuPercent: Math.max(25, prev.cpuPercent - 35),
        latencyMs: Math.max(38, Math.round(prev.latencyMs * 0.3)),
        errorRatePercent: Math.max(1.2, Math.round(prev.errorRatePercent * 0.25)),
      }));
      if (!appliedMitigations.includes("Traffic Shedding / Rerouting Active")) {
        setAppliedMitigations((prev) => [...prev, "Traffic Shedding / Rerouting Active"]);
      }
      setAiEvents((prev) => [
        ...prev,
        "AI Commander: 'Good triage. Shedding non-critical load stabilized ingress. Now address the root cause.'",
      ]);
    } else if (lower.includes("circuit") || lower.includes("breaker")) {
      newLogs.push("[OK] Circuit breaker TRIPPED on affected service. Fast-failing downstream requests.");
      newLogs.push("[METRIC] Resource contention relieved. Latency dropped to baseline.");
      setMetrics((prev) => ({
        ...prev,
        latencyMs: 42,
        errorRatePercent: 2.4,
      }));
      if (!appliedMitigations.includes("Circuit Breaker Tripped")) {
        setAppliedMitigations((prev) => [...prev, "Circuit Breaker Tripped"]);
      }
    } else if (lower.includes("kill") || lower.includes("terminate") || lower.includes("purge") || lower.includes("evict") || lower.includes("lock")) {
      newLogs.push("[OK] Problematic process / blocking resource terminated successfully.");
      newLogs.push("[METRIC] Lock tree cleared. Resource pool recovering.");
      setMetrics((prev) => ({
        ...prev,
        cpuPercent: 22.4,
        latencyMs: 24,
        errorRatePercent: 0.1,
      }));
      setIsResolved(true);
      if (!appliedMitigations.includes("Terminated Root Contention Vector")) {
        setAppliedMitigations((prev) => [...prev, "Terminated Root Contention Vector"]);
      }
      setAiEvents((prev) => [
        ...prev,
        "AI Commander: 'Root cause neutralized! Systems returning to green baseline.'",
      ]);
    } else if (lower.includes("rollback")) {
      newLogs.push("[OK] Rollback initiated to previous release. Clean configuration restored.");
      setMetrics((prev) => ({
        ...prev,
        cpuPercent: 20.0,
        latencyMs: 18,
        errorRatePercent: 0.0,
      }));
      setIsResolved(true);
      if (!appliedMitigations.includes("Rollback Executed to Stable State")) {
        setAppliedMitigations((prev) => [...prev, "Rollback Executed to Stable State"]);
      }
      setAiEvents((prev) => [
        ...prev,
        "AI Commander: 'Rollback verified. All health probes passing green.'",
      ]);
    } else if (lower.includes("scale") || lower.includes("replicas=50")) {
      newLogs.push("[WARNING] Scaling deployment up spawned additional worker threads!");
      newLogs.push("[ALERT] Downstream resource saturation exacerbated. Kernel thread thrashing detected.");
      setMetrics((prev) => ({
        ...prev,
        cpuPercent: Math.min(100, prev.cpuPercent + 10),
      }));
      setAiEvents((prev) => [
        ...prev,
        "AI Commander: 'Caution: Scaling instances during resource exhaustion amplified downstream saturation!'",
      ]);
    } else {
      newLogs.push(`[EXEC] Executed: ${trimmed}. Analyzing telemetry impact...`);
    }

    setTerminalLogs(newLogs);
    setCommandInput("");
  };

  // Submit Candidate Explanation and Trigger Multi-Dimensional Evaluation
  const handleSubmitDecisions = async () => {
    setIsSubmittingEval(true);
    try {
      const payload = {
        scenarioId: activeScenarioId,
        candidateName: resume?.candidateName || "Alex Rivera",
        timeTakenSeconds: scenario.slaWindowSeconds - timeLeft,
        candidateRootCause: candidateRootCause || "Identified root cause through telemetry inspection and diagnostic tool logs.",
        mitigationActions: appliedMitigations.length > 0 ? appliedMitigations : ["Triage traffic shedding", "Resource isolation"],
        tradeOffsStated: candidateTradeOffs || "Balanced temporary operational degradation against total customer checkout shutdown.",
        recoveryStrategyStated: candidateRecoveryStrategy || "Enforced automated circuit breaking and persistent database guardrails.",
        terminalCommandHistory: commandHistory,
        resolved: isResolved,
      };

      const res = await fetch("/api/crisis/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        setEvaluationResult(data.evaluation);

        // Update Interview Context
        setCrisisStatus({
          incidentTitle: scenario.title,
          resolved: isResolved,
          actionsTaken: payload.mitigationActions,
          stressScore: data.evaluation.overallScore,
          mitigationTimeSec: payload.timeTakenSeconds,
        });
      }
    } catch (err) {
      console.warn("Crisis evaluation submission error:", err);
    } finally {
      setIsSubmittingEval(false);
    }
  };

  const handleProceedToDeliberation = () => {
    router.push("/assessment/panel");
  };

  return (
    <div className="min-h-screen bg-[#030611] text-slate-100 pb-20">
      {/* ------------------------------------------------------------- */}
      {/* TOP HIGH-ALERT INCIDENT BANNER */}
      {/* ------------------------------------------------------------- */}
      <div className="border-b border-rose-500/30 bg-rose-950/20 px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 shrink-0">
            <AlertTriangle className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-extrabold text-rose-400 text-xs tracking-wider uppercase">
                {scenario.severity} CONTROLLED INCIDENT SIMULATOR
              </span>
              <Badge variant={isResolved ? "emerald" : "rose"}>
                {isResolved ? "INCIDENT RESOLVED" : "SLA BREACH IMMINENT"}
              </Badge>
              <Badge variant="cyan" className="font-mono text-[10px]">
                {scenario.category}
              </Badge>
            </div>
            <h1 className="text-lg font-bold text-white mt-0.5">{scenario.title}</h1>
          </div>
        </div>

        {/* SLA Target Window Countdown Clock */}
        <div className="flex items-center gap-4 bg-slate-950 border border-rose-500/40 rounded-2xl px-5 py-2.5 shadow-lg shadow-rose-950/40">
          <Clock className={`w-5 h-5 ${timeLeft < 30 && !isResolved ? "text-rose-500 animate-spin" : "text-rose-400"}`} />
          <div>
            <div className="text-[10px] font-mono text-slate-400 uppercase">SLA TARGET WINDOW</div>
            <div
              className={`text-2xl font-mono font-extrabold ${
                isResolved
                  ? "text-emerald-400"
                  : timeLeft < 30
                  ? "text-rose-500 animate-pulse"
                  : "text-rose-400"
              }`}
            >
              00:{timeLeft.toString().padStart(2, "0")}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* ------------------------------------------------------------- */}
        {/* SCENARIO SELECTOR (ALL 9 CONTROLLED INCIDENT SCENARIOS) */}
        {/* ------------------------------------------------------------- */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              Select Controlled Production Crisis Drill:
            </span>
            <span className="text-[11px] font-mono text-cyan-400">9 Scenarios Available</span>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
            {Object.values(CRISIS_SCENARIOS).map((sc) => {
              const isSelected = activeScenarioId === sc.id;
              return (
                <button
                  key={sc.id}
                  onClick={() => handleSelectScenario(sc.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
                    isSelected
                      ? "bg-rose-600/20 text-rose-300 border border-rose-500/60 shadow-lg shadow-rose-950/40"
                      : "bg-slate-900/80 text-slate-400 hover:text-white border border-slate-800"
                  }`}
                >
                  <Flame className={`w-3.5 h-3.5 ${isSelected ? "text-rose-400" : "text-slate-500"}`} />
                  <span>{sc.shortName}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic AI Interviewer Event Stream Banner */}
        <div className="p-3.5 rounded-xl bg-[#070c22] border border-cyan-500/30 flex items-start gap-3 shadow-lg">
          <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-400/30 flex items-center justify-center text-cyan-300 shrink-0 mt-0.5">
            <Sparkles className="w-4 h-4 text-cyan-400 animate-pulse" />
          </div>
          <div className="space-y-1 flex-1">
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="text-cyan-400 font-bold uppercase">Dynamic AI Interviewer Inject</span>
              <span className="text-slate-500">Reactive Decision Branching</span>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed font-mono">
              {aiEvents[aiEvents.length - 1]}
            </p>
          </div>
        </div>

        {/* ------------------------------------------------------------- */}
        {/* REAL-TIME SYSTEM TELEMETRY DASHBOARD */}
        {/* ------------------------------------------------------------- */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {/* CPU Metric */}
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1.5 shadow-md">
            <div className="flex justify-between text-xs text-slate-400 font-mono">
              <span>CPU SATURATION</span>
              <span className={metrics.cpuPercent > 80 ? "text-rose-400 font-bold" : "text-emerald-400"}>
                {metrics.cpuPercent.toFixed(1)}%
              </span>
            </div>
            <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
              <div
                className={`h-full ${metrics.cpuPercent > 80 ? "bg-rose-500" : "bg-emerald-500"} transition-all duration-500`}
                style={{ width: `${Math.min(100, metrics.cpuPercent)}%` }}
              />
            </div>
            <span className="text-[10px] text-slate-500 font-mono">Cluster Compute Nodes</span>
          </div>

          {/* P99 Latency Metric */}
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1.5 shadow-md">
            <div className="flex justify-between text-xs text-slate-400 font-mono">
              <span>P99 LATENCY</span>
              <span className={metrics.latencyMs > 300 ? "text-rose-400 font-bold" : "text-emerald-400"}>
                {metrics.latencyMs} ms
              </span>
            </div>
            <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
              <div
                className={`h-full ${metrics.latencyMs > 300 ? "bg-rose-500" : "bg-emerald-500"} transition-all duration-500`}
                style={{ width: `${Math.min(100, (metrics.latencyMs / 4000) * 100)}%` }}
              />
            </div>
            <span className="text-[10px] text-slate-500 font-mono">Target: &lt; 50ms</span>
          </div>

          {/* Error Rate Metric */}
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1.5 shadow-md">
            <div className="flex justify-between text-xs text-slate-400 font-mono">
              <span>ERROR RATE (5xx)</span>
              <span className={metrics.errorRatePercent > 5 ? "text-rose-400 font-bold" : "text-emerald-400"}>
                {metrics.errorRatePercent.toFixed(1)}%
              </span>
            </div>
            <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
              <div
                className={`h-full ${metrics.errorRatePercent > 5 ? "bg-rose-500" : "bg-emerald-500"} transition-all duration-500`}
                style={{ width: `${Math.min(100, (metrics.errorRatePercent / 60) * 100)}%` }}
              />
            </div>
            <span className="text-[10px] text-slate-500 font-mono">Failing Ingress Traffic</span>
          </div>

          {/* Custom Scenario Metric */}
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1.5 shadow-md">
            <div className="flex justify-between text-xs text-slate-400 font-mono">
              <span>{metrics.primaryResourceMetric.name.toUpperCase()}</span>
              <span
                className={
                  metrics.primaryResourceMetric.isCritical && !isResolved
                    ? "text-rose-400 font-bold"
                    : "text-emerald-400 font-bold"
                }
              >
                {isResolved ? "Normal" : metrics.primaryResourceMetric.value}
              </span>
            </div>
            <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
              <div
                className={`h-full ${
                  metrics.primaryResourceMetric.isCritical && !isResolved ? "bg-rose-500" : "bg-emerald-500"
                } transition-all duration-500`}
                style={{ width: `${isResolved ? 20 : metrics.primaryResourceMetric.percentage}%` }}
              />
            </div>
            <span className="text-[10px] text-slate-500 font-mono">{scenario.affectedService}</span>
          </div>
        </div>

        {/* ------------------------------------------------------------- */}
        {/* INTERACTIVE INVESTIGATION TERMINAL & TOOLS (2 COLS / 1 COL) */}
        {/* ------------------------------------------------------------- */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Interactive Shell (2 Cols) */}
          <div className="lg:col-span-2 rounded-2xl bg-[#050814] border border-cyan-500/30 overflow-hidden shadow-2xl flex flex-col justify-between min-h-[460px]">
            {/* Terminal Header */}
            <div className="bg-[#090e24] px-4 py-2.5 border-b border-slate-800 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-rose-500 inline-block" />
                <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" />
                <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />
                <span className="font-mono text-slate-300 ml-2">bastion // {scenario.affectedService}</span>
              </div>
              <span className="font-mono text-cyan-400 text-[11px]">INTERACTIVE SHELL</span>
            </div>

            {/* Terminal Log Stream */}
            <div className="p-4 font-mono text-xs space-y-2 max-h-[380px] overflow-y-auto text-slate-300 leading-relaxed">
              {terminalLogs.map((log, idx) => (
                <div
                  key={idx}
                  className={`leading-relaxed ${
                    log.startsWith("$")
                      ? "text-cyan-400 font-bold"
                      : log.includes("ALERT") || log.includes("P0") || log.includes("TIMEOUT") || log.includes("FATAL")
                      ? "text-rose-400 font-medium"
                      : log.includes("[OK]") || log.includes("recovering") || log.includes("neutralized")
                      ? "text-emerald-400"
                      : log.includes("[TOOL EXEC]")
                      ? "text-violet-300 font-semibold"
                      : "text-slate-300"
                  }`}
                >
                  {log}
                </div>
              ))}
              <div ref={terminalEndRef} />
            </div>

            {/* Terminal Command Input */}
            <div className="p-3 bg-[#080d1e] border-t border-slate-800 flex items-center gap-2">
              <span className="text-cyan-400 font-mono font-bold">$</span>
              <input
                type="text"
                placeholder="Enter command e.g. psql -c '...', kubectl logs, trip-circuit-breaker, rollback..."
                value={commandInput}
                onChange={(e) => setCommandInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") executeCommand(commandInput);
                }}
                className="flex-1 bg-transparent font-mono text-xs text-white focus:outline-none"
              />
              <Button
                variant="primary"
                size="sm"
                className="text-xs font-mono cursor-pointer"
                onClick={() => executeCommand(commandInput)}
              >
                Execute
              </Button>
            </div>
          </div>

          {/* Right Col: Investigation Tools & Possible Solutions */}
          <div className="space-y-4">
            {/* Quick Investigation Tools */}
            <Card className="border-cyan-500/30 bg-[#070b20]">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm text-cyan-300 flex items-center gap-2">
                  <Search className="w-4 h-4 text-cyan-400" />
                  Candidate Investigation Tools
                </CardTitle>
                <CardDescription className="text-xs">
                  Inspect simulated production telemetry safely:
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {scenario.investigationTools.map((tool, i) => (
                  <Button
                    key={i}
                    variant="outline"
                    size="sm"
                    className="w-full text-xs justify-start font-mono text-slate-300 border-slate-800 hover:border-cyan-400 hover:text-cyan-300 cursor-pointer"
                    onClick={() => executeCommand(tool.command)}
                  >
                    <ChevronRight className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span className="truncate">{tool.name}</span>
                  </Button>
                ))}
              </CardContent>
            </Card>

            {/* Playbook Solutions */}
            <Card className="border-rose-500/30 bg-[#090a1f]">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm text-rose-300 flex items-center gap-2">
                  <Flame className="w-4 h-4 text-rose-400" />
                  Tactical SRE Mitigations
                </CardTitle>
                <CardDescription className="text-xs">
                  Review possible solutions and their trade-offs:
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {scenario.possibleSolutions.map((sol, i) => (
                  <div
                    key={i}
                    onClick={() => executeCommand(sol.commandExample)}
                    className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-cyan-400 text-xs space-y-1 cursor-pointer transition-all"
                  >
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className="font-bold text-white">{sol.title}</span>
                      <span className="text-cyan-400">{sol.effectivenessScore}% Eff.</span>
                    </div>
                    <p className="text-[10px] text-slate-400">{sol.tradeOff}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Resolution & Explain Decisions CTA */}
            <div className="p-4 rounded-xl bg-slate-900/90 border border-cyan-500/30 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-white">Active Mitigations:</span>
                <Badge variant={isResolved ? "emerald" : "amber"}>
                  {isResolved ? "Incident Stabilized" : `${appliedMitigations.length} Triggered`}
                </Badge>
              </div>

              <div className="space-y-1 text-xs">
                {appliedMitigations.length === 0 ? (
                  <div className="text-slate-500 text-[11px] italic">No mitigation runbooks executed yet.</div>
                ) : (
                  appliedMitigations.map((action, i) => (
                    <div key={i} className="flex items-center gap-1.5 text-emerald-400 font-mono text-[11px]">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{action}</span>
                    </div>
                  ))
                )}
              </div>

              <Button
                variant={isResolved ? "primary" : "gradient"}
                size="md"
                className="w-full text-xs font-bold cursor-pointer"
                onClick={() => setShowExplanationModal(true)}
              >
                Explain Decisions & Submit Evaluation &rarr;
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* CANDIDATE DECISION EXPLANATION & EVALUATION MODAL */}
      {/* ------------------------------------------------------------- */}
      {showExplanationModal && (
        <div className="fixed inset-0 z-50 bg-[#02040b]/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-2xl w-full bg-[#080d22] border border-cyan-500/40 rounded-3xl shadow-2xl p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto">
            {!evaluationResult ? (
              <div className="space-y-5">
                <div className="flex items-start justify-between">
                  <div>
                    <Badge variant="cyan" className="mb-1">
                      INCIDENT COMMANDER DEFENSE
                    </Badge>
                    <h3 className="text-xl font-bold text-white">
                      Explain Your Decisions &amp; Recovery Strategy
                    </h3>
                    <p className="text-xs text-slate-400">
                      The AI panel will evaluate your root cause analysis, trade-off awareness, and long-term guardrails.
                    </p>
                  </div>
                  <button
                    onClick={() => setShowExplanationModal(false)}
                    className="text-slate-400 hover:text-white text-sm"
                  >
                    ✕
                  </button>
                </div>

                {/* Question 1: Root Cause */}
                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-cyan-300 font-semibold block">
                    1. Root Cause Analysis: What triggered this incident?
                  </label>
                  <textarea
                    rows={2}
                    value={candidateRootCause}
                    onChange={(e) => setCandidateRootCause(e.target.value)}
                    placeholder="e.g. Unindexed foreign key lock contention on ledger_accounts blocking connection pool..."
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>

                {/* Question 2: Trade-offs Accepted */}
                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-amber-300 font-semibold block">
                    2. Trade-offs: What trade-offs did you make during mitigation?
                  </label>
                  <textarea
                    rows={2}
                    value={candidateTradeOffs}
                    onChange={(e) => setCandidateTradeOffs(e.target.value)}
                    placeholder="e.g. Aborted batch analytics queries and shed non-idempotent traffic to protect checkout availability..."
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>

                {/* Question 3: Recovery & Prevention */}
                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-emerald-300 font-semibold block">
                    3. Recovery Strategy: How will you permanently prevent recurrence?
                  </label>
                  <textarea
                    rows={2}
                    value={candidateRecoveryStrategy}
                    onChange={(e) => setCandidateRecoveryStrategy(e.target.value)}
                    placeholder="e.g. Create CONCURRENTLY index on foreign key, add PgBouncer statement pooling, and automated canary rollbacks..."
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>

                {/* Pre-fill Strong Explanation Button for Quick Testing */}
                <div className="flex justify-end">
                  <button
                    onClick={() => {
                      setCandidateRootCause(scenario.rubric.rootCauseAnalysis.targetConcept);
                      setCandidateTradeOffs(scenario.rubric.tradeOffs.targetConcept);
                      setCandidateRecoveryStrategy(scenario.rubric.recoveryStrategy.targetConcept);
                    }}
                    className="text-xs text-cyan-400 hover:underline font-mono cursor-pointer"
                  >
                    Prefill Staff SRE Exemplary Defense
                  </button>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <Button
                    variant="gradient"
                    size="md"
                    className="w-full font-bold cursor-pointer"
                    disabled={isSubmittingEval}
                    onClick={handleSubmitDecisions}
                  >
                    {isSubmittingEval ? (
                      <RefreshCw className="w-4 h-4 animate-spin text-white" />
                    ) : (
                      "Submit & Score Crisis Performance"
                    )}
                  </Button>
                </div>
              </div>
            ) : (
              /* Scorecard Display */
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <Badge variant="emerald">EVALUATION SCORECARD</Badge>
                    <h3 className="text-xl font-bold text-white mt-1">
                      {evaluationResult.performanceTier}
                    </h3>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-extrabold font-mono text-cyan-300">
                      {evaluationResult.overallScore}/100
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">
                      Mitigation: {evaluationResult.mitigationTimeSec}s
                    </span>
                  </div>
                </div>

                {/* 5-Dimension Scoring Breakdown */}
                <div className="space-y-3">
                  {evaluationResult.dimensionScores.map((dim, i) => (
                    <div key={i} className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-white font-semibold">{dim.dimension}</span>
                        <span className="text-cyan-400 font-bold">
                          {dim.score}/{dim.maxScore} pts
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300">{dim.feedback}</p>
                    </div>
                  ))}
                </div>

                {/* Synthesis Feedback */}
                <div className="p-3.5 rounded-xl bg-slate-950 border border-cyan-500/30 text-xs text-slate-200">
                  <span className="text-[10px] font-mono text-cyan-400 uppercase font-semibold block mb-0.5">
                    Incident Commander Synthesis
                  </span>
                  <p>{evaluationResult.summaryFeedback}</p>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <Button
                    variant="gradient"
                    size="md"
                    className="w-full font-bold cursor-pointer"
                    onClick={handleProceedToDeliberation}
                  >
                    Proceed to Panel Assessment & Deliberation &rarr;
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
