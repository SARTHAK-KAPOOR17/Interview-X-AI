"use client";

import Script from "next/script";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Camera, CameraOff, LoaderCircle, Mic, MicOff, PhoneOff, RotateCcw, Wifi, WifiOff } from "lucide-react";

const DAILY_SDK = "https://unpkg.com/@daily-co/daily-js@latest";
const MAX_CALL_SECONDS = 300;

export interface TavusCharlieHandle {
  endConversation(): Promise<void>;
}

export interface TavusUtterance {
  role: "candidate" | "ai";
  text: string;
}

interface TavusJoinInfo {
  conversationId: string;
  conversationUrl: string;
  maxCallDurationSeconds: number;
  serverNow: number;
}

interface DailyTrackInfo {
  state?: string;
  persistentTrack?: MediaStreamTrack | null;
}

interface DailyParticipant {
  local?: boolean;
  user_name?: string;
  tracks?: { video?: DailyTrackInfo; audio?: DailyTrackInfo };
}

interface DailyCallObject {
  join(options: { url: string }): Promise<unknown>;
  leave(): Promise<unknown>;
  destroy(): Promise<unknown>;
  on(event: string, handler: (event?: unknown) => void): void;
  off?(event: string, handler: (event?: unknown) => void): void;
  participants(): Record<string, DailyParticipant>;
  setLocalAudio(enabled: boolean): Promise<unknown>;
  setLocalVideo(enabled: boolean): Promise<unknown>;
}

interface DailySdk {
  createCallObject(): DailyCallObject;
}

declare global {
  interface Window {
    DailyIframe?: DailySdk;
    Daily?: DailySdk;
  }
}

interface TavusCharlieCallProps {
  sessionId: string;
  sessionToken: string;
  onUtterance: (utterance: TavusUtterance) => void;
  onConversationEnd: (reason: "ended" | "limit") => void;
}

type CallState = "loading" | "ready" | "checking" | "creating" | "connecting" | "connected" | "ending" | "ended" | "error";

