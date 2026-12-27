"use client";

import { RequestError } from "@/lib/client/data";
import { useData } from "@/lib/client/use-data";
import type { Profile } from "./client";

/** Loads saved progress. Practice still works when nobody is signed in or the load fails. */
export function useProfile() {
  const { data, error, retry } = useData<Profile>("/api/aptitude/profile");
  const signedOut = error instanceof RequestError && error.status === 401;
  return { status: data ? "ready" as const : signedOut ? "signed-out" as const : error ? "error" as const : "loading" as const, data: data || null, error: data ? "" : error?.message || "", reload: retry };
}
