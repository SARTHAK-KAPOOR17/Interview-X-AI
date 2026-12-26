"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useInterview, EXPERIENCE_LEVELS, ExperienceLevel } from "@/context/InterviewContext";
import SetupStepper from "@/components/SetupStepper";
import {
  Zap,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Shield,
  Activity,
  Sliders,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";

export default function ExperienceLevelPage() {
  const router = useRouter();
  const { selectedExperience, setSelectedExperience, selectedRole } = useInterview();

  return (
    <div className="min-h-screen pb-20">
      <SetupStepper />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* Header */}
        <div className="text-center space-y-3">
          <Badge variant="cyanOnLight">STEP 3 OF 6: SENIORITY & SCRUTINY</Badge>
          <h1 className="text-3xl font-extrabold text-slate-900">Experience Level Calibration</h1>
          <p className="text-sm text-slate-600 max-w-2xl mx-auto">
            Calibrate the depth of inquiry for <span className="text-cyan-700 font-semibold">{selectedRole.title}</span>. Higher tiers encounter aggressive follow-up questions and zero tolerance for buzzword deflection.
          </p>
        </div>

        {/* Experience Tiers Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {EXPERIENCE_LEVELS.map((tier) => {
            const isSelected = selectedExperience.id === tier.id;
            return (
              <div
                key={tier.id}
                onClick={() => setSelectedExperience(tier)}
                className={`cursor-pointer rounded-2xl p-6 transition-all duration-300 border relative ${
                  isSelected
                    ? "bg-[#0c142e] border-cyan-400 shadow-xl shadow-cyan-500/20 ring-1 ring-cyan-400/50"
                    : "bg-[#080d1e] border-slate-800 hover:border-slate-700 hover:bg-[#091024]"
                }`}
              >
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-mono font-bold text-cyan-400">{tier.years}</span>
                      <Badge variant={isSelected ? "cyan" : "default"}>{tier.scrutinyLevel}</Badge>
                    </div>
                    <h3 className="text-xl font-bold text-white">{tier.title}</h3>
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

                <div className="space-y-3 text-xs mt-4">
                  <div>
                    <span className="text-slate-400 font-semibold block mb-1 uppercase tracking-wider text-[10px]">
                      Expected Technical Scope
                    </span>
                    <p className="text-slate-300 leading-relaxed">{tier.scope}</p>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800/80">
                    <span className="text-cyan-400 font-semibold block mb-1 uppercase tracking-wider text-[10px]">
                      Adversarial Probe Focus
                    </span>
                    <p className="text-slate-300 leading-relaxed">{tier.challengeFocus}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Dynamic Simulation Scrutiny Impact Card */}
        <Card className="border-cyan-500/30 bg-gradient-to-br from-slate-950 via-[#0a1024] to-slate-950">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2 text-white">
              <Sliders className="w-4 h-4 text-cyan-400" />
              Dynamic Panel Scrutiny Profile: {selectedExperience.title}
            </CardTitle>
            <CardDescription>
              How our AI interview agents adjust their questioning behavior:
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
              <span className="text-slate-400 font-mono text-[10px]">PROBING RIGOR</span>
              <div className="text-sm font-bold text-cyan-300">
                {selectedExperience.id === "executive"
                  ? "Maximum Adversarial"
                  : selectedExperience.id === "staff"
                  ? "High-Frequency Probe"
                  : "Standard Calibrated"}
              </div>
              <p className="text-slate-400 text-[11px]">
                Agents drill into failure modes, network timeouts, and thread safety.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
              <span className="text-slate-400 font-mono text-[10px]">P0 CRISIS TIMEOUT</span>
              <div className="text-sm font-bold text-rose-400">
                {selectedExperience.id === "executive"
                  ? "60 Seconds SLA"
                  : selectedExperience.id === "staff"
                  ? "90 Seconds SLA"
                  : "180 Seconds SLA"}
              </div>
              <p className="text-slate-400 text-[11px]">
                Countdown duration to identify root cause during live production outage.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
              <span className="text-slate-400 font-mono text-[10px]">TRUTH MAP PENALTY</span>
              <div className="text-sm font-bold text-violet-300">
                {selectedExperience.id === "staff" || selectedExperience.id === "executive"
                  ? "Severe (Zero Ambiguity)"
                  : "Moderate (Formative)"}
              </div>
              <p className="text-slate-400 text-[11px]">
                Heavily flags discrepancies between CV claims and live explanations.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between pt-6 border-t border-slate-300">
          <Link href="/setup/role">
            <Button variant="ghostOnLight" size="md">
              <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Role
            </Button>
          </Link>
          <Link href="/setup/package">
            <Button variant="gradient" size="md" className="px-6">
              Next: Salary & Stakes
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
