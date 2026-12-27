"use client";

import { useState } from "react";
import { forgetInterviews } from "@/lib/client/browser-data";

export default function ClearBrowserData() {
  const [done, setDone] = useState(false);
  return <section className="mt-10 rounded-2xl border border-line bg-panel p-6">
    <h2 className="text-xl font-semibold text-ink">Using a shared computer?</h2>
    <p className="mt-2 max-w-[62ch] text-sm leading-6 text-soft">This removes the resume, the interview in progress and its code from this browser. Your reports stay in your account. Signing out does the same.</p>
    <button type="button" onClick={() => { forgetInterviews(); setDone(true); }} className="mt-5 h-11 rounded-xl border border-edge bg-panel px-5 text-sm font-semibold text-ink hover:bg-raised">Clear interview data</button>
    <p role="status" className="mt-3 min-h-5 text-sm text-good">{done && "Interview data cleared from this browser."}</p>
  </section>;
}
