"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, ApiError, messageOf, type Assessment } from "./client";
import AssessmentResults from "./AssessmentResults";
import AssessmentRunner from "./AssessmentRunner";
import AssessmentSetup, { type TestConfig } from "./AssessmentSetup";
import { Message } from "./PracticePlayer";
import { useProfile } from "./useProfile";

type Stage = { name: "loading" | "setup" | "signed-out" } | { name: "error"; message: string } | { name: "resume" | "run" | "results"; test: Assessment };

export default function AssessmentPage({ topics, id }: { topics: string[]; id?: string }) {
  const router = useRouter();
  const { data, reload } = useProfile();
  const [stage, setStage] = useState<Stage>({ name: "loading" });
  const [turn, setTurn] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    api<{ assessment: Assessment | null }>(`assessment${id ? `?id=${id}` : ""}`, { signal: controller.signal })
      .then(({ assessment }) => setStage(!assessment ? { name: "setup" } : assessment.results ? { name: "results", test: assessment } : { name: "resume", test: assessment }))
      .catch((cause) => { if (!controller.signal.aborted) setStage(cause instanceof ApiError && cause.status === 401 ? { name: "signed-out" } : { name: "error", message: messageOf(cause) }); });
    return () => controller.abort();
  }, [id, turn]);

  const start = async (config: TestConfig) => {
    setBusy(true);
    setError("");
    try {
      const { assessment } = await api<{ assessment: Assessment }>("assessment", { body: config });
      setStage({ name: "run", test: assessment });
      window.scrollTo({ top: 0 });
    } catch (cause) { setError(messageOf(cause)); } finally { setBusy(false); }
  };
  const finished = useCallback((test: Assessment) => { setStage({ name: "results", test }); window.scrollTo({ top: 0 }); reload(); }, [reload]);
  const discard = async (test: Assessment) => {
    setBusy(true);
    try { const { assessment } = await api<{ assessment: Assessment }>("assessment/submit", { body: { assessmentId: test.assessmentId } }); finished(assessment); } catch (cause) { setError(messageOf(cause)); } finally { setBusy(false); }
  };

  if (stage.name === "loading") return <div className="mx-auto max-w-5xl animate-pulse px-4 py-12" role="status"><span className="sr-only">Loading your test</span><div className="h-10 w-72 rounded bg-slate-200" /><div className="mt-8 h-96 rounded-3xl bg-slate-200/70" /></div>;
  if (stage.name === "signed-out") return <Message title="Sign in to take a timed test" text="Your answers are saved as you go, and your results stay in your account. Topic practice works without signing in." action={<Link href={`/login?next=${encodeURIComponent(`/aptitude/assessment${topics.length ? `?topics=${topics.join(",")}` : ""}`)}`} className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700">Sign in</Link>} />;
  if (stage.name === "error") return <Message title="Your test did not load" text={stage.message} action={<button type="button" onClick={() => { setStage({ name: "loading" }); setTurn((value) => value + 1); }} className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700">Retry</button>} />;
  if (stage.name === "resume") return <Message title="You have a test in progress" text={`${Object.keys(stage.test.answers).length} of ${stage.test.questions.length} questions are answered, and the clock is still running.${error ? ` ${error}` : ""}`} action={<div className="flex flex-wrap justify-center gap-3"><button type="button" onClick={() => setStage({ name: "run", test: stage.test })} className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700">Continue the test</button><button type="button" disabled={busy} onClick={() => void discard(stage.test)} className="rounded-xl border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-900 hover:border-slate-500 disabled:opacity-50">End it and see results</button></div>} />;
  if (stage.name === "run") return <AssessmentRunner key={stage.test.assessmentId} test={stage.test} onFinished={finished} />;
  if (stage.name === "results") return <AssessmentResults key={stage.test.assessmentId} test={stage.test} onNew={() => { setStage({ name: "setup" }); router.replace("/aptitude/assessment"); window.scrollTo({ top: 0 }); }} />;
  return <AssessmentSetup initialTopics={topics} history={data?.assessments || []} busy={busy} error={error} onStart={(config) => void start(config)} />;
}
