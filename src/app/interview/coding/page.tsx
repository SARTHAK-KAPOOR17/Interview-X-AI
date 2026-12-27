"use client";

import { Busy, EditorSkeleton, QuestionSkeleton } from "@/components/ui/Skeleton";
import { useTheme } from "@/components/theme";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Check, Clipboard, Code2, Expand, Play, RotateCcw, Send, Shrink, X } from "lucide-react";
import type { CodingLanguage, CodingProblem, CodingCaseResult, CodingLanguageKey } from "@/lib/coding/types";
import { codingRoundExpiryAction } from "@/lib/coding/round-transition";
import AiInterviewAvatar, { type AvatarState } from "@/components/avatar/AiInterviewAvatar";

const Editor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => <EditorSkeleton />,
});

type InterviewerFeedback = { message: string; nextQuestion: string; isClosing?: boolean; rubric?: Record<string, { score: number; evidence: string }> };
type CandidateCodingProblem = Omit<CodingProblem, "hiddenTests" | "executionHarnesses">;
type TestResponse = { questionIndex: number; results: CodingCaseResult[]; passed: number; total: number; interviewerFeedback?: InterviewerFeedback | null };
type FinalResponse = {
  submissionId: string; questionIndex: number; language: CodingLanguageKey; status: string; codingScore: number | null; publicResults: CodingCaseResult[]; hiddenResults: CodingCaseResult[];
  publicTestsPassed: number; publicTestsTotal: number; hiddenTestsPassed: number; hiddenTestsTotal: number;
  runtimeMs: number | null; memoryKb: number | null; submittedCode?: string; interviewerFeedback?: InterviewerFeedback | null;
  assessmentComplete?: boolean; nextQuestionIndex?: 0 | 1; nextRoundName?: string | null; session?: CodingRoundReturn["session"];
};
type SavedQuestionSubmission = FinalResponse & { language: CodingLanguageKey };
type CustomResult = { status: string; output: string; runtimeMs: number | null; memoryKb: number | null; error: string | null };
type RunnerCheck = { key: string; status: "checking" | "ready" | "failed" | "skipped"; message?: string };

export type CodingRoundReturn = {
  reason: "submitted" | "time_expired" | "returned";
  nextRoundName?: string | null;
  summary?: string;
  session?: {
    sessionId: string;
    status: "waiting" | "greeting" | "in_progress" | "concluding" | "completed";
    startedAt: number;
    serverNow?: number;
    totalDurationMinutes: number;
    currentRoundIndex: number;
    completedCodingRoundIndices?: number[];
    codingAssessmentCompletedAt?: number | null;
    codingRoundActivation?: { mode: "development" | "scheduled"; trigger?: string; roundIndex: number; resumeRoundIndex: number; advanceAfterCoding?: boolean; startedAt: number; endsAt: number } | null;
    activePlan: import("@/lib/planning/planner-engine").InterviewPlan;
  };
};

type CodingWorkspaceProps = {
  sessionId?: string;
  sessionToken?: string;
  codingRoundEndsAt?: number | null;
  interviewDeadlineAt?: number | null;
  candidateStream?: MediaStream | null;
  onCandidateStreamChange?: (stream: MediaStream) => void;
  cameraEnabled?: boolean;
  onToggleCamera?: () => void;
  avatarState?: AvatarState;
  onReturn?: (result: CodingRoundReturn) => void;
};

