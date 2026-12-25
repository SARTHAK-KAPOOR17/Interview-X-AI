"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CameraOff, LoaderCircle, ShieldCheck } from "lucide-react";

type MonitoringEventType = "face_no_face" | "face_multiple" | "head_movement" | "head_turned_away" | "camera_disconnected" | "camera_unavailable";
type MonitoringEvent = { event_id: string; event_type: MonitoringEventType; elapsed_seconds: number; confidence: number | null; candidate_note: string | null; created_at: string };
type Point = { x: number; y: number; z?: number };
type FaceTask = {
  detectForVideo(video: HTMLVideoElement, timestamp: number): { faceLandmarks: Point[][] };
  close(): void;
};

// Served from /public so detection does not depend on a third-party CDN. The
// wasm files must match the installed @mediapipe/tasks-vision version.
const wasmUrl = "/mediapipe/wasm";
const modelUrl = "/mediapipe/face_landmarker.task";

/**
 * MediaPipe prints routine "INFO:" lines through console.error, which Next.js
 * reports as an application error. It keeps the console.error it finds while
 * loading, so the filter only has to be in place then. Real errors pass through.
 */
async function loadWithoutInfoErrors<T>(load: () => Promise<T>): Promise<T> {
  const original = console.error;
  console.error = (...args: unknown[]) => {
    if (typeof args[0] === "string" && args[0].startsWith("INFO:")) console.info(...args);
    else original(...args);
  };
  try { return await load(); } finally { console.error = original; }
}

export interface EnvironmentMonitorProps {
  sessionId: string;
  sessionToken: string;
  /** Checks run, and events are saved, only while the interview is running. */
  interviewActive: boolean;
  elapsedSeconds: number;
  cameraActive: boolean;
  candidateStream: MediaStream | null;
  /** Called with a short message the candidate should see at once. */
  onWarning?: (text: string) => void;
}

