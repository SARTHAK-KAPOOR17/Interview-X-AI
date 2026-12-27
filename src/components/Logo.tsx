/** Five bars of a voice. Their heights draw an X. */
export const LOGO_BARS = [1, 0.62, 0.3, 0.62, 1];

export function LogoMark({ className = "" }: { className?: string }) {
  return <span data-mark aria-hidden className={`inline-flex h-[1.25em] shrink-0 items-center gap-[.12em] ${className}`}>
    {LOGO_BARS.map((height, index) => <span key={index} data-bar className={`w-[.17em] rounded-full ${index === 2 ? "bg-lamp" : "bg-ink"}`} style={{ height: `${height * 100}%` }} />)}
  </span>;
}

export default function Logo() {
  return <span className="font-display inline-flex items-center gap-[.42em] font-extrabold leading-none text-ink"><LogoMark /><span data-name>InterviewX</span></span>;
}
