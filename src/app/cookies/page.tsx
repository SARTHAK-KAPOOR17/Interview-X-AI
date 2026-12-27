import type { Metadata } from "next";
import ClearBrowserData from "./ClearBrowserData";

export const metadata: Metadata = { title: "Cookies and stored data" };

const COOKIES = [
  ["sb-…-auth-token", "Keeps you signed in", "Until you sign out"],
  ["sb-…-code-verifier", "Makes sure a sign-in ends in the browser where it began", "Minutes"],
  ["ix_server", "Keeps an interview on the same server", "Until you close the browser"],
];
const STORED = [
  ["Resume and interview choices", "So the setup does not start again when you reload", "Until you sign out"],
  ["Interview in progress and its code", "So you can continue after a reload", "Until you sign out"],
  ["Practice code and test answers", "So a draft survives a closed tab", "Until you clear it"],
  ["Sticky notes and theme", "Your board and your choice of light or dark", "Until you clear it"],
];

function Table({ caption, rows, first }: { caption: string; rows: string[][]; first: string }) {
  return <section className="mt-10"><h2 className="text-xl font-semibold text-ink">{caption}</h2>
    <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-panel"><table className="w-full min-w-[540px] text-left text-sm">
      <thead className="border-b border-line text-soft"><tr>{[first, "What it is for", "How long"].map((name) => <th key={name} scope="col" className="px-5 py-3 font-medium">{name}</th>)}</tr></thead>
      <tbody className="divide-y divide-line">{rows.map(([name, use, time]) => <tr key={name}><th scope="row" className="px-5 py-4 font-medium text-ink">{name}</th><td className="px-5 py-4 text-soft">{use}</td><td className="px-5 py-4 text-soft">{time}</td></tr>)}</tbody>
    </table></div></section>;
}

export default function CookiesPage() {
  return <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
    <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">Cookies and stored data</h1>
    <p className="mt-4 max-w-[62ch] leading-7 text-soft">InterviewX uses no advertising and no tracking. Every cookie below is needed for the site to work, so there is nothing to accept or refuse.</p>
    <Table caption="Cookies" first="Cookie" rows={COOKIES} />
    <Table caption="Kept in this browser" first="Data" rows={STORED} />
    <ClearBrowserData />
  </div>;
}
