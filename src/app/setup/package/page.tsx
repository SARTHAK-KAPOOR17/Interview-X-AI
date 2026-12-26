"use client";

import Link from "next/link";
import { useInterview, SALARY_PACKAGES } from "@/context/InterviewContext";
import SetupStepper from "@/components/SetupStepper";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { ArrowLeft, ArrowRight, CheckCircle2, IndianRupee } from "lucide-react";

export default function SalaryPackagePage() {
  const { selectedSalary, setSelectedSalary, selectedRole } = useInterview();

  return (
    <div className="min-h-screen pb-20">
      <SetupStepper />
      <div className="mx-auto max-w-5xl space-y-8 px-4 pt-8 sm:px-6 lg:px-8">
        <header className="space-y-3 text-center">
          <Badge variant="cyanOnLight">STEP 4 OF 6: TARGET PACKAGE</Badge>
          <h1 className="text-3xl font-extrabold text-slate-900">Choose a package band</h1>
          <p className="mx-auto max-w-2xl text-sm text-slate-600">We use this range to calibrate question depth for {selectedRole.title}. It does not predict or guarantee compensation.</p>
        </header>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SALARY_PACKAGES.map((option) => {
            const selected = selectedSalary.id === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setSelectedSalary(option)}
                className={`rounded-2xl border p-5 text-left transition-colors ${selected ? "border-cyan-400 bg-[#0b142f] ring-1 ring-cyan-400/50" : "border-slate-800 bg-[#080d1e] hover:border-slate-600"}`}
              >
                <span className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-2xl font-bold text-white"><IndianRupee size={20} className="text-cyan-300" />{option.bracket}</span>
                  {selected && <CheckCircle2 size={20} className="shrink-0 text-cyan-300" />}
                </span>
                <span className="mt-4 block text-sm font-semibold text-cyan-200">{option.tierName}</span>
                <span className="mt-1 block text-xs text-slate-400">{option.pressureLevel}</span>
                <span className="mt-3 block text-sm leading-5 text-slate-300">{option.expectations}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-slate-300 pt-6">
          <Link href="/setup/experience"><Button variant="ghostOnLight" size="md"><ArrowLeft className="mr-1.5 h-4 w-4" />Back to Experience</Button></Link>
          <Link href="/setup/duration"><Button variant="gradient" size="md" className="px-6">Next: Duration Selection<ArrowRight className="ml-1.5 h-4 w-4" /></Button></Link>
        </div>
      </div>
    </div>
  );
}