/** Local camera and tab checks. They start with the interview; the room tells the candidate before it begins. */
export default function EnvironmentMonitor({ sessionId, sessionToken, interviewActive, elapsedSeconds, cameraActive, candidateStream, onWarning }: EnvironmentMonitorProps) {
  const [attempt, setAttempt] = useState(0);
  const [faces, setFaces] = useState<number | null>(null);
  const [facing, setFacing] = useState(true);
  const [tabLeaves, setTabLeaves] = useState(0);
  const onWarningRef = useRef(onWarning);
  useEffect(() => { onWarningRef.current = onWarning; }, [onWarning]);
  useEffect(() => {
    if (!interviewActive) return;
    const onVisibility = () => { if (document.visibilityState === "hidden") setTabLeaves((count) => count + 1); else onWarningRef.current?.("You left the interview tab. Stay on this page until you finish."); };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [interviewActive]);
  const [state, setState] = useState<"idle" | "loading" | "active" | "error" | "camera-off">("idle");
  const [error, setError] = useState("");
  const [events, setEvents] = useState<MonitoringEvent[]>([]);
  const [historySaved, setHistorySaved] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);
  const taskRef = useRef<FaceTask | null>(null);
  const cooldownRef = useRef(new Map<MonitoringEventType, number>());
  const noFaceSinceRef = useRef<number | null>(null);
  const headOffsetRef = useRef<Point | null>(null);
  const headMovementSinceRef = useRef<number | null>(null);
  const turnedAwaySinceRef = useRef<number | null>(null);
  const cameraWarningSentRef = useRef(false);
  const elapsedRef = useRef(elapsedSeconds);
  useEffect(() => { elapsedRef.current = elapsedSeconds; }, [elapsedSeconds]);

  const sendEvent = useCallback(async (eventType: MonitoringEventType) => {
    if (Date.now() - (cooldownRef.current.get(eventType) || 0) < 60_000) return;
    const clientEventId = crypto.randomUUID();
    cooldownRef.current.set(eventType, Date.now());
    const descriptions: Record<MonitoringEventType, string> = {
      face_no_face: "Your face is not visible. Move into the frame.",
      face_multiple: "More than one person is in the frame. Take the interview alone.",
      head_movement: "",
      head_turned_away: "You are looking away. Face the camera.",
      camera_disconnected: "Your camera was disconnected. Connect it again.",
      camera_unavailable: "Your camera is off. Turn it on for the interview.",
    };
    if (descriptions[eventType]) onWarningRef.current?.(descriptions[eventType]);
    try {
      const response = await fetch("/api/monitoring/events", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionToken}` },
        body: JSON.stringify({ sessionId, clientEventId, eventType, elapsedSeconds: elapsedRef.current, confidence: null }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Monitoring event could not be saved.");
      setEvents((items) => [...items, body.event as MonitoringEvent].slice(-100));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Monitoring event could not be saved.");
    }
  }, [sessionId, sessionToken]);

  useEffect(() => {
    const controller = new AbortController();
    void fetch(`/api/monitoring/events?sessionId=${encodeURIComponent(sessionId)}`, { cache: "no-store", signal: controller.signal, headers: { Authorization: `Bearer ${sessionToken}` } })
      .then(async (response) => { const body = await response.json(); if (!response.ok) throw new Error(body.error || "Monitoring history could not be loaded."); setHistorySaved(body.historySaved !== false); return body.events as MonitoringEvent[]; })
      .then(setEvents).catch((cause: unknown) => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Monitoring history could not be loaded."); });
    return () => controller.abort();
  }, [sessionId, sessionToken]);

  useEffect(() => {
    if (!interviewActive) return;
    if (!cameraActive || !candidateStream || !candidateStream.getVideoTracks().some((track) => track.readyState === "live")) {
      if (!cameraWarningSentRef.current) { cameraWarningSentRef.current = true; void sendEvent("camera_unavailable"); }
      return;
    }
    cameraWarningSentRef.current = false;
    const video = videoRef.current;
    if (!video) return;
    video.srcObject = candidateStream;
    void video.play().catch(() => undefined);
    const track = candidateStream.getVideoTracks()[0];
    const onEnded = () => { setState("camera-off"); void sendEvent("camera_disconnected"); };
    track.addEventListener("ended", onEnded);
    let cancelled = false;
    let interval = 0;
    let landmarker: FaceTask | null = null;
    setState("loading"); setError("");

    void (async () => {
      try {
        const vision = await import("@mediapipe/tasks-vision");
        if (cancelled) return;
        const wasm = await vision.FilesetResolver.forVisionTasks(wasmUrl);
        landmarker = await loadWithoutInfoErrors(() => vision.FaceLandmarker.createFromOptions(wasm, {
          baseOptions: { modelAssetPath: modelUrl, delegate: "CPU" }, runningMode: "VIDEO", numFaces: 5,
          minFaceDetectionConfidence: 0.55, minFacePresenceConfidence: 0.55, minTrackingConfidence: 0.55,
        }));
        if (cancelled) { landmarker.close(); return; }
        taskRef.current = landmarker; setState("active");
        interval = window.setInterval(() => {
          if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || video.videoWidth === 0) return;
          try {
            const now = performance.now();
            const result = landmarker?.detectForVideo(video, now);
            const faces = result?.faceLandmarks || [];
            setFaces(faces.length);
            if (faces.length === 0) {
              if (noFaceSinceRef.current === null) noFaceSinceRef.current = Date.now();
              if (Date.now() - noFaceSinceRef.current > 4000) void sendEvent("face_no_face");
              headOffsetRef.current = null; return;
            }
            noFaceSinceRef.current = null;
            if (faces.length > 1) void sendEvent("face_multiple");
            const face = faces[0];
            const nose = face[1];
            if (!nose) return;
            const previous = headOffsetRef.current;
            if (previous && Math.hypot(nose.x - previous.x, nose.y - previous.y) > 0.14) {
              if (headMovementSinceRef.current === null) headMovementSinceRef.current = Date.now();
              if (Date.now() - headMovementSinceRef.current > 1200) void sendEvent("head_movement");
            } else headMovementSinceRef.current = null;
            headOffsetRef.current = { x: nose.x, y: nose.y };

            // Approximate head yaw from nose displacement relative to eye corners.
            // This is explicitly not eye tracking and is only a coarse orientation indicator.
            const left = face[33]; const right = face[263];
            if (left && right) {
              const width = Math.abs(right.x - left.x);
              const normalizedYaw = width > 0 ? Math.abs(nose.x - (left.x + right.x) / 2) / width : 0;
              setFacing(normalizedYaw <= 0.24);
              if (normalizedYaw > 0.24) {
                if (turnedAwaySinceRef.current === null) turnedAwaySinceRef.current = Date.now();
                if (Date.now() - turnedAwaySinceRef.current > 2200) void sendEvent("head_turned_away");
              } else turnedAwaySinceRef.current = null;
            }
          } catch (cause) {
            setState("error"); setError(cause instanceof Error ? cause.message : "Local face detection failed.");
          }
        }, 250);
      } catch (cause) {
        console.error("[camera-monitor] Face detection failed to load", cause);
        if (!cancelled) { setState("error"); setError("Face detection could not load in this browser. Retry, or continue without it. No frames were uploaded."); }
      }
    })();
    return () => {
      cancelled = true; window.clearInterval(interval); track.removeEventListener("ended", onEnded);
      taskRef.current?.close(); taskRef.current = null; landmarker = null;
    };
  }, [attempt, cameraActive, candidateStream, interviewActive, sendEvent]);

  const count = (...types: MonitoringEventType[]) => events.filter((event) => types.includes(event.event_type)).length;
  const cameraLive = Boolean(cameraActive && candidateStream?.getVideoTracks().some((track) => track.readyState === "live"));
  const display = !interviewActive ? "idle" : !cameraLive ? "camera-off" : state;
  const status = { idle: "Starts with the interview", loading: "Starting", active: "On", error: "Could not start", "camera-off": "Your camera is off" }[display];
  const active = display === "active";
  const rows: Array<[label: string, now: string, good: boolean, noted: number]> = [
    ["Face in view", faces === null ? "Checking" : faces > 0 ? "Yes" : "No", faces === null || faces > 0, count("face_no_face")],
    ["Alone in the frame", faces === null ? "Checking" : faces > 1 ? `${faces} people` : "Yes", faces === null || faces <= 1, count("face_multiple")],
    ["Facing the camera", faces ? (facing ? "Yes" : "No") : "Checking", !faces || facing, count("head_turned_away")],
  ];
  return <section className="rounded-xl border border-white/10 bg-white/5 p-4 text-slate-200" aria-label="Camera monitoring">
    <div className="flex items-center gap-2"><ShieldCheck size={17} className={active ? "text-emerald-400" : "text-slate-400"} /><h2 className="text-sm font-semibold text-white">Monitoring</h2><p className="ml-auto flex items-center gap-1.5 text-xs text-slate-300">{display === "loading" ? <LoaderCircle className="animate-spin" size={14} /> : display === "camera-off" ? <CameraOff size={14} className="text-amber-300" /> : <span className={`size-2 rounded-full ${active ? "bg-emerald-400" : display === "error" ? "bg-rose-400" : "bg-slate-500"}`} />}{status}</p></div>
    {active && <dl className="mt-3 space-y-1.5 text-sm">{rows.map(([label, now, good, noted]) => <div key={label} className="flex items-center gap-2"><dt className="text-slate-300">{label}</dt>{noted > 0 && <span className="text-xs text-slate-400">noted {noted} {noted === 1 ? "time" : "times"}</span>}<dd className={`ml-auto font-medium ${good ? "text-slate-100" : "text-amber-300"}`}>{now}</dd></div>)}
      <div className="flex items-center"><dt className="text-slate-300">Left the tab</dt><dd className={`ml-auto font-medium ${tabLeaves ? "text-amber-300" : "text-slate-100"}`}>{tabLeaves ? `${tabLeaves} ${tabLeaves === 1 ? "time" : "times"}` : "No"}</dd></div></dl>}
    {error && <p role="alert" className="mt-3 text-xs leading-5 text-amber-200">{error}{state === "error" && <button type="button" onClick={() => { setError(""); setAttempt((value) => value + 1); }} className="ml-2 font-semibold underline underline-offset-2">Retry</button>}</p>}
    {active && !historySaved && <p className="mt-3 text-xs leading-5 text-slate-400">These checks are not saved to your report, because their database table does not exist yet.</p>}
    <video ref={videoRef} muted playsInline className="hidden" aria-hidden="true" />
  </section>;
}
