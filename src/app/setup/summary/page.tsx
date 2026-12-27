"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useInterview } from "@/context/InterviewContext";
import { LEVELS, startingLevel } from "@/lib/interview-engine/adaptive";
import SetupStepper from "@/components/SetupStepper";
import {
  Video,
  ArrowLeft,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";

export default function InterviewSummaryPage() {
  const router = useRouter();
  const { user } = useAuth();
  const {
    resume,
    selectedRole,
    selectedExperience,
    selectedSalary,
    selectedDuration,
    selectedInterviewMode,
    selectedDifficulty,
    activePlan,
    generatePlan,
    isGeneratingPlan,
  } = useInterview();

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

  // Auto-generate plan on mount if not yet generated or if configuration changed
  useEffect(() => {
    const matchesSetup = activePlan?.totalDuration === selectedDuration.minutes
      && activePlan.planMetadata.roleId === selectedRole.id
      && activePlan.planMetadata.salaryBand === selectedSalary.bracket
      && activePlan.planMetadata.difficulty === selectedDifficulty
      && activePlan.planMetadata.interviewMode === selectedInterviewMode;
    if (!matchesSetup) void generatePlan();
  }, [activePlan, selectedDuration.minutes, selectedRole.id, selectedSalary.bracket, selectedDifficulty, selectedInterviewMode, generatePlan]);

  const candidateName = resume.candidateName || user?.full_name || "Candidate";
  // The same rule the server uses to choose the first question.
  const firstLevel = startingLevel({ experienceLevel: selectedExperience.id, years: resume.uploaded ? resume.yearsExperience || undefined : undefined, salaryBand: selectedSalary.bracket, difficulty: selectedDifficulty });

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
          candidateName,
          resumeFileName: resume.fileName,
          candidateResume: {
            candidateName,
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

  return (
    <div className="min-h-screen pb-20">
      <SetupStepper />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* Header */}
        <div className="text-center space-y-3">
          <Badge variant="cyanOnLight">STEP 6 OF 6: REVIEW AND START</Badge>
          <h1 className="text-3xl font-extrabold text-slate-900">Review your interview</h1>
          <p className="text-sm text-slate-600 max-w-2xl mx-auto">
            Check your choices, then enter the interview room.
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
            <div className="text-xs text-cyan-300 font-mono">{selectedRole.track}</div>
          </div>

          <div className="p-4 rounded-2xl bg-[#090f24] border border-cyan-500/30 space-y-1">
            <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
              <span>EXPERIENCE</span>
              <Link href="/setup/experience" className="text-cyan-400 hover:underline">Edit</Link>
            </div>
            <div className="text-base font-bold text-white truncate">{selectedExperience.title}</div>
            <div className="text-xs text-cyan-300 font-mono">{selectedExperience.years}</div>
          </div>

          <div className="p-4 rounded-2xl bg-[#090f24] border border-cyan-500/30 space-y-1">
            <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
              <span>TARGET PACKAGE</span>
              <Link href="/setup/package" className="text-cyan-400 hover:underline">Edit</Link>
            </div>
            <div className="text-base font-bold text-white font-mono">{selectedSalary.bracket}</div>
            <div className="text-xs text-slate-400">{selectedInterviewMode === "system-design" ? "System design" : "Technical"} · {selectedDifficulty}</div>
          </div>

          <div className="p-4 rounded-2xl bg-[#090f24] border border-cyan-500/30 space-y-1">
            <div className="flex items-center justify-between text-slate-400 text-xs font-mono">
              <span>DURATION</span>
              <Link href="/setup/duration" className="text-cyan-400 hover:underline">Edit</Link>
            </div>
            <div className="text-base font-bold text-white font-mono">{selectedDuration.minutes} Minutes</div>
          </div>
        </div>

        {/* Stages of the interview */}
        <Card className="border-cyan-500/40">
          <CardHeader>
            <CardTitle className="text-lg">Stages</CardTitle>
            <CardDescription>The time for each stage is a guide. The questions follow your answers.</CardDescription>
          </CardHeader>
          <CardContent>
            {activePlan?.rounds.length ? (
              <ol className="divide-y divide-slate-800">
                {activePlan.rounds.map((round) => (
                  <li key={round.id} className="flex items-baseline justify-between gap-4 py-3 text-sm">
                    <span>
                      <span className="font-semibold text-white">{round.name}</span>
                      <span className="block text-slate-300">{round.expectedConcepts.slice(0, 4).join(", ")}</span>
                    </span>
                    <span className="shrink-0 tabular-nums text-slate-300">{round.duration} min</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p role="status" className="text-sm text-slate-300">
                {isGeneratingPlan ? "Preparing the stages. This can take a few seconds." : "The stages could not be loaded. You can still start the interview."}
              </p>
            )}
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Your interviewer</CardTitle>
              <CardDescription>One AI interviewer speaks with you for the whole interview.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm leading-6 text-slate-300">
              <p>Your first question is at level {firstLevel} of {LEVELS.length}, {LEVELS[firstLevel - 1].name}. Good answers make the next question harder, and weak ones make it easier.</p>
              <p>Your browser asks for the camera and microphone in the interview room.</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">AI connection</CardTitle>
              <CardDescription>Optional. Sends a short message to Gemini and waits for the answer.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button variant="outline" size="sm" onClick={handleTestGemini} disabled={isTestingGemini}>
                <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isTestingGemini ? "animate-spin" : ""}`} />
                {isTestingGemini ? "Checking..." : "Check connection"}
              </Button>
              {geminiTestResult && (
                <p role="status" className={`text-sm leading-6 ${geminiTestResult.success ? "text-emerald-300" : "text-rose-300"}`}>
                  {geminiTestResult.success
                    ? `Gemini answered${geminiTestResult.latencyMs ? ` in ${(geminiTestResult.latencyMs / 1000).toFixed(1)} seconds` : ""}.`
                    : geminiTestResult.error?.message || "Gemini did not answer. Please try again."}
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Big Launch Button */}
        <div className="p-6 rounded-2xl bg-gradient-to-r from-cyan-950 via-blue-950 to-violet-950 border border-cyan-500/40 text-center space-y-4 shadow-2xl">
          <div className="space-y-1">
            <h3 className="text-xl font-bold text-white">Your {selectedInterviewMode === "system-design" ? "System Design" : "Technical"} Interview Is Ready</h3>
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
                  Starting your interview...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Video className="w-5 h-5 text-cyan-200" />
                  Enter the interview room
                </span>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
