"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, ClipboardList, Gauge, Timer } from "lucide-react";

const items = [
  ["Problems", "/coding-practice", BookOpen],
  ["Timed test", "/coding-practice/assessments", Timer],
  ["Submissions", "/coding-practice/submissions", ClipboardList],
  ["My progress", "/coding-practice/progress", Gauge],
] as const;

export default function PracticeNav() {
  return <Suspense fallback={<div className="h-14 border-b border-slate-200 bg-white"/>}><PracticeNavLinks/></Suspense>;
}

function PracticeNavLinks() {
  const pathname = usePathname();
  // The coding workspace has its own toolbar and needs the room.
  if (/^\/coding-practice\/[^/]+$/.test(pathname) && !items.some(([, href]) => href === pathname)) return null;
  return <div className="border-b border-slate-200 bg-white"><nav className="mx-auto flex max-w-[1320px] gap-1 overflow-x-auto px-4 py-2 [scrollbar-width:none] sm:px-6 lg:px-8" aria-label="Coding Practice navigation">{items.map(([label, href, Icon]) => {
    const active = href === "/coding-practice" ? !items.some(([, other]) => other !== href && pathname.startsWith(other)) : pathname.startsWith(href);
    return <Link key={href} href={href} className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${active ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"}`}><Icon size={16}/>{label}</Link>;
  })}</nav></div>;
}
