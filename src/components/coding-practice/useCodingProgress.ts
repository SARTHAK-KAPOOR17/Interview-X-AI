"use client";

import { useEffect, useMemo, useState } from "react";
import { api, ApiError, messageOf } from "./client";

export type Progress = { solved: string[]; tried: string[]; currentStreak: number; totalSolved: number; solvedByDifficulty: Record<string, number>; recent: Array<{ problem_slug: string; submission_status: string }> };
/** Saved progress. The problem set works the same when nobody is signed in. */
export function useCodingProgress() {
  const [state, setState] = useState<{ status: "loading" | "ready" | "signed-out" | "error"; data: Progress | null; error: string }>({ status: "loading", data: null, error: "" });
  useEffect(() => {
    const controller = new AbortController();
    api<Progress>(`progress?timezone=${encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone)}`, { signal: controller.signal })
      .then((data) => setState({ status: "ready", data, error: "" }))
      .catch((cause) => { if (!controller.signal.aborted) setState({ status: cause instanceof ApiError && cause.status === 401 ? "signed-out" : "error", data: null, error: messageOf(cause) }); });
    return () => controller.abort();
  }, []);
  const solved = useMemo(() => new Set(state.data?.solved), [state.data]);
  const tried = useMemo(() => new Set(state.data?.tried), [state.data]);
  return { ...state, solved, tried };
}
