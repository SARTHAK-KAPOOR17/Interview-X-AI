import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Takes from "@/components/landing/Takes";
import { topicCounts } from "@/lib/aptitude/runtime";
import { CATALOG } from "@/lib/coding-practice/catalog";

const steps = [
  { title: "Bring a resume or pick a role", text: "The first question comes from your own projects, or from the job you are aiming for." },
  { title: "Talk, like you would on the day", text: "Answer by voice or by typing. A short answer gets a follow-up question. A strong one gets a harder question." },
  { title: "Read what your answers showed", text: "Your report quotes what you said, names what was missing and turns it into a list of things to practise." },
];

export default function LandingPage() {
  const questions = Object.values(topicCounts()).reduce((sum, topic) => sum + topic.total, 0);
  const rooms = [
    { href: "/coding-practice", title: "Coding", text: `${CATALOG.length} problems that run against real tests in JavaScript, TypeScript or Python, plus timed sets.` },
    { href: "/aptitude", title: "Aptitude", text: `${questions.toLocaleString("en")} questions on numbers, logic and language, with every solution explained.` },
    { href: "/system-design", title: "System design", text: "Draw your architecture on a board while the interviewer questions your choices." },
    { href: "/interview/crisis-simulation", title: "Outage drill", text: "The site is down and the clock runs. Find the cause and decide what to do first." },
  ];
  return <>
    <div className="mx-auto max-w-7xl px-4 pb-10 pt-10 sm:px-6 lg:px-8 lg:pt-14">
      <h1 className="text-[clamp(3.2rem,15.5vw,7rem)] font-extrabold leading-[.92] lg:whitespace-nowrap lg:text-[min(8vw,8rem)]">Practise out loud</h1>
      <div className="mt-7 flex flex-col gap-7 lg:mt-8 lg:flex-row lg:items-center lg:justify-between">
        <p className="max-w-2xl text-lg leading-8 text-soft sm:text-xl">An AI interviewer reads your resume, asks about it and listens to your answers. Afterwards you see what to fix before the real one.</p>
        <Link href="/setup" className="sets-off inline-flex h-16 shrink-0 items-center justify-center gap-3 rounded-2xl bg-lamp px-9 text-xl font-bold text-night hover:bg-lamp-bright">Start an interview <ArrowRight size={22} aria-hidden /></Link>
      </div>
      <div className="mt-10 border-t border-line pt-8 lg:mt-12"><Takes /></div>
    </div>
    <section className="mx-auto max-w-7xl px-4 pb-20 pt-24 sm:px-6 lg:px-8" aria-labelledby="how">
      <h2 id="how" className="font-display max-w-2xl text-3xl font-bold sm:text-5xl">Say it badly here, not there</h2>
      <ol className="mt-12 grid gap-10 lg:grid-cols-3 lg:gap-14">{steps.map((step, index) => <li key={step.title}>
        <span className="font-display text-5xl font-extrabold text-flame" aria-hidden>{index + 1}</span>
        <h3 className="mt-4 text-xl font-semibold">{step.title}</h3><p className="mt-2 leading-7 text-soft">{step.text}</p></li>)}</ol>
    </section>
    <section className="mx-auto max-w-7xl px-4 pb-28 sm:px-6 lg:px-8" aria-labelledby="rooms">
      <h2 id="rooms" className="font-display text-3xl font-bold sm:text-5xl">Other rooms to practise in</h2>
      <ul className="mt-10 border-t border-line">{rooms.map((room) => <li key={room.href} className="border-b border-line">
        <Link href={room.href} className="group grid gap-2 py-7 sm:grid-cols-[1fr_1.4fr] sm:items-baseline">
          <span className="font-display text-2xl font-bold transition-[color,translate] duration-300 ease-glide group-hover:translate-x-3 group-hover:text-flame group-focus-visible:text-flame sm:text-3xl">{room.title}</span>
          <span className="max-w-xl leading-7 text-soft">{room.text}</span>
        </Link></li>)}</ul>
    </section>
  </>;
}
