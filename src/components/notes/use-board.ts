"use client";

import { useCallback, useSyncExternalStore } from "react";
import { useAuth } from "@/context/AuthContext";
import { readBoard, type BoardNote } from "@/lib/notes/board";

const EMPTY: BoardNote[] = [];
const known = new Map<string, { saved: string | null; notes: BoardNote[] }>();
const listeners = new Set<() => void>();
const tellAll = () => listeners.forEach((tell) => tell());
const subscribe = (tell: () => void) => { listeners.add(tell); window.addEventListener("storage", tell); return () => { listeners.delete(tell); window.removeEventListener("storage", tell); }; };
const load = (key: string) => { try { return localStorage.getItem(key); } catch { return known.get(key)?.saved ?? null; } };

function read(key: string) {
  const saved = load(key), before = known.get(key);
  if (before && before.saved === saved) return before.notes;
  const notes = readBoard(saved);
  known.set(key, { saved, notes });
  return notes;
}

/** The notes of the person who is signed in. They stay on this device. */
export function useBoard(): [BoardNote[], (change: (notes: BoardNote[]) => BoardNote[]) => void] {
  const { supabaseUser } = useAuth();
  const key = `interviewx_notes:${supabaseUser?.id || "guest"}`;
  const notes = useSyncExternalStore(subscribe, () => read(key), () => EMPTY);
  const change = useCallback((next: (notes: BoardNote[]) => BoardNote[]) => {
    const list = next(read(key)), saved = JSON.stringify(list);
    try { localStorage.setItem(key, saved); known.set(key, { saved, notes: list }); }
    catch { known.set(key, { saved: load(key), notes: list }); /* Storage is full or refused. The notes last for this visit. */ }
    tellAll();
  }, [key]);
  return [notes, change];
}
