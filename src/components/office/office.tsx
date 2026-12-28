"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { collections, emptyBook, type Book, type Collection, type Rec } from "../../office/types";
import Logo from "../logo";
import { call, Office as Context, type Ctx, type Item } from "./context";
import { forms } from "./fields";
import { Dialog, RecordForm, UpdateValues } from "./form";
import { derive, newSalt } from "./keys";
import { Policy, Portfolio, Risk } from "./pages-invest";
import { Accounts, Cashflow, Contributions, Debts, Goals, Overview } from "./pages-money";
import { Decisions, Reports, Reviews, Settings, Start } from "./pages-record";

type State = { ready: boolean; signedIn: boolean; salt: string | null; twoStep: boolean };
const NAV: [string, [string, string][]][] = [
  ["", [["", "Overview"]]],
  ["Money", [["accounts", "Accounts"], ["cashflow", "Cash flow"], ["contributions", "Contributions"], ["debts", "Debts"]]],
  ["Investing", [["portfolio", "Portfolio"], ["goals", "Goals"], ["policy", "Policy"], ["risk", "Risk"]]],
  ["Record", [["decisions", "Decisions"], ["reviews", "Reviews"], ["reports", "Reports"], ["settings", "Settings"]]],
];
const localDay = () => new Date().toLocaleDateString("en-CA");

