"use client";

import { useCallback, useSyncExternalStore } from "react";

const memory = new Map<string, string>();
const subscribers = new Map<string, Set<() => void>>();

function getError(key: string) {
  if (memory.has(key)) return memory.get(key) || "";
  try { return typeof window === "undefined" ? "" : window.sessionStorage.getItem(key) || ""; }
  catch { return ""; }
}

function subscribe(key: string, listener: () => void) {
  const group = subscribers.get(key) || new Set<() => void>();
  group.add(listener);
  subscribers.set(key, group);
  return () => { group.delete(listener); if (!group.size) subscribers.delete(key); };
}

export function usePersistentError(key: string) {
  const error = useSyncExternalStore((listener) => subscribe(key, listener), () => getError(key), () => "");
  const setError = useCallback((next: string) => {
    memory.set(key, next);
    try {
      if (next) window.sessionStorage.setItem(key, next);
      else window.sessionStorage.removeItem(key);
    } catch { /* The in-memory value still survives renders when browser storage is disabled. */ }
    subscribers.get(key)?.forEach((listener) => listener());
  }, [key]);
  return [error, setError] as const;
}
