"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useInterview, EXPERIENCE_LEVELS, ExperienceLevel } from "@/context/InterviewContext";
import SetupStepper from "@/components/SetupStepper";
import { choice } from "@/components/ui/choice";
import {
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export default function ExperienceLevelPage() {
  const router = useRouter();
  const { selectedExperience, setSelectedExperience, selectedRole } = useInterview();

  return (
    <div className="min-h-screen pb-20">
      <SetupStepper />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* Header */}
        <div className="text-center space-y-3">
          <h1 className="text-3xl font-extrabold text-ink">Experience Level Calibration</h1>
          <p className="text-sm text-soft max-w-2xl mx-auto">
            Calibrate the depth of inquiry for <span className="text-beam font-semibold">{selectedRole.title}</span>. Higher tiers encounter aggressive follow-up questions and zero tolerance for buzzword deflection.
          </p>
        </div>

        {/* Experience Tiers Grid */}
        <div className="stagger grid grid-cols-1 md:grid-cols-2 gap-6">
          {EXPERIENCE_LEVELS.map((tier) => {
            const isSelected = selectedExperience.id === tier.id;
            return (
              <div
                key={tier.id}
                {...choice(isSelected, () => setSelectedExperience(tier))}
                className={`cursor-pointer rounded-2xl p-6 transition-all duration-300 border relative ${
                  isSelected
                    ? "bg-panel border-beam shadow-xl ring-1 ring-beam/40"
                    : "bg-panel border-line hover:border-line hover:bg-panel"
                }`}
              >
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-mono font-bold text-beam">{tier.years}</span>
                      <Badge variant={isSelected ? "beam" : "default"}>{tier.scrutinyLevel}</Badge>
                    </div>
                    <h3 className="text-xl font-bold text-ink">{tier.title}</h3>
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

                <div className="space-y-3 text-xs mt-4">
                  <div>
                    <span className="text-faint font-semibold block mb-1 text-[10px]">
                      Expected Technical Scope
                    </span>
                    <p className="text-soft leading-relaxed">{tier.scope}</p>
                  </div>

                  <div className="p-3 rounded-xl bg-panel/80 border border-line">
                    <span className="text-beam font-semibold block mb-1 text-[10px]">
                      Adversarial Probe Focus
                    </span>
                    <p className="text-soft leading-relaxed">{tier.challengeFocus}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <p className="rounded-xl border border-line bg-panel p-4 text-sm leading-6 text-soft">
          More experience starts you with harder questions. After that, good answers raise the level and weak ones lower it.
        </p>

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between pt-6 border-t border-edge">
          <Link href="/setup/role">
            <Button variant="ghost" size="md">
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
