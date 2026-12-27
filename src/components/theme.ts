"use client";

import { useSyncExternalStore } from "react";
import { THEME_KEY } from "./theme-script";

export type Theme = "light" | "dark";
const listeners = new Set<() => void>();
const current = (): Theme => document.documentElement.dataset.theme === "dark" ? "dark" : "light";
const apply = (theme: Theme) => {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#060c1a" : "#ffffff");
  listeners.forEach((tell) => tell());
};
const subscribe = (tell: () => void) => {
  listeners.add(tell);
  // Other open tabs follow.
  const onStorage = (event: StorageEvent) => { if (event.key === THEME_KEY) apply(event.newValue === "dark" ? "dark" : "light"); };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(tell); window.removeEventListener("storage", onStorage); };
};

export const useTheme = () => useSyncExternalStore(subscribe, current, () => "light" as Theme);

/** Switches the theme. The new one opens as a circle from the point that was pressed. */
export function switchTheme(theme: Theme, from: { x: number; y: number }) {
  try { localStorage.setItem(THEME_KEY, theme); } catch { /* Private windows can refuse storage. The switch still works for this visit. */ }
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) { apply(theme); return; }
  const radius = Math.hypot(Math.max(from.x, innerWidth - from.x), Math.max(from.y, innerHeight - from.y));
  const transition = document.startViewTransition(() => apply(theme));
  void transition.ready.then(() => document.documentElement.animate(
    { clipPath: [`circle(0 at ${from.x}px ${from.y}px)`, `circle(${radius}px at ${from.x}px ${from.y}px)`] },
    { duration: 480, easing: "cubic-bezier(.4,0,.1,1)", pseudoElement: "::view-transition-new(root)" },
  )).catch(() => undefined);
}
