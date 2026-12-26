"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Download, FileText, Printer, RefreshCw } from "lucide-react";
import AnswerTimeline from "@/components/interview/AnswerTimeline";
import type { InterviewReportRecord } from "@/lib/reports/report-data";

type CodingQuestionReport = {
  question_index: number;
  problemTitle: string;
  problemDifficulty: string;
  submission: null | {
  submission_id: string;
  language: string;
  submitted_code: string;
  public_tests_passed: number;
  public_tests_total: number;
  hidden_tests_passed: number;
  hidden_tests_total: number;
  runtime_ms: number | null;
  memory_kb: number | null;
  submission_status: string;
  coding_score: number | null;
  qualitative_feedback: { message?: string; nextQuestion?: string; isClosing?: boolean; rubric?: Record<string, { score: number; evidence: string }> };
  public_test_results: Array<{ index: number; passed: boolean; status: string; runtimeMs: number | null; expectedOutput?: string; actualOutput?: string; error?: string }>;
  hidden_test_results: Array<{ index: number; passed: boolean; status: string; runtimeMs: number | null }>;
  created_at: string;
  };
};
type CodingReportData = { questions: CodingQuestionReport[]; overallCodingScore: number | null };
type MonitoringReportEvent = { event_id: string; event_type: string; elapsed_seconds: number; confidence: number | null; candidate_note: string | null; created_at: string };

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "long", timeStyle: "short" }).format(new Date(value));
}

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return remainder ? `${minutes} min ${remainder} sec` : `${minutes} min`;
}

const codingDimensionNames: Record<string, string> = {
  problemUnderstanding: "Problem understanding",
  approach: "Approach and algorithm",
  complexity: "Complexity analysis",
  codeQuality: "Code quality",
};

function buildQuestionAnswers(report: InterviewReportRecord) {
  const pairs: Array<{ question: string; answer: string; timestamp: string }> = [];
  for (let index = 0; index < report.turns.length; index++) {
    const turn = report.turns[index];
    if (turn.role !== "candidate") continue;
    let question: string | undefined;
    for (let previous = index - 1; previous >= 0; previous--) {
      if (report.turns[previous].role === "candidate") break;
      if (report.turns[previous].role === "ai") { question = report.turns[previous].text; break; }
    }
    if (question) pairs.push({ question, answer: turn.text, timestamp: turn.timestamp });
  }
  return pairs;
}

