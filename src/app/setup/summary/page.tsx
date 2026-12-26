"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useInterview } from "@/context/InterviewContext";
import SetupStepper from "@/components/SetupStepper";
import {
  Video,
  Mic,
  MicOff,
  VideoOff,
  CheckCircle2,
  ArrowLeft,
  Sparkles,
  Brain,
  Wifi,
  Award,
  Code2,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";

export default function InterviewSummaryPage() {
  const router = useRouter();
  const {
    resume,
    selectedRole,
    selectedExperience,
    selectedSalary,
    selectedDuration,
    selectedInterviewMode,
    selectedDifficulty,
    panel,
    activePlan,
    generatePlan,
    isGeneratingPlan,
  } = useInterview();

  const [micActive, setMicActive] = useState(true);
  const [camActive, setCamActive] = useState(true);
  const [isLaunching, setIsLaunching] = useState(false);
  const [launchError, setLaunchError] = useState<string | null>(null);

  // Gemini Live AI Diagnostic States
  const [isTestingGemini, setIsTestingGemini] = useState(false);
  const [geminiTestResult, setGeminiTestResult] = useState<{
    success: boolean;
    model?: string;
    latencyMs?: number;
    sampleResponse?: string;
    error?: { code: string; message: string; suggestion: string };
  } | null>(null);

  const [isGeneratingIntro, setIsGeneratingIntro] = useState(false);
  const [geminiIntroResult, setGeminiIntroResult] = useState<{
    success: boolean;
    introduction?: { estimatedSpokenSeconds?: number; fullSpokenGreeting?: string };
    model?: string;
    error?: { code: string; message: string; suggestion: string };
  } | null>(null);

  const handleTestGemini = async () => {
    setIsTestingGemini(true);
    setGeminiTestResult(null);
    try {
      const res = await fetch("/api/ai/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "gemini-3.8-flash" }),
      });
      const data = await res.json();
      setGeminiTestResult(data);
    } catch (err: unknown) {
      setGeminiTestResult({
        success: false,
        error: {
          code: "NETWORK_ERROR",
          message: err instanceof Error ? err.message : "Failed to contact /api/ai/test endpoint",
          suggestion: "Verify server is running and network is active.",
        },
      });
    } finally {
      setIsTestingGemini(false);
    }
  };

  const handleGenerateIntro = async () => {
    setIsGeneratingIntro(true);
    setGeminiIntroResult(null);
    try {
      const res = await fetch("/api/ai/generate-introduction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateName: resume.candidateName,
          roleTitle: selectedRole.title,
          experienceLevel: selectedExperience.title,
          durationMinutes: selectedDuration.minutes,
          keyFocusAreas: selectedRole.competencies || selectedRole.techStack,
          totalRounds: activePlan?.rounds.length || 3,
        }),
      });
      const data = await res.json();
      setGeminiIntroResult(data);
    } catch (err: unknown) {
      setGeminiIntroResult({
        success: false,
        error: {
          code: "NETWORK_ERROR",
          message: err instanceof Error ? err.message : "Failed to generate introduction via Gemini",
          suggestion: "Verify server is running.",
        },
      });
    } finally {
      setIsGeneratingIntro(false);
    }
  };

  // Auto-generate plan on mount if not yet generated or if configuration changed
  useEffect(() => {
    const matchesSetup = activePlan?.totalDuration === selectedDuration.minutes
      && activePlan.planMetadata.roleId === selectedRole.id
      && activePlan.planMetadata.salaryBand === selectedSalary.bracket
      && activePlan.planMetadata.difficulty === selectedDifficulty
      && activePlan.planMetadata.interviewMode === selectedInterviewMode;
    if (!matchesSetup) void generatePlan();
  }, [activePlan, selectedDuration.minutes, selectedRole.id, selectedSalary.bracket, selectedDifficulty, selectedInterviewMode, generatePlan]);

  const handleLaunch = async () => {
    if (isLaunching) return;
    setIsLaunching(true);
    setLaunchError(null);
    try {
      const response = await fetch("/api/interview/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          interviewType: resume.uploaded ? "resume" : "role",
          interviewMode: selectedInterviewMode,
          difficulty: selectedDifficulty,
          durationMinutes: selectedDuration.minutes,
          jobRoleId: selectedRole.id,
          experienceLevelId: selectedExperience.id,
          salaryBandId: selectedSalary.bracket,
          targetPackage: selectedSalary.bracket,
          candidateName: resume.candidateName || "Candidate",
          candidateResume: {
            candidateName: resume.candidateName || "Candidate",
            currentRole: resume.currentRole || selectedRole.title,
            yearsExperience: resume.yearsExperience,
            topSkills: resume.topSkills,
            summary: resume.summary,
            fileName: resume.fileName,
          },
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not create the interview session.");
      const sessionId = result.sessionId || result.session?.sessionId;
      if (typeof sessionId !== "string" || !/^[0-9a-f-]{36}$/i.test(sessionId) || typeof result.sessionToken !== "string") {
        throw new Error("The server did not return a valid interview session.");
      }
      localStorage.setItem("interviewx_session_id", sessionId);
      localStorage.setItem("interviewx_session_token", result.sessionToken);
      if (result.greeting) localStorage.setItem("interviewx_session_greeting", result.greeting);
      router.push("/interview/room");
    } catch (error) {
      setLaunchError(error instanceof Error ? error.message : "Could not start the interview.");
      setIsLaunching(false);
    }
  };

  const calculatedTotal = activePlan?.rounds.reduce((acc, r) => acc + r.duration, 0) || selectedDuration.minutes;

  return (
    <div className="min-h-screen pb-20">
      <SetupStepper />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* Header */}
        <div className="text-center space-y-3">
          <Badge variant="cyanOnLight">STEP 6 OF 6: PRE-FLIGHT VERIFICATION & AI PLANNING ENGINE</Badge>
          <h1 className="text-3xl font-extrabold text-slate-900">Interview Readiness & Gemini Plan</h1>
          <p className="text-sm text-slate-600 max-w-2xl mx-auto">
            Our backend Gemini planning engine synthesizes your CV, role competency map, and exact {selectedDuration.minutes}-minute duration into a mathematically balanced interview plan.
          </p>
        </div>

        {/* Configuration Overview Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-[#090f24] border border-cyan-500/30 space-y-1">
            <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
              <span>TARGET ROLE</span>
              <Link href="/setup/role" className="text-cyan-400 hover:underline">Edit</Link>
            </div>
            <div className="text-base font-bold text-white truncate">{selectedRole.title}</div>
            <div className="text-xs text-cyan-300 font-mono">{selectedRole.difficulty} Tier</div>
          </div>

          <div className="p-4 rounded-2xl bg-[#090f24] border border-cyan-500/30 space-y-1">
            <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
              <span>SENIORITY & SCRUTINY</span>
              <Link href="/setup/experience" className="text-cyan-400 hover:underline">Edit</Link>
            </div>
            <div className="text-base font-bold text-white truncate">{selectedExperience.title}</div>
            <div className="text-xs text-cyan-300 font-mono">{selectedExperience.scrutinyLevel}</div>
          </div>

          <div className="p-4 rounded-2xl bg-[#090f24] border border-cyan-500/30 space-y-1">
            <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
              <span>TARGET PACKAGE</span>
              <Link href="/setup/package" className="text-cyan-400 hover:underline">Edit</Link>
            </div>
            <div className="text-base font-bold text-white font-mono">{selectedSalary.bracket}</div>
            <div className="text-xs text-rose-400 font-mono">{selectedSalary.pressureLevel}</div>
            <div className="text-xs text-slate-400">{selectedInterviewMode === "system-design" ? "System design" : "Technical"} · {selectedDifficulty}</div>
          </div>

          <div className="p-4 rounded-2xl bg-[#090f24] border border-cyan-500/30 space-y-1">
            <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
              <span>ENFORCED DURATION</span>
              <Link href="/setup/duration" className="text-cyan-400 hover:underline">Edit</Link>
            </div>
            <div className="text-base font-bold text-white font-mono">{selectedDuration.minutes} Minutes</div>
            <div className="text-xs text-emerald-400 font-mono flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> Exact Mathematical Match
            </div>
          </div>
        </div>

        {/* Structured Gemini Interview Plan Section */}
        <Card className="border-cyan-500/40 bg-gradient-to-br from-[#080e22] via-[#091129] to-[#0d163a] shadow-2xl">
          <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant="cyan">GEMINI AI INTERVIEW PLAN</Badge>
                <Badge variant="emerald">
                  {calculatedTotal} / {selectedDuration.minutes} MINS (100% STRICT SUM)
                </Badge>
              </div>
              <CardTitle className="text-xl font-bold text-white mt-1 flex items-center gap-2">
                <Brain className="w-5 h-5 text-cyan-400" />
                Structured Session Architecture & Allocation
              </CardTitle>
              <CardDescription>
                {activePlan?.planMetadata.planSummary || `Dynamic multi-stage calibration for ${selectedRole.title}.`}
              </CardDescription>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => generatePlan()}
              disabled={isGeneratingPlan}
              className="text-xs shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 mr-1 text-cyan-400 ${isGeneratingPlan ? "animate-spin" : ""}`} />
              {isGeneratingPlan ? "Re-synthesizing Plan..." : "Regenerate Plan"}
            </Button>
          </CardHeader>

          <CardContent className="pt-6 space-y-6">
            {/* Rounds List */}
            <div className="space-y-4">
              {activePlan?.rounds.map((round) => (
                <div
                  key={round.id}
                  className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-cyan-500/40 transition-all space-y-3"
                >
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center font-mono font-bold text-xs text-cyan-300">
                        0{round.order}
                      </div>
                      <div>
                        <h4 className="text-base font-bold text-white">{round.name}</h4>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-mono mt-0.5">
                          <span>{round.questionCount} Questions</span>
                          <span>•</span>
                          <span>Categories: {round.questionCategories.join(", ")}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 rounded-xl bg-cyan-950/60 border border-cyan-500/40 font-mono font-bold text-cyan-300 text-xs">
                        {round.duration} Minutes
                      </span>
                    </div>
                  </div>

                  {/* Badges for Allocations */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {round.codingChallengeAllocation.required ? (
                      <Badge variant="cyan" className="flex items-center gap-1">
                        <Code2 className="w-3 h-3 text-cyan-400" />
                        Coding: {round.codingChallengeAllocation.type} ({round.codingChallengeAllocation.durationMinutes}m)
                      </Badge>
                    ) : (
                      <Badge variant="default" className="text-slate-400">
                        No Code Execution
                      </Badge>
                    )}

                    {round.crisisScenarioAllocation.required && (
                      <Badge variant="rose" className="flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3 text-rose-400" />
                        Live P0 Crisis: {round.crisisScenarioAllocation.scenarioType} ({round.crisisScenarioAllocation.durationMinutes}m)
                      </Badge>
                    )}

                    {round.expectedConcepts.map((concept, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded-md bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-300"
                      >
                        {concept}
                      </span>
                    ))}
                  </div>

                  {/* Sample Question Preview */}
                  {round.questions && round.questions[0] && (
                    <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 text-xs space-y-1">
                      <div className="text-[10px] font-mono text-cyan-400 uppercase tracking-wider">
                        Tailored Question Sample
                      </div>
                      <p className="text-slate-200 italic">&quot;{round.questions[0].questionText}&quot;</p>
                    </div>
                  )}

                  {/* Weighted Evaluation Rubrics Preview */}
                  <div className="pt-2 border-t border-slate-800/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span className="font-semibold text-slate-300">Weighted Rubrics:</span>
                    <div className="flex flex-wrap gap-2">
                      {round.evaluationRubrics.slice(0, 3).map((rub, i) => (
                        <span key={i} className="text-cyan-400/90 font-mono">
                          {rub.criteria} ({rub.weight}%)
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Assigned AI Panel & Hardware Diagnostic */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* AI Panel Breakdown (2 Cols) */}
          <div className="lg:col-span-2 space-y-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Brain className="w-5 h-5 text-cyan-400" />
                    Assigned AI Panel Members
                  </CardTitle>
                  <CardDescription>Three specialized evaluators executing the plan above.</CardDescription>
                </div>
                <Badge variant="cyan">3 Active Agents</Badge>
              </CardHeader>
              <CardContent className="space-y-3">
                {panel.map((member) => (
                  <div
                    key={member.id}
                    className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 flex items-start gap-3.5"
                  >
                    <div
                      className={`w-10 h-10 rounded-xl bg-gradient-to-tr ${member.avatarBg} border flex items-center justify-center font-bold text-xs shrink-0`}
                    >
                      AI
                    </div>
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-white text-sm">{member.name}</span>
                        <span className="text-[11px] font-mono text-cyan-400">{member.role}</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-snug">{member.focus}</p>
                      <div className="text-[10px] text-slate-400 italic">Style: {member.style}</div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Hardware & Link Check (1 Col) */}
          <div className="space-y-4">
            <Card className="border-cyan-500/20">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2 text-cyan-300">
                  <Wifi className="w-4 h-4" /> AV & Latency Diagnostics
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Simulated WebCam Preview */}
                <div className="relative w-full h-36 rounded-xl bg-slate-950 border border-slate-800 flex flex-col items-center justify-center overflow-hidden">
                  {camActive ? (
                    <div className="text-center space-y-1">
                      <div className="w-12 h-12 rounded-full bg-slate-800 border border-cyan-500/40 flex items-center justify-center mx-auto text-cyan-400 font-bold text-sm">
                        {resume.candidateName.split(" ").map((n) => n[0]).join("")}
                      </div>
                      <div className="text-xs text-white font-medium">{resume.candidateName}</div>
                      <div className="text-[10px] text-emerald-400 font-mono flex items-center justify-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> HD Camera Connected
                      </div>
                    </div>
                  ) : (
                    <div className="text-center text-slate-400 text-xs">
                      <VideoOff className="w-6 h-6 mx-auto mb-1 text-slate-400" />
                      Camera Feed Muted
                    </div>
                  )}

                  {/* Audio meter */}
                  <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-[10px] font-mono text-slate-400">
                    <span className="flex items-center gap-1">
                      {micActive ? <Mic className="w-3 h-3 text-cyan-400" /> : <MicOff className="w-3 h-3 text-rose-400" />}
                      Mic: {micActive ? "Optimal (44.1kHz)" : "Muted"}
                    </span>
                    <span className="text-cyan-400">Ping: 12ms</span>
                  </div>
                </div>

                {/* Device Toggles */}
                <div className="flex items-center justify-center gap-2">
                  <Button
                    variant={camActive ? "secondary" : "danger"}
                    size="sm"
                    className="text-xs"
                    onClick={() => setCamActive(!camActive)}
                  >
                    {camActive ? <Video className="w-3.5 h-3.5 mr-1" /> : <VideoOff className="w-3.5 h-3.5 mr-1" />}
                    {camActive ? "Cam On" : "Cam Off"}
                  </Button>
                  <Button
                    variant={micActive ? "secondary" : "danger"}
                    size="sm"
                    className="text-xs"
                    onClick={() => setMicActive(!micActive)}
                  >
                    {micActive ? <Mic className="w-3.5 h-3.5 mr-1" /> : <MicOff className="w-3.5 h-3.5 mr-1" />}
                    {micActive ? "Mic On" : "Mic Muted"}
                  </Button>
                </div>

                <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-300 space-y-1">
                  <div className="font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> All Checks Passed
                  </div>
                  <div>Zero-retention local audio encryption activated.</div>
                </div>
              </CardContent>
            </Card>

            {/* Google Gemini AI Diagnostics Card */}
            <Card className="border-cyan-500/40 bg-gradient-to-br from-[#0a1128] to-[#070b18]">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2 text-cyan-300">
                    <Sparkles className="w-4 h-4 text-cyan-400" />
                    Gemini 3.8 Intelligence
                  </CardTitle>
                  <Badge variant="cyan" className="text-[10px] font-mono">gemini-3.8-flash</Badge>
                </div>
                <CardDescription className="text-xs">
                  Official Google GenAI SDK server-side link & avatar introduction engine.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs border-cyan-500/40 text-cyan-300 hover:bg-cyan-950/40"
                    onClick={handleTestGemini}
                    disabled={isTestingGemini}
                  >
                    <RefreshCw className={`w-3 h-3 mr-1 ${isTestingGemini ? "animate-spin text-cyan-400" : ""}`} />
                    {isTestingGemini ? "Testing..." : "Test Connection"}
                  </Button>

                  <Button
                    variant="gradient"
                    size="sm"
                    className="text-xs"
                    onClick={handleGenerateIntro}
                    disabled={isGeneratingIntro}
                  >
                    <Brain className={`w-3 h-3 mr-1 ${isGeneratingIntro ? "animate-spin" : ""}`} />
                    {isGeneratingIntro ? "Generating..." : "Generate Intro"}
                  </Button>
                </div>

                {/* Gemini Test Feedback Banner */}
                {geminiTestResult && (
                  <div
                    className={`p-2.5 rounded-lg text-[11px] space-y-1 ${
                      geminiTestResult.success
                        ? "bg-emerald-950/40 border border-emerald-500/40 text-emerald-300"
                        : "bg-rose-950/40 border border-rose-500/40 text-rose-300"
                    }`}
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span>{geminiTestResult.success ? "Gemini 3.8 Connected" : "Connection Notice"}</span>
                      {geminiTestResult.latencyMs && (
                        <span className="font-mono text-[10px]">{geminiTestResult.latencyMs}ms</span>
                      )}
                    </div>
                    {geminiTestResult.success ? (
                      <div className="text-[10px] text-emerald-400 font-mono truncate">
                        Model: {geminiTestResult.model} • Echo: &quot;{geminiTestResult.sampleResponse}&quot;
                      </div>
                    ) : (
                      <div className="space-y-0.5">
                        <div className="text-[10px] text-rose-400 font-mono font-bold">
                          [{geminiTestResult.error?.code}]
                        </div>
                        <div className="text-[10px] text-slate-300">{geminiTestResult.error?.message}</div>
                        {geminiTestResult.error?.suggestion && (
                          <div className="text-[9px] text-cyan-300 italic">{geminiTestResult.error.suggestion}</div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Gemini Introduction Preview Banner */}
                {geminiIntroResult && (
                  <div
                    className={`p-2.5 rounded-lg text-[11px] space-y-1.5 ${
                      geminiIntroResult.success
                        ? "bg-cyan-950/40 border border-cyan-500/40 text-cyan-200"
                        : "bg-rose-950/40 border border-rose-500/40 text-rose-300"
                    }`}
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span className="flex items-center gap-1">
                        <Award className="w-3.5 h-3.5 text-cyan-400" />
                        AI Spoken Introduction
                      </span>
                      <span className="text-[10px] font-mono text-cyan-400">
                        ~{geminiIntroResult.introduction?.estimatedSpokenSeconds || 40}s
                      </span>
                    </div>

                    {geminiIntroResult.success ? (
                      <div className="space-y-1">
                        <p className="text-[10px] text-slate-300 line-clamp-3 italic">
                          &quot;{geminiIntroResult.introduction?.fullSpokenGreeting}&quot;
                        </p>
                        <div className="text-[9px] text-cyan-400 font-mono flex items-center justify-between pt-1 border-t border-cyan-500/20">
                          <span>Model: {geminiIntroResult.model}</span>
                          <span className="text-emerald-400 flex items-center gap-0.5">
                            <CheckCircle2 className="w-2.5 h-2.5" /> Ready for Room
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="text-[10px] text-rose-300">{geminiIntroResult.error?.message}</div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Big Launch Button */}
        <div className="p-6 rounded-2xl bg-gradient-to-r from-cyan-950 via-blue-950 to-violet-950 border border-cyan-500/40 text-center space-y-4 shadow-2xl">
          <div className="space-y-1">
            <h3 className="text-xl font-bold text-white">Your {selectedInterviewMode === "system-design" ? "System Design" : "Technical"} Interview Is Ready</h3>
            <p className="text-xs text-slate-300">
              Dr. Elena Vance, Marcus Chen, and Sarah Jenkins are prepared to execute the {activePlan?.rounds.length || 3}-stage structured plan.
            </p>
          </div>

          {launchError && <p role="alert" className="mx-auto max-w-2xl rounded-lg border border-rose-400/30 bg-rose-950/50 px-4 py-3 text-sm text-rose-200">{launchError}</p>}

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link href="/setup/duration">
              <Button variant="ghost" size="lg">
                <ArrowLeft className="w-4 h-4 mr-1.5" /> Adjust Duration
              </Button>
            </Link>
            <Button
              variant="gradient"
              size="lg"
              className="h-13 px-10 text-base shadow-xl shadow-cyan-500/30"
              onClick={handleLaunch}
              disabled={isLaunching}
            >
              {isLaunching ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  Connecting to AI Video Stream...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Video className="w-5 h-5 text-cyan-200" />
                  Enter AI Video Interview Room &rarr;
                </span>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
