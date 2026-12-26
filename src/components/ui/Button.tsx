import React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "ghostOnLight" | "danger" | "gradient";
  size?: "sm" | "md" | "lg" | "icon";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", children, ...props }, ref) => {
    const baseStyles =
      "inline-flex items-center justify-center font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:pointer-events-none disabled:opacity-50 cursor-pointer select-none";

    const variantStyles = {
      primary:
        "bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold shadow-lg shadow-cyan-500/25 hover:shadow-cyan-400/35 border border-cyan-400/40 rounded-xl",
      gradient:
        "bg-gradient-to-r from-cyan-700 via-blue-600 to-violet-600 hover:from-cyan-800 hover:to-violet-700 text-white font-semibold shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/30 rounded-xl border border-white/10",
      secondary:
        "bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 hover:border-slate-600 rounded-xl",
      outline:
        "bg-transparent border border-cyan-500/40 hover:border-cyan-400 text-cyan-300 hover:bg-cyan-500/10 rounded-xl",
      ghost:
        "hover:bg-slate-800/60 text-slate-300 hover:text-white rounded-xl",
      ghostOnLight:
        "hover:bg-slate-200 text-slate-700 hover:text-slate-900 rounded-xl",
      danger:
        "bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/30 border border-rose-500 rounded-xl",
    };

    const sizeStyles = {
      sm: "h-8 px-3 text-xs gap-1.5",
      md: "h-10 px-4 text-sm gap-2",
      lg: "h-12 px-6 text-base gap-2.5",
      icon: "h-10 w-10 p-0",
    };

    return (
      <button
        ref={ref}
        className={cn(baseStyles, variantStyles[variant], sizeStyles[size], className)}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
