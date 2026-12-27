"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check } from "lucide-react";

const STEPS = [
  { name: "Resume", path: "/resume-analysis" },
  { name: "Role", path: "/setup/role" },
  { name: "Experience", path: "/setup/experience" },
  { name: "Salary", path: "/setup/package" },
  { name: "Duration", path: "/setup/duration" },
  { name: "Review", path: "/setup/summary" },
];

export default function SetupStepper() {
  const pathname = usePathname();
  const current = Math.max(0, STEPS.findIndex((step) => step.path === pathname));
  return <nav aria-label="Interview setup" className="mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6">
    <ol className="flex gap-1.5 sm:gap-3">{STEPS.map((step, index) => {
      const done = index < current;
      return <li key={step.path} className="min-w-0 flex-1">
        <Link href={step.path} aria-current={index === current ? "step" : undefined} className="group block py-2">
          <span className="block h-1 overflow-hidden rounded-full bg-line"><span className={`block h-full origin-left rounded-full bg-lamp transition-transform duration-500 ease-glide ${index <= current ? "" : "scale-x-0"}`} /></span>
          <span className={`mt-2 flex items-center gap-1.5 text-sm ${index === current ? "font-semibold text-ink" : "text-faint group-hover:text-ink"} ${index === current ? "" : "max-sm:sr-only"}`}>{done && <Check size={14} className="text-good" aria-hidden />}{step.name}{done && <span className="sr-only">, done</span>}</span>
        </Link>
      </li>;
    })}</ol>
  </nav>;
}
