"use client";

import { useMemo } from "react";
import { RequestError } from "@/lib/client/data";
import { useData } from "@/lib/client/use-data";

export type Progress = { solved: string[]; tried: string[]; currentStreak: number; totalSolved: number; solvedByDifficulty: Record<string, number>; recent: Array<{ problem_slug: string; submission_status: string }> };
export const progressPath = () => `/api/coding-practice/progress?timezone=${encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone)}`;
/** Saved progress. The problem set works the same when nobody is signed in. */
export function useCodingProgress() {
  const { data, error } = useData<Progress>(progressPath());
  const signedOut = error instanceof RequestError && error.status === 401;
  const state = { status: data ? "ready" as const : signedOut ? "signed-out" as const : error ? "error" as const : "loading" as const, data: data || null, error: data ? "" : error?.message || "" };
  const solved = useMemo(() => new Set(state.data?.solved), [state.data]);
  const tried = useMemo(() => new Set(state.data?.tried), [state.data]);
  return { ...state, solved, tried };
}
