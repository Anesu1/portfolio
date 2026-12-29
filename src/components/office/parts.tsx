"use client";
import type { ReactNode } from "react";
import type { Collection, Rec } from "../../office/types";
import { useOffice } from "./context";
import { forms } from "./fields";

export const Page = ({ title, intro, actions, children }: { title: string; intro?: ReactNode; actions?: ReactNode; children: ReactNode }) => (
  <>
    <header className="page-top">
      <div><h1>{title}</h1>{intro && <p>{intro}</p>}</div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
    {children}
  </>
);
export const Section = ({ title, note, action, children, id }: { title: string; note?: ReactNode; action?: ReactNode; children: ReactNode; id?: string }) => (
  <section className="block" id={id}>
    <header><h2>{title}</h2>{action}</header>
    {note && <p className="note">{note}</p>}
    {children}
  </section>
);
export const Stats = ({ items }: { items: [string, ReactNode, ReactNode?][] }) => (
  <dl className="stats">{items.map(([k, v, s]) => <div key={k}><dt>{k}</dt><dd>{v}{s && <small>{s}</small>}</dd></div>)}</dl>
);
const MARK = { good: "✓", watch: "!", act: "▲", none: "–" };
export const Status = ({ tone, children }: { tone: keyof typeof MARK; children: ReactNode }) => <span className={`status ${tone}`}><i aria-hidden="true">{MARK[tone]}</i>{children}</span>;

export function Add({ to, preset, label }: { to: Collection; preset?: object; label?: string }) {
  const { edit } = useOffice();
  const one = forms[to]!.one;
  return <button type="button" className="btn small" onClick={() => edit(to, null, preset)}>{label ?? `Add ${/^[aeiou]/.test(one) ? "an" : "a"} ${one}`}</button>;
}

export type Column = { head: string; num?: boolean; cell: (r: Rec<any>) => ReactNode };
/** A table of records. The first column opens the record. */
export function Records({ of, rows, columns, empty }: { of: Collection; rows: Rec<any>[]; columns: Column[]; empty: string }) {
  const { edit } = useOffice();
  if (!rows.length) return <p className="empty">{empty}</p>;
  return (
    <Table head={columns.map((c) => [c.head, c.num])}>
      {rows.map((r) => (
        <tr key={r.id}>
          {columns.map((c, i) => i ? <td key={c.head} data-label={c.head} className={c.num ? "num" : undefined}>{c.cell(r)}</td> : <th key={c.head} scope="row"><button type="button" className="row" onClick={() => edit(of, r)}>{c.cell(r)}</button></th>)}
        </tr>
      ))}
    </Table>
  );
}
export const Table = ({ head, children, foot }: { head: [string, boolean?][]; children: ReactNode; foot?: ReactNode }) => (
  <div className="scroll"><table className="records">
    <thead><tr>{head.map(([h, n]) => <th key={h} scope="col" className={n ? "num" : undefined}>{h}</th>)}</tr></thead>
    <tbody>{children}</tbody>
    {foot && <tfoot>{foot}</tfoot>}
  </table></div>
);
export const byDate = <T extends { data: { date: string }; createdAt: string }>(rows: T[]) => rows.slice().sort((a, b) => b.data.date.localeCompare(a.data.date) || b.createdAt.localeCompare(a.createdAt));
