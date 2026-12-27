"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, ChevronDown, CircleDashed, FileText, Scale, Upload } from "lucide-react";
import { preloadInterviewerAvatar } from "@/components/avatar/avatar-assets";
import { Bone, Busy, Skeleton } from "@/components/ui/Skeleton";
import { useRefusal } from "@/components/ui/useRefusal";
import { useAuth } from "@/context/AuthContext";
import { INTERVIEW_DURATIONS } from "@/context/InterviewContext";
import { ADVERT_LIMITS, jobName, markAdvert, type JobMatch, type Requirement } from "@/lib/job-match/match";
import { createClient } from "@/lib/supabase/client";

const VERDICTS = {
  missing: { label: "Not in your resume", icon: CircleDashed, pen: "bg-note-rose decoration-dotted" },
  partly: { label: "Partly shown", icon: Scale, pen: "bg-note-sun decoration-dashed" },
  shown: { label: "Shown", icon: Check, pen: "bg-note-mint decoration-solid" },
} as const;
const ORDER = ["missing", "partly", "shown"] as const;
const field = "w-full rounded-xl border border-edge bg-panel text-sm text-ink outline-none focus:border-beam focus:ring-2 focus:ring-beam/40";

type Result = { match: JobMatch; advert: string };

function verdictLine(requirements: Requirement[]) {
  const must = requirements.filter(({ need }) => need === "must"), list = must.length ? must : requirements;
  const shown = list.filter(({ verdict }) => verdict === "shown").length, partly = list.filter(({ verdict }) => verdict === "partly").length;
  return `Your resume shows ${shown} of the ${list.length} things they ${must.length ? "require" : "would like"}${partly ? `, and ${partly} more in part` : ""}.`;
}

