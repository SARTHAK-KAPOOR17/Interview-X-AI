"use client";

import { useEffect, useRef, useState } from "react";
import { LOGO_BARS, LogoMark } from "@/components/Logo";

const WORDS = ["Interview", "X", "AI"];
const GLIDE = "cubic-bezier(.4,0,.1,1)";
const SPRING = "linear(0,.32 9%,.82 20%,1.06 31%,1.1 38%,1.04 52%,.99 66%,1)";
// Once per visit. Coming back to the landing page from another page does not play it again.
let played = false;

const wait = (ms: number, skip: AbortSignal) => new Promise<void>((done) => {
  if (skip.aborted) { done(); return; }
  const timer = setTimeout(done, ms);
  skip.addEventListener("abort", () => { clearTimeout(timer); done(); }, { once: true });
});
const middle = (element: Element) => { const box = element.getBoundingClientRect(); return box.x + box.width / 2; };

/**
 * 1. The logo speaks. 2. The name arrives word by word. 3. The words merge into the logo.
 * 4. The logo flies to its place in the navigation, where the name unfolds from it.
 * Any key or tap skips to the flight.
 */
export default function Welcome() {
  const cover = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(!played);

  useEffect(() => {
    const row = cover.current?.firstElementChild as HTMLElement | null | undefined;
    if (!open || !cover.current || !row) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { played = true; queueMicrotask(() => setOpen(false)); return; }
    const page = document.documentElement;
    const skip = new AbortController(), end = new AbortController();
    const onSkip = () => skip.abort();
    window.addEventListener("keydown", onSkip); window.addEventListener("pointerdown", onSkip);
    const mark = row.querySelector<HTMLElement>("[data-mark]")!;
    const bars = [...mark.querySelectorAll<HTMLElement>("[data-bar]")];
    const words = [...row.querySelectorAll<HTMLElement>("[data-word]")];
    // The style sheet hides the logo in the navigation until this one lands on it.
    page.dataset.welcome = "";

    void (async () => {
      // The font decides how wide the name is, so wait for it, but not for long.
      await Promise.race([document.fonts.ready, new Promise((done) => setTimeout(done, 500))]);
      if (end.signal.aborted) return;
      // The row moves so that whatever is visible of it stays in the middle of the screen.
      const alone = innerWidth / 2 - middle(mark), markEdge = mark.getBoundingClientRect().right;
      const shifts = [alone, ...words.map((word) => alone - (word.getBoundingClientRect().right - markEdge) / 2)];
      const toMark = words.map((word) => middle(mark) - middle(word));
      const slide = (from: number, to: number, ms: number) => row.animate([{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }], { duration: ms, easing: GLIDE, fill: "forwards" });
      slide(alone, alone, 0);
      row.style.visibility = "visible";

      // 1. The voice: every bar moves on its own, then all spring into the X.
      bars.forEach((bar, index) => bar.animate([0.12, 1.1, 0.35, 1.3, 1].map((level, step) => ({ transform: `scaleY(${step === 4 ? 1 : Math.min(level * (0.7 + ((index * 7 + step * 3) % 5) / 6), 1 / LOGO_BARS[index])})` })), { duration: 720, delay: index * 45, easing: GLIDE, fill: "backwards" }));
      await wait(780, skip.signal);

      // 2. The name, one word after another.
      for (let index = 0; index < words.length && !skip.signal.aborted && !end.signal.aborted; index++) {
        slide(shifts[index], shifts[index + 1], 300);
        words[index].animate([{ opacity: 0, transform: "translateY(.5em) scale(.8)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: SPRING, fill: "forwards" });
        await wait(280, skip.signal);
      }
      await wait(520, skip.signal);
      if (end.signal.aborted) return;

      // 3. The words are drawn into the logo, the last one first. The bars swell with each one.
      if (!skip.signal.aborted) {
        slide(shifts[words.length], alone, 460);
        [...words].reverse().forEach((word, order) => word.animate([{ opacity: 1, transform: "none" }, { opacity: 1, offset: 0.6 }, { opacity: 0, transform: `translateX(${toMark[words.length - 1 - order]}px) scale(.05)` }], { duration: 380, delay: order * 70, easing: "cubic-bezier(.5,0,.6,1)", fill: "forwards" }));
        bars.forEach((bar, index) => bar.animate([{ transform: "none" }, { transform: `scale(1.15, ${index === 2 ? 2.4 : 1.25})` }, { transform: "none" }], { duration: 420, delay: 300 + index * 20, easing: GLIDE }));
        await wait(700, skip.signal);
      }
      if (end.signal.aborted) return;
      words.forEach((word) => { word.getAnimations().forEach((animation) => animation.cancel()); });
      row.getAnimations().forEach((animation) => animation.cancel());
      row.style.transform = `translateX(${alone}px)`;

      // 4. A small windup, then the flight.
      const target = document.querySelector<HTMLElement>("#site-logo [data-mark]");
      if (!target) { setOpen(false); return; }
      const from = mark.getBoundingClientRect(), to = target.getBoundingClientRect();
      cover.current!.animate([{ backgroundColor: getComputedStyle(cover.current!).backgroundColor }, { backgroundColor: "transparent" }], { duration: 420, delay: 140, easing: "ease-out", fill: "both" });
      await mark.animate([
        { transform: "none", easing: "cubic-bezier(.3,0,.6,1)" },
        { transform: "translateY(14px) scale(1.06)", offset: 0.2, easing: "cubic-bezier(.5,0,.1,1)" },
        { transform: `translate(${to.x - from.x}px, ${to.y - from.y}px) scale(${to.width / from.width})` },
      ], { duration: 760, fill: "forwards" }).finished.catch(() => undefined);
      if (end.signal.aborted) return;

      delete page.dataset.welcome;
      target.querySelectorAll("[data-bar]").forEach((bar, index) => bar.animate([{ transform: "none" }, { transform: "scaleY(.6)" }, { transform: "scaleY(1.2)" }, { transform: "none" }], { duration: 340, delay: index * 25 }));
      target.parentElement?.querySelector("[data-name]")?.animate([{ clipPath: "inset(-20% 100% -20% 0)", transform: "translateX(-.6em)" }, { clipPath: "inset(-20% -5% -20% 0)", transform: "none" }], { duration: 420, easing: GLIDE });
      played = true;
      setOpen(false);
    })();
    return () => {
      end.abort(); skip.abort();
      delete page.dataset.welcome;
      window.removeEventListener("keydown", onSkip); window.removeEventListener("pointerdown", onSkip);
      row.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());
      row.style.transform = "";
    };
  }, [open]);

  if (!open) return null;
  // If the scripts never arrive, the cover leaves by itself after five seconds.
  return <div ref={cover} aria-hidden className="fixed inset-0 z-50 grid animate-[give-way_.3s_5s_forwards] place-items-center overflow-hidden bg-page motion-reduce:hidden">
    <span className="font-display invisible flex items-center whitespace-nowrap text-[clamp(2.2rem,8vw,6rem)] font-extrabold leading-none text-ink">
      <LogoMark className="mr-[.42em] origin-top-left" />
      {WORDS.map((word, index) => <span key={word} data-word className={`inline-block opacity-0 ${index === WORDS.length - 1 ? "ml-[.24em]" : ""}`}>{word}</span>)}
    </span>
  </div>;
}
