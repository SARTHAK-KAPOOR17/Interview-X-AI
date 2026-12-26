import React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "cyan" | "cyanOnLight" | "blue" | "violet" | "emerald" | "amber" | "rose" | "outline";
}

export function Badge({ className, variant = "default", children, ...props }: BadgeProps) {
  const variantStyles = {
    default: "bg-slate-800 text-slate-300 border-slate-700",
    cyan: "bg-cyan-500/10 text-cyan-300 border-cyan-500/30",
    cyanOnLight: "bg-cyan-50 text-cyan-800 border-cyan-300",
    blue: "bg-blue-500/10 text-blue-300 border-blue-500/30",
    violet: "bg-violet-500/10 text-violet-300 border-violet-500/30",
    emerald: "bg-emerald-500/10 text-emerald-300 border-emerald-500/30",
    amber: "bg-amber-500/10 text-amber-300 border-amber-500/30",
    rose: "bg-rose-500/10 text-rose-300 border-rose-500/30",
    outline: "border-slate-700 text-slate-400 bg-transparent",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border font-mono tracking-tight",
        variantStyles[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