export default function JobMatchPage() {
  const router = useRouter();
  const { resumes, fetchResumes } = useAuth();
  const [advert, setAdvert] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [saved, setSaved] = useState(false);
  const [duration, setDuration] = useState(30);
  const [busy, setBusy] = useState<"opening" | "comparing" | "starting" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const picker = useRef<HTMLInputElement>(null), heading = useRef<HTMLHeadingElement>(null);
  const card = useRefusal<HTMLFormElement>(error);

  useEffect(() => { void fetchResumes(); }, [fetchResumes]);
  useEffect(() => { if (result) { heading.current?.focus(); router.prefetch("/interview/room"); preloadInterviewerAvatar(); } }, [result, router]);

  const latest = resumes.find((resume) => resume.is_active) || resumes[0];
  const choose = (next: File | null | undefined) => { if (next) { setFile(next); setSaved(false); setError(null); } };
  const openSaved = async () => {
    if (!latest) return;
    setBusy("opening"); setError(null);
    const { data } = await createClient().storage.from("resumes").download(latest.file_path);
    setBusy(null);
    if (!data) { setError("Your saved resume could not be opened. Choose the file from your device."); return; }
    setFile(new File([data], latest.file_name, { type: data.type })); setSaved(true);
  };

  const send = async <T,>(path: string, fields: Record<string, string>): Promise<T> => {
    const form = new FormData();
    form.append("resume", file as File);
    Object.entries(fields).forEach(([name, value]) => form.append(name, value));
    const response = await fetch(path, { method: "POST", body: form });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) throw new Error(data?.error || "The server could not be reached. Try again.");
    return data as T;
  };

  const compare = async () => {
    if (advert.trim().length < ADVERT_LIMITS.least) { setError("Paste the whole advert, with the part that says what they are looking for."); return; }
    if (!file) { setError("Choose your resume first."); return; }
    setBusy("comparing"); setError(null);
    try {
      const next = await send<Result>("/api/job-match", { advert });
      const first = ORDER.map((verdict) => next.match.requirements.findIndex((item) => item.verdict === verdict)).find((index) => index >= 0);
      setResult(next); setOpen(first ?? null); window.scrollTo({ top: 0 });
    } catch (reason) { setError(reason instanceof Error ? reason.message : "The comparison did not work. Try again."); }
    setBusy(null);
  };

  const start = async () => {
    if (!result) return;
    setBusy("starting"); setError(null);
    try {
      const data = await send<{ sessionId: string; sessionToken: string; greeting?: string }>("/api/interview/resume/start", { durationMinutes: String(duration), difficulty: "Standard", interviewMode: "technical", advert: result.advert, job: JSON.stringify(result.match), ...(saved ? { saved: "yes" } : {}) });
      localStorage.setItem("interviewx_session_id", data.sessionId);
      localStorage.setItem("interviewx_session_token", data.sessionToken);
      if (data.greeting) localStorage.setItem("interviewx_session_greeting", data.greeting);
      router.push("/interview/room");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "The interview could not be started. Try again."); setBusy(null); }
  };

  const show = (index: number, from: "advert" | "list") => {
    setOpen(from === "list" && open === index ? null : index);
    requestAnimationFrame(() => document.getElementById(from === "advert" ? `asks-${index}` : `mark-${index}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  };

  if (busy === "comparing") return <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
    <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Reading the advert and your resume</h1>
    <p className="mt-2 text-soft">This takes about ten seconds.</p>
    <Skeleton label="Comparing the advert with your resume" className="mt-8 grid gap-5 lg:grid-cols-[1.15fr_1fr]">
      <div className="space-y-4 rounded-2xl border border-line bg-panel p-6">{["w-1/2 h-5", "w-full h-3.5", "w-5/6 h-3.5", "w-full h-3.5", "w-2/3 h-3.5", "w-full h-3.5", "w-3/4 h-3.5", "w-full h-3.5", "w-1/2 h-3.5"].map((line, index) => <Bone key={index} className={line} />)}</div>
      <div className="space-y-3">{[0, 1, 2, 3, 4].map((row) => <Bone key={row} className="h-14 rounded-xl" />)}</div>
    </Skeleton>
  </div>;

  if (result) {
    const { requirements } = result.match;
    return <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <button type="button" onClick={() => { setResult(null); setError(null); }} className="inline-flex h-10 items-center gap-2 rounded-lg text-sm font-medium text-beam hover:underline"><ArrowLeft size={16} aria-hidden />Change the advert or resume</button>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div className="min-w-0 max-w-2xl"><h1 ref={heading} tabIndex={-1} className="text-2xl font-bold tracking-tight text-ink outline-none sm:text-3xl">{jobName(result.match)}</h1><p className="mt-2 text-soft">{verdictLine(requirements)}</p></div>
        <div className="flex w-full flex-wrap items-end gap-3 sm:w-auto">
          <label className="text-sm font-medium text-ink">Duration<select value={duration} onChange={(event) => setDuration(Number(event.target.value))} className={`${field} mt-1.5 block h-12 px-3`}>{INTERVIEW_DURATIONS.map(({ minutes }) => <option key={minutes} value={minutes}>{minutes} minutes</option>)}</select></label>
          <button type="button" onClick={start} disabled={busy !== null} className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-lamp px-6 text-sm font-semibold text-night hover:bg-lamp-bright disabled:opacity-60 sm:flex-none">{busy === "starting" ? <><Busy />Preparing your interview</> : "Practise for this job"}</button>
        </div>
      </div>
      {error && <p role="alert" className="mt-5 animate-shake rounded-xl border border-bad/40 bg-bad/12 px-4 py-3 text-sm text-bad">{error}</p>}

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.15fr_1fr]">
        <section aria-label="The advert" className="order-2 rounded-2xl border border-line bg-panel shadow-sm lg:sticky lg:top-20 lg:order-1">
          <ul className="flex flex-wrap gap-x-5 gap-y-2 border-b border-line px-5 py-3.5 text-sm text-soft sm:px-6">{ORDER.map((verdict) => <li key={verdict}><span aria-hidden className={`mr-2 rounded-[3px] px-1.5 text-night underline underline-offset-4 ${VERDICTS[verdict].pen}`}>ab</span>{VERDICTS[verdict].label}</li>)}</ul>
          <p className="whitespace-pre-wrap break-words p-5 text-[.9375rem] leading-8 text-ink sm:p-6 lg:max-h-[70vh] lg:overflow-y-auto lg:overscroll-contain">{markAdvert(result.advert, requirements).map((part, index) => part.requirement === null ? part.text : <a key={index} href={`#asks-${part.requirement}`} id={`mark-${part.requirement}`} onClick={(event) => { event.preventDefault(); show(part.requirement as number, "advert"); }} aria-label={`${part.text}: ${VERDICTS[requirements[part.requirement].verdict].label}`} style={{ animationDelay: `${Math.min(index, 24) * 45}ms` }}
            className={`marked rounded-[3px] px-1 text-night underline underline-offset-4 ${VERDICTS[requirements[part.requirement].verdict].pen} ${open === part.requirement ? "outline-2 outline-offset-1 outline-beam" : ""}`}>{part.text}</a>)}</p>
        </section>

        <section aria-label="What they ask for" className="order-1 space-y-7 lg:order-2">{ORDER.map((verdict) => {
          const items = requirements.map((item, index) => ({ item, index })).filter(({ item }) => item.verdict === verdict), { label, icon: Icon, pen } = VERDICTS[verdict];
          return items.length > 0 && <div key={verdict}><h2 className="flex items-center gap-2.5 font-semibold text-ink"><span className={`grid size-7 place-items-center rounded-lg text-night ${pen}`}><Icon size={16} aria-hidden /></span>{label}<span className="font-normal tabular-nums text-soft">{items.length}</span></h2>
            <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-panel">{items.map(({ item, index }) => <li key={index} id={`asks-${index}`} className="scroll-my-24">
              <h3><button type="button" aria-expanded={open === index} aria-controls={`about-${index}`} onClick={() => show(index, "list")} className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left sm:px-5"><span className="min-w-0 flex-1 font-medium text-ink">{item.name}</span>{item.need === "nice" && <span className="shrink-0 text-sm text-soft">A plus</span>}<ChevronDown size={18} aria-hidden className={`shrink-0 text-faint transition-transform duration-300 ease-spring ${open === index ? "rotate-180" : ""}`} /></button></h3>
              <div id={`about-${index}`} hidden={open !== index} className="animate-arrive space-y-3 px-4 pb-5 text-sm leading-6 sm:px-5">
                {item.resumeQuote && <p className="text-soft">Your resume says: <q className="text-ink">{item.resumeQuote}</q></p>}
                {item.advice && <p className="text-ink">{item.advice}</p>}
                {item.question && <p className="text-ink"><span className="text-soft">They may ask: </span>{item.question}</p>}
              </div>
            </li>)}</ul></div>;
        })}<p className="text-xs leading-5 text-faint">Written by AI from the advert and your resume. A company may see it differently. Nothing is saved until you start the interview. Then your resume and this list are kept with it.</p></section>
      </div>
    </div>;
  }

  return <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:py-14">
    <Link href="/setup" className="inline-flex h-10 items-center gap-2 text-sm font-medium text-beam hover:underline"><ArrowLeft size={16} aria-hidden />All interviews</Link>
    <h1 className="mt-3 text-3xl font-bold tracking-tight text-ink">Practise for one job</h1>
    <p className="mt-3 max-w-xl text-soft">Paste the advert. You see what your resume shows and what is missing, and then have an interview about exactly that.</p>
    <form ref={card} onSubmit={(event) => { event.preventDefault(); void compare(); }} className="mt-8 rounded-2xl border border-line bg-panel p-5 shadow-sm sm:p-7" noValidate>
      <label htmlFor="advert" className="font-medium text-ink">The job advert</label>
      <textarea id="advert" value={advert} onChange={(event) => setAdvert(event.target.value)} maxLength={ADVERT_LIMITS.most} rows={11} placeholder="Copy the whole text from the job page and paste it here." className={`${field} mt-2 block min-h-48 resize-y p-4 leading-6 placeholder:text-faint`} />
      <p className="mt-6 font-medium text-ink">Your resume</p>
      <input ref={picker} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="sr-only" tabIndex={-1} onChange={(event) => choose(event.target.files?.[0])} aria-label="Choose a PDF or DOCX resume" />
      <div className="mt-2 flex flex-wrap gap-3">
        <button type="button" onClick={() => picker.current?.click()} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); choose(event.dataTransfer.files[0]); }} className="flex min-h-14 min-w-0 flex-1 basis-60 items-center gap-3 rounded-xl border border-dashed border-edge bg-well px-4 text-left text-sm text-ink hover:border-beam">{file ? <Check size={18} className="shrink-0 text-good" aria-hidden /> : <Upload size={18} className="shrink-0 text-beam" aria-hidden />}<span className="min-w-0 break-words font-medium">{file ? file.name : "Choose a PDF or DOCX, up to 5 MB"}</span></button>
        {latest && !saved && <button type="button" onClick={openSaved} disabled={busy !== null} className="flex min-h-14 min-w-0 flex-1 basis-60 items-center gap-3 rounded-xl border border-edge bg-panel px-4 text-left text-sm text-ink hover:border-beam disabled:opacity-60">{busy === "opening" ? <Busy /> : <FileText size={18} className="shrink-0 text-beam" aria-hidden />}<span className="min-w-0"><span className="block font-medium">Use my saved resume</span><span className="block truncate text-soft">{latest.file_name}</span></span></button>}
      </div>
      {error && <p role="alert" className="mt-5 rounded-xl border border-bad/40 bg-bad/12 px-4 py-3 text-sm text-bad">{error}</p>}
      <button type="submit" disabled={busy !== null} className="mt-7 inline-flex h-12 w-full items-center justify-center rounded-xl bg-lamp px-6 text-sm font-semibold text-night hover:bg-lamp-bright disabled:opacity-60 sm:w-auto">Compare with my resume</button>
    </form>
  </div>;
}