function IndividualReportContent() {
  const params = useParams<{ id: string }>();
  const [report, setReport] = useState<InterviewReportRecord | null>(null);
  const [coding, setCoding] = useState<CodingReportData | null>(null);
  const [monitoring, setMonitoring] = useState<MonitoringReportEvent[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    const load = async () => {
      const token = localStorage.getItem("interviewx_session_token");
      const response = await fetch(`/api/reports/${params.id}`, { cache: "no-store", headers: token ? { Authorization: `Bearer ${token}` } : {} });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "This report could not be loaded.");
      if (active) { setReport(data.report); setCoding(data.coding || null); setMonitoring(Array.isArray(data.monitoring) ? data.monitoring : null); }
    };
    load().catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : "This report could not be loaded."); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [params.id]);
  const questions = useMemo(() => report ? buildQuestionAnswers(report) : [], [report]);

  const downloadReport = () => {
    if (!report) return;
    const content = [
      `InterviewX AI - ${report.title}`,
      `Date: ${formatDate(report.date)}`,
      `Duration: ${formatDuration(report.durationSeconds)}`,
      `Overall score: ${report.overallScore === null ? "Not scored" : `${report.overallScore} / 100`}`,
      `Interview readiness: ${report.readinessAssessment}`,
      "",
      "Category scores:",
      ...report.categories.map((category) => `${category.name}: ${category.score === null ? "Not scored" : `${category.score} / 100`}${category.evidence.length ? ` | Evidence: ${category.evidence.join("; ")}` : ""}`),
      "",
      "Section scores:", ...report.sectionScores.map((section) => `${section.sectionName}: ${section.score} / 100 | Evidence: ${section.evidence.join("; ")}`),
      "",
      ...(report.finalLevel ? [`Final question level: ${report.finalLevel.level} of 5, ${report.finalLevel.name}`, "Answers:", ...report.answers.map((item, index) => `${index + 1}. ${item.skill}, level ${item.level}, grade ${item.score} of 5${item.gap ? ` | Missing: ${item.gap}` : ""}`), ""] : []),
      "Strengths:", ...report.strongestPoints.map((item) => `- ${item}`),
      "",
      "Areas to improve:", ...report.weaknessAreas.map((item) => `- ${item}`),
      "",
      "Recommendations:", ...report.recommendations.map((item) => `- ${item}`),
      "",
      "Evidence-based answer findings:", ...report.findings.flatMap((finding) => [`Question: ${finding.question}`, `Candidate evidence: ${finding.answerEvidence}`, `Gap: ${finding.gap || "No specific gap recorded"}`, `Concept to review: ${finding.conceptToReview || "Not specified"}`, `Recommended practice: ${finding.recommendedPractice || "Not specified"}`, ""]),
      ...(coding ? ["", `Coding assessment overall: ${coding.overallCodingScore ?? "Not scored"} / 100`, ...coding.questions.flatMap((item) => item.submission ? [`Question ${item.question_index + 1}: ${item.problemTitle} (${item.problemDifficulty})`, `Language: ${item.submission.language}`, `Status: ${item.submission.submission_status}`, `Score: ${item.submission.coding_score ?? "Not scored"} / 100`, `Public tests: ${item.submission.public_tests_passed}/${item.submission.public_tests_total}`, `Hidden tests: ${item.submission.hidden_tests_passed}/${item.submission.hidden_tests_total}`, `Runtime: ${item.submission.runtime_ms ?? "unavailable"} ms`, `Memory: ${item.submission.memory_kb ?? "unavailable"} KB`, `Submitted: ${formatDate(item.submission.created_at)}`, `AI interviewer feedback: ${item.submission.qualitative_feedback.message || "Unavailable"}`, "Qualitative rubric:", ...Object.entries(item.submission.qualitative_feedback.rubric || {}).map(([key, rubric]) => `- ${codingDimensionNames[key] || key}: ${rubric.score}${rubric.evidence ? ` | Evidence: ${rubric.evidence}` : " | No direct evidence"}`), "Public test outcomes:", ...item.submission.public_test_results.map((test) => `- ${test.index}: ${test.status}${test.passed ? " (passed)" : " (failed)"}`), "Hidden test outcomes (status only):", ...item.submission.hidden_test_results.map((test) => `- ${test.index}: ${test.status}`), "Final submitted code:", item.submission.submitted_code, ""] : [`Question ${item.question_index + 1}: ${item.problemTitle} (${item.problemDifficulty})`, "Status: Not submitted", "Score: Not scored", ""])] : []),
      "",
      "Interview dialogue:", ...questions.flatMap((item) => [`Question: ${item.question}`, `Answer: ${item.answer}`, ""]),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = `interviewx-report-${report.id}.txt`; anchor.click(); URL.revokeObjectURL(url);
  };

  if (loading) return <div role="status" className="mx-auto grid min-h-[60vh] max-w-5xl place-items-center px-4 text-center"><div><RefreshCw className="mx-auto animate-spin text-blue-600" /><p className="mt-4 font-semibold text-slate-900">Preparing your report</p><p className="mt-1 text-sm text-slate-600">The first time, your answers are read and scored. This can take up to a minute.</p></div></div>;
  if (error || !report) return <div className="mx-auto max-w-3xl px-4 py-16 text-center"><FileText className="mx-auto h-10 w-10 text-slate-300" /><h1 className="mt-4 text-2xl font-bold text-slate-950">Report unavailable</h1><p className="mt-2 text-sm text-slate-600">{error || "This report could not be found."}</p><Link href="/reports" className="mt-6 inline-flex rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">Back to reports</Link></div>;

  return <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 print:max-w-none print:px-0">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden"><Link href="/reports" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-700"><ArrowLeft size={16} /> Back to reports</Link><div className="flex flex-wrap gap-2"><Link href={`/assessment/replay?id=${report.id}`} className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Replay</Link>{report.interviewType === "resume" && <Link href={`/assessment/truth-map?id=${report.id}`} className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Resume truth map</Link>}<button type="button" onClick={downloadReport} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"><Download size={15} /> Download</button><button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700"><Printer size={15} /> Print report</button></div></div>
    <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><p className="text-sm font-semibold text-blue-700">{report.interviewType === "resume" ? "RESUME INTERVIEW" : "ROLE-BASED INTERVIEW"}</p><h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">{report.title}</h1><div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600"><span>{formatDate(report.date)}</span><span>Duration: {formatDuration(report.durationSeconds)}</span><span>Status: {report.status}</span></div></header>

    <section className="mt-5 rounded-2xl border border-blue-100 bg-blue-50 p-6 sm:p-8"><p className="text-sm font-semibold text-blue-800">Overall score</p><div className="mt-1 flex flex-wrap items-baseline gap-2"><strong className={`font-bold tracking-tight text-slate-950 ${report.overallScore === null ? "text-3xl" : "text-5xl"}`}>{report.overallScore === null ? "Not scored" : report.overallScore}</strong>{report.overallScore !== null && <span className="text-lg text-slate-600">/ 100</span>}</div><p className="mt-2 text-sm text-slate-700">{report.readinessAssessment}</p>{report.overallScore === null && <p className="mt-2 text-sm text-slate-600">Either there were too few answers, or scoring did not finish. Reload this page to try scoring again.</p>}</section>

    <AnswerTimeline report={report} />

{report.categories.length > 0 && <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><h2 className="text-lg font-semibold text-slate-950">Category scores</h2><div className="mt-5 grid gap-5 sm:grid-cols-2">{report.categories.map((category) => <div key={category.name}><div className="mb-2 flex items-center justify-between gap-3 text-sm"><span className="font-medium text-slate-700">{category.name}</span><span className="font-semibold tabular-nums text-slate-900">{category.score === null ? "Not scored" : `${category.score} / 100`}</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-600" style={{ width: `${category.score ?? 0}%` }} /></div>{category.evidence.length > 0 && <p className="mt-2 text-xs leading-5 text-slate-500">Evidence: {category.evidence.join("; ")}</p>}</div>)}</div></section>}

    {report.sectionScores.length > 0 && <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><h2 className="text-lg font-semibold text-slate-950">Section scores</h2><div className="mt-4 space-y-4">{report.sectionScores.map((section) => <div key={section.sectionName}><div className="mb-2 flex justify-between gap-4 text-sm"><span className="font-medium text-slate-700">{section.sectionName}</span><strong>{section.score} / 100</strong></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-600" style={{ width: `${section.score}%` }} /></div><p className="mt-2 text-xs leading-5 text-slate-500">Evidence: {section.evidence.join("; ")}</p></div>)}</div></section>}

    {report.interviewMode === "system-design" && <section className="mt-5 rounded-2xl border border-cyan-200 bg-cyan-50/40 p-5 shadow-sm sm:p-6"><h2 className="text-lg font-semibold text-slate-950">System design assessment</h2><div className="mt-4 grid gap-4 sm:grid-cols-2">{report.systemDesignScores.map((item) => <div key={item.name} className="rounded-xl border border-cyan-100 bg-white p-4"><div className="flex items-center justify-between gap-3"><span className="font-medium text-slate-800">{item.name}</span><strong>{item.score === null ? "Not scored" : `${item.score} / 100`}</strong></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-cyan-600" style={{ width: `${item.score ?? 0}%` }} /></div>{item.evidence.length > 0 && <p className="mt-2 text-xs leading-5 text-slate-500">Evidence: {item.evidence.join("; ")}</p>}</div>)}</div></section>}

    {monitoring !== null && <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-lg font-semibold text-slate-950">Camera monitoring summary</h2><p className="mt-1 text-xs text-slate-500">Observational only; these events do not affect interview scores.</p>{monitoring.length ? <ul className="mt-3 space-y-2">{monitoring.map((event) => <li key={event.event_id} className="flex flex-wrap justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm"><span>{event.event_type.replaceAll("_", " ")}{event.candidate_note ? ` · ${event.candidate_note}` : ""}</span><span className="text-xs text-slate-500">{Math.floor(event.elapsed_seconds / 60)}:{String(event.elapsed_seconds % 60).padStart(2, "0")} · {formatDate(event.created_at)}</span></li>)}</ul> : <p className="mt-3 text-sm text-slate-500">No camera monitoring events were recorded.</p>}</section>}    {report.findings.length > 0 && <section className="mt-5 rounded-2xl border border-amber-200 bg-amber-50/40 p-5 shadow-sm sm:p-6"><h2 className="text-lg font-semibold text-slate-950">Answer findings and concepts to review</h2><div className="mt-4 space-y-4">{report.findings.map((finding, index) => <article key={`${finding.question}-${index}`} className="rounded-xl border border-amber-100 bg-white p-4"><p className="text-sm font-semibold text-slate-900">{finding.question}</p><p className="mt-2 text-xs font-semibold uppercase text-slate-500">Candidate evidence</p><p className="mt-1 text-sm leading-6 text-slate-700">{finding.answerEvidence}</p>{finding.gap && <p className="mt-2 text-sm text-amber-900"><strong>Gap:</strong> {finding.gap}</p>}{finding.conceptToReview && <p className="mt-2 text-sm text-slate-700"><strong>Concept to understand:</strong> {finding.conceptToReview}</p>}{finding.recommendedPractice && <p className="mt-2 text-sm text-slate-700"><strong>Practice:</strong> {finding.recommendedPractice}</p>}</article>)}</div></section>}

    <div className="mt-5 grid gap-5 md:grid-cols-2"><section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-lg font-semibold text-slate-950">Strongest points</h2>{report.strongestPoints.length ? <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-700">{report.strongestPoints.map((item) => <li key={item} className="flex gap-2"><span className="text-emerald-600">•</span>{item}</li>)}</ul> : <p className="mt-3 text-sm text-slate-500">No scored strengths are available for this interview.</p>}</section>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-lg font-semibold text-slate-950">Areas to improve</h2>{report.weaknessAreas.length ? <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-700">{report.weaknessAreas.map((item) => <li key={item} className="flex gap-2"><span className="text-amber-600">•</span>{item}</li>)}</ul> : <p className="mt-3 text-sm text-slate-500">No below-target areas were measured in this session.</p>}</section></div>

    <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-lg font-semibold text-slate-950">Recommendations</h2>{report.recommendations.length ? <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-700">{report.recommendations.map((item) => <li key={item} className="flex gap-2"><span className="text-blue-600">•</span>{item}</li>)}</ul> : <p className="mt-3 text-sm text-slate-500">Recommendations will appear for categories with a scored opportunity to improve.</p>}</section>

    <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div><h2 className="text-lg font-semibold text-slate-950">Questions and answers</h2><p className="mt-1 text-sm text-slate-500">The recorded interview dialogue, in order.</p></div>{questions.length ? <div className="mt-4 space-y-4">{questions.map((item, index) => <article key={`${index}-${item.timestamp}`} className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-blue-700">Question {index + 1}</p><p className="mt-1 text-sm leading-6 text-slate-800">{item.question}</p><p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Your answer at {item.timestamp}</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">{item.answer}</p></article>)}</div> : <p className="mt-4 text-sm text-slate-500">No question-and-answer pairs were saved for this session.</p>}</section>
    {coding && <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-blue-700">Two-question coding assessment</p><h2 className="mt-1 text-xl font-semibold text-slate-950">Overall coding performance</h2></div><strong className="rounded-lg bg-blue-50 px-4 py-2 text-lg text-blue-900">{coding.overallCodingScore === null ? "Not scored" : `${coding.overallCodingScore} / 100`}</strong></div>
      {coding.questions.map((question) => { const submission = question.submission; return <article key={question.question_index} className="mt-5 rounded-xl border border-slate-200 p-4 sm:p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Question {question.question_index + 1} · {question.problemDifficulty}</p><h3 className="mt-1 text-lg font-semibold text-slate-950">{question.problemTitle}</h3>
        {!submission ? <p className="mt-2 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">Not submitted · Score: Not scored</p> : <>
          <p className="mt-1 text-sm text-slate-600">{submission.language} · {submission.coding_score === null ? "Not scored" : `${submission.coding_score} / 100`} · {submission.submission_status.replaceAll("_", " ")} · Submitted {formatDate(submission.created_at)}</p>
          <div className="mt-4 grid gap-3 text-sm sm:grid-cols-4"><p className="rounded-lg bg-slate-50 p-3">Public tests<br /><strong>{submission.public_tests_passed}/{submission.public_tests_total}</strong></p><p className="rounded-lg bg-slate-50 p-3">Hidden tests<br /><strong>{submission.hidden_tests_passed}/{submission.hidden_tests_total}</strong></p><p className="rounded-lg bg-slate-50 p-3">Runtime<br /><strong>{submission.runtime_ms === null ? "Unavailable" : `${submission.runtime_ms} ms`}</strong></p><p className="rounded-lg bg-slate-50 p-3">Memory<br /><strong>{submission.memory_kb === null ? "Unavailable" : `${submission.memory_kb} KB`}</strong></p></div>
          <h4 className="mt-4 text-sm font-semibold">Public test results</h4><div className="mt-2 flex flex-wrap gap-2">{submission.public_test_results.map((test) => <span key={test.index} className={`rounded-full px-2.5 py-1 text-xs ${test.passed ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"}`}>Test {test.index}: {test.status}</span>)}</div>
          <p className="mt-3 text-xs text-slate-500">Hidden test inputs and expected outputs remain private.</p><div className="mt-2 flex flex-wrap gap-2">{submission.hidden_test_results.map((test) => <span key={test.index} className={`rounded-full px-2.5 py-1 text-xs ${test.passed ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"}`}>Test {test.index}: {test.status}</span>)}</div>
          {submission.qualitative_feedback?.message && <div className="mt-4 rounded-lg bg-blue-50 p-4 text-sm text-blue-950"><h4 className="font-semibold">Gemini assessment</h4><p className="mt-2">{submission.qualitative_feedback.message}</p></div>}
          <details className="mt-4"><summary className="cursor-pointer text-sm font-semibold text-slate-800">View submitted code</summary><pre className="mt-3 max-h-[400px] overflow-auto rounded-xl bg-slate-950 p-4 text-xs text-slate-100"><code>{submission.submitted_code}</code></pre></details>
        </>}
      </article>; })}
    </section>}
    <p className="mt-5 text-xs text-slate-500">Scores use technical answer evidence. Interview delivery, accent, appearance and webcam data are not included.</p>
  </div>;
}

export default function IndividualReportPage() {
  return <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-12 text-sm text-slate-500">Loading report…</div>}><IndividualReportContent /></Suspense>;
}
