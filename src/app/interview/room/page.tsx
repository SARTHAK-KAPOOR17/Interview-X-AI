"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { EXPERIENCE_LEVELS, useInterview } from "@/context/InterviewContext";
import { useGeminiLive } from "@/lib/gemini/use-gemini-live";
import type { AvatarState } from "@/components/avatar/AiInterviewAvatar";
import RealisticInterviewer from "@/components/avatar/RealisticInterviewer";
import { usePhotorealFace } from "@/components/avatar/use-photoreal-face";
import { AlertTriangle, Camera, CameraOff, Check, LoaderCircle, Mic, MicOff, PhoneOff } from "lucide-react";
import { CodingInterviewWorkspace, type CodingRoundReturn } from "@/app/interview/coding/page";
import { codingContinuationInstruction, isCodingRound, shouldAutoOpenCodingWorkspace } from "@/lib/coding/round-transition";
import { remainingInterviewSeconds } from "@/lib/planning/section-schedule";
import SystemDesignBoard from "@/components/interview/SystemDesignBoard";
import EnvironmentMonitor from "@/components/monitoring/EnvironmentMonitor";

type SessionSnapshot = {
  sessionId: string;
  status: "waiting" | "greeting" | "in_progress" | "concluding" | "completed";
  startedAt: number;
  serverNow?: number;
  elapsedSeconds: number;
  totalDurationMinutes: number;
  currentRoundIndex: number;
  currentQuestionIndex: number;
  completedCodingRoundIndices?: number[];
  codingAssessmentCompletedAt?: number | null;
  codingRoundActivation?: { mode: "development" | "scheduled"; trigger?: string; roundIndex: number; resumeRoundIndex: number; advanceAfterCoding?: boolean; startedAt: number; endsAt: number } | null;
  activePlan: import("@/lib/planning/planner-engine").InterviewPlan;
  askedQuestionTexts?: string[];
  transcript: Array<{ id: string; role: "ai" | "candidate" | "system"; speaker: string; text: string; timestamp: string }>;
};

type TranscriptItem = { id: string; role: "ai" | "candidate"; speaker: string; text: string; timestamp: string };
type RoomTranscriptItem = { id: string; role: "interviewer" | "candidate"; speaker: string; text: string; timestamp: string };

