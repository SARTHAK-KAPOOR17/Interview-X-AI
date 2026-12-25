import Link from "next/link";
import { ArrowRight, BriefcaseBusiness, FileText, MessageSquareText } from "lucide-react";

const interviewOptions = [
  { icon: FileText, title: "Resume-based practice", description: "Use your own resume so the interview can ask about your projects and skills." },
  { icon: BriefcaseBusiness, title: "Role-based practice", description: "Choose a job role, experience level and target package to shape your questions." },
  { icon: MessageSquareText, title: "A focused interview", description: "Speak or type your answers, then review feedback from the session." },
];

export default function LandingPage() {
  return <div className="mx-auto max-w-7xl px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:px-8">
    <section className="grid items-center gap-12 py-8 lg:grid-cols-[1.05fr_.95fr] lg:gap-16 lg:py-16">
      <div>
        <span className="inline-flex items-center rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">Interview practice, built around you</span>
        <h1 className="mt-6 max-w-2xl text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">Prepare for your next interview with <span className="text-blue-600">clear, useful practice.</span></h1>
        <p className="mt-5 max-w-xl text-base leading-7 text-slate-600">Practice with questions tailored to your resume or the role you want. Answer by voice or text, and review your interview report when you finish.</p>
        <div className="mt-8 flex flex-wrap gap-3"><Link href="/setup" className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700">Start an interview <ArrowRight size={16} /></Link><Link href="/dashboard" className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">View dashboard</Link></div>
      </div>
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4"><div><p className="text-xs font-semibold uppercase tracking-wider text-blue-600">Interview preview</p><h2 className="mt-1 text-lg font-semibold text-slate-900">Your practice session</h2></div><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">Ready when you are</span></div>
        <div className="mt-6 rounded-2xl bg-slate-50 p-5 sm:p-7"><div className="flex items-start gap-4"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-100 text-blue-700"><MessageSquareText size={21} /></div><div><p className="text-xs font-medium text-slate-500">AI interviewer</p><p className="mt-2 text-base leading-7 text-slate-800">“Tell me about a project you built and a technical decision you made along the way.”</p></div></div></div>
        <div className="mt-5 flex items-center gap-3 text-xs text-slate-500"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Voice and text answers are available in the interview room</div>
      </div>
    </section>
    <section className="grid gap-4 border-t border-slate-200 pt-10 md:grid-cols-3">
      {interviewOptions.map(({ icon: Icon, title, description }) => <article key={title} className="rounded-2xl border border-slate-200 bg-white p-5"><span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-700"><Icon size={19} /></span><h2 className="mt-4 text-base font-semibold text-slate-900">{title}</h2><p className="mt-2 text-sm leading-6 text-slate-600">{description}</p></article>)}
    </section>
  </div>;
}
