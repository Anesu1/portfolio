"use client";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { usd } from "./context";

export const BLUE = "#2a62b0", GOLD = "#b8860b", VIOLET = "#7a4fc0";
export type Series = { name: string; color: string; values: (number | null)[]; dash?: boolean };

const short = (n: number) => {
  const a = Math.abs(n), s = n < 0 ? "−" : "";
  return a >= 1e6 ? `${s}$${+(a / 1e6).toFixed(1)}m` : a >= 1e4 ? `${s}$${+(a / 1e3).toFixed(1)}k` : `${s}$${a.toLocaleString("en-US", { maximumFractionDigits: a < 10 ? 2 : 0 })}`;
};
function scale(values: number[]) {
  const lo = Math.min(0, ...values), hi = Math.max(0, ...values);
  const raw = (hi - lo || 1) / 4;
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw)!;
  const min = Math.floor(lo / step) * step, max = Math.ceil(hi / step) * step || step;
  return { min, max, ticks: Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => min + i * step) };
}

export function Figure({ title, note, legend, table, children }: { title: string; note?: ReactNode; legend?: Series[]; table?: { head: string[]; rows: (string | number)[][] }; children: ReactNode }) {
  return (
    <figure className="figure">
      <figcaption>
        <h3>{title}</h3>
        {note && <p>{note}</p>}
      </figcaption>
      {legend && legend.length > 1 && (
        <ul className="legend">
          {legend.map((s) => <li key={s.name}><svg width="22" height="12" aria-hidden="true"><line x1="1" x2="21" y1="6" y2="6" stroke={s.color} strokeWidth="3" strokeDasharray={s.dash ? "5 4" : undefined} /></svg>{s.name}</li>)}
        </ul>
      )}
      {children}
      {table && table.rows.length > 0 && (
        <details className="chart-table">
          <summary>Show the figures</summary>
          <div className="scroll" tabIndex={0} role="region" aria-label={`${title}, figures`}>
            <table>
              <thead><tr>{table.head.map((h, i) => <th key={h} scope="col" className={i ? "num" : undefined}>{h}</th>)}</tr></thead>
              <tbody>{table.rows.map((r) => <tr key={r[0]}>{r.map((c, i) => (i ? <td key={i} className="num">{c}</td> : <th key={i} scope="row">{c}</th>))}</tr>)}</tbody>
            </table>
          </div>
        </details>
      )}
    </figure>
  );
}

