"use client";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { Day } from "../lib/data";

// The year as a waterfall. One column per day (per week on narrow screens); a column reaches
// further down the more was done that day. On top of it the canvas drops exactly one drop per
// contribution. Without JavaScript or with reduced motion the columns alone still tell the story.

const LIP = 7; // percent of the height taken by the rock edge

type Column = { from: string; to: string; count: number };

const toWeeks = (days: Day[]): Column[] => {
  const out: Column[] = [];
  for (let i = 0; i < days.length; i += 7) {
    const week = days.slice(i, i + 7);
    out.push({ from: week[0][0], to: week[week.length - 1][0], count: week.reduce((n, d) => n + d[1], 0) });
  }
  return out;
};
const toDays = (days: Day[]): Column[] => days.map(([d, count]) => ({ from: d, to: d, count }));

const reach = (count: number, max: number) => (count === 0 ? 0 : 0.26 + 0.74 * Math.sqrt(count / max));

const fmt = (iso: string, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { ...o, timeZone: "UTC" }).format(new Date(iso + "T00:00:00Z"));

const label = (c: Column) => {
  const n = `${c.count === 0 ? "No" : c.count} ${c.count === 1 ? "contribution" : "contributions"}`;
  return c.from === c.to
    ? `${fmt(c.from, { weekday: "long", day: "numeric", month: "long" })}: ${n.toLowerCase()}`
    : `${fmt(c.from, { day: "numeric", month: "short" })} to ${fmt(c.to, { day: "numeric", month: "short" })}: ${n.toLowerCase()}`;
};

// A fixed, repeatable rock edge.
const edge = (seed: number) => {
  let s = seed;
  const next = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const pts = ["0,0", "100,0"];
  for (let x = 100; x >= 0; x -= 1.6) pts.push(`${x.toFixed(1)},${(LIP - 3 + next() * 3.4).toFixed(2)}`);
  pts.push(`0,${LIP - 2}`);
  return pts.join(" ");
};
const EDGE = edge(7);

function Columns({ columns, id }: { columns: Column[]; id: string }) {
  const max = Math.max(...columns.map((c) => c.count), 1);
  return (
    <svg className={`falls-columns falls-${id}`} viewBox={`0 0 ${columns.length} 100`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={`water-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".92" />
          <stop offset=".55" stopColor="#fff" stopOpacity=".5" />
          <stop offset="1" stopColor="#fff" stopOpacity=".06" />
        </linearGradient>
      </defs>
      {columns.map((c, i) =>
        c.count ? (
          <rect key={c.from} x={i + 0.12} y={LIP - 3} width={0.76} height={reach(c.count, max) * (103 - LIP)} fill={`url(#water-${id})`} />
        ) : null,
      )}
    </svg>
  );
}

