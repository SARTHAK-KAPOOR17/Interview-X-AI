import Link from "next/link";

export default function NotFound() {
  return <div className="mx-auto max-w-2xl px-4 py-28 text-center">
    <h1 className="text-4xl font-bold sm:text-5xl">Nobody is in this room</h1>
    <p className="mt-4 text-soft">The address may be wrong, or the page was moved.</p>
    <Link href="/dashboard" className="mt-8 inline-flex h-12 items-center rounded-xl bg-lamp px-6 font-semibold text-night hover:bg-lamp-bright">Go to your dashboard</Link>
  </div>;
}
