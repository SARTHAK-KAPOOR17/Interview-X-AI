"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SimliClient } from "simli-client";
import type { SpeechSink } from "@/lib/audio/pcm-audio";

export type PhotorealFaceStatus = "checking" | "unavailable" | "idle" | "connecting" | "live";

const CONNECT_TIMEOUT_MS = 12_000;

/**
 * Streams the interviewer's voice to Simli and shows the lip-synced video it
 * returns. Only the interviewer's audio is sent, never the candidate's media.
 */
export function usePhotorealFace(onLost: () => void) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const clientRef = useRef<SimliClient | null>(null);
  const onLostRef = useRef(onLost);
  const [status, setStatus] = useState<PhotorealFaceStatus>("checking");
  useEffect(() => { onLostRef.current = onLost; }, [onLost]);

  const stop = useCallback(() => {
    const client = clientRef.current;
    clientRef.current = null;
    if (client) void client.stop().catch(() => undefined);
    setStatus((current) => current === "checking" || current === "unavailable" ? current : "idle");
  }, []);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/avatar/token", { cache: "no-store" })
      .then((response) => response.json())
      .then((data: { enabled?: boolean }) => {
        if (cancelled) return;
        setStatus(data.enabled ? "idle" : "unavailable");
        if (data.enabled) void import("simli-client").catch(() => undefined);
      })
      .catch(() => { if (!cancelled) setStatus("unavailable"); });
    return () => {
      cancelled = true;
      const client = clientRef.current;
      clientRef.current = null;
      if (client) void client.stop().catch(() => undefined);
    };
  }, []);

  /** Resolves with an audio sink once the face is on screen, or null to use the fallback. */
  const connect = useCallback(async (sessionId: string, sessionToken: string): Promise<SpeechSink | null> => {
    const video = videoRef.current;
    const audio = audioRef.current;
    if (!video || !audio) return null;
    if (clientRef.current) stop();
    setStatus("connecting");
    let client: SimliClient | null = null;
    try {
      const response = await fetch("/api/avatar/token", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionToken}` },
        body: JSON.stringify({ sessionId }),
      });
      const data = await response.json() as { sessionToken?: string; error?: string };
      if (!response.ok || !data.sessionToken) throw new Error(data.error || "No session token was returned.");
      const { SimliClient, LogLevel } = await import("simli-client");
      const active = new SimliClient(data.sessionToken, video, audio, null, LogLevel.ERROR);
      client = active;
      clientRef.current = active;
      const lost = () => {
        if (clientRef.current !== active) return;
        clientRef.current = null;
        setStatus("unavailable");
        onLostRef.current();
      };
      active.on("stop", lost);
      active.on("error", (detail) => { console.warn("[avatar] Simli reported an error", detail); lost(); void active.stop().catch(() => undefined); });
      let timer = 0;
      try {
        await Promise.race([
          active.start(),
          new Promise((_, reject) => { timer = window.setTimeout(() => reject(new Error("The video face took too long to connect.")), CONNECT_TIMEOUT_MS); }),
        ]);
      } finally { window.clearTimeout(timer); }
      if (clientRef.current !== active) return null;
      setStatus("live");
      return {
        send: (pcm16k) => { try { active.sendAudioData(pcm16k); } catch { lost(); } },
        clear: () => { try { active.ClearBuffer(); } catch { /* Connection already closed. */ } },
      };
    } catch (error) {
      console.warn("[avatar] Photorealistic face unavailable; using the 3D interviewer", error);
      if (client && clientRef.current === client) clientRef.current = null;
      if (client) void client.stop().catch(() => undefined);
      setStatus("unavailable");
      return null;
    }
  }, [stop]);

  return { status, videoRef, audioRef, connect, stop };
}
