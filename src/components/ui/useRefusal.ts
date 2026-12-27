import { useEffect, useRef } from "react";

/** The whole card shakes its head when it refuses what was sent. Put the ref on the card. */
export function useRefusal<T extends HTMLElement = HTMLDivElement>(error: unknown) {
  const card = useRef<T>(null);
  useEffect(() => {
    if (!error || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    card.current?.animate(["none", "translateX(-10px) rotate(-.5deg)", "translateX(9px) rotate(.5deg)", "translateX(-6px)", "translateX(4px)", "none"].map((transform) => ({ transform })), { duration: 420, easing: "cubic-bezier(.4,0,.1,1)" });
  }, [error]);
  return card;
}