/** Lines or grouped bars over the same labels, on one dollar axis. */
export function Plot({ title, note, labels, series, kind = "line", height = 260 }: { title: string; note?: ReactNode; labels: string[]; series: Series[]; kind?: "line" | "bars"; height?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  const [at, setAt] = useState<number | null>(null);
  const id = useId();
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setWidth(Math.max(240, e.contentRect.width)));
    o.observe(box.current!);
    return () => o.disconnect();
  }, []);
  const { min, max, ticks } = scale(series.flatMap((s) => s.values.filter((v): v is number => v !== null)));
  const L = Math.max(...ticks.map((t) => short(t).length)) * 9.6 + 12, T = 12, B = 30, R = 14;
  const w = width - L - R, h = height - T - B, n = labels.length;
  const slot = w / n;
  const x = (i: number) => (kind === "bars" ? L + slot * (i + 0.5) : n === 1 ? L + w / 2 : L + (w * i) / (n - 1));
  const y = (v: number) => T + h - ((v - min) / (max - min)) * h;
  const every = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(w / 78))));
  const bar = Math.min(24, (slot * 0.7) / series.length - 2);
  const move = (px: number) => setAt(Math.max(0, Math.min(n - 1, kind === "bars" ? Math.floor((px - L) / slot) : Math.round(((px - L) / w) * (n - 1)))));
  const key = (e: KeyboardEvent) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) (e.preventDefault(), setAt((a) => Math.max(0, Math.min(n - 1, (a ?? (d > 0 ? -1 : n)) + d))));
    if (e.key === "Escape") setAt(null);
  };
  const path = (vs: (number | null)[]) => {
    let pen = false;
    return vs.map((v, i) => { if (v === null) { pen = false; return ""; } const c = `${pen ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`; pen = true; return c; }).join("");
  };
  const column = (cx: number, v: number) => {
    const a = y(0), b = y(v), r = Math.min(4, bar / 2, Math.abs(a - b)), s = b < a ? 1 : -1, l = cx - bar / 2, e = cx + bar / 2;
    return `M${l} ${a}V${b + s * r}Q${l} ${b} ${l + r} ${b}H${e - r}Q${e} ${b} ${e} ${b + s * r}V${a}Z`;
  };
  const say = (i: number) => `${labels[i]}: ${series.map((s) => `${s.name} ${usd(s.values[i])}`).join(", ")}`;
  return (
    <Figure title={title} note={note} legend={series} table={{ head: ["", ...series.map((s) => s.name)], rows: labels.map((l, i) => [l, ...series.map((s) => usd(s.values[i]))]) }}>
      <div ref={box} className="plot">
        <svg width={width} height={height} role="img" tabIndex={0} aria-label={`${title}. Use the left and right arrow keys to read each point.`} onKeyDown={key} onBlur={() => setAt(null)} onPointerMove={(e) => move(e.clientX - e.currentTarget.getBoundingClientRect().left)} onPointerDown={(e) => move(e.clientX - e.currentTarget.getBoundingClientRect().left)} onPointerLeave={() => setAt(null)}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={L} x2={width - R} y1={y(t)} y2={y(t)} className={t === 0 ? "base" : "grid"} />
              <text x={L - 8} y={y(t) + 5} textAnchor="end">{short(t)}</text>
            </g>
          ))}
          {labels.map((l, i) => (n - 1 - i) % every === 0 && <text key={i} x={Math.min(x(i), width - 26)} y={height - 6} textAnchor="middle">{l}</text>)}
          {at !== null && (kind === "bars" ? <rect x={L + slot * at} y={T} width={slot} height={h} className="hover" /> : <line x1={x(at)} x2={x(at)} y1={T} y2={T + h} className="cross" />)}
          {series.map((s, k) =>
            kind === "bars" ? (
              s.values.map((v, i) => v ? <path key={i} d={column(x(i) + (k - (series.length - 1) / 2) * (bar + 2), v)} fill={s.color} /> : null)
            ) : (
              <g key={s.name}>
                <path d={path(s.values)} fill="none" stroke={s.color} strokeWidth={s.dash ? 1.5 : 2} strokeDasharray={s.dash ? "5 4" : undefined} strokeLinejoin="round" />
                {n === 1 && s.values[0] !== null && <circle cx={x(0)} cy={y(s.values[0])} r="5" fill={s.color} />}
                {at !== null && s.values[at] !== null && <circle cx={x(at)} cy={y(s.values[at]!)} r="5" fill={s.color} stroke="#fff" strokeWidth="2" />}
              </g>
            ),
          )}
        </svg>
        {at !== null && (
          <div className="tip" style={x(at) > width / 2 ? { right: width - x(at) + 12 } : { left: x(at) + 12 }} aria-hidden="true">
            <b>{labels[at]}</b>
            {series.map((s) => <span key={s.name}><i style={{ background: s.color }} />{s.name}<em>{usd(s.values[at])}</em></span>)}
          </div>
        )}
        <p id={id} className="sr" aria-live="polite">{at !== null ? say(at) : ""}</p>
      </div>
    </Figure>
  );
}

export type Row = { label: string; pct: number; usd?: number; min?: number | null; target?: number | null; max?: number | null; flag?: string };
/** Shares of a whole. The band is the allowed range, and the tick is the target. */
export function ShareBars({ title, note, rows }: { title: string; note?: ReactNode; rows: Row[] }) {
  const ranged = rows.some((r) => r.target != null || r.min != null || r.max != null);
  return (
    <Figure title={title} note={note}>
      <ul className="shares">
        {rows.map((r) => (
          <li key={r.label}>
            <span className="share-name">{r.label}{r.flag && <b className="flag">{r.flag}</b>}</span>
            <span className="share-value">{r.pct.toFixed(1)}%{r.usd !== undefined && <small>{usd(r.usd, true)}</small>}</span>
            <span className="track" aria-hidden="true">
              {(r.min != null || r.max != null) && <i className="band" style={{ left: `${r.min ?? 0}%`, width: `${(r.max ?? 100) - (r.min ?? 0)}%` }} />}
              <i className="fill" style={{ width: `${Math.min(100, r.pct)}%` }} />
              {r.target != null && <i className="target" style={{ left: `${r.target}%` }} />}
            </span>
            {ranged && <small className="range">{r.target != null || r.min != null || r.max != null ? `Target ${r.target ?? "not set"}${r.target != null ? "%" : ""}, range ${r.min ?? 0}–${r.max ?? 100}%` : "No target set"}</small>}
          </li>
        ))}
      </ul>
    </Figure>
  );
}
