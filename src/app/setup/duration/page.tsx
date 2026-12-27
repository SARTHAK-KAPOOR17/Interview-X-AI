"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useInterview, INTERVIEW_DURATIONS, InterviewDuration } from "@/context/InterviewContext";
import SetupStepper from "@/components/SetupStepper";
import { choice } from "@/components/ui/choice";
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
          <h1 className="text-3xl font-extrabold text-ink">Interview Duration & Simulation Scope</h1>
          <p className="text-sm text-soft max-w-2xl mx-auto">
            Choose how long you want to practise, from 20 to 60 minutes.
          </p>
        </div>

        {/* Durations Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {INTERVIEW_DURATIONS.map((dur) => {
            const isSelected = selectedDuration.id === dur.id;
            return (
              <div
                key={dur.id}
                {...choice(isSelected, () => setSelectedDuration(dur))}
                className={`cursor-pointer rounded-2xl p-6 transition-all duration-300 border relative ${
                  isSelected
                    ? "bg-panel border-beam shadow-xl ring-1 ring-beam/40"
                    : "bg-panel border-line hover:border-line hover:bg-panel"
                }`}
              >
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-mono font-bold text-beam flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {dur.minutes} Minutes
                      </span>
                      <Badge variant={isSelected ? "beam" : "default"}>{dur.format}</Badge>
                    </div>
                    <h3 className="text-xl font-bold text-ink">{dur.title}</h3>
                  </div>

                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                      isSelected
                        ? "bg-lamp text-night font-bold"
                        : "border border-line text-transparent"
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                </div>

                <p className="text-xs text-soft leading-relaxed mb-4">{dur.description}</p>

                {/* Stage Breakdown Timeline */}
                <div className="p-3.5 rounded-xl bg-panel/80 border border-line space-y-2">
                  <span className="text-[10px] font-mono text-faint block">
                    Session Distribution
                  </span>
                  <div className="space-y-1.5">
                    {dur.breakdown.map((stage, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs text-soft">
                        <span className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-beam" />
                          {stage.stage}
                        </span>
                        <span className="font-mono text-beam text-[11px] font-semibold">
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
        <div className="flex items-center justify-between pt-6 border-t border-edge">
          <Link href="/setup/package">
            <Button variant="ghost" size="md">
              <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Salary
            </Button>
          </Link>
          <Link href="/setup/summary">
            <Button variant="gradient" size="md" className="px-6">
              Next: Review
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
