"use client";

import { nextStep, readAnswer, levelAfter, RECORD_ANSWER, type AnswerNote } from "@/lib/interview-engine/adaptive";
import { englishOnly } from "@/lib/gemini/english-transcript";
import { useCallback, useEffect, useRef, useState } from "react";
import { GoogleGenAI } from "@google/genai";
import { RawPcmPlayer, MicrophonePcmStreamer, type SpeechSink } from "@/lib/audio/pcm-audio";

export interface LiveVoiceConfig {
  sessionId?: string;
  candidateName?: string;
  roleTitle?: string;
  experienceLevel?: string;
  durationMinutes?: number;
  companyOrTeam?: string;
  interviewerName?: string;
  voiceName?: string;
  interviewType?: "resume" | "role";
  sessionToken?: string;
  currentRoundIndex?: number;
  currentRoundName?: string;
  /** All stages of the interview, used to pace it. */
  stages?: ReadonlyArray<{ name: string; duration: number; goal?: string }>;
  /** Local time in milliseconds at which the interview ends. */
  deadlineAt?: number | null;
  currentQuestion?: string;
  sectionQuestions?: Array<{ questionText: string; category?: string; technology?: string; difficulty?: string; expectedKeyPoints?: string[]; followUpQuestions?: string[] }>;
  askedQuestionTexts?: string[];
  codingRoundActive?: boolean;
  codingRoundScheduled?: boolean;
  continuationContext?: string;
  onCodingRoundStart?: () => Promise<{ eligible: boolean; error?: string }>;
  onCodingAuthorizationMissing?: () => void;
}

export interface LiveVoiceMessage {
  id: string;
  speaker: "interviewer" | "candidate";
  text: string;
  timestamp: string;
}

export type LiveVoiceState = "disconnected" | "connecting" | "listening" | "thinking" | "speaking" | "interrupted" | "reconnecting" | "error";

type LiveSession = {
  sendClientContent(input: unknown): void;
  sendRealtimeInput(input: { audio?: { mimeType: string; data: string }; text?: string }): void;
  close(): void;
  sendToolResponse(input: { functionResponses: Array<{ id?: string; name: string; response: Record<string, unknown> }> }): void;
};
type StartLiveVoice = (stream?: MediaStream, sessionToken?: string, reconnect?: boolean) => Promise<void>;

type LiveMessage = {
  setupComplete?: unknown;
  toolCall?: { functionCalls?: Array<{ id?: string; name?: string; args?: Record<string, unknown> }> };
  serverContent?: {
    modelTurn?: { parts?: Array<{ inlineData?: { data?: string; mimeType?: string } }> };
    inputTranscription?: { text?: string };
    interimInputTranscription?: { text?: string };
    outputTranscription?: { text?: string };
    interrupted?: boolean;
    turnComplete?: boolean;
  };
};

/** Live transcription arrives in fragments that already carry their own spacing. */
function appendTranscript(current: string, fragment: string) {
  return `${current}${fragment}`.replace(/\s+/g, " ").trimStart();
}

