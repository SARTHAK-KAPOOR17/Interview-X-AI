"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { EMPTY, load, peek, subscribe } from "./data";

/** Data of the signed-in person from one of our own addresses. Give null while it is not known what to load. */
export function useData<T>(path: string | null, get?: (path: string) => Promise<unknown>) {
  const entry = useSyncExternalStore(subscribe, () => path ? peek(path) : EMPTY, () => EMPTY);
  const missing = entry === EMPTY;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- "get" is how to load the path. It is not a reason to load it again.
  useEffect(() => { if (path) void load(path, { get }); }, [path, missing]);
  const retry = useCallback(() => { if (path) void load(path, { force: true, get }); }, [path, get]);
  return { data: entry.value as T | undefined, error: entry.error || null, loading: entry.value === undefined && !entry.error, busy: entry.busy, retry };
}
