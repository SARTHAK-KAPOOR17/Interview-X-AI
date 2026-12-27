"use client";

import { Busy } from "@/components/ui/Skeleton";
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
  const { resume } = useInterview();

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
    // Only the terminal scrolls. scrollIntoView would move the whole page.
    const box = terminalEndRef.current?.parentElement;
    box?.scrollTo({ top: box.scrollHeight, behavior: "smooth" });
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
        candidateName: resume?.candidateName || "Candidate",
        timeTakenSeconds: scenario.slaWindowSeconds - timeLeft,
        candidateRootCause: candidateRootCause,
        mitigationActions: appliedMitigations,
        tradeOffsStated: candidateTradeOffs,
        recoveryStrategyStated: candidateRecoveryStrategy,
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

      }
    } catch (err) {
      console.warn("Crisis evaluation submission error:", err);
    } finally {
      setIsSubmittingEval(false);
    }
  };

  const handleFinish = () => {
    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen bg-panel text-ink pb-20">
      {/* ------------------------------------------------------------- */}
      {/* TOP HIGH-ALERT INCIDENT BANNER */}
      {/* ------------------------------------------------------------- */}
      <div className="border-b border-bad/40 bg-bad/12 px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-bad/12 border border-bad/40 flex items-center justify-center text-bad shrink-0">
            <AlertTriangle className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-extrabold text-bad text-xs">
                {scenario.severity} CONTROLLED INCIDENT SIMULATOR
              </span>
              <Badge variant={isResolved ? "emerald" : "rose"} className="bg-panel">
                {isResolved ? "INCIDENT RESOLVED" : "Time is running out"}
              </Badge>
              <Badge variant="beam" className="font-mono text-[10px]">
                {scenario.category}
              </Badge>
            </div>
            <h1 className="text-lg font-bold text-ink mt-0.5">{scenario.title}</h1>
          </div>
        </div>

        {/* SLA Target Window Countdown Clock */}
        <div className="flex items-center gap-4 bg-well border border-bad/40 rounded-2xl px-5 py-2.5 shadow-lg ">
          <Clock className={`w-5 h-5 ${timeLeft < 30 && !isResolved ? "text-bad animate-pulse" : "text-bad"}`} />
          <div>
            <div className="text-[10px] font-mono text-faint">Time left</div>
            <div
              className={`text-2xl font-mono font-extrabold ${
                isResolved
                  ? "text-good"
                  : timeLeft < 30
                  ? "text-bad animate-pulse"
                  : "text-bad"
              }`}
            >
              {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, "0")}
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
            <span className="text-xs font-mono text-faint flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-beam" />
              Select Controlled Production Crisis Drill:
            </span>
            <span className="text-[11px] font-mono text-beam">9 Scenarios Available</span>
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
                      ? "bg-bad/12 text-bad border border-bad/40 shadow-lg "
                      : "bg-panel/80 text-faint hover:text-ink border border-line"
                  }`}
                >
                  <Flame className={`w-3.5 h-3.5 ${isSelected ? "text-bad" : "text-faint"}`} />
                  <span>{sc.shortName}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic AI Interviewer Event Stream Banner */}
        <div className="p-3.5 rounded-xl bg-panel border border-beam/40 flex items-start gap-3 shadow-lg">
          <div className="w-8 h-8 rounded-lg bg-glow border border-beam/40 flex items-center justify-center text-beam shrink-0 mt-0.5">
            <Sparkles className="w-4 h-4 text-beam animate-pulse" />
          </div>
          <div className="space-y-1 flex-1">
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="text-beam font-bold">Dynamic AI Interviewer Inject</span>
              <span className="text-faint">Reactive Decision Branching</span>
            </div>
            <p className="text-xs text-ink leading-relaxed font-mono">
              {aiEvents[aiEvents.length - 1]}
            </p>
          </div>
        </div>

        {/* ------------------------------------------------------------- */}
        {/* REAL-TIME SYSTEM TELEMETRY DASHBOARD */}
        {/* ------------------------------------------------------------- */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {/* CPU Metric */}
          <div className="p-4 rounded-xl bg-panel/80 border border-line space-y-1.5 shadow-md">
            <div className="flex justify-between text-xs text-faint font-mono">
              <span>CPU load</span>
              <span className={metrics.cpuPercent > 80 ? "text-bad font-bold" : "text-good"}>
                {metrics.cpuPercent.toFixed(1)}%
              </span>
            </div>
            <div className="w-full bg-well h-2 rounded-full overflow-hidden">
              <div
                className={`h-full ${metrics.cpuPercent > 80 ? "bg-bad" : "bg-good"} transition-all duration-500`}
                style={{ width: `${Math.min(100, metrics.cpuPercent)}%` }}
              />
            </div>
            <span className="text-[10px] text-faint font-mono">Cluster Compute Nodes</span>
          </div>

          {/* P99 Latency Metric */}
          <div className="p-4 rounded-xl bg-panel/80 border border-line space-y-1.5 shadow-md">
            <div className="flex justify-between text-xs text-faint font-mono">
              <span>P99 LATENCY</span>
              <span className={metrics.latencyMs > 300 ? "text-bad font-bold" : "text-good"}>
                {metrics.latencyMs} ms
              </span>
            </div>
            <div className="w-full bg-well h-2 rounded-full overflow-hidden">
              <div
                className={`h-full ${metrics.latencyMs > 300 ? "bg-bad" : "bg-good"} transition-all duration-500`}
                style={{ width: `${Math.min(100, (metrics.latencyMs / 4000) * 100)}%` }}
              />
            </div>
            <span className="text-[10px] text-faint font-mono">Target: &lt; 50ms</span>
          </div>

          {/* Error Rate Metric */}
          <div className="p-4 rounded-xl bg-panel/80 border border-line space-y-1.5 shadow-md">
            <div className="flex justify-between text-xs text-faint font-mono">
              <span>ERROR RATE (5xx)</span>
              <span className={metrics.errorRatePercent > 5 ? "text-bad font-bold" : "text-good"}>
                {metrics.errorRatePercent.toFixed(1)}%
              </span>
            </div>
            <div className="w-full bg-well h-2 rounded-full overflow-hidden">
              <div
                className={`h-full ${metrics.errorRatePercent > 5 ? "bg-bad" : "bg-good"} transition-all duration-500`}
                style={{ width: `${Math.min(100, (metrics.errorRatePercent / 60) * 100)}%` }}
              />
            </div>
            <span className="text-[10px] text-faint font-mono">Failing Ingress Traffic</span>
          </div>

          {/* Custom Scenario Metric */}
          <div className="p-4 rounded-xl bg-panel/80 border border-line space-y-1.5 shadow-md">
            <div className="flex justify-between text-xs text-faint font-mono">
              <span>{metrics.primaryResourceMetric.name.toUpperCase()}</span>
              <span
                className={
                  metrics.primaryResourceMetric.isCritical && !isResolved
                    ? "text-bad font-bold"
                    : "text-good font-bold"
                }
              >
                {isResolved ? "Normal" : metrics.primaryResourceMetric.value}
              </span>
            </div>
            <div className="w-full bg-well h-2 rounded-full overflow-hidden">
              <div
                className={`h-full ${
                  metrics.primaryResourceMetric.isCritical && !isResolved ? "bg-bad" : "bg-good"
                } transition-all duration-500`}
                style={{ width: `${isResolved ? 20 : metrics.primaryResourceMetric.percentage}%` }}
              />
            </div>
            <span className="text-[10px] text-faint font-mono">{scenario.affectedService}</span>
          </div>
        </div>

        {/* ------------------------------------------------------------- */}
        {/* INTERACTIVE INVESTIGATION TERMINAL & TOOLS (2 COLS / 1 COL) */}
        {/* ------------------------------------------------------------- */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Interactive Shell (2 Cols) */}
          <div className="lg:col-span-2 rounded-2xl bg-panel border border-beam/40 overflow-hidden shadow-2xl flex flex-col justify-between min-h-[460px]">
            {/* Terminal Header */}
            <div className="bg-panel px-4 py-2.5 border-b border-line flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-bad inline-block" />
                <span className="w-3 h-3 rounded-full bg-warn inline-block" />
                <span className="w-3 h-3 rounded-full bg-good inline-block" />
                <span className="font-mono text-soft ml-2">bastion // {scenario.affectedService}</span>
              </div>
              <span className="font-mono text-beam text-[11px]">Type a command</span>
            </div>

            {/* Terminal Log Stream */}
            <div className="p-4 font-mono text-xs space-y-2 max-h-[380px] overflow-y-auto text-soft leading-relaxed">
              {terminalLogs.map((log, idx) => (
                <div
                  key={idx}
                  className={`leading-relaxed ${
                    log.startsWith("$")
                      ? "text-beam font-bold"
                      : log.includes("ALERT") || log.includes("P0") || log.includes("TIMEOUT") || log.includes("FATAL")
                      ? "text-bad font-medium"
                      : log.includes("[OK]") || log.includes("recovering") || log.includes("neutralized")
                      ? "text-good"
                      : log.includes("[TOOL EXEC]")
                      ? "text-beam font-semibold"
                      : "text-soft"
                  }`}
                >
                  {log}
                </div>
              ))}
              <div ref={terminalEndRef} />
            </div>

            {/* Terminal Command Input */}
            <div className="p-3 bg-panel border-t border-line flex items-center gap-2">
              <span className="text-beam font-mono font-bold">$</span>
              <input
                type="text"
                placeholder="Enter command e.g. psql -c '...', kubectl logs, trip-circuit-breaker, rollback..."
                value={commandInput}
                onChange={(e) => setCommandInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") executeCommand(commandInput);
                }}
                className="flex-1 bg-transparent font-mono text-xs text-ink focus:outline-none"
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
            <Card className="border-beam/40 bg-panel">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm text-beam flex items-center gap-2">
                  <Search className="w-4 h-4 text-beam" />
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
                    className="w-full text-xs justify-start font-mono text-soft border-line hover:border-beam hover:text-beam cursor-pointer"
                    onClick={() => executeCommand(tool.command)}
                  >
                    <ChevronRight className="w-3.5 h-3.5 text-beam shrink-0" />
                    <span className="truncate">{tool.name}</span>
                  </Button>
                ))}
              </CardContent>
            </Card>

            {/* Playbook Solutions */}
            <Card className="border-bad/40 bg-panel">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm text-bad flex items-center gap-2">
                  <Flame className="w-4 h-4 text-bad" />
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
                    className="p-2.5 rounded-xl bg-panel/90 border border-line hover:border-beam text-xs space-y-1 cursor-pointer transition-all"
                  >
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className="font-bold text-ink">{sol.title}</span>
                      <span className="text-beam">{sol.effectivenessScore}% Eff.</span>
                    </div>
                    <p className="text-[10px] text-faint">{sol.tradeOff}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Resolution & Explain Decisions CTA */}
            <div className="p-4 rounded-xl bg-panel/90 border border-beam/40 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-ink">Active Mitigations:</span>
                <Badge variant={isResolved ? "emerald" : "amber"}>
                  {isResolved ? "Incident Stabilized" : `${appliedMitigations.length} Triggered`}
                </Badge>
              </div>

              <div className="space-y-1 text-xs">
                {appliedMitigations.length === 0 ? (
                  <div className="text-faint text-[11px] italic">No mitigation runbooks executed yet.</div>
                ) : (
                  appliedMitigations.map((action, i) => (
                    <div key={i} className="flex items-center gap-1.5 text-good font-mono text-[11px]">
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
        <div className="fixed inset-0 z-50 bg-panel backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-2xl w-full bg-panel border border-beam/40 rounded-3xl shadow-2xl p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto">
            {!evaluationResult ? (
              <div className="space-y-5">
                <div className="flex items-start justify-between">
                  <div>
                    <Badge variant="beam" className="mb-1">
                      INCIDENT COMMANDER DEFENSE
                    </Badge>
                    <h3 className="text-xl font-bold text-ink">
                      Explain Your Decisions &amp; Recovery Strategy
                    </h3>
                    <p className="text-xs text-faint">
                      Your root cause, trade-offs and prevention plan are scored from what you write here.
                    </p>
                  </div>
                  <button
                    onClick={() => setShowExplanationModal(false)}
                    className="text-faint hover:text-ink text-sm"
                  >
                    ✕
                  </button>
                </div>

                {/* Question 1: Root Cause */}
                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-beam font-semibold block">
                    1. Root Cause Analysis: What triggered this incident?
                  </label>
                  <textarea
                    rows={2}
                    value={candidateRootCause}
                    onChange={(e) => setCandidateRootCause(e.target.value)}
                    placeholder="e.g. Unindexed foreign key lock contention on ledger_accounts blocking connection pool..."
                    className="w-full p-2.5 rounded-xl bg-panel border border-line text-xs text-ink focus:outline-none focus:border-beam"
                  />
                </div>

                {/* Question 2: Trade-offs Accepted */}
                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-warn font-semibold block">
                    2. Trade-offs: What trade-offs did you make during mitigation?
                  </label>
                  <textarea
                    rows={2}
                    value={candidateTradeOffs}
                    onChange={(e) => setCandidateTradeOffs(e.target.value)}
                    placeholder="e.g. Aborted batch analytics queries and shed non-idempotent traffic to protect checkout availability..."
                    className="w-full p-2.5 rounded-xl bg-panel border border-line text-xs text-ink focus:outline-none focus:border-beam"
                  />
                </div>

                {/* Question 3: Recovery & Prevention */}
                <div className="space-y-1.5">
                  <label className="text-xs font-mono text-good font-semibold block">
                    3. Recovery Strategy: How will you permanently prevent recurrence?
                  </label>
                  <textarea
                    rows={2}
                    value={candidateRecoveryStrategy}
                    onChange={(e) => setCandidateRecoveryStrategy(e.target.value)}
                    placeholder="e.g. Create CONCURRENTLY index on foreign key, add PgBouncer statement pooling, and automated canary rollbacks..."
                    className="w-full p-2.5 rounded-xl bg-panel border border-line text-xs text-ink focus:outline-none focus:border-beam"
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
                    className="text-xs text-beam hover:underline font-mono cursor-pointer"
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
                      <Busy />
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
                    <Badge variant="emerald">Your score</Badge>
                    <h3 className="text-xl font-bold text-ink mt-1">
                      {evaluationResult.performanceTier}
                    </h3>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-extrabold font-mono text-beam">
                      {evaluationResult.overallScore}/100
                    </div>
                    <span className="text-[10px] text-faint font-mono">
                      Mitigation: {evaluationResult.mitigationTimeSec}s
                    </span>
                  </div>
                </div>

                {/* 5-Dimension Scoring Breakdown */}
                <div className="space-y-3">
                  {evaluationResult.dimensionScores.map((dim, i) => (
                    <div key={i} className="p-3 rounded-xl bg-panel/90 border border-line space-y-1">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-ink font-semibold">{dim.dimension}</span>
                        <span className="text-beam font-bold">
                          {dim.score}/{dim.maxScore} pts
                        </span>
                      </div>
                      <p className="text-[11px] text-soft">{dim.feedback}</p>
                    </div>
                  ))}
                </div>

                {/* Synthesis Feedback */}
                <div className="p-3.5 rounded-xl bg-well border border-beam/40 text-xs text-ink">
                  <span className="text-[10px] font-mono text-beam font-semibold block mb-0.5">
                    Incident Commander Synthesis
                  </span>
                  <p>{evaluationResult.summaryFeedback}</p>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <Button
                    variant="gradient"
                    size="md"
                    className="w-full font-bold cursor-pointer"
                    onClick={handleFinish}
                  >
                    Finish and go to dashboard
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
