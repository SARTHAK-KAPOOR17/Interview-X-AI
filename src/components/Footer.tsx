import Link from "next/link";

export default function Footer() {
  return <footer className="border-t border-line">
    <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-8 text-sm text-faint sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
      <span>InterviewX AI. Say it here first.</span>
      <a href="https://github.com/SARTHAK-KAPOOR17/Interview-X-AI" className="hover:text-ink">Source code on GitHub</a>
      <Link href="/cookies" className="hover:text-ink">Cookies</Link>
      <Link href="/reports" className="hover:text-ink">Your reports</Link>
    </div>
  </footer>;
}