function clock(seconds: number) { return `${String(Math.floor(Math.max(0, seconds) / 60)).padStart(2, "0")}:${String(Math.max(0, seconds) % 60).padStart(2, "0")}`; }
function editorLanguage(key: CodingLanguageKey) { return key === "csharp" ? "csharp" : key; }
export function CodingInterviewWorkspace({ sessionId: providedSessionId, sessionToken: providedSessionToken, codingRoundEndsAt, interviewDeadlineAt, candidateStream, onCandidateStreamChange, cameraEnabled = true, onToggleCamera, avatarState = "listening", onReturn }: CodingWorkspaceProps) {
  const router = useRouter();
  const [sessionId, setSessionId] = useState("");
  const [token, setToken] = useState("");
  const [problem, setProblem] = useState<CandidateCodingProblem | null>(null);
  const [questionIndex, setQuestionIndex] = useState<0 | 1>(0);
  const [languages, setLanguages] = useState<CodingLanguage[]>([]);
  const [languageByQuestion, setLanguageByQuestion] = useState<Partial<Record<0 | 1, CodingLanguageKey>>>({});
  const [languagesLoading, setLanguagesLoading] = useState(true);
  const [languagesError, setLanguagesError] = useState("");
  const [progressLoading, setProgressLoading] = useState(true);
  const [progressError, setProgressError] = useState("");
  const [codeByLanguage, setCodeByLanguage] = useState<Record<string, string>>({});
  const [explanation, setExplanation] = useState("");
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [runnerCheck, setRunnerCheck] = useState<RunnerCheck | null>(null);
  const [runResults, setRunResults] = useState<TestResponse | null>(null);
  const [submissionsByQuestion, setSubmissionsByQuestion] = useState<Partial<Record<0 | 1, SavedQuestionSubmission>>>({});
  const [customInput, setCustomInput] = useState("");
  const [customResult, setCustomResult] = useState<CustomResult | null>(null);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [selectedResult, setSelectedResult] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(() => interviewDeadlineAt ? Math.max(0, Math.ceil((interviewDeadlineAt - Date.now()) / 1000)) : 0);
  const [roundRemainingSeconds, setRoundRemainingSeconds] = useState(() => codingRoundEndsAt ? Math.max(0, Math.ceil((codingRoundEndsAt - Date.now()) / 1000)) : 0);
  const [roundLabel, setRoundLabel] = useState("");
  const [deadlineAt, setDeadlineAt] = useState<number | null>(interviewDeadlineAt || null);
  const [roundEndsAt, setRoundEndsAt] = useState<number | null>(codingRoundEndsAt || null);
  const [chosenTheme, setEditorTheme] = useState<"vs-dark" | "light" | "hc-black" | null>(null);
  // Follows the app until the candidate picks one here.
  const appTheme = useTheme();
  const editorTheme = chosenTheme ?? (appTheme === "dark" ? "vs-dark" : "light");
  const [editorFontSize, setEditorFontSize] = useState(14);
  const [problemWidth, setProblemWidth] = useState(28);
  const [editorHeight, setEditorHeight] = useState(66);
  const [draftStatus, setDraftStatus] = useState("Drafts save automatically on this device");
  const serverOffset = useRef(0);
  const endHandled = useRef(false);
  const finishHandled = useRef(false);
  const editorAreaRef = useRef<HTMLDivElement | null>(null);
  const candidatePreviewRef = useRef<HTMLVideoElement | null>(null);
  const panelsRef = useRef<HTMLElement | null>(null);
  const editorPanelRef = useRef<HTMLElement | null>(null);
  const editorRef = useRef<{ getAction: (name: string) => { run: () => Promise<void> | void } | null } | null>(null);
  const executeRef = useRef<(submit: boolean, custom?: boolean) => Promise<void>>(async () => {});
  const operationInFlightRef = useRef(false);
  const problemLoadPromiseRef = useRef<Promise<void> | null>(null);
  const languageLoadControllerRef = useRef<AbortController | null>(null);
  const progressLoadControllerRef = useRef<AbortController | null>(null);
  const runnerCheckRequestRef = useRef(0);
  const runnerCheckControllerRef = useRef<AbortController | null>(null);
  const editedDraftKeysRef = useRef(new Set<string>());
  const workspaceMountedRef = useRef(true);
  const resizeMode = useRef<"columns" | "rows" | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const questionIndexRef = useRef(questionIndex);
  useEffect(() => { questionIndexRef.current = questionIndex; }, [questionIndex]);

  const language: CodingLanguageKey = languageByQuestion[questionIndex] || languages[0]?.key || "javascript";
  const activeLanguage = languages.find((item) => item.key === language) || null;
  const currentCode = language ? codeByLanguage[`${questionIndex}:${language}`] || "" : "";
  const finalResult = submissionsByQuestion[questionIndex];
  const allResults = finalResult?.publicResults || runResults?.results || [];
  const currentTest = allResults[selectedResult] || allResults[0];
  const currentFeedback = finalResult?.interviewerFeedback || runResults?.interviewerFeedback || null;

  const checkSelectedRunner = useCallback(async () => {
    if (!problem || !sessionId || !token || !language) return;
    const key = `${questionIndex}:${language}`;
    const requestId = ++runnerCheckRequestRef.current;
    runnerCheckControllerRef.current?.abort();
    const controller = new AbortController();
    runnerCheckControllerRef.current = controller;
    setRunnerCheck({ key, status: "checking" });
    try {
      const response = await fetch("/api/coding/validate-language", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ sessionId, questionIndex, language }),
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15_000)]),
      });
      const data = await response.json().catch(() => null) as { valid?: boolean; skipped?: boolean; error?: string } | null;
      if (requestId !== runnerCheckRequestRef.current) return;
      if (!response.ok || !data?.valid) throw new Error(data?.error || `Runner check failed (HTTP ${response.status}).`);
      setRunnerCheck({ key, status: data.skipped ? "skipped" : "ready" });
    } catch (reason) {
      if (controller.signal.aborted || requestId !== runnerCheckRequestRef.current) return;
      setRunnerCheck({ key, status: "failed", message: reason instanceof Error && reason.name === "TimeoutError"
        ? "Judge0 runner check timed out. Run Code to test directly, or retry the check."
        : reason instanceof Error ? reason.message : "Could not verify this Judge0 runner." });
    }
  }, [language, problem, questionIndex, sessionId, token]);

  useEffect(() => {
    if (!problem || !sessionId || !token || !language) return;
    const timer = window.setTimeout(() => { void checkSelectedRunner(); }, 0);
    return () => {
      window.clearTimeout(timer);
      runnerCheckControllerRef.current?.abort();
    };
  }, [checkSelectedRunner, language, problem, questionIndex, sessionId, token]);

  const returnToInterviewer = useCallback((result: CodingRoundReturn) => {
    if (onReturn) onReturn(result);
    else router.push("/interview/room");
  }, [onReturn, router]);

  useEffect(() => {
    if (!sessionId || !Object.keys(codeByLanguage).length) return;
    const timer = window.setTimeout(() => {
      localStorage.setItem(`interviewx_code_${sessionId}`, JSON.stringify(codeByLanguage));
      setDraftStatus("Draft saved on this device");
    }, 450);
    return () => window.clearTimeout(timer);
  }, [codeByLanguage, sessionId]);

  useEffect(() => {
    if (!candidatePreviewRef.current) return;
    candidatePreviewRef.current.srcObject = candidateStream || null;
    if (candidateStream) void candidatePreviewRef.current.play().catch(() => undefined);
  }, [candidateStream]);

  useEffect(() => {
    const onFullscreen = () => setFullscreen(document.fullscreenElement === editorAreaRef.current);
    const onPointerMove = (event: PointerEvent) => {
      if (!resizeMode.current) return;
      if (resizeMode.current === "columns" && panelsRef.current && window.innerWidth >= 1024) {
        const bounds = panelsRef.current.getBoundingClientRect();
        setProblemWidth(Math.min(58, Math.max(25, ((event.clientX - bounds.left) / bounds.width) * 100)));
      } else if (resizeMode.current === "columns" && panelsRef.current) {
        const bounds = panelsRef.current.getBoundingClientRect();
        setProblemWidth(Math.min(65, Math.max(25, ((event.clientY - bounds.top) / bounds.height) * 100)));
      } else if (resizeMode.current === "rows" && editorPanelRef.current) {
        const bounds = editorPanelRef.current.getBoundingClientRect();
        setEditorHeight(Math.min(78, Math.max(38, ((event.clientY - bounds.top) / bounds.height) * 100)));
      }
    };
    const onPointerUp = () => { resizeMode.current = null; };
    document.addEventListener("fullscreenchange", onFullscreen);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreen);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  const finishCodingRound = useCallback(async (outcome: "time_expired" | "returned" = "time_expired") => {
    if (finishHandled.current || !sessionId || !token) return;
    finishHandled.current = true;
    try {
      const response = await fetch("/api/coding/finish", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ sessionId, outcome }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The coding round could not be finished.");
      returnToInterviewer({ reason: outcome, nextRoundName: data.nextRoundName, session: data.session });
    } catch (reason) {
      finishHandled.current = false;
      setError(reason instanceof Error ? reason.message : "The coding round could not be finished.");
    }
  }, [returnToInterviewer, sessionId, token]);

  const loadProblem = useCallback(() => {
    if (problemLoadPromiseRef.current) return problemLoadPromiseRef.current;
    setLoading(true);
    setError("");
    setProblem(null);
    const load = async () => {
      try {
        const id = providedSessionId || localStorage.getItem("interviewx_session_id") || "";
        const bearer = providedSessionToken || localStorage.getItem("interviewx_session_token") || "";
        if (!id || !bearer) throw new Error("No active interview session was found. Start or resume an interview first.");
        if (workspaceMountedRef.current) { setSessionId(id); setToken(bearer); }
        const startedAt = performance.now();
        const response = await fetch(`/api/coding/problem?sessionId=${encodeURIComponent(id)}&questionIndex=${questionIndex}`, {
          headers: { Authorization: `Bearer ${bearer}` },
          cache: "no-store",
          signal: AbortSignal.timeout(20_000),
        });
        const data = await response.json().catch(() => null) as { error?: string; question?: CodingProblem; codingDeadlineAt?: number; interviewDeadlineAt?: number; serverNow?: number } | null;
        console.info("[coding-workspace-timing]", JSON.stringify({ operation: "problem_request_and_workspace_initialization", durationMs: Math.round(performance.now() - startedAt), status: response.status }));
        if (!response.ok) throw new Error(data?.error || `Problem loading failed (HTTP ${response.status}). Your interview remains active; retry the request.`);
        if (!data?.question || !Number.isFinite(Number(data.codingDeadlineAt)) || !Number.isFinite(Number(data.interviewDeadlineAt))) {
          throw new Error("The server returned an incomplete coding workspace response. Retry loading the problem.");
        }
        if (!workspaceMountedRef.current) return;
        const loadedQuestion = data.question;
        setSessionId(id);
        setToken(bearer);
        setProblem(loadedQuestion as CandidateCodingProblem);
        const offset = Number(data.serverNow) - Date.now();
        serverOffset.current = Number.isFinite(offset) ? offset : 0;
        setDeadlineAt(Number(data.interviewDeadlineAt));
        setRoundEndsAt(Number(data.codingDeadlineAt));
        setRoundLabel(`Question ${questionIndex + 1} of 2 · ${loadedQuestion.difficulty} · shared 30-minute assessment`);
        let storedDrafts: Record<string, string> = {};
        try {
          storedDrafts = JSON.parse(localStorage.getItem(`interviewx_code_${id}`) || "{}");
          for (const key of Object.keys(storedDrafts)) editedDraftKeysRef.current.add(key);
        } catch { localStorage.removeItem(`interviewx_code_${id}`); }
        setCodeByLanguage((previous) => {
          const initial: Record<string, string> = { ...storedDrafts, ...previous };
          for (const item of Object.keys(loadedQuestion.starterCode) as CodingLanguageKey[]) {
            const draftKey = `${questionIndex}:${item}`;
            if (typeof initial[draftKey] !== "string") initial[draftKey] = loadedQuestion.starterCode[item] || "";
          }
          return initial;
        });
      } catch (reason) {
        if (workspaceMountedRef.current) setError(reason instanceof Error && reason.name === "TimeoutError"
          ? "The coding problem request took over 20 seconds. Your interview and saved assessment are unchanged; check the connection and retry."
          : reason instanceof Error && reason.name === "AbortError"
            ? "Problem loading was cancelled. Select Retry to load the current question."
            : reason instanceof Error ? reason.message : "The coding problem could not be prepared. Your interview remains active; retry loading the problem.");
      } finally {
        if (workspaceMountedRef.current) setLoading(false);
        problemLoadPromiseRef.current = null;
      }
    };
    problemLoadPromiseRef.current = load();
    return problemLoadPromiseRef.current;
  }, [providedSessionId, providedSessionToken, questionIndex]);

  useEffect(() => {
    workspaceMountedRef.current = true;
    void loadProblem();
    return () => { workspaceMountedRef.current = false; };
  }, [codingRoundEndsAt, interviewDeadlineAt, loadProblem]);

  const loadLanguages = useCallback(async () => {
    if (!sessionId || !token) return;
    languageLoadControllerRef.current?.abort();
    const controller = new AbortController();
    languageLoadControllerRef.current = controller;
    setLanguagesLoading(true);
    setLanguagesError("");
    try {
      const response = await fetch(`/api/coding/languages?sessionId=${encodeURIComponent(sessionId)}`, {
        headers: { Authorization: `Bearer ${token}` }, cache: "no-store",
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12_000)]),
      });
      const data = await response.json().catch(() => null) as { languages?: CodingLanguage[]; error?: string } | null;
      if (!response.ok || !Array.isArray(data?.languages) || !data.languages.length) throw new Error(data?.error || `Judge0 language request failed (HTTP ${response.status}).`);
      if (controller.signal.aborted) return;
      setLanguages(data.languages);
      let savedPreferences: Partial<Record<0 | 1, CodingLanguageKey>> = {};
      try { savedPreferences = JSON.parse(localStorage.getItem(`interviewx_coding_languages_${sessionId}`) || "{}"); } catch { localStorage.removeItem(`interviewx_coding_languages_${sessionId}`); }
      const available = new Set(data.languages.map((item) => item.key));
      setLanguageByQuestion((previous) => {
        const next = { ...previous };
        for (const index of [0, 1] as const) {
          const candidate = savedPreferences[index] || next[index];
          next[index] = candidate && available.has(candidate) ? candidate : data.languages![0].key;
        }
        return next;
      });
    } catch (reason) {
      if (!controller.signal.aborted) setLanguagesError(reason instanceof Error && reason.name === "TimeoutError"
        ? "Judge0 took too long to list languages. The problem and saved code remain available; retry the language list."
        : reason instanceof Error ? reason.message : "Could not load Judge0 languages. Retry this operation.");
    } finally {
      if (!controller.signal.aborted) setLanguagesLoading(false);
    }
  }, [sessionId, token]);

  useEffect(() => {
    if (!sessionId || !token) return;
    const timer = window.setTimeout(() => { void loadLanguages(); }, 0);
    return () => { window.clearTimeout(timer); languageLoadControllerRef.current?.abort(); };
  }, [loadLanguages, sessionId, token]);

  const loadProgress = useCallback(async () => {
    if (!sessionId || !token) return;
    progressLoadControllerRef.current?.abort();
    const controller = new AbortController();
    progressLoadControllerRef.current = controller;
    setProgressLoading(true);
    setProgressError("");
    try {
      const response = await fetch(`/api/coding/progress?sessionId=${encodeURIComponent(sessionId)}`, {
        headers: { Authorization: `Bearer ${token}` }, cache: "no-store",
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12_000)]),
      });
      const data = await response.json().catch(() => null) as { submissions?: SavedQuestionSubmission[]; error?: string; detail?: string } | null;
      if (!response.ok || !Array.isArray(data?.submissions)) throw new Error(data?.detail ? `${data.error || "Could not restore coding progress."} (${data.detail})` : data?.error || `Progress restore failed (HTTP ${response.status}).`);
      if (controller.signal.aborted) return;
      const savedSubmissions = data.submissions;
      setSubmissionsByQuestion(Object.fromEntries(savedSubmissions.map((submission) => [submission.questionIndex, submission])) as Partial<Record<0 | 1, SavedQuestionSubmission>>);
      let storedDrafts: Record<string, string> = {};
      try {
        storedDrafts = JSON.parse(localStorage.getItem(`interviewx_code_${sessionId}`) || "{}");
        for (const key of Object.keys(storedDrafts)) editedDraftKeysRef.current.add(key);
      } catch { localStorage.removeItem(`interviewx_code_${sessionId}`); }
      const protectedDraftKeys = new Set(editedDraftKeysRef.current);
      setCodeByLanguage((previous) => {
        const next = { ...storedDrafts, ...previous };
        for (const submission of savedSubmissions) {
          const key = `${submission.questionIndex}:${submission.language}`;
          if (!protectedDraftKeys.has(key) && submission.submittedCode) next[key] = submission.submittedCode;
        }
        return next;
      });
      if (questionIndexRef.current === 0 && savedSubmissions.some((item) => item.questionIndex === 0) && !savedSubmissions.some((item) => item.questionIndex === 1)) {
        setQuestionIndex(1);
        localStorage.setItem(`interviewx_coding_question_${sessionId}`, "1");
      }
    } catch (reason) {
      if (!controller.signal.aborted) setProgressError(reason instanceof Error && reason.name === "TimeoutError"
        ? "Saved coding progress took too long to load. The problem statement and local drafts are still available; retry progress only."
        : reason instanceof Error ? reason.message : "Could not restore saved coding progress. The problem statement remains available.");
    } finally {
      if (!controller.signal.aborted) setProgressLoading(false);
    }
  }, [sessionId, token]);

  useEffect(() => {
    if (!sessionId || !token) return;
    const timer = window.setTimeout(() => { void loadProgress(); }, 0);
    return () => { window.clearTimeout(timer); progressLoadControllerRef.current?.abort(); };
  }, [loadProgress, sessionId, token]);

  useEffect(() => {
    if (!deadlineAt) return;
    const tick = () => {
      const now = Date.now() + serverOffset.current;
      setRemainingSeconds(Math.max(0, Math.ceil((deadlineAt - now) / 1000)));
      setRoundRemainingSeconds(Math.max(0, Math.ceil(((roundEndsAt || deadlineAt) - now) / 1000)));
    };
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [deadlineAt, roundEndsAt]);

  useEffect(() => {
    if (!deadlineAt) return;
    const now = Date.now() + serverOffset.current;
    if (remainingSeconds === 0 && deadlineAt <= now && !endHandled.current && sessionId && token) {
      endHandled.current = true;
      void fetch("/api/interview/end", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ sessionId }),
      }).finally(() => router.push(`/reports/${sessionId}`));
    } else if (!submitting && codingRoundExpiryAction(roundRemainingSeconds, remainingSeconds) === "finish-coding" && roundEndsAt && roundEndsAt <= now) {
      void finishCodingRound();
    }
  }, [deadlineAt, finishCodingRound, remainingSeconds, roundEndsAt, roundRemainingSeconds, router, sessionId, submitting, token]);

  useEffect(() => {
    if (!sessionId || !token) return;
    const refresh = async () => {
      try {
        const response = await fetch(`/api/interview/${sessionId}/status`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json();
        serverOffset.current = Number(data.serverNow) - Date.now();
        if (data.session.status === "completed") router.push(`/reports/${sessionId}`);
        // The assessment can be candidate-started before the scheduled coding round.
        // Do not infer its completion from the interview's current verbal round;
        // the server-owned coding deadline (and explicit submit/finish endpoints)
        // are authoritative for this independent assessment timer.
      } catch { /* The server remains authoritative; the next API action also checks the active round. */ }
    };
    const interval = window.setInterval(() => { void refresh(); }, 10000);
    return () => window.clearInterval(interval);
  }, [finishCodingRound, router, sessionId, submitting, token]);

  const updateCode = useCallback((value: string | undefined) => {
    if (!language) return;
    const key = `${questionIndex}:${language}`;
    editedDraftKeysRef.current.add(key);
    const next = { ...codeByLanguage, [key]: value || "" };
    setCodeByLanguage(next);
    setDraftStatus("Unsaved changes");
    setRunResults(null);
    setCustomResult(null);
  }, [codeByLanguage, language, questionIndex]);

  const changeLanguage = (nextKey: CodingLanguageKey) => {
    if (!problem) return;
    if (language && currentCode) {
      const next = { ...codeByLanguage, [`${questionIndex}:${language}`]: currentCode };
      setCodeByLanguage(next);
      if (sessionId) localStorage.setItem(`interviewx_code_${sessionId}`, JSON.stringify(next));
    }
    const nextPreferences = { ...languageByQuestion, [questionIndex]: nextKey };
    setLanguageByQuestion(nextPreferences);
    if (sessionId) localStorage.setItem(`interviewx_coding_languages_${sessionId}`, JSON.stringify(nextPreferences));
    setRunResults(null);
    setCustomResult(null);
    setDraftStatus("Draft saved on this device");
  };

  const changeQuestion = (index: 0 | 1) => {
    if (index === questionIndex || submitting || running) return;
    localStorage.setItem(`interviewx_coding_question_${sessionId}`, String(index));
    setQuestionIndex(index);
    setRunResults(null);
    setCustomResult(null);
    setSelectedResult(0);
    setNotice("");
    setError("");
  };

  const execute = useCallback(async (submit: boolean, custom = false) => {
    if (operationInFlightRef.current) return;
    if (!sessionId || !token || !language || !currentCode.trim()) { setError("Choose a language and enter code before running it."); return; }
    if (custom && !customInput.trim()) { setError("Enter a JSON input value first."); return; }
    operationInFlightRef.current = true;
    setError(""); setNotice(custom ? "Sending custom input to Judge0…" : submit ? `Running public and hidden tests for Question ${questionIndex + 1}, then saving…` : "Running public test cases concurrently on Judge0…"); setRunResults(null); setSelectedResult(0);
    setCustomResult(null);
    if (submit) setSubmitting(true);
    else setRunning(true);
    try {
      const response = await fetch(submit ? "/api/coding/submit" : "/api/coding/run", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ sessionId, questionIndex, language, code: currentCode, explanation, ...(custom ? { customInput } : {}) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Code execution failed.");
      if (custom) setCustomResult(data.customResult as CustomResult);
      else if (submit) {
        const result = { ...(data as FinalResponse), language: language as CodingLanguageKey };
        setSubmissionsByQuestion((previous) => ({ ...previous, [questionIndex]: result }));
        if (data.assessmentComplete) {
          const allSubmissions = { ...submissionsByQuestion, [questionIndex]: result };
          const summary = ([0, 1] as const).map((index) => {
            const item = allSubmissions[index];
            const title = item ? item.questionIndex === 0 ? "Reverse a String" : "Balanced Brackets" : `Question ${index + 1}`;
            if (!item) return `Question ${index + 1} ${title}: no final submission; score Not scored.`;
            const qualitative = item.interviewerFeedback?.message || "Gemini qualitative review unavailable; use only measured Judge0 results.";
            return `Question ${index + 1} ${title}: ${item.language}; Judge0 ${item.status}; score ${item.codingScore === null ? "Not scored" : `${item.codingScore}/100`}; public ${item.publicTestsPassed}/${item.publicTestsTotal}; hidden ${item.hiddenTestsPassed}/${item.hiddenTestsTotal}; runtime ${item.runtimeMs === null ? "unavailable" : `${item.runtimeMs}ms`}; memory ${item.memoryKb === null ? "unavailable" : `${item.memoryKb}KB`}. Code review: ${qualitative}`;
          }).join(" ");
          returnToInterviewer({ reason: "submitted", nextRoundName: result.nextRoundName, summary, session: data.session });
        } else {
          const nextIndex = data.nextQuestionIndex === 0 ? 0 : 1;
          localStorage.setItem(`interviewx_coding_question_${sessionId}`, String(nextIndex));
          setQuestionIndex(nextIndex);
          setRunResults(null);
          setNotice(`Question ${questionIndex + 1} saved. Continue to Question ${nextIndex + 1}; the shared coding timer continues.`);
        }
      }
      else if (!custom) setRunResults(data as TestResponse);
      if (!submit) setNotice("Judge0 confirmed the execution result.");
      if (!custom && !submit && !data.interviewerFeedback) setNotice("Public Judge0 results are available. Qualitative Gemini feedback is provided after final submission.");
    } catch (reason) {
      setNotice("");
      setError(reason instanceof Error ? reason.message : "Code execution failed.");
    } finally {
      operationInFlightRef.current = false;
      setRunning(false); setSubmitting(false);
    }
  }, [customInput, currentCode, explanation, language, questionIndex, returnToInterviewer, sessionId, submissionsByQuestion, token]);
  useEffect(() => { executeRef.current = execute; }, [execute]);

  const resetCode = () => {
    if (!language || !problem) return;
    if (!window.confirm(`Reset the ${activeLanguage?.label || language} draft to its starter code?`)) return;
    const starter = problem.starterCode[language] || "";
    const next = { ...codeByLanguage, [`${questionIndex}:${language}`]: starter };
    setCodeByLanguage(next);
    if (sessionId) localStorage.setItem(`interviewx_code_${sessionId}`, JSON.stringify(next));
    setRunResults(null);
    setCustomResult(null);
    setDraftStatus("Draft saved on this device");
  };

  const toggleFullscreen = async () => {
    if (!editorAreaRef.current) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await editorAreaRef.current.requestFullscreen();
    } catch { setError("The browser could not change editor full-screen mode."); }
  };

  const formatCode = async () => {
    try {
      const action = editorRef.current?.getAction("editor.action.formatDocument");
      if (!action) { setNotice(`Formatting is not available for ${activeLanguage?.label || "this language"} in this browser.`); return; }
      await action.run();
    } catch { setNotice(`No formatter is configured for ${activeLanguage?.label || "this language"}.`); }
  };

  const copyCode = async () => {
    try { await navigator.clipboard.writeText(currentCode); setNotice("Code copied to clipboard."); }
    catch { setError("Clipboard access was blocked by the browser."); }
  };

  const enableCameraPreview = async () => {
    if (cameraStarting) return;
    setCameraStarting(true);
    setCameraError("");
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("This browser does not support camera access.");
      const videoOnlyStream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 360 }, facingMode: "user" }, audio: false });
      if (candidateStream) {
        const combined = new MediaStream([...candidateStream.getAudioTracks(), ...videoOnlyStream.getVideoTracks()]);
        onCandidateStreamChange?.(combined);
      } else onCandidateStreamChange?.(videoOnlyStream);
    } catch (reason) {
      setCameraError(reason instanceof DOMException && reason.name === "NotAllowedError" ? "Allow camera access in your browser, then retry." : reason instanceof Error ? reason.message : "Could not access your camera.");
    } finally { setCameraStarting(false); }
  };

  return <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, ease: "easeOut" }} className={`min-h-screen bg-panel text-ink ${onReturn ? "fixed inset-0 z-40 overflow-y-auto" : ""}`}>
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-panel px-4 py-3 sm:px-6">
      <div className="flex items-center gap-3"><button type="button" aria-label="Return to interviewer" onClick={() => void finishCodingRound("returned")} className="rounded-lg p-2 text-soft hover:bg-raised"><ArrowLeft size={18} /></button><div><p className="text-[11px] text-beam">{roundLabel || "Live coding round"}</p><h1 className="text-sm font-semibold sm:text-base">{problem?.title || "Coding interview"}</h1></div></div>
      <div className="flex items-center gap-3 sm:gap-5"><div className="text-right"><p className="text-[10px] text-faint">Coding round remaining</p><motion.p animate={roundRemainingSeconds <= 60 ? { opacity: [1, 0.5, 1] } : { opacity: 1 }} transition={{ duration: 1.2, repeat: roundRemainingSeconds <= 60 ? Infinity : 0 }} className={`font-mono text-lg font-semibold tabular-nums ${roundRemainingSeconds <= 60 ? "text-warn" : ""}`}>{clock(roundRemainingSeconds)}</motion.p></div><div className="h-8 border-l border-line" /><div className="text-right"><p className="text-[10px] text-faint">Overall interview remaining</p><p className="font-mono text-lg font-semibold tabular-nums">{clock(remainingSeconds)}</p></div></div>
    </header>
    <main ref={panelsRef} style={{ "--coding-problem-width": `${problemWidth}%` } as React.CSSProperties} className="coding-workspace-panels mx-auto max-w-[1600px] p-3 lg:p-5">
      <section className="coding-problem-panel overflow-y-auto rounded-xl border border-line bg-panel p-5">
        <div className="mb-5 rounded-xl border border-line bg-panel p-3">
          <div className="flex items-center justify-between gap-2"><p className="text-xs font-semibold text-faint">Assessment progress</p><span className="text-xs text-beam">{roundRemainingSeconds > 0 ? `${Math.round(((1800 - roundRemainingSeconds) / 1800) * 100)}% time used` : "Time expired"}</span></div>
          <div className="mt-3 grid grid-cols-2 gap-2">{([0, 1] as const).map((index) => <button key={index} type="button" onClick={() => changeQuestion(index)} disabled={loading || running || submitting} aria-current={questionIndex === index ? "step" : undefined} className={`rounded-lg border p-3 text-left transition ${questionIndex === index ? "border-beam bg-glow" : "border-line hover:border-edge"}`}><span className="flex items-center justify-between text-sm font-semibold">Question {index + 1}{submissionsByQuestion[index] && <Check size={14} className="text-good" />}</span><span className="mt-1 block text-xs text-faint">{index === 0 ? "Easy" : "Medium"} · {submissionsByQuestion[index] ? `Submitted · ${submissionsByQuestion[index]?.codingScore ?? "Not scored"}` : "Not submitted"}</span><span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-raised"><span className={`block h-full rounded-full ${submissionsByQuestion[index] ? "bg-good" : questionIndex === index ? "bg-beam" : "bg-edge"}`} style={{ width: submissionsByQuestion[index] ? "100%" : questionIndex === index ? "40%" : "0%" }} /></span></button>)}</div>
        </div>
        {progressLoading && <p role="status" className="mb-3 rounded-lg border border-line bg-panel/60 p-3 text-xs text-soft"><Busy className="mr-2" />Restoring saved submissions in the background…</p>}
        {progressError && <div role="alert" className="mb-3 rounded-lg border border-warn/40 bg-warn/12 p-3 text-xs leading-5 text-warn"><p>{progressError}</p><button type="button" onClick={() => void loadProgress()} disabled={progressLoading} className="mt-2 rounded-md border border-warn/40 px-2.5 py-1.5 font-semibold disabled:opacity-50">{progressLoading ? "Retrying progress…" : "Retry progress restore"}</button></div>}
        {loading && !problem && <QuestionSkeleton />}
        {error && <div role="alert" className="mb-4 rounded-lg border border-bad/40 bg-bad/12 p-4 text-sm text-bad"><p>{error}</p><button type="button" onClick={() => void loadProblem()} disabled={loading} className="mt-3 inline-flex items-center gap-2 rounded-md border border-bad/40 px-3 py-2 font-medium hover:bg-bad/12 disabled:opacity-60"><RotateCcw size={14} />{loading ? "Retrying…" : "Retry problem loading"}</button></div>}
        {problem && <>
        <div className="mb-4 flex items-center justify-between"><span className="rounded-full border border-beam/40 bg-glow px-3 py-1 text-xs font-medium text-beam">Question {questionIndex + 1} · {problem?.difficulty}</span><span className="text-xs text-faint">{languages.length} available Judge0 languages · execution uses Judge0</span></div>
        <h2 className="text-lg font-semibold">Problem</h2><div className="mt-3 whitespace-pre-wrap text-sm leading-6 text-soft">{problem?.description}</div>
        <h3 className="mt-6 text-sm font-semibold text-ink">Input format</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-faint">{problem?.inputFormat}</p>
        <h3 className="mt-5 text-sm font-semibold text-ink">Output format</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-faint">{problem?.outputFormat}</p>
        <h3 className="mt-5 text-sm font-semibold text-ink">Constraints</h3><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-faint">{problem?.constraints.map((item, index) => <li key={index}>{item}</li>)}</ul>
        <h3 className="mt-5 text-sm font-semibold text-ink">Examples</h3><div className="mt-2 space-y-3">{problem?.examples.map((example, index) => <div key={index} className="rounded-lg border border-line bg-panel p-3 text-xs"><p className="font-semibold text-soft">Example {index + 1}</p><p className="mt-2 text-faint">Input</p><pre className="mt-1 whitespace-pre-wrap text-good">{example.input}</pre><p className="mt-2 text-faint">Output</p><pre className="mt-1 whitespace-pre-wrap text-beam">{example.output}</pre><p className="mt-2 text-faint">{example.explanation}</p></div>)}</div>
        <div className="mt-4 rounded-lg border border-beam/40 bg-glow p-3 text-xs leading-5 text-beam">Implement the requested function or class method only. The server runner handles JSON input parsing and output formatting; you do not need to write a main function or stdin parser.</div>
        <h3 className="mt-5 text-sm font-semibold text-ink">Interviewer</h3><div className="mt-2 rounded-lg border border-beam/40 bg-glow p-3 text-sm leading-6 text-beam"><p>Before you code, explain your approach and clarify any assumptions. I’ll ask about edge cases and time and space complexity as we review your execution results.</p>{currentFeedback?.message && <p className="mt-3 border-t border-beam/40 pt-3">{currentFeedback.message}</p>}{currentFeedback?.nextQuestion && <p className="mt-2 font-medium"><span className="text-xs text-beam">{currentFeedback.isClosing ? "Closing" : "Follow-up"}</span><br />{currentFeedback.nextQuestion}</p>}</div>
        <label htmlFor="approach" className="mt-4 block text-xs font-medium text-soft">Explain your approach before coding</label><textarea id="approach" value={explanation} onChange={(event) => setExplanation(event.target.value.slice(0, 2000))} maxLength={2000} rows={4} placeholder="Describe your algorithm, assumptions and edge cases…" className="mt-2 w-full resize-y rounded-lg border border-line bg-panel p-3 text-sm text-ink outline-none placeholder:text-faint focus:border-beam" />
        {problem?.complexityDiscussion && <div className="mt-4 rounded-lg border border-line bg-panel p-3"><p className="text-xs font-semibold text-soft">Complexity discussion</p><p className="mt-1 text-sm leading-5 text-faint">{problem.complexityDiscussion}</p></div>}
        </>}
      </section>

      <div className="coding-column-splitter" role="separator" aria-orientation="vertical" aria-label="Resize problem panel" onPointerDown={() => { resizeMode.current = "columns"; }} onKeyDown={(event) => { if (event.key === "ArrowLeft") setProblemWidth((width) => Math.max(25, width - 2)); if (event.key === "ArrowRight") setProblemWidth((width) => Math.min(58, width + 2)); }} tabIndex={0} />
      <section ref={editorPanelRef} className="coding-workspace-editor flex min-h-0 flex-col overflow-hidden rounded-xl border border-line bg-panel" style={{ "--coding-editor-weight": editorHeight, "--coding-test-weight": 100 - editorHeight } as React.CSSProperties}>
        {languagesLoading && <div role="status" className="border-b border-line px-4 py-2 text-xs text-soft"><Busy className="mr-2" />Loading Judge0 language list; the problem remains available.</div>}
        {languagesError && <div role="alert" className="border-b border-warn/40 bg-warn/12 px-4 py-2 text-xs text-warn">{languagesError} <button type="button" disabled={languagesLoading} onClick={() => void loadLanguages()} className="ml-2 underline disabled:opacity-50">Retry language list</button></div>}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-3 py-2.5 sm:px-4">
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex items-center gap-2"><span className="text-xs text-faint">Language</span><select value={language} disabled={languagesLoading || !languages.length} onChange={(event) => changeLanguage(event.target.value as CodingLanguageKey)} className="max-w-[min(60vw,280px)] rounded-md border border-line bg-panel px-3 py-2 text-sm text-ink outline-none focus:border-beam">{languages.length ? languages.map((item) => <option key={item.key} value={item.key}>{item.label}</option>) : <option value="javascript">{languagesLoading ? "Loading Judge0 languages…" : "Retry language list"}</option>}</select></div>
            <span className="truncate text-[11px] text-faint">{draftStatus}{runnerCheck?.key === `${questionIndex}:${language}` ? runnerCheck.status === "checking" ? " · Checking selected runner…" : runnerCheck.status === "ready" ? " · Smoke check passed" : runnerCheck.status === "skipped" ? " · Runner checked on execution" : " · Runner check unavailable" : ""}</span>
            {runnerCheck?.key === `${questionIndex}:${language}` && runnerCheck.status === "failed" && <span className="max-w-xs text-[11px] text-warn">{runnerCheck.message} <button type="button" className="underline" onClick={() => void checkSelectedRunner()}>Retry check</button></span>}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <details className="relative"><summary className="cursor-pointer list-none rounded-md border border-line px-2.5 py-2 text-xs text-soft hover:bg-raised">Editor settings</summary><div className="absolute right-0 top-full z-30 mt-2 w-52 space-y-3 rounded-lg border border-line bg-panel p-3 shadow-xl"><label className="block text-xs text-soft">Font size · {editorFontSize}px<input aria-label="Editor font size" type="range" min={11} max={22} value={editorFontSize} onChange={(event) => setEditorFontSize(Number(event.target.value))} className="mt-2 w-full" /></label><label className="block text-xs text-soft">Theme<select aria-label="Editor theme" value={editorTheme} onChange={(event) => setEditorTheme(event.target.value as typeof editorTheme)} className="mt-1 w-full rounded-md border border-line bg-panel px-2 py-2 text-xs text-ink"><option value="vs-dark">Dark</option><option value="light">Light</option><option value="hc-black">High contrast</option></select></label></div></details>
            <button type="button" onClick={() => void formatCode()} className="rounded-md border border-line p-2 text-soft hover:bg-raised" title="Format document where Monaco has a formatter"><Code2 size={14} /></button><button type="button" onClick={() => void toggleFullscreen()} className="rounded-md border border-line p-2 text-soft hover:bg-raised" title="Toggle editor full screen">{fullscreen ? <Shrink size={14} /> : <Expand size={14} />}</button><button type="button" onClick={resetCode} disabled={!problem} className="inline-flex items-center gap-1.5 rounded-md border border-line px-2.5 py-2 text-xs text-soft hover:bg-raised disabled:opacity-50"><RotateCcw size={14} />Reset</button><button type="button" onClick={() => void copyCode()} className="inline-flex items-center gap-1.5 rounded-md border border-line px-2.5 py-2 text-xs text-soft hover:bg-raised"><Clipboard size={14} />Copy</button>
          </div>
        </div>
        <div ref={editorAreaRef} className="coding-editor-area min-h-[320px]"><Editor loading={<EditorSkeleton />} height="100%" language={activeLanguage ? editorLanguage(activeLanguage.key) : "javascript"} theme={editorTheme} value={currentCode} onChange={updateCode} onMount={(editor, monaco) => { editorRef.current = editor; editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => { void executeRef.current(false); }); editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.Enter, () => { void executeRef.current(true); }); }} options={{ automaticLayout: true, fontSize: editorFontSize, minimap: { enabled: false }, lineNumbers: "on", tabSize: 2, insertSpaces: true, wordWrap: "on", quickSuggestions: true, suggestOnTriggerCharacters: true, acceptSuggestionOnEnter: "on", parameterHints: { enabled: true }, formatOnPaste: true, formatOnType: true, scrollBeyondLastLine: false, padding: { top: 16 }, readOnly: loading || !problem || Boolean(finalResult) }} /></div>
        <div className="coding-row-splitter" role="separator" aria-orientation="horizontal" aria-label="Resize editor and test results" onPointerDown={() => { resizeMode.current = "rows"; }} onKeyDown={(event) => { if (event.key === "ArrowUp") setEditorHeight((height) => Math.max(38, height - 2)); if (event.key === "ArrowDown") setEditorHeight((height) => Math.min(78, height + 2)); }} tabIndex={0} />
        <div className="border-t border-line bg-panel p-3"><div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-faint">Judge0 sandbox · 3s CPU limit · Ctrl/Cmd+Enter runs · Ctrl/Cmd+Shift+Enter submits</p><div className="flex gap-2"><button type="button" disabled={!problem || !languages.length || running || submitting || !currentCode.trim() || Boolean(finalResult)} onClick={() => void execute(false)} className="inline-flex items-center gap-2 rounded-lg border border-edge px-4 py-2.5 text-sm font-semibold text-ink hover:bg-raised disabled:opacity-50">{running ? <Busy /> : <Play size={15} />}Run Code</button><button type="button" disabled={!problem || !languages.length || running || submitting || !currentCode.trim() || remainingSeconds === 0 || roundRemainingSeconds === 0 || Boolean(finalResult)} onClick={() => void execute(true)} className="inline-flex items-center gap-2 rounded-lg bg-lamp px-4 py-2.5 text-sm font-semibold text-night hover:bg-lamp-bright disabled:opacity-50">{submitting ? <Busy /> : <Send size={15} />}Submit Solution</button></div></div>
        </div>
        <div className="coding-test-results border-t border-line bg-panel p-4">
          {error && <p role="alert" className="mb-3 rounded-lg border border-bad/40 bg-bad/12 p-3 text-sm text-bad">{error}</p>}{notice && <p role="status" className="mb-3 rounded-lg border border-warn/40 bg-warn/12 p-3 text-sm text-warn">{notice}</p>}
          <div className="grid gap-2 sm:grid-cols-[1fr_auto]"><label htmlFor="custom-input" className="text-xs font-medium text-soft">Custom JSON input <span className="font-normal text-faint">(function arguments as an array)</span><textarea id="custom-input" value={customInput} onChange={(event) => setCustomInput(event.target.value.slice(0, 4000))} rows={2} maxLength={4000} placeholder='[[1, 2, 3], 5]' className="mt-1 w-full rounded-md border border-line bg-panel p-2 font-mono text-xs text-ink outline-none focus:border-beam" /></label><button type="button" disabled={!problem || running || submitting || !currentCode.trim() || Boolean(finalResult)} onClick={() => void execute(false, true)} className="self-end rounded-md border border-edge px-3 py-2 text-xs font-semibold text-ink disabled:opacity-50">{running ? <Busy /> : null}Run Custom</button></div>
          {customResult && <div className={`mt-3 rounded-lg border p-3 text-xs ${/Accepted/i.test(customResult.status) ? "border-good/40 bg-good/12" : "border-warn/40 bg-warn/12"}`}><p className="font-semibold">Custom execution · {customResult.status} · {customResult.runtimeMs === null ? "time unavailable" : `${customResult.runtimeMs} ms`}{customResult.memoryKb === null ? "" : ` · ${customResult.memoryKb} KB`}</p><pre className="mt-2 whitespace-pre-wrap text-ink">{customResult.output || customResult.error || "No output"}</pre></div>}
          <div className="mt-3 flex items-center justify-between gap-3"><h2 className="text-sm font-semibold">{finalResult ? "Submission results" : "Public test results"}</h2>{finalResult && <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${finalResult.status === "passed" ? "bg-good/12 text-good" : "bg-bad/12 text-bad"}`}>{finalResult.status.replaceAll("_", " ").toUpperCase()} · {finalResult.codingScore === null ? "qualitative score unavailable" : `${finalResult.codingScore}/100`}</span>}</div>
          {!allResults.length && <><p className="mt-3 text-sm text-faint">{running || submitting ? "Executing tests in Judge0…" : "Run your code to execute the public test cases. Hidden cases are evaluated only on submission."}</p><div className="mt-3 flex flex-wrap gap-2">{problem?.publicTests.map((_, index) => <span key={index} className={`rounded-full px-2.5 py-1 text-xs ${running || submitting ? "bg-warn/12 text-warn" : "bg-raised text-soft"}`}>{running || submitting ? "Running" : "Not run"} · Case {index + 1}</span>)}</div></>}
          {allResults.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{allResults.map((item, index) => <button key={item.index} onClick={() => setSelectedResult(index)} className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs ${selectedResult === index ? "border-beam bg-glow" : "border-line"} ${item.passed ? "text-good" : "text-bad"}`}>{item.passed ? <Check size={13} /> : <X size={13} />}Case {item.index}</button>)}</div>}
          {currentTest && <div className="mt-3 grid gap-3 sm:grid-cols-2"><div className="rounded-lg border border-line p-3"><p className="text-xs font-semibold text-soft">{currentTest.status}{currentTest.runtimeMs !== null ? ` · ${currentTest.runtimeMs} ms` : ""}{currentTest.memoryKb !== null ? ` · ${currentTest.memoryKb} KB` : ""}</p><p className="mt-2 text-xs text-faint">Expected output</p><pre className="mt-1 whitespace-pre-wrap text-xs text-soft">{currentTest.expectedOutput}</pre></div><div className="rounded-lg border border-line p-3"><p className="text-xs text-faint">Actual output</p><pre className="mt-1 whitespace-pre-wrap text-xs text-soft">{currentTest.actualOutput || "—"}</pre>{currentTest.error && <p className="mt-2 whitespace-pre-wrap text-xs text-bad">{currentTest.error}</p>}</div></div>}
          {allResults.length > 0 && <details className="mt-3 rounded-lg border border-line p-3"><summary className="cursor-pointer text-xs font-semibold text-soft">Show output for every public case</summary><div className="mt-3 space-y-2">{allResults.map((result) => <div key={result.index} className="grid gap-2 rounded-md bg-panel p-3 text-xs sm:grid-cols-[130px_1fr_1fr]"><p className={result.passed ? "text-good" : "text-bad"}>{result.passed ? "Passed" : "Failed"} · Case {result.index}<br /><span className="text-faint">{result.status}</span></p><pre className="whitespace-pre-wrap text-faint">Expected: {result.expectedOutput}</pre><pre className="whitespace-pre-wrap text-soft">Actual: {result.actualOutput || result.error || "No output"}</pre></div>)}</div></details>}
          {finalResult && <div className="mt-3 rounded-lg border border-line p-3 text-xs text-soft">Public: {finalResult.publicTestsPassed}/{finalResult.publicTestsTotal} · Hidden: {finalResult.hiddenTestsPassed}/{finalResult.hiddenTestsTotal} passed (hidden inputs and outputs are not shown) · Runtime: {finalResult.runtimeMs === null ? "unavailable" : `${finalResult.runtimeMs} ms`} · Memory: {finalResult.memoryKb === null ? "unavailable" : `${finalResult.memoryKb} KB`}<p className="mt-2 text-faint">{finalResult.status === "passed" ? "All provider test cases passed." : "This solution is not fully correct. Review the failed public cases and the interviewer's feedback."}</p><div className="mt-2 flex flex-wrap gap-2">{finalResult.hiddenResults.map((test) => <span key={test.index} className={`rounded-full px-2 py-1 ${test.passed ? "bg-good/12 text-good" : "bg-bad/12 text-bad"}`}>Hidden {test.index}: {test.status}</span>)}</div></div>}
        </div>
      </section>
      <details className="coding-video-rail rounded-xl border border-line bg-panel p-3" open>
        <summary className="cursor-pointer px-1 pb-2 text-xs font-semibold text-faint">Interview video · click to collapse</summary>
        <div className="space-y-3">
          <div className="relative aspect-video overflow-hidden rounded-lg border border-beam/40 bg-well"><AiInterviewAvatar name="InterviewX AI" role="Gemini Live interviewer" state={avatarState === "speaking" || avatarState === "interrupted" ? "paused" : avatarState} audioLevel={0} /><span className="absolute bottom-2 left-2 rounded bg-well/75 px-2 py-1 text-[10px] text-ink">Gemini interviewer · waiting while you code</span></div>
          <div className="relative aspect-video overflow-hidden rounded-lg border border-line bg-well">{candidateStream && cameraEnabled && <video ref={candidatePreviewRef} autoPlay muted playsInline className="h-full w-full object-cover" />}{(!candidateStream || !cameraEnabled) && <div className="grid h-full place-items-center p-3 text-center text-xs text-faint"><div><p>{candidateStream ? "Camera is off." : "Camera preview is not connected."}</p>{candidateStream ? <button type="button" onClick={onToggleCamera} className="mt-2 rounded-md border border-edge px-2.5 py-1.5 text-ink">Turn camera on</button> : <button type="button" onClick={() => void enableCameraPreview()} disabled={cameraStarting} className="mt-2 rounded-md border border-edge px-2.5 py-1.5 text-ink disabled:opacity-50">{cameraStarting ? "Connecting camera…" : "Enable camera"}</button>}{cameraError && <p role="alert" className="mt-2 text-bad">{cameraError}</p>}</div></div>}{candidateStream && cameraEnabled && <button type="button" onClick={onToggleCamera} className="absolute right-2 top-2 rounded bg-well/75 px-2 py-1 text-[10px] text-ink">Turn camera off</button>}<span className="absolute bottom-2 left-2 rounded bg-well/75 px-2 py-1 text-[10px] text-ink">You · camera stays local</span></div>
        </div>
      </details>
    </main>
  </motion.div>;
}

export default function CodingInterviewPage() {
  return <CodingInterviewWorkspace />;
}
