import Link from "next/link";

export default function Footer() {
  return <footer className="border-t border-slate-200 bg-white">
    <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
      <span>InterviewX AI · Practice with purpose.</span>
      <div className="flex gap-4"><Link href="/setup" className="hover:text-blue-700">Start an interview</Link><Link href="/reports" className="hover:text-blue-700">Your reports</Link></div>
    </div>
  </footer>;
}
