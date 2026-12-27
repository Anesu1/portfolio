"use client";
import { useState } from "react";
import type { SearchDay } from "../lib/data";

const DAY = 86400000;
const at = (iso: string) => Date.parse(iso + "T00:00:00Z") / DAY;
const short = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(iso + "T00:00:00Z"));

/** Daily impressions for one site. Every row shares the same dates; each has its own height scale. */
export default function SearchChart({ name, days, from, to }: { name: string; days: SearchDay[]; from: string; to: string }) {
  const [hit, setHit] = useState<SearchDay | null>(null);
  const start = at(from);
  const span = at(to) - start;
  const peak = days.reduce((a, b) => (b[2] > a[2] ? b : a));
  const x = (iso: string) => ((at(iso) - start) / span) * 1000;
  const y = (n: number) => 60 - (n / peak[2]) * 54;

  // Break the line where the exports leave a gap, instead of drawing across it.
  const runs: SearchDay[][] = [];
  days.forEach((d, i) => {
    if (i && at(d[0]) - at(days[i - 1][0]) === 1) runs[runs.length - 1].push(d);
    else runs.push([d]);
  });
  const shown = hit ?? peak;

  return (
    <div className="chart">
      <svg
        viewBox="0 0 1000 62"
        preserveAspectRatio="none"
        role="img"
        aria-label={`${name}: daily Google impressions from ${short(days[0][0])} to ${short(days[days.length - 1][0])}, highest ${peak[2]} on ${short(peak[0])}`}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const day = start + ((e.clientX - r.left) / r.width) * span;
          setHit(days.reduce((a, b) => (Math.abs(at(b[0]) - day) < Math.abs(at(a[0]) - day) ? b : a)));
        }}
        onPointerLeave={() => setHit(null)}
      >
        <line x1="0" x2="1000" y1="60.5" y2="60.5" className="chart-base" />
        {runs.map((run) => {
          const line = run.map((d) => `${x(d[0]).toFixed(1)},${y(d[2]).toFixed(1)}`).join(" L");
          return (
            <g key={run[0][0]}>
              <path className="chart-area" d={`M${x(run[0][0]).toFixed(1)},60 L${line} L${x(run[run.length - 1][0]).toFixed(1)},60Z`} />
              <path className="chart-line" d={`M${line}`} />
            </g>
          );
        })}
        {hit && <line className="chart-cursor" x1={x(hit[0])} x2={x(hit[0])} y1="0" y2="60" />}
      </svg>
      <span className="chart-note">
        {hit
          ? `${short(shown[0])}: ${shown[2].toLocaleString("en-GB")} seen, ${shown[1]} clicked`
          : `Best day: ${shown[2].toLocaleString("en-GB")} on ${short(shown[0])}`}
      </span>
    </div>
  );
}