export default function Falls({ days, total }: { days: Day[]; total: number }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pointer = useRef(-1);
  const [narrow, setNarrow] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const [running, setRunning] = useState(true);
  const [canMove, setCanMove] = useState(false);

  const columns = narrow ? toWeeks(days) : toDays(days);

  useEffect(() => {
    const small = matchMedia("(max-width: 760px)");
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const read = () => {
      setNarrow(small.matches);
      setCanMove(!calm.matches);
      setActive(null);
    };
    read();
    small.addEventListener("change", read);
    calm.addEventListener("change", read);
    return () => {
      small.removeEventListener("change", read);
      calm.removeEventListener("change", read);
    };
  }, []);

  useEffect(() => {
    const el = canvas.current;
    const host = box.current;
    const ctx = el?.getContext("2d");
    if (!el || !host || !ctx || !canMove) return;
    const cols = narrow ? toWeeks(days) : toDays(days);
    const max = Math.max(...cols.map((c) => c.count), 1);
    let w = 0;
    let h = 0;
    const size = () => {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      w = host.clientWidth;
      h = host.clientHeight;
      el.width = w * dpr;
      el.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    const drops = cols.flatMap((c, i) =>
      Array.from({ length: c.count }, () => ({
        col: i + 0.15 + Math.random() * 0.7,
        end: reach(c.count, max),
        t: Math.random(),
        speed: 0.22 + Math.random() * 0.3,
        len: 10 + Math.random() * 26,
        push: 0,
      })),
    );
    let frame = 0;
    let last = 0;
    let visible = true;
    let ready = false; // true once the browser has been idle
    const step = narrow ? 32 : 0; // about 30 frames a second is enough on a phone
    const draw = (now: number) => {
      if (step && last && now - last < step) {
        frame = requestAnimationFrame(draw);
        return;
      }
      frame = 0;
      const dt = Math.min((now - (last || now)) / 1000, 0.05);
      last = now;
      ctx.clearRect(0, 0, w, h);
      const top = (h * (LIP - 2)) / 100;
      ctx.fillStyle = "#fff";
      for (const d of drops) {
        d.t += (d.speed * dt * (0.35 + d.t * 1.3)) / Math.max(d.end, 0.35);
        if (d.t > 1) d.t = 0;
        const x = (d.col / cols.length) * w;
        const gap = x - pointer.current;
        const target = pointer.current >= 0 && Math.abs(gap) < 46 ? Math.sign(gap || 1) * (46 - Math.abs(gap)) * 0.6 : 0;
        d.push += (target - d.push) * 0.12;
        const y = top + d.t * d.end * (h - top);
        ctx.globalAlpha = Math.min(1, d.t * 6) * (1 - d.t * 0.75);
        ctx.fillRect(x + d.push, y, 1.6, d.len * (0.4 + d.t));
      }
      ctx.globalAlpha = 1;
      if (running && visible) frame = requestAnimationFrame(draw);
    };
    const start = () => {
      if (ready && !frame && running && visible) {
        last = 0;
        frame = requestAnimationFrame(draw);
      }
    };
    const watch = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      start();
    });
    watch.observe(host);
    const resize = new ResizeObserver(size);
    resize.observe(host);
    const begin = () => {
      ready = true;
      start();
    };
    // Safari has no requestIdleCallback.
    const hasIdle = typeof requestIdleCallback === "function";
    const idle = hasIdle ? requestIdleCallback(begin, { timeout: 1500 }) : Number(setTimeout(begin, 300));
    return () => {
      if (hasIdle) cancelIdleCallback(idle);
      else clearTimeout(idle);
      cancelAnimationFrame(frame);
      watch.disconnect();
      resize.disconnect();
    };
  }, [days, narrow, running, canMove]);

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    pointer.current = e.clientX - r.left;
    setActive(Math.max(0, Math.min(columns.length - 1, Math.floor(((e.clientX - r.left) / r.width) * columns.length))));
  };
  const leave = (e?: PointerEvent) => {
    if (e?.pointerType === "touch") {
      pointer.current = -1; // keep the reading on screen after the finger lifts
      return;
    }
    pointer.current = -1;
    setActive(null);
  };
  const key = (e: KeyboardEvent) => {
    const at = active ?? columns.length - 1;
    const next = { ArrowLeft: at - 1, ArrowDown: at - 1, ArrowRight: at + 1, ArrowUp: at + 1, Home: 0, End: columns.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setActive(Math.max(0, Math.min(columns.length - 1, next)));
  };

  const months: { at: number; name: string }[] = [];
  days.forEach(([d], i) => {
    if (d.endsWith("-01")) months.push({ at: (i / days.length) * 100, name: fmt(d, { month: "short" }) });
  });
  const shown = active === null ? columns.length - 1 : Math.min(active, columns.length - 1);

  return (
    <div className="falls">
      <div className="falls-caption">
        <p className="falls-readout">
          {active === null ? `${total.toLocaleString("en-GB")} contributions on GitHub in the last 12 months. Every drop is one.` : label(columns[shown])}
        </p>
        {/* Always rendered so the caption's height doesn't change once the script runs. */}
        <button type="button" className="falls-pause" hidden={!canMove} onClick={() => setRunning((r) => !r)}>
          {running ? "Pause the water" : "Let it run"}
        </button>
      </div>
      <div
        ref={box}
        className="falls-water"
        role="slider"
        tabIndex={0}
        aria-label={`GitHub contributions by ${narrow ? "week" : "day"}, last 12 months`}
        aria-valuemin={0}
        aria-valuemax={columns.length - 1}
        aria-valuenow={shown}
        aria-valuetext={label(columns[shown])}
        onPointerMove={move}
        onPointerDown={move}
        onPointerLeave={leave}
        onBlur={() => leave()}
        onKeyDown={key}
      >
        <Columns columns={toDays(days)} id="days" />
        <Columns columns={toWeeks(days)} id="weeks" />
        <canvas ref={canvas} aria-hidden="true" />
        {active !== null && <span className="falls-marker" style={{ left: `${((shown + 0.5) / columns.length) * 100}%` }} />}
        <svg className="falls-edge" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polygon points={EDGE} />
        </svg>
        <div className="falls-mist" aria-hidden="true" />
        <div className="falls-months" aria-hidden="true">
          {months.map((m) => (
            <span key={m.at} style={{ left: `${m.at}%` }}>
              {m.name}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