function mmss(seconds: number) {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

export default function VideoInterviewRoomPage() {
  const router = useRouter();
  const { resume, selectedRole, selectedExperience, selectedSalary, selectedDuration } = useInterview();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [sessionStatus, setSessionStatus] = useState<SessionSnapshot["status"] | "initializing" | "error">("initializing");
  const [sessionPlan, setSessionPlan] = useState<SessionSnapshot["activePlan"] | null>(null);
  const [currentRoundIndex, setCurrentRoundIndex] = useState(0);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [askedQuestionTexts, setAskedQuestionTexts] = useState<string[]>([]);
  const [completedCodingRoundIndices, setCompletedCodingRoundIndices] = useState<number[]>([]);
  const [codingRoundActivation, setCodingRoundActivation] = useState<SessionSnapshot["codingRoundActivation"]>(null);
  const [codingWorkspaceOpen, setCodingWorkspaceOpen] = useState(false);
  const [codingWorkspaceStarting, setCodingWorkspaceStarting] = useState(false);
  const [codingEntryMessage, setCodingEntryMessage] = useState<string | null>(null);
  const [codingResultContext, setCodingResultContext] = useState("");
  const [codingResultNotice, setCodingResultNotice] = useState<string | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [deadlineAt, setDeadlineAt] = useState<number | null>(null);
  const [restoredTranscript, setRestoredTranscript] = useState<TranscriptItem[]>([]);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [candidateStream, setCandidateStream] = useState<MediaStream | null>(null);
  const [microphoneMuted, setMicrophoneMuted] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [monitorWarning, setMonitorWarning] = useState("");
  const [startingInterview, setStartingInterview] = useState(false);

  const candidateVideoRef = useRef<HTMLVideoElement | null>(null);
  const candidateStreamRef = useRef<MediaStream | null>(null);
  const initializedRef = useRef(false);
  const endingRef = useRef(false);
  const startingInterviewRef = useRef(false);
  const endInterviewRef = useRef<() => void>(() => undefined);
  const lifecycleRef = useRef({ sessionId, sessionToken, sessionStatus });
  const codingAnnouncementSentRef = useRef<string | null>(null);
  const codingAutoOpenedRef = useRef<string | null>(null);
  const codingStartInFlightRef = useRef<string | null>(null);
  const codingStartSignalRef = useRef<() => Promise<{ eligible: boolean; error?: string }>>(async () => ({ eligible: false, error: "The coding round is not ready." }));
  const codingRecoveryPromptedRef = useRef<string | null>(null);
  const codingRecoveryCallbackRef = useRef<() => void>(() => undefined);
  const resumeMicAfterGeminiTurnRef = useRef(false);
  const codingExpiryHandledRef = useRef<string | null>(null);
  const activeRoundIndex = codingRoundActivation?.mode === "scheduled" ? codingRoundActivation.roundIndex : currentRoundIndex;
  const activeRound = sessionPlan?.rounds[activeRoundIndex];
  const codingRoundEligible = isCodingRound(activeRound) && !completedCodingRoundIndices.includes(activeRoundIndex);
  const codingRoundActive = codingRoundActivation?.mode === "scheduled";

  const gemini = useGeminiLive({
    sessionId: sessionId || undefined,
    sessionToken: sessionToken || undefined,
    candidateName: resume.candidateName,
    roleTitle: sessionPlan?.planMetadata.roleName || selectedRole.title,
    experienceLevel: sessionPlan?.planMetadata.experienceLevel || selectedExperience.title,
    durationMinutes: sessionPlan?.totalDuration || selectedDuration.minutes,
    interviewType: resume.fileName ? "resume" : "role",
    voiceName: "Aoede",
    currentRoundIndex: activeRoundIndex,
    currentRoundName: activeRound?.name,
    currentQuestion: activeRound?.questions?.[currentQuestionIndex]?.questionText,
    stages: sessionPlan?.rounds,
    deadlineAt,
    sectionQuestions: activeRound?.questions || [],
    askedQuestionTexts,
    codingRoundActive,
    codingRoundScheduled: false,
    continuationContext: codingResultContext,
  });
  const {
    startLiveVoice: startGeminiLiveVoice,
    retryLiveVoice: retryGeminiLiveVoice,
    updateTranscript: updateGeminiTranscript,
    sendInterviewerInstruction: sendGeminiInstruction,
    setMicrophoneMuted: setGeminiMicrophoneMuted,
    interruptInterviewer: interruptGeminiInterviewer,
    voiceState: geminiVoiceState,
    endLiveVoice: endGeminiLiveVoice,
    flushTranscript: flushGeminiTranscript,
    setSpeechSink,
  } = gemini;
  // If the video face drops out, its voice returns to local playback and the 3D interviewer takes over.
  const handleFaceLost = useCallback(() => setSpeechSink(null), [setSpeechSink]);
  const { status: faceStatus, videoRef: faceVideoRef, audioRef: faceAudioRef, connect: connectFace, stop: stopFace } = usePhotorealFace(handleFaceLost);
  useEffect(() => {
    codingRecoveryCallbackRef.current = () => {
      const marker = `${sessionId}:${activeRoundIndex}`;
      if (!codingRoundEligible || codingRecoveryPromptedRef.current === marker) return;
      codingRecoveryPromptedRef.current = marker;
      sendGeminiInstruction("The scheduled coding round is active, but the application has not received your structured start_coding_round authorization. Do not claim the coding workspace is open. Call the function if you are beginning the coding challenge now; otherwise continue the scheduled interview without accepting a coding solution verbally.");
    };
  }, [activeRoundIndex, codingRoundEligible, sendGeminiInstruction, sessionId]);
  const transcriptHistory: RoomTranscriptItem[] = gemini.transcriptHistory.length
    ? gemini.transcriptHistory.map((item) => ({ ...item, role: item.speaker === "candidate" ? "candidate" : "interviewer", speaker: item.speaker === "candidate" ? "You" : "Interviewer" }))
    : restoredTranscript.map((item) => ({ ...item, role: item.role === "candidate" ? "candidate" : "interviewer", speaker: item.role === "candidate" ? "You" : "Interviewer" }));
  const microphoneIsMuted = microphoneMuted || codingRoundActive;

  useEffect(() => { lifecycleRef.current = { sessionId, sessionToken, sessionStatus }; }, [sessionId, sessionToken, sessionStatus]);

  const stopCandidateMedia = useCallback(() => {
    candidateStreamRef.current?.getTracks().forEach((track) => track.stop());
    candidateStreamRef.current = null;
    setCandidateStream(null);
    setCameraEnabled(false);
    setMicrophoneMuted(false);
  }, []);

  const setAuthoritativeDeadline = useCallback((session: Pick<SessionSnapshot, "startedAt" | "serverNow" | "totalDurationMinutes" | "status">) => {
    if (session.status === "waiting" || session.startedAt <= 0) {
      setDeadlineAt(null);
      setRemainingSeconds(remainingInterviewSeconds(session.status, session.startedAt, session.totalDurationMinutes, session.serverNow || Date.now()));
      return;
    }
    const remaining = remainingInterviewSeconds(session.status, session.startedAt, session.totalDurationMinutes, session.serverNow || Date.now());
    setDeadlineAt(Date.now() + remaining * 1000);
    setRemainingSeconds(remaining);
  }, []);

  const startGeminiInterview = useCallback(async () => {
    if (!sessionId || !sessionToken || (sessionStatus !== "in_progress" && sessionStatus !== "waiting")) return;
    if (startingInterviewRef.current) return;
    startingInterviewRef.current = true;
    setStartingInterview(true);
    setMediaError(null);
    try {
      if (candidateStreamRef.current && geminiVoiceState === "error") {
        await retryGeminiLiveVoice(candidateStreamRef.current, sessionToken);
        return;
      }
      stopCandidateMedia();
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("This browser does not support camera and microphone access.");
      // Ask for devices first so a permission prompt never uses interview time.
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: { width: { ideal: 960 }, height: { ideal: 540 }, facingMode: "user" },
      });
      candidateStreamRef.current = stream;
      setCandidateStream(stream);
      setCameraEnabled(true);
      if (sessionStatus === "waiting") {
        const startResponse = await fetch("/api/interview/session/start", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionToken}` },
          body: JSON.stringify({ sessionId }),
          cache: "no-store",
        });
        const startData = await startResponse.json() as { session?: SessionSnapshot; serverNow?: number; error?: string };
        if (!startResponse.ok || !startData.session) throw new Error(startData.error || "Could not start the interview timer.");
        setSessionStatus(startData.session.status);
        setAuthoritativeDeadline({ ...startData.session, serverNow: startData.serverNow });
      }
      // Bring the face on screen before the interviewer's first words.
      if (faceStatus === "idle") setSpeechSink(await connectFace(sessionId, sessionToken));
      if (endingRef.current) { stopFace(); return; }
      await startGeminiLiveVoice(stream, sessionToken);
    } catch (error) {
      setMediaError(error instanceof DOMException && error.name === "NotAllowedError"
        ? "Allow microphone and camera access in your browser, then try again."
        : error instanceof DOMException && error.name === "NotFoundError"
        ? "A microphone and camera are required. Connect devices and try again."
        : error instanceof Error ? error.message : "Could not access your microphone and camera.");
      stopCandidateMedia();
      setCameraEnabled(true);
    } finally {
      startingInterviewRef.current = false;
      setStartingInterview(false);
    }
  }, [connectFace, faceStatus, geminiVoiceState, retryGeminiLiveVoice, setSpeechSink, stopFace, sessionId, sessionStatus, sessionToken, setAuthoritativeDeadline, startGeminiLiveVoice, stopCandidateMedia]);

  useEffect(() => {
    if (!candidateVideoRef.current) return;
    candidateVideoRef.current.srcObject = candidateStream;
    if (candidateStream) void candidateVideoRef.current.play().catch(() => setMediaError("Camera preview playback was blocked by the browser."));
  }, [candidateStream]);

  useEffect(() => () => {
    candidateStreamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    const init = async () => {
      const savedId = localStorage.getItem("interviewx_session_id");
      const savedToken = localStorage.getItem("interviewx_session_token");
      const validSavedId = savedId && /^[0-9a-f-]{36}$/i.test(savedId);
      if (validSavedId && savedToken) {
        try {
          const response = await fetch(`/api/interview/${savedId}/status`, { headers: { Authorization: `Bearer ${savedToken}` }, cache: "no-store" });
          if (response.ok) {
            const { session, serverNow } = await response.json() as { session: SessionSnapshot; serverNow?: number };
            setSessionId(session.sessionId);
            setSessionToken(savedToken);
            setSessionPlan(session.activePlan);
            setCurrentRoundIndex(session.currentRoundIndex || 0);
            setCurrentQuestionIndex(session.currentQuestionIndex ?? 0);
            setAskedQuestionTexts(session.askedQuestionTexts || []);
            setCompletedCodingRoundIndices(session.completedCodingRoundIndices || []);
            setCodingRoundActivation(session.codingRoundActivation?.mode === "scheduled" ? session.codingRoundActivation : null);
            setSessionStatus(session.status);
            setAuthoritativeDeadline({ ...session, serverNow });
            const restored = session.transcript.filter((turn) => turn.role === "ai" || turn.role === "candidate").map((turn) => ({
              id: turn.id,
              role: turn.role as "ai" | "candidate",
              speaker: turn.speaker,
              text: turn.text,
              timestamp: turn.timestamp,
            }));
            setRestoredTranscript(restored);
            updateGeminiTranscript(restored.map((turn) => ({ ...turn, speaker: turn.role === "candidate" ? "candidate" : "interviewer" })));
            return;
          }
        } catch { /* Fall through and create a new session if recovery failed. */ }
        localStorage.removeItem("interviewx_session_id");
        localStorage.removeItem("interviewx_session_token");
      }
      if (!validSavedId || !savedToken) {
        localStorage.removeItem("interviewx_session_id");
        localStorage.removeItem("interviewx_session_token");
      }
      try {
        const response = await fetch("/api/interview/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            jobRoleId: selectedRole.id,
            experienceLevelId: selectedExperience.id,
            salaryBandId: selectedSalary.id,
            targetPackage: sessionStorage.getItem("interviewx_target_package") || selectedSalary.bracket,
            durationMinutes: selectedDuration.minutes,
            candidateName: resume.candidateName,
            interviewType: resume.fileName ? "resume" : "role",
            resumeFileName: resume.fileName,
            candidateResume: { candidateName: resume.candidateName, currentRole: resume.currentRole, yearsExperience: resume.yearsExperience, topSkills: resume.topSkills, summary: resume.summary, fileName: resume.fileName },
          }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not start this interview.");
        const session = data.session as SessionSnapshot;
        if (!session || typeof session.sessionId !== "string" || !/^[0-9a-f-]{36}$/i.test(session.sessionId) || typeof data.sessionToken !== "string" || data.sessionToken.length < 40) {
          throw new Error("The server response did not contain a valid interview session.");
        }
        setSessionId(session.sessionId);
        setSessionToken(data.sessionToken);
        setSessionPlan(session.activePlan);
        setCurrentRoundIndex(session.currentRoundIndex || 0);
        setCurrentQuestionIndex(session.currentQuestionIndex ?? 0);
        setAskedQuestionTexts(session.askedQuestionTexts || []);
        setCompletedCodingRoundIndices(session.completedCodingRoundIndices || []);
        setCodingRoundActivation(session.codingRoundActivation?.mode === "scheduled" ? session.codingRoundActivation : null);
        setSessionStatus(session.status);
        setAuthoritativeDeadline({ ...session, serverNow: data.serverNow });
        setRestoredTranscript([]);
        updateGeminiTranscript([]);
        localStorage.setItem("interviewx_session_id", session.sessionId);
        localStorage.setItem("interviewx_session_token", data.sessionToken);
      } catch (error) {
        setSessionStatus("error");
        setRoomError(error instanceof Error ? error.message : "Could not start this interview.");
      }
    };
    void init();
  }, [resume, selectedRole, selectedExperience, selectedSalary, selectedDuration, setAuthoritativeDeadline, updateGeminiTranscript]);

  const handleEndInterview = useCallback(async (navigate = true) => {
    if (endingRef.current) return;
    endingRef.current = true;
    setSessionStatus("concluding");
    endGeminiLiveVoice();
    setSpeechSink(null);
    stopFace();
    stopCandidateMedia();
    await flushGeminiTranscript();
    if (sessionId && sessionToken) {
      try {
        const response = await fetch("/api/interview/end", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionToken}` },
          body: JSON.stringify({ sessionId }),
        });
        if (!response.ok) throw new Error("The interview could not be closed on the server.");
        const { session } = await response.json();
        setSessionStatus(session.status);
        setAuthoritativeDeadline(session);
      } catch (error) {
        setRoomError(error instanceof Error ? error.message : "The interview could not be closed.");
      }
    }
    if (navigate && sessionId) router.push(`/reports/${sessionId}`);
  }, [endGeminiLiveVoice, flushGeminiTranscript, router, sessionId, sessionToken, setAuthoritativeDeadline, setSpeechSink, stopCandidateMedia, stopFace]);

  useEffect(() => {
    endInterviewRef.current = () => { void handleEndInterview(true); };
  }, [handleEndInterview]);

  useEffect(() => {
    if (!deadlineAt || sessionStatus !== "in_progress") return;
    const refresh = () => {
      const left = Math.max(0, Math.ceil((deadlineAt - Date.now()) / 1000));
      setRemainingSeconds(left);
      if (left === 0) endInterviewRef.current();
    };
    refresh();
    const interval = window.setInterval(refresh, 1000);
    return () => window.clearInterval(interval);
  }, [deadlineAt, sessionStatus]);

  useEffect(() => {
    if (!sessionId || !/^[0-9a-f-]{36}$/i.test(sessionId) || !sessionToken || sessionStatus !== "in_progress") return;
    const sync = async () => {
      try {
        const response = await fetch(`/api/interview/${sessionId}/status`, { headers: { Authorization: `Bearer ${sessionToken}` }, cache: "no-store" });
        if (!response.ok) return;
        const { session, serverNow } = await response.json() as { session: SessionSnapshot; serverNow?: number };
        setAuthoritativeDeadline({ ...session, serverNow });
        setSessionStatus(session.status);
        setSessionPlan(session.activePlan);
        setCurrentRoundIndex(session.currentRoundIndex || 0);
        setCurrentQuestionIndex(session.currentQuestionIndex ?? 0);
        setAskedQuestionTexts(session.askedQuestionTexts || []);
        setCompletedCodingRoundIndices(session.completedCodingRoundIndices || []);
        setCodingRoundActivation(session.codingRoundActivation?.mode === "scheduled" ? session.codingRoundActivation : null);
        if (session.status === "completed") {
          endGeminiLiveVoice();
          stopCandidateMedia();
          setSessionStatus("completed");
          void handleEndInterview(true);
        }
      } catch { /* The local deadline still ends this session if status sync fails. */ }
    };
    const interval = window.setInterval(() => { if (!codingWorkspaceOpen) void sync(); }, 10000);
    let sectionBoundaryTimeout: number | undefined;
    if (deadlineAt && sessionPlan && sessionPlan.rounds[currentRoundIndex]) {
      const elapsedMs = Math.max(0, Date.now() - (deadlineAt - sessionPlan.totalDuration * 60_000));
      const nextBoundarySeconds = sessionPlan.rounds.slice(0, currentRoundIndex + 1).reduce((sum, round) => sum + round.duration * 60, 0);
      const delay = Math.max(250, nextBoundarySeconds * 1000 - elapsedMs + 100);
      sectionBoundaryTimeout = window.setTimeout(() => { if (!codingWorkspaceOpen) void sync(); }, delay);
    }
    return () => {
      window.clearInterval(interval);
      if (sectionBoundaryTimeout !== undefined) window.clearTimeout(sectionBoundaryTimeout);
    };
  }, [codingWorkspaceOpen, currentRoundIndex, deadlineAt, endGeminiLiveVoice, handleEndInterview, sessionId, sessionPlan, sessionStatus, sessionToken, setAuthoritativeDeadline, stopCandidateMedia]);

  useEffect(() => {
    if (!sessionId || !codingRoundEligible || sessionStatus !== "in_progress") return;
    if (codingRoundActive) return;
    const marker = `coding:${sessionId}:${activeRoundIndex}`;
    if (codingAnnouncementSentRef.current === marker) return;
    if (geminiVoiceState !== "listening" && geminiVoiceState !== "interrupted") return;
    const sent = sendGeminiInstruction(`The server schedule now confirms that the ${activeRound?.name || "coding"} round is active. Call the structured start_coding_round function now. Wait for the server result before announcing the transition. If approved, tell the candidate to use the coding workspace, think aloud by typing there, and do not accept a spoken coding answer or move to another round.`);
    if (sent) {
      codingAnnouncementSentRef.current = marker;
    }
  }, [activeRound?.name, activeRoundIndex, codingRoundActive, codingRoundEligible, geminiVoiceState, sendGeminiInstruction, sessionId, sessionStatus]);

  const startCodingWorkspace = useCallback(async (source: "candidate" | "gemini_signal" | "resume"): Promise<{ eligible: boolean; error?: string }> => {
    const marker = `${sessionId}:${activeRoundIndex}`;
    if (!sessionId || !sessionToken || codingWorkspaceOpen || codingStartInFlightRef.current) return { eligible: false, error: "The coding workspace is already opening or the interview session is unavailable." };
    codingStartInFlightRef.current = marker;
    setCodingWorkspaceStarting(true);
    setRoomError(null);
    setCodingEntryMessage(null);
    try {
      const response = await fetch("/api/coding/start", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionToken}` },
        body: JSON.stringify({ sessionId, source }),
        cache: "no-store",
      });
      const data = await response.json() as { eligible?: boolean; mode?: string; sessionId?: string; roundIndex?: number; error?: string; codingRoundActivation?: SessionSnapshot["codingRoundActivation"] };
      if (!response.ok || data.eligible !== true || data.sessionId !== sessionId || !Number.isInteger(data.roundIndex) || data.mode !== "scheduled") {
        throw new Error(data.error || "The server has not confirmed that the coding assessment can start yet.");
      }
      codingAutoOpenedRef.current = `${sessionId}:${data.roundIndex}`;
      setCodingRoundActivation(data.codingRoundActivation?.mode === "scheduled" ? data.codingRoundActivation : null);
      interruptGeminiInterviewer();
      setGeminiMicrophoneMuted(true);
      setMicrophoneMuted(true);
      setCodingWorkspaceOpen(true);
      return { eligible: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : "The coding round could not be opened.";
      setCodingEntryMessage(message);
      return { eligible: false, error: message };
    } finally {
      codingStartInFlightRef.current = null;
      setCodingWorkspaceStarting(false);
    }
  }, [activeRoundIndex, codingWorkspaceOpen, interruptGeminiInterviewer, sessionId, sessionToken, setGeminiMicrophoneMuted]);

  useEffect(() => {
    codingStartSignalRef.current = async () => {
      if (!codingRoundEligible) {
        console.warn("[coding-transition] Gemini signaled while the client schedule was not coding; server will verify eligibility.");
      }
      return startCodingWorkspace("gemini_signal");
    };
  }, [codingRoundEligible, sessionId, startCodingWorkspace]);

  useEffect(() => {
    const marker = `${sessionId}:${activeRoundIndex}`;
    if (!sessionId || !shouldAutoOpenCodingWorkspace(sessionStatus === "in_progress", codingRoundActive, codingAutoOpenedRef.current === marker) || codingWorkspaceOpen) return;
    const transition = window.setTimeout(() => { void startCodingWorkspace("resume"); }, 0);
    return () => window.clearTimeout(transition);
  }, [activeRoundIndex, codingRoundActive, codingWorkspaceOpen, sessionId, sessionStatus, startCodingWorkspace]);

  useEffect(() => {
    if (resumeMicAfterGeminiTurnRef.current && geminiVoiceState === "listening") {
      resumeMicAfterGeminiTurnRef.current = false;
      setGeminiMicrophoneMuted(false);
      setMicrophoneMuted(false);
    }
  }, [geminiVoiceState, setGeminiMicrophoneMuted]);

  const returnFromCodingWorkspace = useCallback(async (result: CodingRoundReturn) => {
    setCodingWorkspaceOpen(false);
    if (sessionId) codingExpiryHandledRef.current = `${sessionId}:${activeRoundIndex}`;
    setGeminiMicrophoneMuted(true);
    setMicrophoneMuted(true);
    const summary = result.reason === "submitted"
      ? result.summary || "The candidate submitted a coding solution."
      : result.reason === "time_expired"
        ? "The coding-round timer expired before the candidate submitted a final solution."
        : "The candidate returned to the interviewer before submitting a final coding solution.";
    if (result.reason === "submitted") {
      setCodingResultNotice(summary);
      window.setTimeout(() => setCodingResultNotice(null), 10_000);
    }
    setCodingResultContext(summary);
    let nextRoundName = result.nextRoundName || "the next scheduled interview round";
    if (result.session) {
      const session = result.session as SessionSnapshot;
      setSessionPlan(session.activePlan);
      setCurrentRoundIndex(session.currentRoundIndex);
      setCurrentQuestionIndex(session.currentQuestionIndex ?? 0);
      setAskedQuestionTexts(session.askedQuestionTexts || []);
      setCompletedCodingRoundIndices(session.completedCodingRoundIndices || []);
      setCodingRoundActivation(session.codingRoundActivation?.mode === "scheduled" ? session.codingRoundActivation : null);
      setSessionStatus(session.status);
      setAuthoritativeDeadline({ ...session, serverNow: session.serverNow || Date.now() });
      nextRoundName = session.activePlan.rounds[session.currentRoundIndex]?.name || nextRoundName;
    } else if (sessionId && sessionToken) {
      try {
        const response = await fetch(`/api/interview/${sessionId}/status`, { headers: { Authorization: `Bearer ${sessionToken}` }, cache: "no-store" });
        if (response.ok) {
          const { session, serverNow } = await response.json() as { session: SessionSnapshot; serverNow?: number };
          setSessionPlan(session.activePlan);
          setCurrentRoundIndex(session.currentRoundIndex);
          setCurrentQuestionIndex(session.currentQuestionIndex ?? 0);
          setAskedQuestionTexts(session.askedQuestionTexts || []);
          setCompletedCodingRoundIndices(session.completedCodingRoundIndices || []);
          setCodingRoundActivation(session.codingRoundActivation?.mode === "scheduled" ? session.codingRoundActivation : null);
          setSessionStatus(session.status);
          setAuthoritativeDeadline({ ...session, serverNow });
          nextRoundName = session.activePlan.rounds[session.currentRoundIndex]?.name || nextRoundName;
        }
      } catch { /* Continue with the result returned by the coding API. */ }
    }
    const instruction = codingContinuationInstruction(summary, nextRoundName);
    if (sendGeminiInstruction(instruction)) resumeMicAfterGeminiTurnRef.current = true;
    else {
      setCodingResultContext(instruction);
      setGeminiMicrophoneMuted(false);
      setMicrophoneMuted(false);
    }
  }, [activeRoundIndex, sendGeminiInstruction, sessionId, sessionToken, setAuthoritativeDeadline, setGeminiMicrophoneMuted]);

  useEffect(() => {
    if (!codingRoundActive || codingWorkspaceOpen || !sessionId || !sessionToken || sessionStatus !== "in_progress" || !deadlineAt || !sessionPlan) return;
    const marker = `${sessionId}:${activeRoundIndex}`;
    const startedAt = deadlineAt - sessionPlan.totalDuration * 60_000;
    const roundEndsAt = codingRoundActivation
      ? codingRoundActivation.endsAt
      : startedAt + sessionPlan.rounds.slice(0, activeRoundIndex + 1).reduce((sum, round) => sum + round.duration, 0) * 60_000;
    const finishIfDue = async () => {
      if (Date.now() < roundEndsAt || codingExpiryHandledRef.current === marker) return;
      codingExpiryHandledRef.current = marker;
      try {
        const response = await fetch("/api/coding/finish", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionToken}` },
          body: JSON.stringify({ sessionId }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "The coding round could not be completed.");
        await returnFromCodingWorkspace({ reason: "time_expired", nextRoundName: data.nextRoundName });
      } catch (error) {
        codingExpiryHandledRef.current = null;
        setRoomError(error instanceof Error ? error.message : "The coding round could not be completed.");
      }
    };
    void finishIfDue();
    const interval = window.setInterval(() => { void finishIfDue(); }, 1000);
    return () => window.clearInterval(interval);
  }, [activeRoundIndex, codingRoundActive, codingRoundActivation, codingWorkspaceOpen, deadlineAt, returnFromCodingWorkspace, sessionId, sessionPlan, sessionStatus, sessionToken]);

  useEffect(() => {
    const onPageHide = () => {
      const current = lifecycleRef.current;
      if (endingRef.current || !current.sessionId || !current.sessionToken || current.sessionStatus !== "in_progress") return;
      endingRef.current = true;
      endGeminiLiveVoice();
      stopFace();
      candidateStreamRef.current?.getTracks().forEach((track) => track.stop());
      candidateStreamRef.current = null;
      void fetch("/api/interview/end", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${current.sessionToken}` },
        body: JSON.stringify({ sessionId: current.sessionId }),
        keepalive: true,
      });
    };
    window.addEventListener("pagehide", onPageHide);
    return () => window.removeEventListener("pagehide", onPageHide);
  }, [endGeminiLiveVoice, stopFace]);

  const latestQuestion = gemini.liveCaptions || [...transcriptHistory].reverse().find((item) => item.role === "interviewer")?.text || "";
  const levelId = sessionPlan?.planMetadata.experienceLevel || selectedExperience.id;
  const levelTitle = EXPERIENCE_LEVELS.find((item) => item.id === levelId)?.title || levelId;
  const roomTitle = sessionPlan?.planMetadata.roleName || selectedRole.title;
  const roomState = sessionStatus === "initializing" ? "Preparing interview" : sessionStatus === "waiting" ? "Ready to start" : sessionStatus === "in_progress" ? "Interview in progress" : sessionStatus === "completed" ? "Interview complete" : sessionStatus === "concluding" ? "Ending interview" : "Interview unavailable";
  const avatarState: AvatarState = sessionStatus === "completed" ? "completed" : sessionStatus === "initializing" ? "connecting" : gemini.voiceState;
  const liveStateLabel = gemini.voiceState === "disconnected" ? "Ready to connect" : gemini.voiceState === "listening" ? "Listening" : gemini.voiceState === "thinking" ? "Thinking" : gemini.voiceState === "speaking" ? "Speaking" : gemini.voiceState === "interrupted" ? "Interrupted" : gemini.voiceState === "connecting" ? "Connecting" : gemini.voiceState === "reconnecting" ? "Reconnecting" : "Connection error";

  const toggleCamera = () => {
    const nextEnabled = !cameraEnabled;
    candidateStreamRef.current?.getVideoTracks().forEach((track) => { track.enabled = nextEnabled; });
    setCameraEnabled(nextEnabled);
  };

  const toggleMicrophone = () => {
    const nextMuted = !microphoneMuted;
    gemini.setMicrophoneMuted(nextMuted);
    setMicrophoneMuted(nextMuted);
  };

  useEffect(() => {
    if (!monitorWarning) return;
    const timer = window.setTimeout(() => setMonitorWarning(""), 7000);
    return () => window.clearTimeout(timer);
  }, [monitorWarning]);

  // Keep the newest line of the transcript in view.
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => { const box = transcriptEndRef.current?.parentElement; if (box) box.scrollTop = box.scrollHeight; }, [transcriptHistory.length, gemini.liveCaptions, gemini.candidateCaptions]);

  const rounds = sessionPlan?.rounds || [];
  const started = sessionStatus === "in_progress" || sessionStatus === "concluding" || sessionStatus === "completed";
  const canStart = gemini.voiceState === "disconnected" || gemini.voiceState === "error";
  const lowTime = sessionStatus === "in_progress" && remainingSeconds < 180;
  const isSystemDesign = sessionPlan?.planMetadata.interviewMode === "system-design";
  const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400";

  return (
    <div className={`flex dark-scroll min-h-dvh flex-col bg-[#10141c] text-slate-200 [color-scheme:dark] ${isSystemDesign ? "" : "lg:h-dvh lg:min-h-[640px]"}`}>
      <header className="shrink-0 border-b border-white/10 px-4 pb-3 pt-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <div className="min-w-0"><h1 className="truncate text-base font-semibold text-white">{roomTitle} interview</h1><p className="truncate text-sm text-slate-400">{levelTitle}{sessionPlan?.planMetadata.salaryBand || selectedSalary.bracket ? `, ${sessionPlan?.planMetadata.salaryBand || selectedSalary.bracket}` : ""}</p></div>
          <div className="ml-auto flex items-center gap-4">
            <p className="text-right"><span className="block text-xs text-slate-400">{sessionStatus === "waiting" ? "Starts when you join" : sessionStatus === "in_progress" ? "Time left" : roomState}</span><span className={`block font-mono text-xl font-semibold tabular-nums ${lowTime ? "text-amber-300" : "text-white"}`}>{mmss(remainingSeconds)}</span></p>
            <button type="button" disabled={sessionStatus === "completed" || sessionStatus === "concluding" || sessionStatus === "initializing"} onClick={() => void handleEndInterview()} className={`inline-flex h-10 items-center gap-2 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50 ${focusRing}`}><PhoneOff size={16} />End interview</button>
          </div>
        </div>
        {started && rounds.length > 0 && <ol className="mt-3 flex gap-1.5" aria-label="Interview stages">{rounds.map((round, index) => { const done = index < activeRoundIndex, current = index === activeRoundIndex; return <li key={round.id} aria-current={current ? "step" : undefined} className="min-w-0" style={{ flexGrow: Math.max(round.duration, 4), flexBasis: 0 }}><div className={`h-1 rounded-full ${done ? "bg-blue-400/60" : current ? "bg-blue-400" : "bg-white/15"}`} /><p className={`mt-1.5 hidden truncate text-xs md:block ${current ? "font-semibold text-white" : "text-slate-400"}`}>{round.name}{done && <span className="sr-only"> finished</span>}</p></li>; })}</ol>}
        {started && activeRound && <p className="mt-2 text-sm font-semibold text-white md:hidden">{activeRound.name}<span className="font-normal text-slate-400">, stage {activeRoundIndex + 1} of {rounds.length}</span></p>}
      </header>

      <div className="grid min-h-0 flex-1 gap-4 p-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className="flex min-h-0 flex-col gap-3" aria-label="Interview call">
          {roomError && <p role="alert" className="rounded-lg border border-rose-400/40 bg-rose-400/10 px-4 py-3 text-sm text-rose-100">{roomError}</p>}
          {codingResultNotice && <p role="status" className="rounded-lg border border-emerald-400/40 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-100">Coding submission recorded. {codingResultNotice}</p>}
          <div className={`grid min-h-0 flex-1 gap-3 sm:grid-cols-2 ${isSystemDesign ? "sm:h-[440px] sm:flex-none" : ""}`}>
            <div className="relative min-h-[300px] overflow-hidden rounded-xl bg-slate-950 sm:min-h-[260px]">
              {faceStatus !== "unavailable" && <>
                <video ref={faceVideoRef} autoPlay playsInline className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${faceStatus === "live" ? "opacity-100" : "opacity-0"}`} />
                <audio ref={faceAudioRef} autoPlay />
                {faceStatus !== "live" && <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(ellipse_at_50%_30%,#475569_0%,#1e293b_55%,#0f172a_100%)] p-6 text-center text-sm text-slate-200">{faceStatus === "connecting" ? <span className="animate-pulse">Your interviewer is joining</span> : faceStatus === "idle" ? "Your interviewer joins when you start" : null}</div>}
                {faceStatus === "live" && <div className="absolute inset-x-3 bottom-3 flex items-center justify-between text-xs text-white"><span className="rounded-md bg-slate-950/70 px-2.5 py-1">InterviewX AI, AI-generated video</span><span className="rounded-md bg-slate-950/70 px-2.5 py-1">{liveStateLabel}</span></div>}
              </>}
              {faceStatus === "unavailable" && <RealisticInterviewer name="InterviewX AI" state={avatarState} candidateSpeaking={gemini.voiceState === "listening" && Boolean(gemini.candidateCaptions)} speechOutput={gemini.speechOutput} audioLevel={gemini.outputLevel} />}
            </div>
            <div className="relative min-h-[260px] overflow-hidden rounded-xl bg-slate-900">
              {candidateStream && <video ref={candidateVideoRef} autoPlay muted playsInline className={`absolute inset-0 h-full w-full -scale-x-100 object-cover ${cameraEnabled ? "" : "hidden"}`} />}
              {(!candidateStream || !cameraEnabled) && <div className="absolute inset-0 grid place-items-center p-6 text-center"><div><CameraOff size={28} className="mx-auto text-slate-500" /><p className="mt-3 text-sm text-slate-300">{candidateStream ? "Your camera is off" : "You will see yourself here"}</p></div></div>}
              <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-md bg-slate-950/70 px-2.5 py-1 text-xs text-white">{candidateStream && microphoneIsMuted && <MicOff size={12} />}You{candidateStream && microphoneIsMuted ? ", muted" : ""}</span>
              {monitorWarning && <p role="alert" className="absolute inset-x-3 top-3 flex items-start gap-2 rounded-lg bg-amber-300 px-3 py-2 text-sm font-medium text-slate-950"><AlertTriangle size={16} className="mt-0.5 shrink-0" />{monitorWarning}</p>}
            </div>
          </div>

          {started && <div className="shrink-0 rounded-xl border border-white/10 bg-white/5 px-5 py-4" aria-live="polite"><p className="max-h-28 min-h-14 max-w-[80ch] overflow-y-auto text-lg leading-7 text-white">{latestQuestion || <span className="text-slate-400">The interviewer&apos;s question appears here.</span>}</p></div>}

          <div className="flex shrink-0 flex-wrap items-center justify-center gap-3 pb-1">
            {candidateStream && !canStart && <>
              <button type="button" onClick={toggleMicrophone} disabled={codingRoundActive} aria-pressed={microphoneIsMuted} className={`inline-flex h-11 items-center gap-2 rounded-lg px-4 text-sm font-semibold disabled:opacity-60 ${focusRing} ${microphoneIsMuted ? "bg-amber-300 text-slate-950 hover:bg-amber-200" : "bg-white/10 text-white hover:bg-white/20"}`}>{microphoneIsMuted ? <MicOff size={18} /> : <Mic size={18} />}{codingRoundActive ? "Mic paused for coding" : microphoneIsMuted ? "Unmute" : "Mute"}</button>
              <button type="button" onClick={toggleCamera} aria-pressed={!cameraEnabled} className={`inline-flex h-11 items-center gap-2 rounded-lg px-4 text-sm font-semibold ${focusRing} ${cameraEnabled ? "bg-white/10 text-white hover:bg-white/20" : "bg-amber-300 text-slate-950 hover:bg-amber-200"}`}>{cameraEnabled ? <Camera size={18} /> : <CameraOff size={18} />}{cameraEnabled ? "Turn camera off" : "Turn camera on"}</button>
            </>}
            {started && canStart && sessionStatus === "in_progress" && <button type="button" onClick={() => void startGeminiInterview()} disabled={startingInterview} className={`inline-flex h-11 items-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60 ${focusRing}`}>{startingInterview && <LoaderCircle size={17} className="animate-spin" />}{startingInterview ? "Connecting" : "Rejoin the interview"}</button>}
            {(gemini.voiceState === "connecting" || gemini.voiceState === "reconnecting") && <span role="status" className="inline-flex items-center gap-2 text-sm text-slate-300"><LoaderCircle size={16} className="animate-spin" />{liveStateLabel}</span>}
          </div>
          {(mediaError || gemini.connectionError || codingEntryMessage) && <p role="alert" className="shrink-0 text-center text-sm text-rose-200">{mediaError || gemini.connectionError || codingEntryMessage}</p>}
          {codingWorkspaceStarting && <p role="status" className="shrink-0 text-center text-sm text-slate-300">Opening the coding workspace.</p>}
        </section>

        {started ? <aside className="flex min-h-0 flex-col gap-4">
          {sessionId && sessionToken && <EnvironmentMonitor sessionId={sessionId} sessionToken={sessionToken} interviewActive={sessionStatus === "in_progress"} elapsedSeconds={Math.max(0, Math.floor((sessionPlan?.totalDuration || 0) * 60 - remainingSeconds))} cameraActive={cameraEnabled} candidateStream={candidateStream} onWarning={setMonitorWarning} />}
          <section className="flex min-h-[320px] flex-1 flex-col rounded-xl border border-white/10 bg-white/5 lg:min-h-0">
            <h2 className="shrink-0 border-b border-white/10 px-4 py-3 text-sm font-semibold text-white">Transcript</h2>
            <div className="max-h-[480px] min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 lg:max-h-none">
              {transcriptHistory.length === 0 && !gemini.liveCaptions && !gemini.candidateCaptions && <p className="text-sm text-slate-400">What you both say appears here.</p>}
              {transcriptHistory.map((item) => <div key={item.id} className="text-sm leading-6"><p className={`text-xs font-semibold ${item.role === "candidate" ? "text-emerald-300" : "text-blue-300"}`}>{item.speaker} <span className="font-normal text-slate-500">{item.timestamp}</span></p><p className="whitespace-pre-wrap text-slate-200">{item.text}</p></div>)}
              {gemini.candidateCaptions && <div className="text-sm leading-6"><p className="text-xs font-semibold text-emerald-300">You</p><p className="whitespace-pre-wrap text-slate-300">{gemini.candidateCaptions}</p></div>}
              {gemini.liveCaptions && <div className="text-sm leading-6"><p className="text-xs font-semibold text-blue-300">Interviewer</p><p className="whitespace-pre-wrap text-slate-300">{gemini.liveCaptions}</p></div>}
              <div ref={transcriptEndRef} />
            </div>
          </section>
        </aside> : <aside className="self-start rounded-xl border border-white/10 bg-white/5 p-5 lg:max-h-full lg:overflow-y-auto">
          <h2 className="text-lg font-semibold text-white">Before you start</h2>
          <ul className="mt-3 space-y-2.5 text-sm leading-6 text-slate-300">{["Sit alone in a quiet, well-lit place, facing the camera.", "Use headphones if you can, and speak in English.", "Answer aloud. You can interrupt or ask for a question again.", "Questions get harder when you answer well and easier when you struggle."].map((line) => <li key={line} className="flex gap-2.5"><Check size={16} className="mt-1 shrink-0 text-emerald-400" />{line}</li>)}</ul>
          <button type="button" onClick={() => void startGeminiInterview()} disabled={startingInterview || sessionStatus !== "waiting"} className={`mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 font-semibold text-white hover:bg-blue-500 disabled:opacity-60 ${focusRing}`}>{(startingInterview || sessionStatus === "initializing") && <LoaderCircle size={18} className="animate-spin" />}{sessionStatus === "initializing" ? "Preparing your interview" : startingInterview ? "Connecting" : "Start the interview"}</button>
          <p className="mt-3 text-xs leading-5 text-slate-400">Starting turns on camera monitoring. It checks on this device that your face is visible, that you are alone and that you face the camera, and it counts how often you leave the tab. Video is not recorded or uploaded, and the checks do not change your score. The MediaPipe library that runs them may send usage metrics to Google.</p>
          {rounds.length > 0 && <><h3 className="mt-6 text-sm font-semibold text-white">What to expect</h3><ol className="mt-2 divide-y divide-white/10 text-sm">{rounds.map((round) => <li key={round.id} className="flex justify-between gap-3 py-2"><span className="text-slate-200">{round.name}</span><span className="shrink-0 tabular-nums text-slate-400">{round.duration} min</span></li>)}</ol></>}
        </aside>}
      </div>
      {isSystemDesign && sessionId && sessionToken && <div className="px-4 pb-6 text-slate-900 [color-scheme:light] sm:px-6"><SystemDesignBoard sessionId={sessionId} sessionToken={sessionToken} sendToInterviewer={sendGeminiInstruction} /></div>}
      {codingWorkspaceOpen && sessionId && sessionToken && <CodingInterviewWorkspace sessionId={sessionId} sessionToken={sessionToken} codingRoundEndsAt={codingRoundActivation?.endsAt} interviewDeadlineAt={deadlineAt} candidateStream={candidateStream} onCandidateStreamChange={(stream) => { candidateStreamRef.current = stream; setCandidateStream(stream); }} cameraEnabled={cameraEnabled} onToggleCamera={toggleCamera} avatarState={avatarState} onReturn={(result) => { void returnFromCodingWorkspace(result); }} />}
      {sessionStatus === "completed" && <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white p-3"><div className="mx-auto flex max-w-7xl justify-end"><button type="button" onClick={() => router.push(`/reports/${sessionId}`)} className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">View this interview report</button></div></div>}
    </div>
  );
}
