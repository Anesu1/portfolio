"use client";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { rateOn } from "../../office/money";
import { FROZEN, schemas, settingsOf, SINGLE, type Collection, type Rec } from "../../office/types";
import { call, day, money, newId, useOffice, type Item } from "./context";
import { currencyOf, EXPENSE, forms, INCOME, type Field } from "./fields";

const LINKS: Partial<Record<Collection, [Collection, string][]>> = {
  holding: [["trade", "holdingId"]],
  debt: [["debtPayment", "debtId"]],
  platform: [["holding", "platformId"]],
};
const START: Partial<Record<Collection, object>> = {
  account: { purpose: "everyday", kind: "bank", currency: "USD" }, valuation: { source: "manual", evidence: "estimated" }, platform: { access: "unchecked", country: "" },
  holding: { category: "etf", market: "international", currency: "USD", platformId: "" }, trade: { type: "buy", evidence: "estimated", fees: 0 }, contribution: { currency: "USD", destination: "invested" },
  debt: { currency: "USD", category: "loan" }, goal: { currency: "USD", priority: "medium", measure: "manual" }, flow: { kind: "expense", currency: "USD", recurring: false, evidence: "estimated" },
  decision: { verdict: "invest", currency: "USD", deviation: false }, review: { kind: "monthly", followed: "yes" }, fx: { currency: "ZWG", kind: "official" }, inflation: { currency: "ZWG" },
};
const DATED: Collection[] = ["valuation", "trade", "contribution", "debtPayment", "flow", "decision", "review", "fx", "inflation", "benchmark"];

/** What was typed, turned into what the schema expects. */
function read(fields: Field[], v: Record<string, any>) {
  const out: Record<string, unknown> = { ...v };
  for (const f of fields) {
    const x = v[f.key];
    if (f.type === "number") {
      const s = String(x ?? "").replace(/[,\s$]/g, "");
      out[f.key] = s === "" ? (f.key === "fees" ? 0 : null) : Number(s);
    } else if (f.optional && x === "" && ["date", "currency"].includes(f.type)) out[f.key] = null;
    else if (f.key === "payFrequency" && x === "") out[f.key] = null;
  }
  return out;
}
const explain = (message: string, value: unknown) => (value === null || value === undefined || value === "" ? "Fill this in" : typeof value === "number" && Number.isNaN(value) ? "Enter a number" : /^(Invalid|Too|Expected)/.test(message) ? "Check this" : message);

