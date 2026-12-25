"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useInterview, AVAILABLE_ROLES, JobRole } from "@/context/InterviewContext";
import SetupStepper from "@/components/SetupStepper";
import {
  Award,
  Search,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Cpu,
  Layers,
  Sparkles,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";

export default function JobRoleSelectionPage() {
  const router = useRouter();
  const { selectedRole, setSelectedRole } = useInterview();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTrack, setSelectedTrack] = useState<string>("All");

  const tracks = [
    "All",
    "Full Stack",
    "Frontend",
    "Backend",
    "Java",
    "Android",
    "iOS",
    "AI",
    "DevOps",
    "Data",
  ];

  const filteredRoles = AVAILABLE_ROLES.filter((role) => {
    const matchesSearch =
      role.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      role.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      role.techStack.some((tech) => tech.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesTrack =
      selectedTrack === "All" ||
      role.title.toLowerCase().includes(selectedTrack.toLowerCase()) ||
      role.track.toLowerCase().includes(selectedTrack.toLowerCase());

    return matchesSearch && matchesTrack;
  });

  return (
    <div className="min-h-screen pb-20">
      <SetupStepper />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* Header */}
        <div className="text-center space-y-3">
          <Badge variant="cyan">STEP 2 OF 6: TARGET POSITION</Badge>
          <h1 className="text-3xl font-extrabold text-white">Select Your Target Role</h1>
          <p className="text-sm text-slate-300 max-w-2xl mx-auto">
            Choose the engineering archetype. The AI panel calibrates its architecture rubrics, distributed failure injects, and coding probes specifically for this profile.
          </p>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search role, skills, keywords..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-900 border border-slate-700/80 text-sm text-white focus:outline-none focus:border-cyan-400 transition-colors"
            />
          </div>

          <div className="flex flex-wrap gap-1.5 w-full sm:w-auto">
            {tracks.map((track) => (
              <button
                key={track}
                onClick={() => setSelectedTrack(track)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  selectedTrack === track
                    ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                    : "bg-slate-900 text-slate-400 border border-slate-800 hover:text-white"
                }`}
              >
                {track}
              </button>
            ))}
          </div>
        </div>

        {/* Roles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredRoles.map((role) => {
            const isSelected = selectedRole.id === role.id;
            return (
              <div
                key={role.id}
                onClick={() => setSelectedRole(role)}
                className={`cursor-pointer rounded-2xl p-6 transition-all duration-300 relative border ${
                  isSelected
                    ? "bg-[#0b142e] border-cyan-400 shadow-xl shadow-cyan-500/20 ring-1 ring-cyan-400/50"
                    : "bg-[#080d1e]/80 border-slate-800 hover:border-slate-700 hover:bg-[#091024]"
                }`}
              >
                {/* Active Checkmark Pill */}
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant={role.difficulty === "Principal" ? "violet" : "cyan"}>
                        {role.difficulty} Tier
                      </Badge>
                      <Badge variant="default">{role.track}</Badge>
                      <span className="text-[11px] text-emerald-400 font-mono">{role.demand}</span>
                    </div>
                    <h3 className="text-lg font-bold text-white group-hover:text-cyan-300 transition-colors">
                      {role.title}
                    </h3>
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

                <p className="text-xs text-slate-300 leading-relaxed mb-4">{role.description}</p>

                {/* Key Focus Competencies */}
                <div className="space-y-1.5 mb-4">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                    Core Evaluation Vectors
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-300">
                    {role.competencies.map((comp) => (
                      <div key={comp} className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" />
                        <span className="truncate">{comp}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Tech Stack */}
                <div className="pt-3 border-t border-slate-800/80 flex flex-wrap gap-1.5">
                  {role.techStack.map((tech) => (
                    <span
                      key={tech}
                      className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700/60 text-[11px] font-mono text-cyan-300"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Role Summary Bar */}
        <div className="p-4 rounded-xl bg-slate-900/90 border border-cyan-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-400">Selected Target Archetype</div>
              <div className="text-sm font-bold text-white">{selectedRole.title}</div>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-between">
            <Link href="/resume-analysis">
              <Button variant="ghost" size="md">
                <ArrowLeft className="w-4 h-4 mr-1.5" /> Back
              </Button>
            </Link>
            <Link href="/setup/experience">
              <Button variant="gradient" size="md" className="px-6">
                Next: Experience Calibration
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
