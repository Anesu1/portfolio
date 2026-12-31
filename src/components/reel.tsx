"use client";
import { useRef, type FocusEvent, type ReactNode } from "react";

/** A row of projects that travels sideways while the page scrolls down. CSS moves it; this only keeps keyboard focus on screen. */
export default function Reel({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  const follow = (e: FocusEvent) => {
    const el = e.target as HTMLElement;
    const pin = root.current!.firstElementChild as HTMLElement;
    const track = pin.firstElementChild as HTMLElement;
    if (!el.matches(":focus-visible") || getComputedStyle(pin).position !== "sticky") return;
    requestAnimationFrame(() => {
      const distance = track.offsetWidth - innerWidth;
      const card = el.closest<HTMLElement>("li, .reel-head")!.getBoundingClientRect();
      const x = card.left - track.getBoundingClientRect().left - (innerWidth - card.width) / 2;
      const progress = Math.min(1, Math.max(0, x / distance));
      const top = root.current!.getBoundingClientRect().top + scrollY;
      pin.scrollLeft = 0;
      scrollTo({ top: top + progress * (root.current!.offsetHeight - innerHeight), behavior: "instant" });
    });
  };

  return (
    <div className="reel" ref={root} onFocus={follow}>
      <div className="reel-pin">
        <div className="reel-track">{children}</div>
      </div>
    </div>
  );
}