export function Input({ f, value, set, error, disabled }: { f: Field; value: any; set: (v: any) => void; error?: string; disabled?: boolean }) {
  const { book } = useOffice();
  const id = `f-${f.key}`;
  const about = [f.hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  const common = { id, disabled, "aria-describedby": about, "aria-invalid": error ? true : undefined };
  const options = typeof f.options === "function" ? f.options(book) : f.options;
  if (f.type === "check")
    return <label className="check"><input type="checkbox" id={id} checked={!!value} disabled={disabled} onChange={(e) => set(e.target.checked)} />{f.label}</label>;
  return (
    <div className={`field ${f.type === "long" ? "wide" : ""}`}>
      <label htmlFor={id}>{f.label}{f.optional && !f.quiet && <small> (optional)</small>}</label>
      {f.hint && <p id={`${id}-hint`} className="hint">{f.hint}</p>}
      {f.type === "select" ? (
        <select {...common} value={value ?? ""} onChange={(e) => set(e.target.value)}>
          {options!.length === 0 || (!options!.some(([k]) => k === (value ?? "")) && <option value="" disabled>Choose one</option>)}
          {options!.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      ) : f.type === "currency" ? (
        <select {...common} value={value ?? ""} onChange={(e) => set(e.target.value)}>
          {f.optional && <option value="">Not recorded</option>}
          {[...new Set([...settingsOf(book).currencies, ...(value ? [value] : [])])].map((c) => <option key={c}>{c}</option>)}
        </select>
      ) : f.type === "long" ? (
        <textarea {...common} rows={3} value={value ?? ""} onChange={(e) => set(e.target.value)} />
      ) : (
        <>
          <input {...common} type={f.type === "date" ? "date" : "text"} inputMode={f.type === "number" ? "decimal" : undefined} autoComplete="off" list={f.suggest ? `${id}-list` : undefined} value={value ?? ""} onChange={(e) => set(e.target.value)} />
          {f.suggest && <datalist id={`${id}-list`}>{f.suggest.map((s) => <option key={s} value={s} />)}</datalist>}
        </>
      )}
      {error && <p id={`${id}-error`} className="error">{error}</p>}
    </div>
  );
}

const BALANCE: Field[] = [
  { key: "$amount", label: "Balance or value today", type: "number", optional: true, hint: "Leave it blank if you’re not sure. It’ll show as missing, not as zero." },
  { key: "$evidence", label: "How sure are you of this figure?", type: "select", options: [["estimated", "It’s an estimate"], ["verified", "Checked against a statement"]], when: (v) => String(v.$amount ?? "") !== "" },
];

/** One form for every kind of record, checked by the same rules the server uses. */
export function RecordForm({ collection, rec, preset, only, onDone, inline }: { collection: Collection; rec?: Rec<any> | null; preset?: object; only?: string[]; onDone: () => void; inline?: boolean }) {
  const { book, today, save } = useOffice();
  const config = forms[collection]!;
  const single = SINGLE.includes(collection);
  const withBalance = !rec && (collection === "account" || collection === "debt");
  const all = useMemo(() => {
    const fs = [...config.fields.filter((f) => !only || only.includes(f.key)), ...(withBalance ? BALANCE.map((f) => (f.key === "$amount" && collection === "debt" ? { ...f, label: "Amount you owe today" } : f)) : [])].map((f) => (single ? { ...f, quiet: true } : f));
    return fs;
  }, [config, only, withBalance, single, collection]);
  const [v, setV] = useState<Record<string, any>>(() => ({ ...(single && !rec ? settingsOf(book) : {}), $evidence: "estimated", ...START[collection], ...(DATED.includes(collection) && { date: today }), ...rec?.data, ...preset }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [reason, setReason] = useState("");
  const [state, setState] = useState<"" | "saving" | "saved">("");
  const [problem, setProblem] = useState("");
  const [remove, setRemove] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const shown = all.filter((f) => !f.when || f.when(v, book)).map((f) => (f.key === "category" && collection === "flow" ? { ...f, suggest: v.kind === "income" ? INCOME : EXPENSE } : f));
  const linked = rec ? (LINKS[collection] ?? []).flatMap(([c, k]) => book[c].filter((r) => (r.data as any)[k] === rec.id)) : [];

  const run = async (items: Item[], why: string) => {
    setState("saving");
    setProblem("");
    try {
      await save(items, why);
      setState("saved");
      onDone();
    } catch (e) {
      setState("");
      setProblem((e as Error).message);
    }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const data = read(all, v);
    // Every transaction keeps the rate it was converted at, and the date of that rate.
    if ("perUsd" in schemas[collection].shape && data.date) {
      const cur = currencyOf(collection, data, book);
      const typed = data.perUsd as number | null;
      const found = cur === "USD" ? null : typed ? null : rateOn(book, cur, data.date as string);
      data.perUsd = cur === "USD" ? null : (typed ?? found?.rate ?? null);
      data.fxDate = cur === "USD" ? null : typed ? (typed === rec?.data.perUsd && data.date === rec?.data.date ? rec?.data.fxDate : data.date) : (found?.date ?? null);
    }
    const hidden = config.fields.filter((f) => f.when && !f.when(v, book)).map((f) => f.key);
    for (const k of hidden) if (["units", "price", "amount", "current", "checkedOn"].includes(k)) data[k] = null;
    if (collection === "review" && !rec) Object.assign(data, preset);
    const parsed = schemas[collection].safeParse(data);
    const bad: Record<string, string> = {};
    if (!parsed.success) for (const i of parsed.error.issues) bad[String(i.path[0])] ??= explain(i.message, data[String(i.path[0])]);
    if (Number.isNaN(data.$amount) || Number(data.$amount) < 0) bad.$amount = "Enter a number";
    setErrors(bad);
    if (Object.keys(bad).length) {
      setTimeout(() => form.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus());
      return setProblem(Object.keys(bad).some((k) => shown.some((f) => f.key === k)) ? "Check the marked answers." : Object.values(bad)[0]);
    }
    const id = rec?.id ?? (single ? "main" : newId());
    const items: Item[] = [{ collection, id, version: rec?.version, data: parsed.data }];
    if (withBalance && data.$amount !== null && data.$amount !== undefined) items.push({ collection: "valuation", id: newId(), data: { subjectId: id, date: today, amount: data.$amount, evidence: v.$evidence } });
    void run(items, reason);
  };
  const locked = rec && FROZEN.includes(collection);
  return (
    <form ref={form} onSubmit={submit} noValidate className="record-form">
      <div className="fields">
        {shown.map((f) => <Input key={f.key} f={f} value={v[f.key]} error={errors[f.key]} set={(x) => { setV((o) => ({ ...o, [f.key]: x })); setState(""); }} />)}
        {rec && !single && <Input f={{ key: "$reason", label: "Why are you changing it?", type: "text", optional: true, hint: "Kept in the history." }} value={reason} set={setReason} />}
      </div>
      {problem && <p className="error" role="alert">{problem}</p>}
      <div className="form-actions">
        {!locked && <button className="btn" disabled={state === "saving"}>{state === "saving" ? "Saving…" : inline ? "Save" : rec && !single ? "Save changes" : `Save ${config.one}`}</button>}
        {inline && state === "saved" && <span role="status">Saved</span>}
        {rec && !single && (linked.length ? <p className="hint">To remove this, first remove the {linked.length} {linked.length === 1 ? "record" : "records"} that use it.</p>
          : remove ? <span className="confirm">Remove it? The history keeps a copy. <button type="button" className="btn danger" onClick={() => void run([{ collection, id: rec.id, version: rec.version, void: true }], reason)}>Remove</button><button type="button" className="link" onClick={() => setRemove(false)}>Keep it</button></span>
          : <button type="button" className="link" onClick={() => setRemove(true)}>Remove</button>)}
      </div>
      {rec && !inline && <History collection={collection} rec={rec} />}
    </form>
  );
}

function History({ collection, rec }: { collection: Collection; rec: Rec<any> }) {
  const [rows, setRows] = useState<any[] | null>(null);
  const load = () => { if (!rows) call(`history?collection=${collection}&id=${rec.id}`).then((r) => setRows(r.history), () => setRows([])); };
  const labels = Object.fromEntries((forms[collection]?.fields ?? []).map((f) => [f.key, f.label]));
  return (
    <details className="versions" onToggle={load}>
      <summary>History</summary>
      {!rows ? <p>Loading…</p> : (
        <ol>
          {rows.map((r, i) => {
            const before = rows[i + 1]?.data;
            const changed = before ? Object.keys(r.data).filter((k) => JSON.stringify(r.data[k]) !== JSON.stringify(before[k])) : [];
            return (
              <li key={r.seq}>
                <b>{r.version === 1 ? "Added" : r.voided ? "Removed" : "Changed"}</b> {new Date(r.at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
                {r.reason && <p>{r.reason}</p>}
                {changed.map((k) => <p key={k}>{labels[k] ?? k}: {String(before[k] ?? "blank")} → {String(r.data[k] ?? "blank")}</p>)}
              </li>
            );
          })}
        </ol>
      )}
    </details>
  );
}

export function Dialog({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current!.showModal(); }, []);
  return (
    <dialog ref={ref} className={wide ? "wide" : undefined} onClose={onClose} aria-labelledby="dialog-title">
      <header><h2 id="dialog-title">{title}</h2><button type="button" className="link" onClick={() => ref.current!.close()}>Close</button></header>
      {children}
    </dialog>
  );
}

/** Puts today's figure on everything you own or owe in one go. */
export function UpdateValues({ onDone }: { onDone: () => void }) {
  const { book, today, save } = useOffice();
  const rows = [
    ...book.account.map((a) => ({ id: a.id, name: a.data.name, currency: a.data.currency, what: "Balance" })),
    ...book.holding.map((h) => ({ id: h.id, name: h.data.name, currency: h.data.currency, what: "Price per unit" })),
    ...book.debt.map((d) => ({ id: d.id, name: d.data.name, currency: d.data.currency, what: "Amount owed" })),
  ];
  const last = (id: string) => book.valuation.filter((v) => v.data.subjectId === id).sort((a, b) => a.data.date.localeCompare(b.data.date) || a.createdAt.localeCompare(b.createdAt)).at(-1);
  const [v, setV] = useState<Record<string, string>>({});
  const [date, setDate] = useState(today);
  const [sure, setSure] = useState("estimated");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const filled = rows.map((r) => [r, (v[r.id] ?? "").replace(/[,\s$]/g, "")] as const).filter(([, s]) => s !== "");
    const wrong = filled.find(([, s]) => !(Number(s) >= 0));
    if (wrong) return setProblem(`Check the figure for ${wrong[0].name}.`);
    if (!filled.length) return setProblem("Fill in at least one figure.");
    if (!date || date > today) return setProblem("Use today’s date or an earlier one.");
    setBusy(true);
    try {
      await save(filled.map(([r, s]) => ({ collection: "valuation", id: newId(), data: { subjectId: r.id, date, amount: Number(s), evidence: sure } })));
      onDone();
    } catch (x) {
      setProblem((x as Error).message);
      setBusy(false);
    }
  };
  if (!rows.length) return <p>Add an account, investment or debt first.</p>;
  return (
    <form onSubmit={submit} noValidate className="record-form">
      <p>Fill in only what you’ve checked. Blank rows keep their last figure.</p>
      <div className="fields">
        <Input f={{ key: "vdate", label: "Date of these figures", type: "date" }} value={date} set={setDate} />
        <Input f={{ key: "vsure", label: "How sure are you of them?", type: "select", options: [["estimated", "They’re estimates"], ["verified", "Checked against statements"]] }} value={sure} set={setSure} />
      </div>
      <ul className="values">
        {rows.map((r) => {
          const l = last(r.id);
          return (
            <li key={r.id}>
              <label htmlFor={`val-${r.id}`}>{r.name}<small>{r.what} in {r.currency}. {l ? `Last: ${money(l.data.amount, r.currency)} on ${day(l.data.date)}` : "Nothing recorded yet"}</small></label>
              <input id={`val-${r.id}`} inputMode="decimal" autoComplete="off" value={v[r.id] ?? ""} onChange={(e) => setV((o) => ({ ...o, [r.id]: e.target.value }))} />
            </li>
          );
        })}
      </ul>
      {problem && <p className="error" role="alert">{problem}</p>}
      <div className="form-actions"><button className="btn" disabled={busy}>{busy ? "Saving…" : "Save values"}</button></div>
    </form>
  );
}
