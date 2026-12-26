"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useInterview, INTERVIEW_DURATIONS, InterviewDuration } from "@/context/InterviewContext";
import SetupStepper from "@/components/SetupStepper";
import {
  Clock,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Timer,
  Zap,
  Layers,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";

export default function DurationSelectionPage() {
  const router = useRouter();
  const { selectedDuration, setSelectedDuration, selectedRole } = useInterview();

  return (
    <div className="min-h-screen pb-20">
      <SetupStepper />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* Header */}
        <div className="text-center space-y-3">
          <Badge variant="cyanOnLight">STEP 5 OF 6: FORMAT & PACING</Badge>
          <h1 className="text-3xl font-extrabold text-slate-900">Interview Duration & Simulation Scope</h1>
          <p className="text-sm text-slate-600 max-w-2xl mx-auto">
            Select the time commitment. From a rapid 15-minute diagnostic sprint to a full 60-minute executive crucible with multi-stage failure recovery.
          </p>
        </div>

        {/* Durations Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {INTERVIEW_DURATIONS.map((dur) => {
            const isSelected = selectedDuration.id === dur.id;
            return (
              <div
                key={dur.id}
                onClick={() => setSelectedDuration(dur)}
                className={`cursor-pointer rounded-2xl p-6 transition-all duration-300 border relative ${
                  isSelected
                    ? "bg-[#0b142f] border-cyan-400 shadow-xl shadow-cyan-500/20 ring-1 ring-cyan-400/50"
                    : "bg-[#080d1e] border-slate-800 hover:border-slate-700 hover:bg-[#091024]"
                }`}
              >
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-mono font-bold text-cyan-400 flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {dur.minutes} Minutes
                      </span>
                      <Badge variant={isSelected ? "cyan" : "default"}>{dur.format}</Badge>
                    </div>
                    <h3 className="text-xl font-bold text-white">{dur.title}</h3>
                  </div>

                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                      isSelected
                        ? "bg-cyan-500 text-slate-950 font-bold"
                        : "border border-slate-700 text-transparent"
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed mb-4">{dur.description}</p>

                {/* Stage Breakdown Timeline */}
                <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800/80 space-y-2">
                  <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">
                    Session Distribution
                  </span>
                  <div className="space-y-1.5">
                    {dur.breakdown.map((stage, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs text-slate-300">
                        <span className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                          {stage.stage}
                        </span>
                        <span className="font-mono text-cyan-300 text-[11px] font-semibold">
                          {stage.duration}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between pt-6 border-t border-slate-300">
          <Link href="/setup/package">
            <Button variant="ghostOnLight" size="md">
              <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Salary
            </Button>
          </Link>
          <Link href="/setup/summary">
            <Button variant="gradient" size="md" className="px-6">
              Next: Pre-Flight Summary
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
