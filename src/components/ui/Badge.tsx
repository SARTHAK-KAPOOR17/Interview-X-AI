import React from "react";
import { cn } from "@/lib/utils";

const variants = {
  default: "border-line bg-raised text-soft",
  beam: "border-beam/40 bg-glow text-beam",
  emerald: "border-good/40 bg-good/12 text-good",
  amber: "border-warn/40 bg-warn/12 text-warn",
  rose: "border-bad/40 bg-bad/12 text-bad",
  outline: "border-line bg-transparent text-faint",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> { variant?: keyof typeof variants }

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium", variants[variant], className)} {...props} />;
}
