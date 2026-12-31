"use client";
import { useEffect, useRef } from "react";

const CELL = 18;
const LEVELS = [-1.2, -0.7, -0.2, 0.3, 0.8, 1.3];

/** Slow contour lines, like a map of the gorge. Decoration only: it draws while on screen, and stands still for reduced motion. */
export default function Contours() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last = 0;
    let clock = 0;
    let visible = false;
    let cols = 0;
    let rows = 0;
    let field = new Float32Array(0);

    const draw = () => {
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const u = x * CELL * 0.0042;
          const v = y * CELL * 0.0042;
          field[y * cols + x] =
            Math.sin(u * 1.1 + Math.sin(v * 0.9 + clock) * 1.3) + Math.cos(v * 1.3 - clock * 0.7 + Math.sin(u * 0.7 - clock * 0.5) * 1.6);
        }
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.beginPath();
      for (const level of LEVELS) {
        for (let y = 0; y < rows - 1; y++) {
          for (let x = 0; x < cols - 1; x++) {
            const i = y * cols + x;
            const a = field[i] - level;
            const b = field[i + 1] - level;
            const c = field[i + cols + 1] - level;
            const d = field[i + cols] - level;
            // Each cell edge the line crosses gives one point; two points make a segment.
            let started = false;
            const point = (px: number, py: number) => {
              if (started) ctx.lineTo(px * CELL, py * CELL);
              else ctx.moveTo(px * CELL, py * CELL);
              started = !started;
            };
            if (a > 0 !== b > 0) point(x + a / (a - b), y);
            if (b > 0 !== c > 0) point(x + 1, y + b / (b - c));
            if (c > 0 !== d > 0) point(x + d / (d - c), y + 1);
            if (d > 0 !== a > 0) point(x, y + a / (a - d));
          }
        }
      }
      ctx.stroke();
    };
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < 33) return;
      clock += Math.min(now - last, 100) * 0.00012;
      last = now;
      draw();
    };
    const run = () => {
      cancelAnimationFrame(frame);
      if (visible && !still.matches) frame = requestAnimationFrame(tick);
    };
    const resize = new ResizeObserver(() => {
      const scale = Math.min(devicePixelRatio, 1.5);
      canvas.width = canvas.clientWidth * scale;
      canvas.height = canvas.clientHeight * scale;
      ctx.scale(scale, scale);
      ctx.strokeStyle = getComputedStyle(canvas).color;
      ctx.lineWidth = 1;
      cols = Math.ceil(canvas.clientWidth / CELL) + 2;
      rows = Math.ceil(canvas.clientHeight / CELL) + 2;
      field = new Float32Array(cols * rows);
      draw();
    });
    const watch = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      run();
    });
    resize.observe(canvas);
    watch.observe(canvas);
    still.addEventListener("change", run);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      watch.disconnect();
      still.removeEventListener("change", run);
    };
  }, []);

  return <canvas ref={ref} className="contours" aria-hidden="true" />;
}
