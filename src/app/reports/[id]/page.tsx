"use client";

import { ReportSkeleton } from "@/components/ui/Skeleton";
import SpeakingReview from "@/components/reports/SpeakingReview";
import Problem from "@/components/ui/Problem";
import { expire, getJson, peek } from "@/lib/client/data";
import { useData } from "@/lib/client/use-data";
import { Suspense, useMemo } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Download, FileText, Printer, RefreshCw } from "lucide-react";
import AnswerTimeline from "@/components/interview/AnswerTimeline";
import StickIt from "@/components/notes/StickIt";
import StickyPad from "@/components/notes/StickyPad";
import RecruiterReview from "@/components/reports/RecruiterReview";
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

/** Opening a report for the first time scores it, so a list without that score is old afterwards. */
async function loadReport(path: string) {
  const token = localStorage.getItem("interviewx_session_token");
  const value = await getJson(path, token ? { Authorization: `Bearer ${token}` } : undefined) as { report: InterviewReportRecord };
  const list = peek("/api/reports").value as { reports?: InterviewReportRecord[] } | undefined;
  if (list?.reports?.find((item) => item.id === value.report.id)?.overallScore !== value.report.overallScore) expire("/api/reports");
  return value;
}

function IndividualReportContent() {
  const params = useParams<{ id: string }>();
  const { data, error, loading, busy, retry } = useData<{ report: InterviewReportRecord; coding?: CodingReportData; monitoring?: MonitoringReportEvent[] }>(`/api/reports/${params.id}`, loadReport);
  const report = data?.report || null, coding = data?.coding || null, monitoring = Array.isArray(data?.monitoring) ? data.monitoring : null;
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
      ...(report.speaking ? [`Speaking: ${report.speaking.share}% of the words, a typical answer of ${report.speaking.typicalWords} words, ${report.speaking.fillersPer100} filler words in every 100`, ""] : []),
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

  if (loading) return <><p className="mx-auto max-w-5xl px-4 pt-9 text-sm text-soft sm:px-6 lg:px-8">The first time, your answers are read and scored. This can take up to a minute.</p><StickyPad className="pt-6" /><ReportSkeleton /></>;
  if (!report) return <div className="mx-auto max-w-3xl px-4 py-16"><Problem title="Report unavailable" detail={error?.message || "This report could not be found."} onRetry={retry} busy={busy}><Link href="/reports" className="inline-flex h-11 items-center rounded-xl border border-edge bg-panel px-5 text-sm font-semibold text-ink hover:bg-raised">Back to reports</Link></Problem></div>;

  return <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 print:max-w-none print:px-0">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden"><Link href="/reports" className="inline-flex items-center gap-2 text-sm font-medium text-soft hover:text-beam"><ArrowLeft size={16} /> Back to reports</Link><div className="flex flex-wrap gap-2"><Link href={`/assessment/replay?id=${report.id}`} className="inline-flex items-center rounded-lg border border-edge bg-panel px-3 py-2 text-sm font-medium text-soft hover:bg-raised">Replay</Link>{report.interviewType === "resume" && <Link href={`/assessment/truth-map?id=${report.id}`} className="inline-flex items-center rounded-lg border border-edge bg-panel px-3 py-2 text-sm font-medium text-soft hover:bg-raised">Resume truth map</Link>}<button type="button" onClick={downloadReport} className="inline-flex items-center gap-2 rounded-lg border border-edge bg-panel px-3 py-2 text-sm font-medium text-soft hover:bg-raised"><Download size={15} /> Download</button><button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-lg bg-lamp px-3 py-2 text-sm font-semibold text-night hover:bg-lamp-bright"><Printer size={15} /> Print report</button></div></div>
    <header className="rounded-2xl border border-line bg-panel p-5 shadow-sm sm:p-7"><p className="text-sm font-semibold text-beam">{report.interviewType === "resume" ? "RESUME INTERVIEW" : "ROLE-BASED INTERVIEW"}</p><h1 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">{report.title}</h1><div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-soft"><span>{formatDate(report.date)}</span><span>Duration: {formatDuration(report.durationSeconds)}</span><span>Status: {report.status}</span></div></header>

    <section className="mt-5 rounded-2xl border border-beam/40 bg-glow p-6 sm:p-8"><p className="text-sm font-semibold text-beam">Overall score</p><div className="mt-1 flex flex-wrap items-baseline gap-2"><strong className={`font-bold tracking-tight text-ink ${report.overallScore === null ? "text-3xl" : "text-5xl"}`}>{report.overallScore === null ? "Not scored" : report.overallScore}</strong>{report.overallScore !== null && <span className="text-lg text-soft">/ 100</span>}</div><p className="mt-2 text-sm text-soft">{report.readinessAssessment}</p>{report.overallScore === null && <p className="mt-2 text-sm text-soft">Either there were too few answers, or scoring did not finish. Reload this page to try scoring again.</p>}</section>

    <AnswerTimeline report={report} />
    <SpeakingReview report={report} />
    {report.resumeReview && <RecruiterReview review={report.resumeReview} />}

{report.categories.length > 0 && <section className="mt-5 rounded-2xl border border-line bg-panel p-5 shadow-sm sm:p-6"><h2 className="text-lg font-semibold text-ink">Category scores</h2><div className="mt-5 grid gap-5 sm:grid-cols-2">{report.categories.map((category) => <div key={category.name}><div className="mb-2 flex items-center justify-between gap-3 text-sm"><span className="font-medium text-soft">{category.name}</span><span className="font-semibold tabular-nums text-ink">{category.score === null ? "Not scored" : `${category.score} / 100`}</span></div><div className="h-2 overflow-hidden rounded-full bg-raised"><div className="h-full rounded-full bg-beam" style={{ width: `${category.score ?? 0}%` }} /></div>{category.evidence.length > 0 && <p className="mt-2 text-xs leading-5 text-faint">Evidence: {category.evidence.join("; ")}</p>}</div>)}</div></section>}

    {report.sectionScores.length > 0 && <section className="mt-5 rounded-2xl border border-line bg-panel p-5 shadow-sm sm:p-6"><h2 className="text-lg font-semibold text-ink">Section scores</h2><div className="mt-4 space-y-4">{report.sectionScores.map((section) => <div key={section.sectionName}><div className="mb-2 flex justify-between gap-4 text-sm"><span className="font-medium text-soft">{section.sectionName}</span><strong>{section.score} / 100</strong></div><div className="h-2 overflow-hidden rounded-full bg-raised"><div className="h-full rounded-full bg-beam" style={{ width: `${section.score}%` }} /></div><p className="mt-2 text-xs leading-5 text-faint">Evidence: {section.evidence.join("; ")}</p></div>)}</div></section>}

    {report.interviewMode === "system-design" && <section className="mt-5 rounded-2xl border border-beam/40 bg-glow p-5 shadow-sm sm:p-6"><h2 className="text-lg font-semibold text-ink">System design assessment</h2><div className="mt-4 grid gap-4 sm:grid-cols-2">{report.systemDesignScores.map((item) => <div key={item.name} className="rounded-xl border border-beam/40 bg-panel p-4"><div className="flex items-center justify-between gap-3"><span className="font-medium text-ink">{item.name}</span><strong>{item.score === null ? "Not scored" : `${item.score} / 100`}</strong></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-raised"><div className="h-full rounded-full bg-beam" style={{ width: `${item.score ?? 0}%` }} /></div>{item.evidence.length > 0 && <p className="mt-2 text-xs leading-5 text-faint">Evidence: {item.evidence.join("; ")}</p>}</div>)}</div></section>}

    {monitoring !== null && <section className="mt-5 rounded-2xl border border-line bg-panel p-5 shadow-sm"><h2 className="text-lg font-semibold text-ink">Camera monitoring summary</h2><p className="mt-1 text-xs text-faint">Observational only; these events do not affect interview scores.</p>{monitoring.length ? <ul className="mt-3 space-y-2">{monitoring.map((event) => <li key={event.event_id} className="flex flex-wrap justify-between gap-2 rounded-lg bg-well px-3 py-2 text-sm"><span>{event.event_type.replaceAll("_", " ")}{event.candidate_note ? ` · ${event.candidate_note}` : ""}</span><span className="text-xs text-faint">{Math.floor(event.elapsed_seconds / 60)}:{String(event.elapsed_seconds % 60).padStart(2, "0")} · {formatDate(event.created_at)}</span></li>)}</ul> : <p className="mt-3 text-sm text-faint">No camera monitoring events were recorded.</p>}</section>}    {report.findings.length > 0 && <section className="mt-5 rounded-2xl border border-warn/40 bg-warn/12 p-5 shadow-sm sm:p-6"><h2 className="text-lg font-semibold text-ink">Answer findings and concepts to review</h2><div className="mt-4 space-y-4">{report.findings.map((finding, index) => <article key={`${finding.question}-${index}`} className="rounded-xl border border-warn/40 bg-panel p-4"><p className="text-sm font-semibold text-ink">{finding.question}</p><p className="mt-2 text-xs font-semibold text-faint">Candidate evidence</p><p className="mt-1 text-sm leading-6 text-soft">{finding.answerEvidence}</p>{finding.gap && <p className="mt-2 text-sm text-warn"><strong>Gap:</strong> {finding.gap}</p>}{finding.conceptToReview && <p className="mt-2 text-sm text-soft"><strong>Concept to understand:</strong> {finding.conceptToReview}</p>}{finding.recommendedPractice && <p className="mt-2 text-sm text-soft"><strong>Practice:</strong> {finding.recommendedPractice}</p>}{(finding.conceptToReview || finding.gap) && <StickIt text={`Review: ${finding.conceptToReview || finding.gap}`} />}</article>)}</div></section>}

    <div className="mt-5 grid gap-5 md:grid-cols-2"><section className="rounded-2xl border border-line bg-panel p-5 shadow-sm"><h2 className="text-lg font-semibold text-ink">Strongest points</h2>{report.strongestPoints.length ? <ul className="mt-3 space-y-2 text-sm leading-6 text-soft">{report.strongestPoints.map((item) => <li key={item} className="flex gap-2"><span className="text-good">•</span>{item}</li>)}</ul> : <p className="mt-3 text-sm text-faint">No scored strengths are available for this interview.</p>}</section>
      <section className="rounded-2xl border border-line bg-panel p-5 shadow-sm"><h2 className="text-lg font-semibold text-ink">Areas to improve</h2>{report.weaknessAreas.length ? <ul className="mt-3 space-y-2 text-sm leading-6 text-soft">{report.weaknessAreas.map((item) => <li key={item} className="flex gap-2"><span className="text-warn">•</span>{item}</li>)}</ul> : <p className="mt-3 text-sm text-faint">No below-target areas were measured in this session.</p>}</section></div>

    <section className="mt-5 rounded-2xl border border-line bg-panel p-5 shadow-sm"><h2 className="text-lg font-semibold text-ink">Recommendations</h2>{report.recommendations.length ? <ul className="mt-3 space-y-2 text-sm leading-6 text-soft">{report.recommendations.map((item) => <li key={item} className="flex gap-2"><span className="text-beam">•</span>{item}</li>)}</ul> : <p className="mt-3 text-sm text-faint">Recommendations will appear for categories with a scored opportunity to improve.</p>}</section>

    <section className="mt-5 rounded-2xl border border-line bg-panel p-5 shadow-sm"><div><h2 className="text-lg font-semibold text-ink">Questions and answers</h2><p className="mt-1 text-sm text-faint">The recorded interview dialogue, in order.</p></div>{questions.length ? <div className="mt-4 space-y-4">{questions.map((item, index) => <article key={`${index}-${item.timestamp}`} className="rounded-xl bg-well p-4"><p className="text-xs font-semibold text-beam">Question {index + 1}</p><p className="mt-1 text-sm leading-6 text-ink">{item.question}</p><p className="mt-4 text-xs font-semibold text-faint">Your answer at {item.timestamp}</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-soft">{item.answer}</p></article>)}</div> : <p className="mt-4 text-sm text-faint">No question-and-answer pairs were saved for this session.</p>}</section>
    {coding && <section className="mt-5 rounded-2xl border border-line bg-panel p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-semibold text-beam">Two-question coding assessment</p><h2 className="mt-1 text-xl font-semibold text-ink">Overall coding performance</h2></div><strong className="rounded-lg bg-glow px-4 py-2 text-lg text-beam">{coding.overallCodingScore === null ? "Not scored" : `${coding.overallCodingScore} / 100`}</strong></div>
      {coding.questions.map((question) => { const submission = question.submission; return <article key={question.question_index} className="mt-5 rounded-xl border border-line p-4 sm:p-5">
        <p className="text-xs font-semibold text-faint">Question {question.question_index + 1} · {question.problemDifficulty}</p><h3 className="mt-1 text-lg font-semibold text-ink">{question.problemTitle}</h3>
        {!submission ? <p className="mt-2 rounded-lg bg-well p-3 text-sm text-soft">Not submitted · Score: Not scored</p> : <>
          <p className="mt-1 text-sm text-soft">{submission.language} · {submission.coding_score === null ? "Not scored" : `${submission.coding_score} / 100`} · {submission.submission_status.replaceAll("_", " ")} · Submitted {formatDate(submission.created_at)}</p>
          <div className="mt-4 grid gap-3 text-sm sm:grid-cols-4"><p className="rounded-lg bg-well p-3">Public tests<br /><strong>{submission.public_tests_passed}/{submission.public_tests_total}</strong></p><p className="rounded-lg bg-well p-3">Hidden tests<br /><strong>{submission.hidden_tests_passed}/{submission.hidden_tests_total}</strong></p><p className="rounded-lg bg-well p-3">Runtime<br /><strong>{submission.runtime_ms === null ? "Unavailable" : `${submission.runtime_ms} ms`}</strong></p><p className="rounded-lg bg-well p-3">Memory<br /><strong>{submission.memory_kb === null ? "Unavailable" : `${submission.memory_kb} KB`}</strong></p></div>
          <h4 className="mt-4 text-sm font-semibold">Public test results</h4><div className="mt-2 flex flex-wrap gap-2">{submission.public_test_results.map((test) => <span key={test.index} className={`rounded-full px-2.5 py-1 text-xs ${test.passed ? "bg-good/12 text-good" : "bg-bad/12 text-bad"}`}>Test {test.index}: {test.status}</span>)}</div>
          <p className="mt-3 text-xs text-faint">Hidden test inputs and expected outputs remain private.</p><div className="mt-2 flex flex-wrap gap-2">{submission.hidden_test_results.map((test) => <span key={test.index} className={`rounded-full px-2.5 py-1 text-xs ${test.passed ? "bg-good/12 text-good" : "bg-bad/12 text-bad"}`}>Test {test.index}: {test.status}</span>)}</div>
          {submission.qualitative_feedback?.message && <div className="mt-4 rounded-lg bg-glow p-4 text-sm text-beam"><h4 className="font-semibold">Gemini assessment</h4><p className="mt-2">{submission.qualitative_feedback.message}</p></div>}
          <details className="mt-4"><summary className="cursor-pointer text-sm font-semibold text-ink">View submitted code</summary><pre className="mt-3 max-h-[400px] overflow-auto rounded-xl bg-well p-4 text-xs text-ink"><code>{submission.submitted_code}</code></pre></details>
        </>}
      </article>; })}
    </section>}
    <p className="mt-5 text-xs text-faint">Scores use technical answer evidence. Interview delivery, accent, appearance and webcam data are not included.</p>
  </div>;
}

export default function IndividualReportPage() {
  return <Suspense fallback={<ReportSkeleton />}><IndividualReportContent /></Suspense>;
}
