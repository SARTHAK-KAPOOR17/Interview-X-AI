"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, FileText, Award, Zap, DollarSign, Clock, Layers } from "lucide-react";

const STEPS = [
  { id: 1, name: "Resume Audit", path: "/resume-analysis", icon: FileText },
  { id: 2, name: "Job Role", path: "/setup/role", icon: Award },
  { id: 3, name: "Experience", path: "/setup/experience", icon: Zap },
  { id: 4, name: "Salary & Stakes", path: "/setup/package", icon: DollarSign },
  { id: 5, name: "Duration", path: "/setup/duration", icon: Clock },
  { id: 6, name: "Pre-Flight", path: "/setup/summary", icon: Layers },
];

export default function SetupStepper() {
  const pathname = usePathname();

  const getCurrentStepIndex = () => {
    const idx = STEPS.findIndex((s) => s.path === pathname);
    return idx === -1 ? 0 : idx;
  };

  const currentIndex = getCurrentStepIndex();

  return (
    <div className="w-full bg-[#070b1a]/90 border-b border-cyan-500/10 py-3 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between relative">
          {/* Background connecting track */}
          <div className="absolute top-1/2 left-4 right-4 h-0.5 bg-slate-800 -translate-y-1/2 z-0 hidden md:block" />
          
          {/* Active progress bar */}
          <div
            className="absolute top-1/2 left-4 h-0.5 bg-gradient-to-r from-cyan-500 via-blue-500 to-violet-500 -translate-y-1/2 z-0 transition-all duration-500 hidden md:block"
            style={{
              width: `${(currentIndex / (STEPS.length - 1)) * 95}%`,
            }}
          />

          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            const isCompleted = idx < currentIndex;
            const isCurrent = idx === currentIndex;

            return (
              <Link
                key={step.id}
                href={step.path}
                className="group relative z-10 flex flex-col items-center focus:outline-none"
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-300 font-mono text-xs ${
                    isCurrent
                      ? "bg-gradient-to-tr from-cyan-500 to-blue-600 text-white font-bold ring-4 ring-cyan-500/20 shadow-lg shadow-cyan-500/40 scale-110"
                      : isCompleted
                      ? "bg-slate-800 border border-cyan-500/40 text-cyan-400 group-hover:border-cyan-400"
                      : "bg-[#0b1022] border border-slate-800 text-slate-400 group-hover:border-slate-700"
                  }`}
                >
                  {isCompleted ? <Check className="w-4 h-4 text-cyan-400" /> : <Icon className="w-4 h-4" />}
                </div>

                <span
                  className={`mt-1.5 text-[11px] font-medium tracking-tight whitespace-nowrap transition-colors hidden sm:block ${
                    isCurrent
                      ? "text-cyan-300 font-semibold"
                      : isCompleted
                      ? "text-slate-300"
                      : "text-slate-400 group-hover:text-slate-400"
                  }`}
                >
                  {step.name}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
