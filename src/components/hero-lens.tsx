"use client";
import { useEffect, useRef } from "react";

/** With a mouse, the hero picture opens under the pointer onto the next project, and a click goes there. The radio buttons do the same job for everyone else. */
export default function HeroLens() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    const tag = ref.current!;
    const stage = tag.parentElement!;
    const figures = [...stage.querySelectorAll("figure")];
    const radios = [...stage.parentElement!.querySelectorAll<HTMLInputElement>(".hero-picks input")];
    const trail = [0, 1, 2].map(() => ({ x: 0, y: 0 }));
    const mouse = { x: 0, y: 0 };
    let radius = 0;
    let inside = false;
    let opening = false;
    let frame = 0;
    let peek = -1;

    const next = () => (radios.findIndex((r) => r.checked) + 1) % radios.length;
    const show = (i: number) => {
      if (i === peek) return;
      if (peek >= 0) delete figures[peek].dataset.peek;
      peek = i;
      if (i < 0) return;
      figures[i].dataset.peek = "";
      tag.textContent = radios[i].parentElement!.textContent;
    };
    const step = () => {
      const full = stage.clientWidth * 1.25;
      const goal = opening ? full : inside ? Math.min(130, stage.clientWidth * 0.16) : 0;
      radius += (goal - radius) * (opening ? 0.11 : 0.14);
      trail.forEach((p, i) => {
        const ease = 0.3 / (i + 1);
        p.x += (mouse.x - p.x) * ease;
        p.y += (mouse.y - p.y) * ease;
        stage.style.setProperty(`--x${i}`, `${p.x.toFixed(1)}px`);
        stage.style.setProperty(`--y${i}`, `${p.y.toFixed(1)}px`);
      });
      if (opening && radius > full * 0.9) {
        const chosen = radios[peek];
        opening = false;
        radius = 0;
        chosen.click();
        show(inside ? next() : -1);
      }
      stage.style.setProperty("--r", `${radius.toFixed(1)}px`);
      stage.toggleAttribute("data-lens", inside && !opening);
      if (!inside && !opening && radius < 1) {
        show(-1);
        frame = 0;
        return;
      }
      frame = requestAnimationFrame(step);
    };
    const move = (e: PointerEvent) => {
      const shot = (e.target as HTMLElement).closest(".hero-shot");
      if (!shot || e.pointerType !== "mouse") return leave();
      const box = shot.getBoundingClientRect();
      mouse.x = e.clientX - box.left;
      mouse.y = e.clientY - box.top;
      if (!inside && radius < 1) trail.forEach((p) => Object.assign(p, mouse));
      inside = true;
      if (!opening) show(next());
      if (!frame) frame = requestAnimationFrame(step);
    };
    const leave = () => {
      inside = false;
    };
    const click = (e: MouseEvent) => {
      const img = figures[peek]?.querySelector("img");
      if (inside && (e.target as HTMLElement).closest(".hero-shot") && img?.complete) opening = true;
    };
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerleave", leave);
    stage.addEventListener("click", click);
    return () => {
      cancelAnimationFrame(frame);
      show(-1);
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerleave", leave);
      stage.removeEventListener("click", click);
    };
  }, []);

  return <span ref={ref} className="hero-lens" aria-hidden="true" />;
}
