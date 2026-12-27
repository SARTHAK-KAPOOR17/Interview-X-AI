import React from "react";
import { cn } from "@/lib/utils";

const variants = {
  primary: "bg-lamp font-semibold text-night hover:bg-lamp-bright",
  gradient: "bg-lamp font-semibold text-night hover:bg-lamp-bright",
  secondary: "border border-line bg-raised text-ink hover:border-edge",
  outline: "border border-edge bg-transparent text-ink hover:bg-raised",
  ghost: "text-soft hover:bg-raised hover:text-ink",
  danger: "bg-bad font-semibold text-on hover:bg-bad/85",
};
const sizes = {
  sm: "h-9 gap-1.5 px-3 text-xs",
  md: "h-11 gap-2 px-4 text-sm",
  lg: "h-13 gap-2.5 px-7 text-base",
  icon: "size-11 p-0",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
}

/** The press and release movement of all buttons is in globals.css. */
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant = "primary", size = "md", ...props }, ref) => (
  <button ref={ref} className={cn("inline-flex select-none items-center justify-center rounded-xl font-medium disabled:pointer-events-none disabled:opacity-50", variants[variant], sizes[size], className)} {...props} />
));
Button.displayName = "Button";
