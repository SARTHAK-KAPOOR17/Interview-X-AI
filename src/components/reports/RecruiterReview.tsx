import { Check, CircleDashed, FileText, Scale } from "lucide-react";
import type { PublicReview } from "@/lib/research/review";

const VERDICTS = {
  shown: { label: "Your links show it", icon: Check, tone: "bg-good/12 text-good" },
  partly: { label: "Partly shown", icon: Scale, tone: "bg-warn/12 text-warn" },
  not_found: { label: "Not found in your links", icon: CircleDashed, tone: "bg-warn/12 text-warn" },
  resume_only: { label: "Only in your resume", icon: FileText, tone: "bg-well text-soft" },
} as const;

/** How the resume looks to somebody who checks it. Secret until the interview is over. */
export default function RecruiterReview({ review }: { review: PublicReview }) {
  return <section className="mt-5 rounded-2xl border border-line bg-panel p-5 shadow-sm sm:p-6">
    <h2 className="text-lg font-semibold text-ink">What a recruiter saw in your resume</h2>
    {review.firstLook.length > 0 && <><h3 className="mt-4 text-sm font-semibold text-ink">At first look</h3><ul className="mt-2 space-y-2.5 text-sm leading-6">{review.firstLook.map((item) => <li key={item.point}><p className="text-ink">{item.point}</p><p className="text-faint">“{item.quote}”</p></li>)}</ul></>}
    {review.claims.length > 0 && <><h3 className="mt-6 text-sm font-semibold text-ink">Claims that were worth a question</h3><ul className="mt-1 divide-y divide-line">{review.claims.map((claim) => { const verdict = VERDICTS[claim.verdict] || VERDICTS.resume_only, Icon = verdict.icon; return <li key={claim.claim} className="py-4">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2"><p className="min-w-0 max-w-[60ch] font-medium text-ink">{claim.claim}</p><span className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold ${verdict.tone}`}><Icon size={13} />{verdict.label}</span></div>
      {claim.finding && <p className="mt-1.5 max-w-[75ch] text-sm leading-6 text-soft">{claim.finding}{claim.source && <span className="block break-all text-xs text-faint">{claim.source}</span>}</p>}
      <p className="mt-2 max-w-[75ch] text-sm leading-6 text-ink"><span className="text-faint">Be ready for: </span>{claim.question}</p>
    </li>; })}</ul></>}
    {review.sources.length > 0 && <><h3 className="mt-4 text-sm font-semibold text-ink">Links that were opened</h3><ul className="mt-2 space-y-1.5 text-sm">{review.sources.map((source) => <li key={source.url} className="flex flex-wrap gap-x-3"><span className="break-all text-ink">{source.label}</span><span className={source.read ? "text-soft" : "text-warn"}>{source.note}</span></li>)}</ul></>}
    <p className="mt-5 text-xs leading-5 text-faint">This was written by AI from your resume and public pages. Private code and other branches cannot be seen, so “not found” does not mean untrue. It does not change your score.</p>
  </section>;
}