function timerLabel(seconds: number) {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function errorText(error: unknown) {
  if (error instanceof DOMException && error.name === "NotAllowedError") return "Camera and microphone permission was denied. Allow both in your browser and try again.";
  if (error instanceof DOMException && error.name === "NotFoundError") return "No camera or microphone was found. Connect a device and try again.";
  if (error instanceof DOMException && error.name === "NotReadableError") return "Your camera or microphone is busy in another app. Close it there and try again.";
  return error instanceof Error ? error.message : "The call could not connect. Check your devices and network, then retry.";
}

function getTracks(call: DailyCallObject) {
  const participants = call.participants();
  const local = participants.local;
  const remote = Object.values(participants).find((participant) => !participant.local);
  return {
    localVideo: local?.tracks?.video?.state === "playable" ? local.tracks.video.persistentTrack || null : null,
    remoteVideo: remote?.tracks?.video?.state === "playable" ? remote.tracks.video.persistentTrack || null : null,
    remoteAudio: remote?.tracks?.audio?.state === "playable" ? remote.tracks.audio.persistentTrack || null : null,
  };
}

const TavusCharlieCall = forwardRef<TavusCharlieHandle, TavusCharlieCallProps>(function TavusCharlieCall({ sessionId, sessionToken, onUtterance, onConversationEnd }, ref) {
  const callRef = useRef<DailyCallObject | null>(null);
  const conversationIdRef = useRef<string | null>(null);
  const deadlineRef = useRef<number | null>(null);
  const endingRef = useRef(false);
  const everCreatedRef = useRef(false);
  const autoStartAttemptedRef = useRef(false);
  const onConversationEndRef = useRef(onConversationEnd);
  const onUtteranceRef = useRef(onUtterance);
  const seenUtterancesRef = useRef(new Set<string>());
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);

  const [sdkReady, setSdkReady] = useState(false);
  const [state, setState] = useState<CallState>("loading");
  const [error, setError] = useState<string | null>(null);
  const [callSeconds, setCallSeconds] = useState(MAX_CALL_SECONDS);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [localVideoTrack, setLocalVideoTrack] = useState<MediaStreamTrack | null>(null);
  const [remoteVideoTrack, setRemoteVideoTrack] = useState<MediaStreamTrack | null>(null);
  const [remoteAudioTrack, setRemoteAudioTrack] = useState<MediaStreamTrack | null>(null);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [microphoneEnabled, setMicrophoneEnabled] = useState(true);

  useEffect(() => {
    onConversationEndRef.current = onConversationEnd;
    onUtteranceRef.current = onUtterance;
  }, [onConversationEnd, onUtterance]);

  const endConversation = useCallback(async () => {
    if (endingRef.current) return;
    endingRef.current = true;
    setState("ending");
    deadlineRef.current = null;
    const call = callRef.current;
    callRef.current = null;
    if (call) {
      await call.leave().catch(() => undefined);
      await call.destroy().catch(() => undefined);
    }
    const conversationId = conversationIdRef.current;
    if (conversationId) {
      const response = await fetch(`/api/tavus/conversations/${encodeURIComponent(conversationId)}/end`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionToken}` },
        body: JSON.stringify({ sessionId }),
        cache: "no-store",
      }).catch(() => null);
      if (!response) setError("The local call ended, but Tavus could not be reached to confirm server-side cleanup.");
      else if (!response.ok) {
        const result = await response.json().catch(() => ({})) as { error?: string };
        setError(result.error || "The local call ended, but Tavus could not confirm server-side cleanup.");
      }
    }
    conversationIdRef.current = null;
    setLocalVideoTrack(null);
    setRemoteVideoTrack(null);
    setRemoteAudioTrack(null);
    setState("ended");
  }, [sessionId, sessionToken]);

  useImperativeHandle(ref, () => ({ endConversation }), [endConversation]);

  const finish = useCallback(async (reason: "ended" | "limit") => {
    if (endingRef.current) return;
    await endConversation();
    onConversationEndRef.current(reason);
  }, [endConversation]);

  useEffect(() => {
    if (sdkReady && state === "loading") setState("ready");
  }, [sdkReady, state]);

  const syncTracks = useCallback((call: DailyCallObject) => {
    const tracks = getTracks(call);
    setLocalVideoTrack(tracks.localVideo);
    setRemoteVideoTrack(tracks.remoteVideo);
    setRemoteAudioTrack(tracks.remoteAudio);
    if (tracks.localVideo) setCameraEnabled(tracks.localVideo.enabled);
  }, []);

  const startConversation = useCallback(async () => {
    const dailySdk = window.DailyIframe || window.Daily;
    if (!sdkReady || !dailySdk || everCreatedRef.current || state === "creating" || state === "connecting") return;
    setError(null);
    setState("checking");
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("This browser does not support camera and microphone access.");
      const permissionStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
      });
      permissionStream.getTracks().forEach((track) => track.stop());

      setState("creating");
      const createResponse = await fetch("/api/tavus/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionToken}` },
        body: JSON.stringify({ sessionId }),
        cache: "no-store",
      });
      const conversation = await createResponse.json() as Partial<TavusJoinInfo> & { error?: string };
      if (!createResponse.ok || typeof conversation.conversationId !== "string" || typeof conversation.conversationUrl !== "string") {
        throw new Error(conversation.error || "Tavus could not create Charlie's conversation.");
      }
      everCreatedRef.current = true;
      conversationIdRef.current = conversation.conversationId;
      const maxSeconds = Math.min(MAX_CALL_SECONDS, typeof conversation.maxCallDurationSeconds === "number" ? conversation.maxCallDurationSeconds : MAX_CALL_SECONDS);
      const serverNow = typeof conversation.serverNow === "number" ? conversation.serverNow : Date.now();
      const createdDeadline = Date.now() + Math.max(1, maxSeconds - Math.ceil((Date.now() - serverNow) / 1000)) * 1000;
      deadlineRef.current = createdDeadline;
      setDeadline(createdDeadline);
      setCallSeconds(Math.max(1, Math.ceil((createdDeadline - Date.now()) / 1000)));

      const call = dailySdk.createCallObject();
      callRef.current = call;
      const sync = () => syncTracks(call);
      const onLeft = () => {
        if (!endingRef.current) void finish("ended");
      };
      const onError = (event?: unknown) => {
        const detail = event && typeof event === "object" ? event as { errorMsg?: unknown; error?: unknown } : {};
        const message = typeof detail.errorMsg === "string" ? detail.errorMsg : typeof detail.error === "string" ? detail.error : "The video call encountered a connection error.";
        setError(message);
      };
      const onAppMessage = (event?: unknown) => {
        const envelope = event && typeof event === "object" ? event as { data?: unknown } : {};
        const data = envelope.data && typeof envelope.data === "object" ? envelope.data as Record<string, unknown> : {};
        if (data.event_type !== "conversation.utterance" || data.conversation_id !== conversation.conversationId) return;
        const properties = data.properties && typeof data.properties === "object" ? data.properties as Record<string, unknown> : {};
        const role = properties.role === "user" ? "candidate" : properties.role === "pal" || properties.role === "replica" ? "ai" : null;
        const text = typeof properties.speech === "string" ? properties.speech.trim() : "";
        if (!role || !text) return;
        const key = `${String(data.turn_idx || "")}:${role}:${text}`;
        if (seenUtterancesRef.current.has(key)) return;
        seenUtterancesRef.current.add(key);
        onUtteranceRef.current({ role, text });
      };
      call.on("joined-meeting", () => { setState("connected"); sync(); });
      call.on("participant-joined", sync);
      call.on("participant-updated", sync);
      call.on("participant-left", sync);
      call.on("track-started", sync);
      call.on("track-stopped", sync);
      call.on("left-meeting", onLeft);
      call.on("error", onError);
      call.on("app-message", onAppMessage);
      setState("connecting");
      await call.join({ url: conversation.conversationUrl });
      sync();
    } catch (caught) {
      const failedAfterCreate = Boolean(conversationIdRef.current);
      setError(errorText(caught));
      if (failedAfterCreate) {
        await endConversation();
        onConversationEndRef.current("ended");
      } else {
        setState("error");
      }
    }
  }, [endConversation, finish, sdkReady, sessionId, sessionToken, state, syncTracks]);

  useEffect(() => {
    if (!sdkReady || state !== "ready" || autoStartAttemptedRef.current) return;
    autoStartAttemptedRef.current = true;
    void startConversation();
  }, [sdkReady, startConversation, state]);

  useEffect(() => {
    if (!deadline || state === "ended") return;
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setCallSeconds(seconds);
      if (seconds === 0 && !endingRef.current) void finish("limit");
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [deadline, finish, state]);

  useEffect(() => {
    const attach = (element: HTMLVideoElement | HTMLAudioElement | null, track: MediaStreamTrack | null) => {
      if (!element) return;
      element.srcObject = track ? new MediaStream([track]) : null;
      if (track) void element.play().catch(() => setError("Video or audio playback was blocked. Click inside the call panel and allow media playback."));
    };
    attach(remoteVideoRef.current, remoteVideoTrack);
    attach(localVideoRef.current, localVideoTrack);
    attach(remoteAudioRef.current, remoteAudioTrack);
  }, [localVideoTrack, remoteAudioTrack, remoteVideoTrack]);

  useEffect(() => () => {
    const call = callRef.current;
    if (call) {
      call.leave().catch(() => undefined);
      call.destroy().catch(() => undefined);
      callRef.current = null;
    }
    const conversationId = conversationIdRef.current;
    if (conversationId) {
      void fetch(`/api/tavus/conversations/${encodeURIComponent(conversationId)}/end`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionToken}` },
        body: JSON.stringify({ sessionId }),
        keepalive: true,
      }).catch(() => undefined);
    }
  }, [sessionId, sessionToken]);

  const toggleCamera = async () => {
    const call = callRef.current;
    if (!call) return;
    try {
      await call.setLocalVideo(!cameraEnabled);
      setCameraEnabled((current) => !current);
    } catch (caught) { setError(errorText(caught)); }
  };

  const toggleMicrophone = async () => {
    const call = callRef.current;
    if (!call) return;
    try {
      await call.setLocalAudio(!microphoneEnabled);
      setMicrophoneEnabled((current) => !current);
    } catch (caught) { setError(errorText(caught)); }
  };

  const stateLabel: Record<CallState, string> = {
    loading: "Loading call tools",
    ready: "Ready to connect",
    checking: "Checking camera and microphone…",
    creating: "Starting Charlie's conversation…",
    connecting: "Connecting to Charlie…",
    connected: "Connected to Charlie",
    ending: "Ending the conversation…",
    ended: "Charlie's five-minute demo has ended",
    error: "Could not connect",
  };

  return (
    <div className="flex h-full min-h-64 flex-col bg-slate-950 text-white">
      <Script src={DAILY_SDK} strategy="afterInteractive" onReady={() => {
        if (!window.DailyIframe && !window.Daily) {
          setError("The Daily video call SDK loaded without its browser API. Reload the interview room and try again.");
          setState("error");
          return;
        }
        setSdkReady(true);
      }} onError={() => { setError("Daily call tools could not load. Check your network and reload the interview room."); setState("error"); }} />
      <div className="flex min-h-11 items-center justify-between gap-3 border-b border-white/10 bg-slate-900 px-4 py-2">
        <span className="flex min-w-0 items-center gap-2 text-sm font-medium"><span className={`h-2 w-2 shrink-0 rounded-full ${state === "connected" ? "bg-emerald-400" : state === "error" ? "bg-red-400" : "bg-amber-300"}`} /><span className="truncate">{stateLabel[state]}</span></span>
        <span className="shrink-0 rounded-md bg-amber-400/15 px-2.5 py-1 text-xs font-semibold tabular-nums text-amber-100">{timerLabel(callSeconds)} / 05:00</span>
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden bg-slate-900">
        <video ref={remoteVideoRef} autoPlay playsInline className={`h-full w-full object-cover ${remoteVideoTrack ? "" : "hidden"}`} />
        <audio ref={remoteAudioRef} autoPlay className="hidden" />
        {!remoteVideoTrack && <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 p-5 text-center">
          <div className="max-w-md">
            {state === "checking" || state === "creating" || state === "connecting" ? <LoaderCircle size={34} className="mx-auto animate-spin text-blue-300" /> : state === "ended" ? <WifiOff size={34} className="mx-auto text-slate-400" /> : state === "error" ? <WifiOff size={34} className="mx-auto text-red-300" /> : <Wifi size={34} className="mx-auto text-blue-300" />}
            <p className="mt-3 text-base font-semibold">{state === "ready" || state === "loading" ? "Meet Charlie" : stateLabel[state]}</p>
            {state === "ready" && <p className="mt-1 text-sm text-slate-300">Start the Tavus PAL conversation. Camera and microphone permissions will be checked first.</p>}
            {state === "ended" && <p className="mt-1 text-sm text-slate-300">This interview will not automatically restart Charlie.</p>}
            {(state === "ready" || state === "error") && !everCreatedRef.current && <button type="button" onClick={() => void startConversation()} disabled={!sdkReady} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"><RotateCcw size={15} />{state === "error" ? "Retry connection" : "Start conversation with Charlie"}</button>}
          </div>
        </div>}
        {localVideoTrack && <div className="absolute bottom-3 right-3 h-24 w-36 overflow-hidden rounded-xl border border-white/40 bg-slate-800 shadow-lg sm:h-32 sm:w-48"><video ref={localVideoRef} autoPlay muted playsInline className="h-full w-full -scale-x-100 object-cover" /><span className="absolute bottom-1.5 left-2 rounded bg-black/50 px-1.5 py-0.5 text-[10px]">You</span></div>}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-slate-900 px-4 py-3">
        <p className="text-xs text-slate-300">Five-minute Tavus demo · Tavus owns live video and voice</p>
        {state === "connected" && <div className="flex items-center gap-2">
          <button type="button" onClick={() => void toggleMicrophone()} className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-2 text-xs font-medium hover:bg-white/10">{microphoneEnabled ? <Mic size={14} /> : <MicOff size={14} />}{microphoneEnabled ? "Mic on" : "Mic off"}</button>
          <button type="button" onClick={() => void toggleCamera()} className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-2 text-xs font-medium hover:bg-white/10">{cameraEnabled ? <Camera size={14} /> : <CameraOff size={14} />}{cameraEnabled ? "Camera on" : "Camera off"}</button>
          <button type="button" onClick={() => void finish("ended")} className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold hover:bg-red-500"><PhoneOff size={14} />End conversation</button>
        </div>}
        {state === "error" && everCreatedRef.current && <button type="button" onClick={() => void finish("ended")} className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold hover:bg-red-500"><PhoneOff size={14} />End conversation</button>}
      </div>
      {error && <p role="alert" className="border-t border-red-500/40 bg-red-950 px-4 py-2.5 text-sm text-red-100">{error}</p>}
    </div>
  );
});

export default TavusCharlieCall;