export default function Office() {
  const path = usePathname().replace(/^\/office\/?/, "");
  const [state, setState] = useState<State | null>(null);
  const [book, setBook] = useState<Book | null>(null);
  const [problem, setProblem] = useState("");
  const [today, setToday] = useState("");
  const [form, setForm] = useState<{ collection: Collection; rec?: Rec<any> | null; preset?: object; n: number } | null>(null);
  const [values, setValues] = useState(false);
  const [toast, setToast] = useState("");
  const [menu, setMenu] = useState(false);
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);

  const load = useCallback(async () => {
    const { records } = await call<{ records: (Rec<any> & { collection: Collection })[] }>("data");
    const b = emptyBook();
    for (const { collection, ...r } of records) if (collections.includes(collection)) (b[collection] as Rec<any>[]).push(r);
    setBook(b);
  }, []);
  const refresh = useCallback(async () => {
    try {
      setProblem("");
      const s = await call<State>("state");
      if (s.signedIn) await load();
      else setBook(null);
      setState(s);
    } catch (e) { setProblem((e as Error).message); }
  }, [load]);

  useEffect(() => {
    void refresh();
    const day = () => setToday(localDay());
    day();
    const out = () => { setBook(null); setForm(null); setValues(false); setState((s) => s && { ...s, signedIn: false }); };
    window.addEventListener("office-signed-out", out);
    window.addEventListener("focus", day);
    return () => { window.removeEventListener("office-signed-out", out); window.removeEventListener("focus", day); };
  }, [refresh]);
  useEffect(() => {
    setMenu(false);
    if (first.current) { first.current = false; return; }
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [path]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const save = useCallback(async (items: Item[], reason = "") => {
    const { saved } = await call<{ saved: (Rec<any> & { collection: Collection })[] }>("save", { items, reason });
    setBook((b) => {
      const next = { ...b! } as Record<Collection, Rec<any>[]>;
      for (const i of items) if (i.void) next[i.collection] = next[i.collection].filter((r) => r.id !== i.id);
      for (const { collection, ...r } of saved) {
        const old = next[collection].find((x) => x.id === r.id);
        next[collection] = old ? next[collection].map((x) => (x.id === r.id ? { ...r, createdAt: old.createdAt } : x)) : [...next[collection], r];
      }
      return next as unknown as Book;
    });
    setToast(items.some((i) => i.void) ? "Removed. The history keeps a copy." : "Saved");
  }, []);
  const ctx = useMemo<Ctx | null>(() => book && { book, today, save, edit: (collection, rec, preset) => setForm({ collection, rec, preset, n: Date.now() }), updateValues: () => setValues(true) }, [book, today, save]);

  if (problem) return <main className="gate"><Mark /><h1>The office didn’t open</h1><p>{problem}</p><button type="button" className="btn" onClick={() => void refresh()}>Try again</button></main>;
  if (!state || !today) return <main className="gate" aria-busy="true"><Mark /><p>Opening…</p></main>;
  if (!state.signedIn || !ctx) return <Gate state={state} done={refresh} />;

  const pages: Record<string, React.ReactNode> = {
    "": <Overview />, accounts: <Accounts />, cashflow: <Cashflow />, contributions: <Contributions />, debts: <Debts />, portfolio: <Portfolio />, goals: <Goals />, policy: <Policy />, risk: <Risk />,
    decisions: <Decisions />, reviews: <Reviews />, reports: <Reports />, start: <Start />, settings: <Settings twoStep={state.twoStep} salt={state.salt!} refresh={async () => setState(await call<State>("state"))} reload={load} />,
  };
  return (
    <Context.Provider value={ctx}>
      <a className="skip" href="#main">Skip to content</a>
      <div className="shell">
        <aside>
          <Link href="/office" className="brand"><Logo on="dark" /><span>Investment Office</span></Link>
          <button type="button" className="menu" aria-expanded={menu} aria-controls="nav" onClick={() => setMenu(!menu)}>Menu</button>
          <nav id="nav" aria-label="Office" className={menu ? "open" : undefined}>
            {NAV.map(([group, links]) => (
              <div key={group}>{group && <p>{group}</p>}<ul>{links.map(([to, label]) => <li key={to}><Link href={`/office${to && `/${to}`}`} aria-current={path === to ? "page" : undefined}>{label}</Link></li>)}</ul></div>
            ))}
            <button type="button" className="out" onClick={() => void call("logout", {}).finally(() => location.assign("/office"))}>Sign out</button>
          </nav>
        </aside>
        <main id="main" ref={main} tabIndex={-1}>{pages[path] ?? <h1>That page doesn’t exist</h1>}</main>
      </div>
      {form && <Dialog key={form.n} title={form.rec ? `Edit ${forms[form.collection]!.one}` : `Add ${/^[aeiou]/.test(forms[form.collection]!.one) ? "an" : "a"} ${forms[form.collection]!.one}`} onClose={() => setForm(null)}><RecordForm collection={form.collection} rec={form.rec} preset={form.preset} onDone={() => setForm(null)} /></Dialog>}
      {values && <Dialog title="Update values" onClose={() => setValues(false)}><UpdateValues onDone={() => setValues(false)} /></Dialog>}
      <p className={`toast ${toast ? "on" : ""}`} role="status">{toast}</p>
    </Context.Provider>
  );
}

const Mark = () => <p className="gate-mark"><Logo on="dark" /></p>;

function Gate({ state, done }: { state: State; done: () => Promise<void> }) {
  const [v, setV] = useState({ code: "", password: "", again: "", otp: "" });
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [otp, setOtp] = useState(false);
  const field = (key: keyof typeof v, label: string, more: object = {}, hint?: string) => <div className="field"><label htmlFor={key}>{label}</label>{hint && <p className="hint" id={`${key}-hint`}>{hint}</p>}<input id={key} name={key} required value={v[key]} aria-describedby={hint && `${key}-hint`} onChange={(e) => setV((o) => ({ ...o, [key]: e.target.value }))} {...more} /></div>;
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setProblem("");
    if (!state.ready && v.password.length < 12) return setProblem("Use at least 12 characters. A few unrelated words work well.");
    if (!state.ready && v.password !== v.again) return setProblem("The two passwords don’t match.");
    setBusy(true);
    try {
      if (state.ready) {
        const r = await call("login", { key: await derive(v.password, state.salt!), code: v.otp.trim() });
        if (r.needsCode) { setOtp(true); setBusy(false); return; }
      } else {
        const salt = newSalt();
        await call("setup", { code: v.code, salt, key: await derive(v.password, salt) });
      }
      await done();
    } catch (x) { setProblem((x as Error).message); }
    setBusy(false);
  };
  return (
    <main className="gate">
      <Mark />
      <h1>{state.ready ? "Sign in" : "Open your office"}</h1>
      <form onSubmit={submit}>
        <input type="text" name="username" autoComplete="username" defaultValue="Investment Office" hidden readOnly />
        {!state.ready && field("code", "Setup code", { autoComplete: "off", autoFocus: true })}
        {!otp && field("password", state.ready ? "Password" : "Choose a password", { type: "password", autoComplete: state.ready ? "current-password" : "new-password", autoFocus: state.ready }, state.ready ? undefined : "At least 12 characters. It can’t be recovered, so save it in a password manager.")}
        {!state.ready && field("again", "Type it again", { type: "password", autoComplete: "new-password" })}
        {otp && field("otp", "Six-digit code from your authenticator app", { inputMode: "numeric", autoComplete: "one-time-code", maxLength: 6, autoFocus: true })}
        {problem && <p className="error" role="alert">{problem}</p>}
        <button className="btn gold" disabled={busy}>{busy ? "Checking…" : state.ready ? "Sign in" : "Open the office"}</button>
      </form>
    </main>
  );
}