function timestamp() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function useGeminiLive(config: LiveVoiceConfig) {
  const [voiceState, setVoiceState] = useState<LiveVoiceState>("disconnected");
  const [liveCaptions, setLiveCaptions] = useState("");
  const [candidateCaptions, setCandidateCaptions] = useState("");
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [transcriptHistory, setTranscriptHistory] = useState<LiveVoiceMessage[]>([]);
  const [activeModel, setActiveModel] = useState("gemini-3.8-live");
  const [outputLevel, setOutputLevel] = useState(0);
  const [speechOutput, setSpeechOutput] = useState<AudioNode | null>(null);

  const configRef = useRef(config);
  useEffect(() => { configRef.current = config; }, [config]);
  const sessionRef = useRef<LiveSession | null>(null);
  const playerRef = useRef<RawPcmPlayer | null>(null);
  const micStreamerRef = useRef<MicrophonePcmStreamer | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const connectingRef = useRef(false);
  const manuallyClosedRef = useRef(false);
  const reconnectCountRef = useRef(0);
  const generationRef = useRef(0);
  const suppressOutputRef = useRef(false);
  const outputTextRef = useRef("");
  const inputTextRef = useRef("");
  const persistenceQueueRef = useRef(Promise.resolve());
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const speakerMutedRef = useRef(false);
  const microphoneMutedRef = useRef(false);
  const codingToolSignaledThisTurnRef = useRef(false);
  const startLiveVoiceRef = useRef<StartLiveVoice | null>(null);
  const observedRoundRef = useRef<number | null>(null);
  const pendingSectionInstructionRef = useRef(false);
  const thinkingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const answerNotesRef = useRef<AnswerNote[]>([]);
  const usedProbesRef = useRef<string[]>([]);
  const startLevelRef = useRef(2);
  const gradingRef = useRef(false);
  /** Stage the interviewer was last told about. */
  const observedStageRef = useRef<number | null>(null);

  const clearThinkingTimer = useCallback(() => {
    if (thinkingTimerRef.current) clearTimeout(thinkingTimerRef.current);
    thinkingTimerRef.current = null;
  }, []);

  /** Show "thinking" only once the candidate has stopped talking. */
  const scheduleThinking = useCallback(() => {
    clearThinkingTimer();
    thinkingTimerRef.current = setTimeout(() => {
      setVoiceState((state) => state === "listening" ? "thinking" : state);
      thinkingTimerRef.current = setTimeout(() => setVoiceState((state) => state === "thinking" ? "listening" : state), 8000);
    }, 900);
  }, [clearThinkingTimer]);

  const sendSectionInstruction = useCallback(() => {
    const active = sessionRef.current;
    const latest = configRef.current;
    if (!active || latest.currentRoundIndex === undefined) return false;
    try {
      active.sendClientContent({ turns: [{ role: "user", parts: [{ text: `The server has moved this same interview into the scheduled section “${latest.currentRoundName || "next section"}”. Its question bank is: ${JSON.stringify(latest.sectionQuestions || [])}. Questions already asked: ${JSON.stringify(latest.askedQuestionTexts || [])}. Current planned question: ${JSON.stringify(latest.currentQuestion || null)}. Move on with a short, natural transition that links to something the candidate already said, then ask one new question suited to how well they have been answering.${latest.interviewType === "resume" ? " Base it on something in their resume you have not covered yet." : ""} Speak English only. Do not restart the interview, mention this message, or change the deadline.` }] }], turnComplete: true });
      pendingSectionInstructionRef.current = false;
      return true;
    } catch { return false; }
  }, []);

  useEffect(() => {
    const roundIndex = config.currentRoundIndex;
    if (roundIndex === undefined) return;
    if (observedRoundRef.current === null) { observedRoundRef.current = roundIndex; return; }
    if (observedRoundRef.current === roundIndex) return;
    observedRoundRef.current = roundIndex;
    // The reply to the next graded answer moves the interviewer on, so the current question is never cut off.
    // This is only the fallback for a candidate who has gone quiet.
    pendingSectionInstructionRef.current = true;
  }, [config.currentRoundIndex]);

  useEffect(() => {
    if (voiceState !== "listening" || candidateCaptions.trim()) return;
    const quiet = setTimeout(() => { if (pendingSectionInstructionRef.current && !inputTextRef.current.trim()) sendSectionInstruction(); }, 40_000);
    return () => clearTimeout(quiet);
  }, [candidateCaptions, sendSectionInstruction, voiceState]);

  const persistTranscript = useCallback((message: LiveVoiceMessage) => {
    const { sessionId, sessionToken } = configRef.current;
    if (!sessionId || !sessionToken || message.text.length < 2) return;
    persistenceQueueRef.current = persistenceQueueRef.current.then(async () => {
      const response = await fetch("/api/interview/session/transcript", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionToken}` },
        body: JSON.stringify({ sessionId, speaker: message.speaker === "candidate" ? "candidate" : "ai", text: message.text }),
      });
      if (!response.ok) setConnectionError("Live transcript could not be saved. Keep this tab open and retry before ending the interview.");
    }).catch(() => setConnectionError("Live transcript could not be saved. Keep this tab open and retry before ending the interview."));
  }, []);

  /** What the candidate's own links show about an answer. The conversation waits about a second at most. */
  const lookUp = useCallback(async (answer: { skill: string; score: number; evidence: string; gap: string }, said: string): Promise<Record<string, unknown>> => {
    const { sessionId, sessionToken } = configRef.current;
    if (!sessionId || !sessionToken) return {};
    try {
      const response = await fetch("/api/interview/session/evidence", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionToken}` },
        body: JSON.stringify({ sessionId, topic: `${answer.skill}. ${answer.evidence} ${said}`.slice(0, 1_200), score: answer.score, gap: answer.gap, used: usedProbesRef.current }),
        signal: AbortSignal.timeout(1_200),
      });
      if (!response.ok) return {};
      const { probe, evidence } = await response.json() as { probe: { id: string; claim: string; finding: string; counterQuestion: string } | null; evidence: Array<{ source: string; text: string }> };
      if (probe) usedProbesRef.current = [...usedProbesRef.current, probe.id];
      return { ...(probe ? { counter_question: probe.counterQuestion, about_claim: probe.claim } : {}), ...(evidence.length ? { what_you_saw: evidence } : {}) };
    } catch { return {}; }
  }, []);

  /** Answer the interviewer's private grade, and save it in the background. */
  const gradeAnswer = useCallback(async (args: unknown): Promise<Record<string, unknown>> => {
    const { sessionId, sessionToken, stages, deadlineAt } = configRef.current;
    const answer = readAnswer(args);
    if (!stages?.length) return { advice: "Continue with the next question." };
    const total = stages.reduce((sum, stage) => sum + stage.duration, 0) * 60;
    const elapsedSeconds = deadlineAt ? total - (deadlineAt - Date.now()) / 1000 : 0;
    const notes = answerNotesRef.current;
    const level = levelAfter(startLevelRef.current, notes.map((note) => note.score));
    const stageNow = observedStageRef.current ?? 0;
    // The answer belongs to the stage in which its question was asked.
    if (answer) notes.push({ ...answer, level, round: stageNow, atSeconds: Math.round(elapsedSeconds) });
    const step = nextStep({ stages, start: startLevelRef.current, notes, elapsedSeconds, stageNow });
    observedStageRef.current = Math.max(0, stages.findIndex((stage) => stage.name === step.stage));
    pendingSectionInstructionRef.current = false;
    if (answer && sessionId && sessionToken) {
      persistenceQueueRef.current = persistenceQueueRef.current.then(async () => {
        const response = await fetch("/api/interview/session/answer", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionToken}` },
          body: JSON.stringify({ sessionId, answer: { ...answer, level } }),
        });
        if (!response.ok) console.warn("[interview] An answer note could not be saved", response.status);
      }).catch(() => console.warn("[interview] An answer note could not be saved"));
    }
    // A new stage starts with a new topic, and behaviour is not found in a repository.
    const technical = answer && answer.area !== "Behavioural" && observedStageRef.current === stageNow && stageNow < stages.length - 1;
    return technical && configRef.current.interviewType === "resume" ? { ...step, ...await lookUp(answer, inputTextRef.current) } : step;
  }, [lookUp]);

  const addTranscript = useCallback((speaker: LiveVoiceMessage["speaker"], text: string) => {
    const cleanText = text.trim();
    if (!cleanText) return;
    const message: LiveVoiceMessage = { id: `${speaker}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, speaker, text: cleanText, timestamp: timestamp() };
    setTranscriptHistory((previous) => [...previous, message]);
    persistTranscript(message);
  }, [persistTranscript]);

  const updateTranscript = useCallback((items: Array<{ role: string; speaker?: string; text: string; timestamp?: string }>) => {
    setTranscriptHistory(items.filter((item) => item.role === "candidate" || item.role === "ai").map((item, index) => ({
      id: `restored-${index}-${item.timestamp || ""}`,
      speaker: item.role === "candidate" ? "candidate" : "interviewer",
      text: item.text,
      timestamp: item.timestamp || "",
    })));
  }, []);

  const stopPlayback = useCallback((interrupted = false) => {
    playerRef.current?.stop();
    if (interrupted) {
      suppressOutputRef.current = true;
      setVoiceState("interrupted");
    }
  }, []);

  const startLiveVoice = useCallback(async (stream?: MediaStream, sessionToken?: string, reconnect = false) => {
    if (connectingRef.current || sessionRef.current) return;
    const currentConfig = configRef.current;
    if (!currentConfig.sessionId || !sessionToken) {
      setConnectionError("The interview session is not ready yet. Please wait a moment and retry.");
      setVoiceState("error");
      return;
    }
    connectingRef.current = true;
    manuallyClosedRef.current = false;
    setVoiceState("connecting");
    setConnectionError(null);
    if (stream) micStreamRef.current = stream;
    try { setSpeechOutput(playerRef.current?.getOutputNode() ?? null); } catch { /* Playback reports its own errors. */ }
    const myGeneration = ++generationRef.current;

    try {
      const response = await fetch("/api/ai/voice/token", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionToken}` },
        body: JSON.stringify({
          sessionId: currentConfig.sessionId,
          candidateName: currentConfig.candidateName || "Candidate",
          roleTitle: currentConfig.roleTitle || "Software Engineer",
          experienceLevel: currentConfig.experienceLevel || "Candidate",
          durationMinutes: currentConfig.durationMinutes || 30,
          interviewerName: currentConfig.interviewerName || "InterviewX AI Technical Interviewer",
          companyOrTeam: currentConfig.companyOrTeam || "InterviewX AI",
          voiceName: currentConfig.voiceName || "Aoede",
          interviewType: currentConfig.interviewType || "role",
        }),
      });
      const tokenData = await response.json();
      if (!response.ok || !tokenData.token) throw new Error(tokenData.error?.message || "Gemini Live could not be authorized for this interview.");
      startLevelRef.current = Number(tokenData.startLevel) || 2;
      if (Array.isArray(tokenData.answerNotes) && tokenData.answerNotes.length > answerNotesRef.current.length) answerNotesRef.current = tokenData.answerNotes;
      observedStageRef.current = currentConfig.currentRoundIndex ?? 0;
      const targetModel = tokenData.model || "gemini-3.8-live";
      setActiveModel(targetModel);

      const clientAi = new GoogleGenAI({ apiKey: tokenData.token, httpOptions: { apiVersion: "v1alpha" } });
      const liveSession: LiveSession = await clientAi.live.connect({
        model: targetModel,
        config: {},
        callbacks: {
          onopen: () => { if (generationRef.current === myGeneration) setVoiceState("listening"); },
          onmessage: (message: LiveMessage) => {
            if (generationRef.current !== myGeneration) return;
            const calls = message.toolCall?.functionCalls;
            if (calls?.length) {
              clearThinkingTimer();
              gradingRef.current = true;
              setVoiceState("thinking");
              void Promise.all(calls.map(async (call) => ({ id: call.id, name: call.name || RECORD_ANSWER, response: call.name === RECORD_ANSWER ? await gradeAnswer(call.args) : { error: "Unknown function." } }))).then((functionResponses) => {
                if (generationRef.current === myGeneration) sessionRef.current?.sendToolResponse({ functionResponses });
              }).catch(() => {
                if (generationRef.current !== myGeneration) return;
                setConnectionError("The interviewer lost its place. Reconnect to continue.");
                setVoiceState("error");
              });
            }
            if (message.setupComplete) {
              setTimeout(() => {
                if (generationRef.current !== myGeneration || !sessionRef.current) return;
                try {
                  const latestConfig = configRef.current;
                  const prompt = reconnect || (latestConfig.currentRoundIndex || 0) > 0
                    ? `Continue this same interview in the ${latestConfig.currentRoundName || "next scheduled"} round from the saved recent transcript. ${latestConfig.continuationContext ? `Acknowledge this coding result first: ${latestConfig.continuationContext}.` : ""} Do not repeat the last question. Address the candidate naturally and ask one relevant next question.`
                    : "The candidate has joined. Begin the interview in English exactly as your opening instructions describe. Ask one question only, then listen.";
                  sessionRef.current.sendClientContent({ turns: [{ role: "user", parts: [{ text: prompt }] }], turnComplete: true });
                } catch {
                  setConnectionError("Could not start the interviewer turn. Reconnect to continue.");
                  setVoiceState("error");
                }
              }, 0);
            }

            const content = message.serverContent;
            if (!content) return;
            if (content.interrupted) {
              stopPlayback(true);
              outputTextRef.current = "";
              suppressOutputRef.current = false;
              setLiveCaptions("");
              setVoiceState("listening");
            }

            if (content.interimInputTranscription?.text) setCandidateCaptions(englishOnly(content.interimInputTranscription.text));
            if (content.inputTranscription?.text) {
              inputTextRef.current = appendTranscript(inputTextRef.current, content.inputTranscription.text);
              setCandidateCaptions(englishOnly(inputTextRef.current));
            }
            if (content.outputTranscription?.text) {
              gradingRef.current = false;
              outputTextRef.current = appendTranscript(outputTextRef.current, content.outputTranscription.text);
              setLiveCaptions(outputTextRef.current);
            }

            if (!content.interrupted && !suppressOutputRef.current && !speakerMutedRef.current) {
              for (const part of content.modelTurn?.parts || []) {
                if (part.inlineData?.data) playerRef.current?.queueChunk(part.inlineData.data, 24000);
              }
            }

            if (content.turnComplete || content.outputTranscription?.text || content.modelTurn) clearThinkingTimer();
            if (content.turnComplete && gradingRef.current) thinkingTimerRef.current = setTimeout(() => setVoiceState((state) => state === "thinking" ? "listening" : state), 10_000);
            if (content.turnComplete) {
              codingToolSignaledThisTurnRef.current = false;
              if (inputTextRef.current.trim()) addTranscript("candidate", englishOnly(inputTextRef.current));
              if (outputTextRef.current.trim()) addTranscript("interviewer", outputTextRef.current);
              inputTextRef.current = "";
              outputTextRef.current = "";
              setCandidateCaptions("");
              setLiveCaptions("");
              suppressOutputRef.current = false;
              reconnectCountRef.current = 0;
              // Gemini may mark its turn complete while the final PCM chunks
              // are still queued in the browser audio context. Keep the UI in
              // the speaking state until those samples have actually played.
              // Grading an answer ends a turn too, but the interviewer is about to speak.
              const grading = gradingRef.current;
              gradingRef.current = false;
              setVoiceState((state) => state === "error" ? state : playerRef.current?.playing ? "speaking" : grading ? "thinking" : "listening");
            } else if (content.outputTranscription?.text) {
              setVoiceState("speaking");
            } else if (content.inputTranscription?.text || content.interimInputTranscription?.text) {
              setVoiceState((state) => state === "thinking" ? "listening" : state);
              scheduleThinking();
            }
          },
          onerror: (error: unknown) => {
            if (generationRef.current !== myGeneration) return;
            const message = error instanceof Error ? error.message : "Gemini Live connection interrupted.";
            setConnectionError(message);
            setVoiceState("error");
          },
          onclose: () => {
            if (generationRef.current !== myGeneration) return;
            sessionRef.current = null;
            micStreamerRef.current?.stop();
            micStreamerRef.current = null;
            if (manuallyClosedRef.current) {
              setVoiceState("disconnected");
              return;
            }
            setVoiceState("reconnecting");
            if (reconnectCountRef.current >= 5) {
              setConnectionError("Gemini Live disconnected repeatedly. Your saved transcript is available; retry the connection to continue.");
              setVoiceState("error");
              return;
            }
            reconnectCountRef.current += 1;
            const delay = Math.min(1000 * 2 ** (reconnectCountRef.current - 1), 12000);
            reconnectTimerRef.current = setTimeout(() => {
              if (startLiveVoiceRef.current) void startLiveVoiceRef.current(micStreamRef.current || undefined, sessionToken, true);
            }, delay);
          },
        },
      });
      if (generationRef.current !== myGeneration) {
        liveSession.close();
        return;
      }
      sessionRef.current = liveSession;
      if (stream || micStreamRef.current) {
        micStreamerRef.current?.stop();
        micStreamerRef.current = new MicrophonePcmStreamer((base64Pcm16k) => {
          const current = sessionRef.current;
          if (!current || manuallyClosedRef.current) return;
          try {
            // @google/genai requires one object containing an audio Blob.
            current.sendRealtimeInput({ audio: { mimeType: "audio/pcm;rate=16000", data: base64Pcm16k } });
          } catch {
            setConnectionError("Microphone audio could not be streamed to Gemini Live.");
            setVoiceState("error");
          }
        });
        micStreamerRef.current.setMuted(microphoneMutedRef.current || Boolean(configRef.current.codingRoundActive));
        void micStreamerRef.current.start(micStreamRef.current!).catch((error: unknown) => {
          micStreamerRef.current?.stop();
          micStreamerRef.current = null;
          setConnectionError(error instanceof Error ? error.message : "Browser microphone audio could not be started.");
          setVoiceState("error");
        });
        setVoiceState("listening");
      }
      if (!reconnect) reconnectCountRef.current = 0;
    } catch (error) {
      setConnectionError(error instanceof Error ? error.message : "Could not connect to Gemini Live voice service.");
      setVoiceState("error");
    } finally {
      connectingRef.current = false;
    }
  }, [addTranscript, clearThinkingTimer, gradeAnswer, scheduleThinking, stopPlayback]);

  useEffect(() => { startLiveVoiceRef.current = startLiveVoice; }, [startLiveVoice]);

  const sendCandidateTextTurn = useCallback((text: string) => {
    const cleanText = text.trim();
    if (!sessionRef.current || !cleanText) return false;
    stopPlayback(false);
    try {
      sessionRef.current.sendClientContent({ turns: [{ role: "user", parts: [{ text: cleanText }] }], turnComplete: true });
      inputTextRef.current = cleanText;
      setCandidateCaptions(cleanText);
      setVoiceState("thinking");
      return true;
    } catch {
      setConnectionError("Your typed answer could not be sent to Gemini Live.");
      setVoiceState("error");
      return false;
    }
  }, [stopPlayback]);

  const sendInterviewerInstruction = useCallback((text: string) => {
    const cleanText = text.trim().slice(0, 3000);
    if (!sessionRef.current || !cleanText) return false;
    stopPlayback(false);
    suppressOutputRef.current = false;
    try {
      sessionRef.current.sendClientContent({ turns: [{ role: "user", parts: [{ text: cleanText }] }], turnComplete: true });
      setCandidateCaptions("");
      setLiveCaptions("");
      setVoiceState("thinking");
      return true;
    } catch {
      setConnectionError("Gemini Live could not continue after the coding round.");
      setVoiceState("error");
      return false;
    }
  }, [stopPlayback]);

  const retryLiveVoice = useCallback((stream?: MediaStream, sessionToken?: string) => {
    reconnectCountRef.current = 0;
    generationRef.current += 1;
    playerRef.current?.stop();
    micStreamerRef.current?.stop();
    micStreamerRef.current = null;
    const currentSession = sessionRef.current;
    sessionRef.current = null;
    try { currentSession?.close(); } catch { /* Reconnect replaces this socket. */ }
    connectingRef.current = false;
    manuallyClosedRef.current = false;
    return startLiveVoice(stream, sessionToken, true);
  }, [startLiveVoice]);

  const interruptInterviewer = useCallback(() => {
    // Keep the Live session open. Its automatic VAD receives the candidate's
    // continuing microphone PCM and cancels model output server-side.
    stopPlayback(true);
  }, [stopPlayback]);

  const setMicrophoneMuted = useCallback((muted: boolean) => {
    microphoneMutedRef.current = muted;
    micStreamerRef.current?.setMuted(muted);
  }, []);
  const setSpeakerMuted = useCallback((muted: boolean) => {
    speakerMutedRef.current = muted;
    if (muted) playerRef.current?.stop();
  }, []);

  const setSpeechSink = useCallback((sink: SpeechSink | null) => { playerRef.current?.setSink(sink); }, []);

  const flushTranscript = useCallback(async () => {
    await persistenceQueueRef.current;
  }, []);

  const endLiveVoice = useCallback(() => {
    manuallyClosedRef.current = true;
    generationRef.current += 1;
    if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
    reconnectTimerRef.current = null;
    clearThinkingTimer();
    playerRef.current?.stop();
    micStreamerRef.current?.stop();
    micStreamerRef.current = null;
    const session = sessionRef.current;
    sessionRef.current = null;
    try { session?.close(); } catch { /* Already closed. */ }
    setVoiceState("disconnected");
    setLiveCaptions("");
    setCandidateCaptions("");
  }, [clearThinkingTimer]);

  useEffect(() => {
    playerRef.current = new RawPcmPlayer((isPlaying) => {
      setVoiceState((state) => state === "interrupted" || state === "disconnected" || state === "error" ? state : isPlaying ? "speaking" : "listening");
    }, setOutputLevel);
    return () => {
      manuallyClosedRef.current = true;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (thinkingTimerRef.current) clearTimeout(thinkingTimerRef.current);
      micStreamerRef.current?.stop();
      playerRef.current?.close();
      try { sessionRef.current?.close(); } catch { /* Unmount cleanup. */ }
      sessionRef.current = null;
    };
  }, []);

  return {
    voiceState,
    liveCaptions,
    candidateCaptions,
    connectionError,
    transcriptHistory,
    activeModel,
    outputLevel,
    speechOutput,
    startLiveVoice,
    retryLiveVoice,
    sendCandidateTextTurn,
    sendInterviewerInstruction,
    interruptInterviewer,
    setMicrophoneMuted,
    setSpeakerMuted,
    setSpeechSink,
    flushTranscript,
    endLiveVoice,
    updateTranscript,
  };
}
