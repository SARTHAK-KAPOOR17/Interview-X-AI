"use client";

import { useEffect, useRef, useState } from "react";
import type { InterviewerActivity, InterviewerEngine } from "@/components/avatar/interviewer-engine";
import AiInterviewAvatar, { type AvatarState } from "@/components/avatar/AiInterviewAvatar";
import { AVATAR_MODEL_URL, LIPSYNC_MODEL_URL, LIPSYNC_WORKLET_URL, loadAvatarEngine, loadLipsyncEngine } from "@/components/avatar/avatar-assets";

const stateLabels: Record<AvatarState, string> = {
  disconnected: "Ready", connecting: "Connecting", listening: "Listening", thinking: "Thinking", speaking: "Speaking",
  interrupted: "Listening", paused: "Paused", reconnecting: "Reconnecting", completed: "Completed", error: "Connection error",
};

export interface RealisticInterviewerProps {
  name: string;
  state: AvatarState;
  /** True while the candidate is audibly answering. */
  candidateSpeaking: boolean;
  /** Interviewer audio, used for lip-sync. */
  speechOutput: AudioNode | null;
  /** Used only by the 2D fallback. */
  audioLevel: number;
}

export default function RealisticInterviewer({ name, state, candidateSpeaking, speechOutput, audioLevel }: RealisticInterviewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<InterviewerEngine | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let cancelled = false;
    let engine: InterviewerEngine | null = null;

    void (async () => {
      try {
        const { InterviewerEngine } = await loadAvatarEngine();
        if (cancelled) return;
        engine = new InterviewerEngine(container);
        await engine.load(AVATAR_MODEL_URL);
        if (cancelled) return;
        engineRef.current = engine;
        setReady(true);
      } catch (error) {
        engine?.dispose();
        if (cancelled) return;
        console.error("[avatar] 3D interviewer unavailable; using the 2D fallback", error);
        setFailed(true);
      }
    })();

    return () => {
      cancelled = true;
      engineRef.current = null;
      setReady(false);
      engine?.dispose();
    };
  }, []);

  // Drive the mouth from the interviewer's actual voice.
  useEffect(() => {
    const engine = engineRef.current;
    if (!ready || !engine || !speechOutput) return;
    let cancelled = false;
    let detach = () => {};
    void (async () => {
      try {
        const context = speechOutput.context as AudioContext;
        const { HeadAudio } = await loadLipsyncEngine();
        await context.audioWorklet.addModule(LIPSYNC_WORKLET_URL);
        const lipsync = new HeadAudio(context, { visemeMinMs: 70, visemeRampMs: 80, visemeMaxs: [0.55, 0.5, 0.5, 0.55, 0.5, 0.7, 0.5, 0.4, 0.45, 0.6, 0.5, 0.4, 0.5, 0.5, 0.5], parameterData: { vadGateActiveDb: -45, vadGateInactiveDb: -60 } });
        await lipsync.loadModel(LIPSYNC_MODEL_URL);
        if (cancelled) return;
        const analyser = context.createAnalyser();
        analyser.fftSize = 512;
        const samples = new Float32Array(analyser.fftSize);
        speechOutput.connect(lipsync);
        speechOutput.connect(analyser);
        lipsync.onvalue = (viseme, value) => engine.setViseme(viseme, value);
        engine.onFrame = (deltaMs) => lipsync.update(deltaMs);
        engine.getSpeechLevel = () => {
          analyser.getFloatTimeDomainData(samples);
          return Math.min(1, Math.sqrt(samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length) * 5);
        };
        detach = () => {
          engine.onFrame = null;
          engine.getSpeechLevel = () => 0;
          engine.resetVisemes();
          lipsync.onvalue = null;
          try { speechOutput.disconnect(lipsync); speechOutput.disconnect(analyser); } catch { /* Context already closed. */ }
        };
      } catch (error) {
        console.error("[avatar] Lip-sync could not start", error);
        if (!cancelled) setFailed(true);
      }
    })();
    return () => { cancelled = true; detach(); };
  }, [ready, speechOutput]);

  useEffect(() => {
    const activity: InterviewerActivity = state === "speaking" || state === "thinking" || state === "listening" ? state : "idle";
    if (ready) engineRef.current?.setActivity(activity);
  }, [ready, state]);

  useEffect(() => {
    if (ready) engineRef.current?.setCandidateSpeaking(candidateSpeaking);
  }, [ready, candidateSpeaking]);

  if (failed) return <AiInterviewAvatar panelistName={name} panelistRole="AI interviewer" state={state} audioLevel={audioLevel} />;

  const live = state === "speaking";
  return (
    <div className="absolute inset-0 overflow-hidden bg-[radial-gradient(ellipse_at_50%_30%,#5b6b80_0%,#334155_45%,#0f172a_100%)]" role="img" aria-label={`${name}, 3D AI interviewer, ${stateLabels[state]}`}>
      <div ref={containerRef} className={`absolute inset-0 transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`} />
      {!ready && <div className="absolute inset-0 grid place-items-center text-sm text-slate-200"><span className="animate-pulse">Your interviewer is joining…</span></div>}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/80 to-transparent" />
      <div className={`pointer-events-none absolute inset-0 rounded-xl ring-inset transition-shadow duration-300 ${live ? "ring-2 ring-cyan-400" : "ring-0"}`} />
      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
        <p className="text-sm font-semibold">{name} <span className="font-normal text-slate-300">· AI</span></p>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/70 px-2.5 py-1 text-xs">
          <span className={`h-2 w-2 rounded-full ${live ? "animate-pulse bg-cyan-400" : state === "thinking" ? "animate-pulse bg-violet-400" : state === "error" ? "bg-rose-400" : state === "connecting" || state === "reconnecting" ? "animate-pulse bg-amber-400" : "bg-emerald-400"}`} />
          {stateLabels[state]}
        </span>
      </div>
    </div>
  );
}
