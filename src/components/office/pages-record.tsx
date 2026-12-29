"use client";
import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { addMonths, cashflow, compliance, contributions, currencyExposure, goalStatus, monthRange, performance, position, rateOn, reviewsDue, shares, stress } from "../../office/money";
import { CLASSES, MARKET, settingsOf } from "../../office/types";
import { ShareBars } from "./charts";
import { call, day, money, monthName, NONE, pct, signed, units, usd, useOffice } from "./context";
import { FREQUENCY, REVIEW, VERDICT } from "./fields";
import { RecordForm } from "./form";
import { derive, newSalt } from "./keys";
import { latestRisk } from "./pages-invest";
import { GOAL } from "./pages-money";
import { Add, byDate, Page, Records, Section, Stats, Status, Table } from "./parts";

export function Decisions() {
  const { book, edit } = useOffice();
  return (
    <Page title="Decision journal" intro="Write it down before you act, including when the decision is no." actions={<Add to="decision" />}>
      {!book.decision.length && <p className="empty">No decisions yet. The first might be to wait.</p>}
      <ol className="journal">
        {byDate(book.decision).map((r) => (
          <li key={r.id}>
            <p><time dateTime={r.data.date}>{day(r.data.date)}</time><Status tone={r.data.verdict === "invest" ? "good" : r.data.verdict === "wait" ? "watch" : "none"}>{VERDICT[r.data.verdict]}</Status>{r.data.deviation && <Status tone="act">Against policy</Status>}</p>
            <h2><button type="button" className="row" onClick={() => edit("decision", r)}>{r.data.investment}</button>{r.data.amount !== null && <span>{money(r.data.amount, r.data.currency)}</span>}</h2>
            <dl>{([["Why", r.data.reason], ["Expected", r.data.expected], ["Risks", r.data.risks], ["Policy", r.data.provision], ["What happened", r.data.outcome], ["Lesson", r.data.lessons]] as const).filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          </li>
        ))}
      </ol>
    </Page>
  );
}

export function Reviews() {
  const { book, today } = useOffice();
  const p = useMemo(() => position(book, today), [book, today]);
  const c = compliance(book, p), k = contributions(book, today), f = performance(book, p);
  const snap = { netWorth: p.known ? p.netWorth : null, portfolio: p.known ? p.grow : null };
  const agenda: [string, ReactNode, string][] = [
    ["Portfolio result", f.count ? `${signed(f.gain)}${f.pct !== null ? ` (${pct(f.pct)})` : ""}` : "No investments", "portfolio"],
    ["Allocation", !c.doc ? "No policy adopted" : c.breaches ? `${c.breaches} outside your limits` : c.allocation.some((a) => a.state === "drifting") ? "Drifting" : "Inside your limits", "policy"],
    ["Missed contributions", k.schedule.length ? String(k.missed) : "No schedule set", "contributions"],
    ["Debts", p.debts.length ? usd(p.liabilities) : "None recorded", "debts"],
    ["Goals behind or at risk", String(book.goal.filter((g) => ["behind", "atRisk"].includes(goalStatus(book, g, p).state)).length), "goals"],
    ["Decisions against policy", String(book.decision.filter((d) => d.data.deviation).length), "decisions"],
    ["Risk profile", latestRisk(book)?.data.profile ?? "Not assessed", "risk"],
  ];
  return (
    <Page title="Reviews" intro="Your own investment committee. Read the agenda, then write down what you decide." actions={<Add to="review" preset={snap} label="Write a review" />}>
      <Section title="When each is due"><Table head={[["Review"], ["Last done"], ["Next"], [""]]}>{reviewsDue(book, today).map((r) => <tr key={r.kind}><th scope="row">{REVIEW[r.kind]}</th><td data-label="Last done">{r.last ? day(r.last) : "Not yet"}</td><td data-label="Next">{day(r.due)}</td><td><Status tone={r.late ? "watch" : "good"}>{r.late ? "Due" : "Up to date"}</Status></td></tr>)}</Table><p className="note">After a life event, such as a new job, a move or a child, write a review before you change anything.</p></Section>
      <Section title="Agenda"><Table head={[["Item"], ["Now"]]}>{agenda.map(([l, v, to]) => <tr key={l}><th scope="row"><Link href={`/office/${to}`}>{l}</Link></th><td data-label="Now">{v}</td></tr>)}</Table></Section>
      <Section title="Past reviews"><Records of="review" empty="None yet." rows={byDate(book.review)} columns={[{ head: "Date", cell: (r) => day(r.data.date) }, { head: "Kind", cell: (r) => REVIEW[r.data.kind as keyof typeof REVIEW] }, { head: "Followed policy", cell: (r) => ({ yes: "Yes", partly: "Partly", no: "No" })[r.data.followed as string] }, { head: "Net worth then", num: true, cell: (r) => usd(r.data.netWorth) }, { head: "Next steps", cell: (r) => r.data.actions || "–" }]} /></Section>
    </Page>
  );
}

const REPORTS = { statement: "Monthly financial statement", portfolio: "Quarterly portfolio report", annual: "Yearly wealth report", compliance: "Policy compliance report", risk: "Risk exposure report", contributions: "Contribution report", zwg: "ZWG exposure", international: "International investments", zimbabwe: "Zimbabwe investments", physical: "Property and land", business: "Business ownership" };
type Kind = keyof typeof REPORTS;
export function Reports() {
  const { book, today } = useOffice();
  const [kind, setKind] = useState<Kind>("statement");
  const [end, setEnd] = useState(today.slice(0, 7));
  const last = monthRange(end)[1];
  const on = last > today ? today : last;
  const p = useMemo(() => position(book, on), [book, on]);
  const span = kind === "annual" ? 12 : kind === "portfolio" ? 3 : 1;
  const from = addMonths(end + "-01", 1 - span);
  // The day before the period starts.
  const start = useMemo(() => position(book, monthRange(addMonths(from, -1).slice(0, 7))[1]), [book, from]);
  const flow = cashflow(book, from, on), f = performance(book, p), c = compliance(book, p), k = contributions(book, on);
  const inSpan = byDate(book.contribution.filter((x) => x.data.date >= from && x.data.date <= on));
  const lens: Partial<Record<Kind, (l: (typeof p.lines)[0]) => boolean>> = { zwg: (l) => l.currency === "ZWG", international: (l) => l.market === "international", zimbabwe: (l) => /zimbabwe/i.test(l.country) || ["zse", "vfex"].includes(l.market), physical: (l) => l.cls === "realEstate", business: (l) => l.cls === "business" };
  const zwg = kind === "zwg" ? [rateOn(book, "ZWG", on), byDate(book.inflation.filter((i) => i.data.currency === "ZWG" && i.data.date <= on))[0]] as const : null;
  const balance = (
    <Table head={[["In US dollars"], [day(start.on), true], [day(on), true], ["Change", true]]}>
      {([["Cash and savings", "preserve"], ["Portfolio", "grow"], ["Possessions", "personal"], ["Total owned", "assets"], ["Total owed", "liabilities"], ["Net worth", "netWorth"]] as const).map(([l, x]) => <tr key={x} className={x === "netWorth" ? "total" : undefined}><th scope="row">{l}</th><td className="num" data-label={day(start.on)}>{start.known ? usd(start[x]) : NONE}</td><td className="num" data-label={day(on)}>{p.known ? usd(p[x]) : NONE}</td><td className="num" data-label="Change">{start.known && p.known ? signed(p[x] - start[x]) : "–"}</td></tr>)}
    </Table>
  );
  const result = f.count ? <Table head={[["Investments"], ["US dollars", true]]}>{([["Put in, all time", usd(f.invested)], ["Value", usd(f.value)], ["Paper gain or loss", signed(f.unrealised)], ["of which, the investments", signed(f.assetEffect)], ["of which, exchange rates", signed(f.currencyEffect)], ["Gain or loss on sales", signed(f.realised)], ["Dividends", usd(f.dividends)], ["Result", signed(f.gain)], ["Yearly return", f.yearly === null ? "Needs a full year" : pct(f.yearly)]] as const).map(([l, v]) => <tr key={l}><th scope="row">{l}</th><td className="num" data-label="US dollars">{v}</td></tr>)}</Table> : <p className="empty">No investments by this date.</p>;
  const cash = flow.any ? <Table head={[["Cash flow"], ["US dollars", true]]}>{[...flow.income.map((x) => [x.category, usd(x.usd)]), ["Total in", usd(flow.inTotal)], ...flow.expenses.map((x) => [x.category, usd(-x.usd)]), ...(flow.debt ? [["Debt payments", usd(-flow.debt)]] : []), ["Total out", usd(-flow.spent)], ["Left over", usd(flow.surplus)]].map(([l, v], i) => <tr key={l + i} className={/^(Total|Left)/.test(l) ? "total" : undefined}><th scope="row">{l}</th><td className="num" data-label="US dollars">{v}</td></tr>)}</Table> : <p className="empty">No money in or out recorded for this period.</p>;
  return (
    <Page title="Reports" actions={<button type="button" className="btn small" onClick={() => window.print()}>Print or save as PDF</button>}>
      <div className="filter">
        <label htmlFor="report">Report</label><select id="report" value={kind} onChange={(e) => setKind(e.target.value as Kind)}>{Object.entries(REPORTS).map(([a, l]) => <option key={a} value={a}>{l}</option>)}</select>
        <label htmlFor="end">Up to the end of</label><input id="end" type="month" value={end} max={today.slice(0, 7)} onChange={(e) => e.target.value && setEnd(e.target.value)} />
      </div>
      <article className="paper">
        <header><p>AN Personal Investment Office</p><h2>{REPORTS[kind]}</h2><p>{span > 1 || kind === "statement" ? `${day(from)} to ${day(on)}` : `At ${day(on)}`}. Prices and balances were entered by hand.</p></header>
        {p.missing.length > 0 && <p className="warning"><b>Not in the totals:</b> {p.missing.join(". ")}.</p>}
        {(kind === "statement" || kind === "annual") && <><h3>Position</h3>{balance}<h3>Cash flow</h3>{cash}{kind === "annual" && <><h3>Investments</h3>{result}</>}<h3>Put aside in this period</h3><p>{usd(flow.invested)} invested and {usd(flow.saved)} saved.</p></>}
        {kind === "annual" && book.goal.length > 0 && <><h3>Goals</h3><Table head={[["Goal"], ["So far", true], ["Status"]]}>{book.goal.map((g) => { const s = goalStatus(book, g, p); return <tr key={g.id}><th scope="row">{g.data.name}</th><td className="num" data-label="So far">{usd(s.current)}{s.target !== null && ` of ${usd(s.target)}`}</td><td data-label="Status">{GOAL[s.state][0]}</td></tr>; })}</Table></>}
        {kind === "portfolio" && <>{result}<h3>Position</h3>{balance}{p.grow > 0 && <ShareBars title="Allocation" rows={c.allocation.filter((a) => a.usd || a.target != null)} />}</>}
        {kind === "compliance" && (!c.doc ? <p className="empty">You haven’t adopted a policy yet, so there’s nothing to check against.</p> : !p.grow ? <p className="empty">The portfolio is empty at this date.</p> : <><Table head={[["Asset class"], ["Now", true], ["Range", true], ["Result"]]}>{c.allocation.filter((a) => a.usd || a.state !== "none").map((a) => <tr key={a.key}><th scope="row">{a.label}</th><td className="num" data-label="Now">{pct(a.pct)}</td><td className="num" data-label="Range">{a.state === "none" ? "No rule" : `${a.min ?? 0}–${a.max ?? 100}%`}</td><td data-label="Result"><Status tone={{ inside: "good", drifting: "watch", outside: "act", none: "none" }[a.state] as any}>{{ inside: "Inside", drifting: "Drifting", outside: "Outside", none: "No rule" }[a.state]}</Status></td></tr>)}</Table><Table head={[["Limit"], ["Now", true], ["Most allowed", true], ["Result"]]}>{c.limits.map((l) => <tr key={l.key}><th scope="row">{l.label}<small>{l.top}</small></th><td className="num" data-label="Now">{pct(l.pct)}</td><td className="num" data-label="Most">{l.max === null ? "–" : `${l.max}%`}</td><td data-label="Result"><Status tone={l.ok === null ? "none" : l.ok ? "good" : "act"}>{l.ok === null ? "No limit" : l.ok ? "Inside" : "Over"}</Status></td></tr>)}</Table><p>{book.decision.filter((d) => d.data.deviation && d.data.date <= on).length} recorded decisions went against the policy.</p></>)}
        {kind === "risk" && <><h3>Currency</h3><Table head={[["Currency"], ["Owned", true], ["Owed", true], ["Net", true]]}>{currencyExposure(p).map((x) => <tr key={x.currency}><th scope="row">{x.currency}</th><td className="num" data-label="Owned">{usd(x.assets)}</td><td className="num" data-label="Owed">{usd(x.debts)}</td><td className="num" data-label="Net">{usd(x.net)}</td></tr>)}</Table>{p.grow > 0 && <><ShareBars title="Largest investments" rows={shares(p, (l) => l.name).slice(0, 5).map((x) => ({ label: x.key, pct: x.pct, usd: x.usd }))} /><ShareBars title="Countries" rows={shares(p, (l) => l.country).map((x) => ({ label: x.key, pct: x.pct, usd: x.usd }))} /></>}<h3>If things went wrong</h3><p>What today’s figures would become. These are examples, not predictions.</p><Table head={[["What happens"], ["You’d lose", true], ["Net worth after", true]]}>{([["Investments fall 20%", 20, 0], ["Investments fall 40%", 40, 0], ["ZWG loses half its value", 0, 50], ["Both: a 40% fall, and ZWG halves", 40, 50]] as const).map(([l, a, b]) => { const s = stress(p, a, b); return <tr key={l}><th scope="row">{l}</th><td className="num" data-label="You’d lose">{usd(s.lost)}</td><td className="num" data-label="Net worth after">{usd(s.netWorth)}</td></tr>; })}</Table></>}
        {kind === "contributions" && <><Stats items={[["All time", usd(k.total)], ["Invested", usd(k.invested)], ["Saved", usd(k.saved)], ["To debt", usd(k.debt)], ["Missed", k.schedule.length ? String(k.missed) : NONE]]} /><h3>In {monthName(end)}</h3>{inSpan.length ? <Table head={[["Date"], ["Amount", true]]}>{inSpan.map((x) => <tr key={x.id}><th scope="row">{day(x.data.date)}</th><td className="num" data-label="Amount">{money(x.data.received, x.data.currency)}</td></tr>)}</Table> : <p className="empty">Nothing put aside this month.</p>}<p>Contributions are money you added. They aren’t a return.</p></>}
        {lens[kind] && (() => {
          const rows = p.lines.filter(lens[kind]!), total = rows.reduce((n, l) => n + (l.usd ?? 0), 0);
          return <>
            {zwg && <p>{zwg[0] ? `Converted at ${units(zwg[0].rate)} ZWG to US$1, recorded for ${day(zwg[0].date)}.` : "There’s no ZWG rate recorded by this date."} {zwg[1] ? `Yearly ZWG inflation was ${pct(zwg[1].data.annual)} (${zwg[1].data.source}, ${day(zwg[1].data.date)}).` : "No ZWG inflation figure is recorded."} A rise in ZWG terms isn’t real growth unless it holds in US dollars.</p>}
            {rows.length ? <Table head={[["Name"], ["Value", true], ["US dollars", true], ["As of"]]} foot={<tr><th scope="row">Total</th><td /><td className="num">{usd(total)}</td><td>{p.assets > 0 && `${pct((total / p.assets) * 100)} of what you own`}</td></tr>}>{rows.map((l) => <tr key={l.id}><th scope="row">{l.name}<small>{l.cls ? CLASSES[l.cls] : "Account"}{l.market && `, ${MARKET[l.market as keyof typeof MARKET]}`}</small></th><td className="num" data-label="Value">{money(l.native, l.currency)}</td><td className="num" data-label="US dollars">{usd(l.usd)}</td><td data-label="As of">{day(l.asOf)}<small>{l.estimated ? "Estimate" : "Verified"}</small></td></tr>)}</Table> : <p className="empty">Nothing in this group at this date.</p>}
          </>;
        })()}
      </article>
    </Page>
  );
}

function Security({ twoStep, salt, refresh }: { twoStep: boolean; salt: string; refresh: () => Promise<void> }) {
  const [log, setLog] = useState<{ events: { at: string; kind: string; device: string }[]; sessions: number } | null>(null);
  const [secret, setSecret] = useState("");
  const [v, setV] = useState({ now: "", next: "", code: "" });
  const [message, setMessage] = useState<[string, boolean] | null>(null);
  const [busy, setBusy] = useState(false);
  const load = () => call("security").then(setLog, () => {});
  useEffect(() => { void load(); }, []);
  const go = async (fn: () => Promise<string>) => {
    setBusy(true); setMessage(null);
    try { setMessage([await fn(), true]); setV({ now: "", next: "", code: "" }); setSecret(""); await refresh(); void load(); } catch (e) { setMessage([(e as Error).message, false]); }
    setBusy(false);
  };
  const box = (key: keyof typeof v, label: string, more: object) => <div className="field"><label htmlFor={`sec-${key}`}>{label}</label><input id={`sec-${key}`} value={v[key]} onChange={(e) => setV((o) => ({ ...o, [key]: e.target.value }))} {...more} /></div>;
  const device = (d: string) => `${/Android|iPhone|iPad/.exec(d)?.[0] ?? /Windows|Mac|Linux/.exec(d)?.[0] ?? "Unknown device"}, ${/Edg|Firefox|Chrome|Safari/.exec(d)?.[0].replace("Edg", "Edge") ?? "unknown browser"}`;
  return (
    <Section title="Sign-in and security" id="security">
      <p>Two-step sign-in is <b>{twoStep ? "on" : "off"}</b>. {log && `${log.sessions} ${log.sessions === 1 ? "session is" : "sessions are"} signed in.`}</p>
      <form className="record-form" onSubmit={(e: FormEvent) => { e.preventDefault(); const b = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value"); void go(async () => {
        const key = await derive(v.now, salt);
        if (b === "password") { if (v.next.length < 12) throw new Error("Use at least 12 characters."); const s = newSalt(); await call("password", { key, salt: s, newKey: await derive(v.next, s) }); return "Password changed. Your other devices are signed out."; }
        if (b === "off") { await call("twostep", { key, off: true }); return "Two-step sign-in is off."; }
        await call("twostep", { key, secret, code: v.code.trim() }); return "Two-step sign-in is on.";
      }); }}>
        <div className="fields">{box("now", "Your current password", { type: "password", autoComplete: "current-password", required: true })}{!secret && box("next", "New password, at least 12 characters", { type: "password", autoComplete: "new-password" })}{secret && box("code", "Six-digit code from the app", { inputMode: "numeric", autoComplete: "one-time-code", maxLength: 6 })}</div>
        {secret && <p>Add this key to an authenticator app, or <a href={`otpauth://totp/Investment%20Office?secret=${secret}&issuer=Investment%20Office`}>open it on this phone</a>: <code className="secret">{secret.match(/.{4}/g)!.join(" ")}</code></p>}
        {message && <p className={message[1] ? "ok" : "error"} role="alert">{message[0]}</p>}
        <div className="form-actions">
          {!secret && <button className="btn" value="password" disabled={busy || !v.now || !v.next}>Change password</button>}
          {twoStep ? <button className="btn small" value="off" disabled={busy || !v.now}>Turn off two-step sign-in</button> : secret ? <button className="btn" value="on" disabled={busy || !v.now || v.code.length < 6}>Turn on two-step sign-in</button> : <button type="button" className="btn small" onClick={() => call("twostep").then((r) => setSecret(r.secret), (e) => setMessage([e.message, false]))}>Set up two-step sign-in</button>}
          <button type="button" className="link" onClick={() => void call("logout", { everywhere: true }).then(() => location.reload())}>Sign out everywhere</button>
        </div>
      </form>
      {log && <details><summary>Recent sign-ins</summary><ul className="plain">{log.events.map((e, i) => <li key={i}>{new Date(e.at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}: {e.kind.toLowerCase()} ({device(e.device)})</li>)}</ul></details>}
    </Section>
  );
}

function Backup({ reload }: { reload: () => Promise<void> }) {
  const [message, setMessage] = useState<[string, boolean] | null>(null);
  const download = async () => {
    try {
      const url = URL.createObjectURL(new Blob([JSON.stringify(await call("export"), null, 1)], { type: "application/json" }));
      Object.assign(document.createElement("a"), { href: url, download: `investment-office-${new Date().toLocaleDateString("en-CA")}.json` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      setMessage(["Downloaded. The file isn’t encrypted, so keep it somewhere private.", true]);
    } catch (e) { setMessage([(e as Error).message, false]); }
  };
  const restore = async (file?: File) => {
    if (!file) return;
    try {
      let data: unknown;
      try { data = JSON.parse(await file.text()); } catch { throw new Error("That file isn’t a backup from this office."); }
      const r = await call("import", data);
      await reload();
      setMessage([`Added ${r.added} ${r.added === 1 ? "record" : "records"}. ${r.skipped} already existed and weren’t changed.`, true]);
    } catch (e) { setMessage([(e as Error).message, false]); }
  };
  return (
    <Section title="Backup" note="Download everything, including the full history. Restoring only adds what’s missing and never overwrites a record.">
      <div className="form-actions"><button type="button" className="btn" onClick={() => void download()}>Download a backup</button><label className="btn small file">Restore from a backup<input type="file" accept="application/json,.json" onChange={(e) => { void restore(e.target.files?.[0]); e.target.value = ""; }} /></label></div>
      {message && <p className={message[1] ? "ok" : "error"} role="alert">{message[0]}</p>}
    </Section>
  );
}

function Audit() {
  const [rows, setRows] = useState<any[]>([]);
  const [more, setMore] = useState(true);
  const load = async () => { try { const r = await call(`history${rows.length ? `?before=${rows.at(-1).seq}` : ""}`); setRows((o) => [...o, ...r.history]); setMore(r.history.length === 100); } catch { setMore(false); } };
  return (
    <Section title="Audit trail" note="Every change, kept for good. Open a record to see its own history.">
      {rows.length > 0 && <Table head={[["When"], ["What"], ["Record"], ["Reason"]]}>{rows.map((r) => <tr key={r.seq}><th scope="row">{new Date(r.at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</th><td data-label="What">{r.voided ? "Removed" : r.version === 1 ? "Added" : `Changed, version ${r.version}`}</td><td data-label="Record">{r.data.name ?? r.data.investment ?? r.data.topic ?? r.data.category ?? r.data.date ?? "Settings or policy"}<small>{r.collection}</small></td><td data-label="Reason">{r.reason || "–"}</td></tr>)}</Table>}
      {more && <button type="button" className="btn small" onClick={() => void load()}>{rows.length ? "Show more" : "Show the audit trail"}</button>}
    </Section>
  );
}

export function Settings({ twoStep, salt, refresh, reload }: { twoStep: boolean; salt: string; refresh: () => Promise<void>; reload: () => Promise<void> }) {
  const { book, save } = useOffice();
  const s = settingsOf(book);
  const [code, setCode] = useState("");
  const [problem, setProblem] = useState("");
  const main = book.settings[0];
  return (
    <Page title="Settings">
      <Section title="Your plan and assumptions"><RecordForm key={main?.version ?? 0} inline collection="settings" rec={main} onDone={() => {}} /></Section>
      <Section title="Currencies" note={s.currencies.join(", ")}>
        <form className="filter" onSubmit={async (e) => { e.preventDefault(); const c = code.trim().toUpperCase(); if (!/^[A-Z]{3}$/.test(c)) return setProblem("Use the three-letter code, such as ZAR."); try { if (!s.currencies.includes(c)) await save([{ collection: "settings", id: "main", version: main?.version, data: { ...s, currencies: [...s.currencies, c] } }]); setCode(""); setProblem(""); } catch (x) { setProblem((x as Error).message); } }}>
          <label htmlFor="add-currency">Add a currency</label><input id="add-currency" value={code} maxLength={3} size={5} onChange={(e) => setCode(e.target.value)} /><button className="btn small">Add</button>
        </form>
        {problem && <p className="error" role="alert">{problem}</p>}
      </Section>
      <Section title="Exchange rates" action={<Add to="fx" />} note="Totals use the latest rate of the kind you chose above. A rate is never guessed, so an amount without one is left out and flagged."><Records of="fx" empty="No rates recorded. You need one before a ZWG amount can count." rows={byDate(book.fx)} columns={[{ head: "Date", cell: (r) => day(r.data.date) }, { head: "Rate", num: true, cell: (r) => `${units(r.data.rate)} ${r.data.currency} to US$1` }, { head: "Kind", cell: (r) => ({ official: "Official", bank: "Bank", parallel: "Parallel market" })[r.data.kind as string] }, { head: "Source", cell: (r) => r.data.source }]} /></Section>
      <Section title="Tax rates" action={<Add to="taxRule" />} note="Empty on purpose. Copy each rate from ZIMRA or the current Finance Act, with the date you checked. They’re kept for reference, and no total uses them."><Records of="taxRule" empty="No tax rates recorded." rows={book.taxRule} columns={[{ head: "Tax", cell: (r) => r.data.topic }, { head: "Rate", num: true, cell: (r) => pct(r.data.rate, 2) }, { head: "Checked", cell: (r) => (r.data.checkedOn && r.data.source ? <>{day(r.data.checkedOn)}<small>{r.data.source}</small></> : <Status tone="watch">Not verified</Status>) }]} /></Section>
      <Section title="Inflation" action={<Add to="inflation" />}><Records of="inflation" empty="No inflation figures recorded." rows={byDate(book.inflation)} columns={[{ head: "Month", cell: (r) => monthName(r.data.date) }, { head: "Yearly rate", num: true, cell: (r) => `${pct(r.data.annual)} in ${r.data.currency}` }, { head: "Source", cell: (r) => r.data.source }]} /></Section>
      <Section title="Benchmarks" action={<Add to="benchmark" />} note="Index values to compare against in a review."><Records of="benchmark" empty="No benchmark values recorded." rows={byDate(book.benchmark)} columns={[{ head: "Index", cell: (r) => r.data.name }, { head: "Date", cell: (r) => day(r.data.date) }, { head: "Value", num: true, cell: (r) => units(r.data.value) }, { head: "Source", cell: (r) => r.data.source }]} /></Section>
      <Security twoStep={twoStep} salt={salt} refresh={refresh} />
      <Backup reload={reload} />
      <Audit />
    </Page>
  );
}

export function Start() {
  const { book, save, edit, today } = useOffice();
  const s = settingsOf(book), main = book.settings[0];
  const step = Math.min(s.onboardingStep, 11);
  const [problem, setProblem] = useState("");
  const move = async (to: number, done = false) => {
    try { await save([{ collection: "settings", id: "main", version: main?.version, data: { ...s, onboardingStep: Math.max(0, Math.min(11, to)), onboarded: s.onboarded || done } }]); setProblem(""); window.scrollTo(0, 0); } catch (e) { setProblem((e as Error).message); }
  };
  const list = (rows: { id: string; label: string; open: () => void }[], add: ReactNode) => <>{rows.length > 0 && <ul className="added">{rows.map((r) => <li key={r.id}><button type="button" className="row" onClick={r.open}>{r.label}</button></li>)}</ul>}{add}</>;
  const named = (c: "account" | "debt" | "holding" | "goal", filter: (r: any) => boolean = () => true) => book[c].filter(filter).map((r: any) => ({ id: r.id, label: r.data.name, open: () => edit(c, r) }));
  const flows = (kind: string) => byDate(book.flow.filter((f) => f.data.kind === kind)).slice(0, 12).map((r) => ({ id: r.id, label: `${r.data.category}, ${money(r.data.amount, r.data.currency)} on ${day(r.data.date)}`, open: () => edit("flow", r) }));
  const form = (only: string[]) => <RecordForm key={`${step}-${main?.version ?? 0}`} inline collection="settings" rec={main} only={only} onDone={() => {}} />;
  const steps: [string, string, ReactNode][] = [
    ["Income", "Add what you received most recently. Mark it regular only if you can count on it.", list(flows("income"), <Add to="flow" preset={{ kind: "income", recurring: true, category: "Salary" }} label="Add income" />)],
    ["How often you’re paid", "This sets your contribution schedule. Choose “It varies” if there isn’t a pattern.", form(["payFrequency", "firstPayday"])],
    ["Spending", "Add the big ones first: housing, food, transport, giving and family support.", list(flows("expense"), <Add to="flow" preset={{ kind: "expense" }} label="Add spending" />)],
    ["Debts", "Add each debt with today’s balance. If you owe nothing, go to the next step.", list(named("debt"), <Add to="debt" />)],
    ["Cash and savings", "Bank, mobile money and cash at home, each with the balance you see today.", list(named("account", (r) => r.data.purpose !== "emergency"), <Add to="account" />)],
    ["Investments", "Anything you already own: funds, shares, fixed deposits, land or a stake in a business.", list(named("holding"), <><Add to="holding" />{book.holding.length > 0 && <Add to="trade" label="Record what you bought" />}</>)],
    ["Emergency reserve", "Money for a bad month. Choose how much spending it should cover, and add the account if you have one.", <>{form(["emergencyMonths"])}{list(named("account", (r) => r.data.purpose === "emergency"), <Add to="account" preset={{ purpose: "emergency", name: "Emergency reserve", kind: "savings" }} label="Add the reserve account" />)}</>],
    ["People and commitments", "What always comes out first, whatever happens.", form(["dependants", "obligations"])],
    ["Goals", "Short, medium and long term. Leave the amount or date blank if you don’t know it yet.", list(named("goal"), <Add to="goal" />)],
    ["Experience", "What you’ve invested in before, and anything else that shapes your decisions.", form(["context"])],
    ["Risk", "Thirteen questions that look at willingness, ability and need separately.", latestRisk(book) ? <p>Your profile is <b>{latestRisk(book)!.data.profile.toLowerCase()}</b>. <Link href="/office/risk">See why</Link></p> : <Link className="btn" href="/office/risk">Take the assessment</Link>],
    ["What you’ll put aside", "The amount from each pay. Start with one you can keep to.", form(["contribution", "contributionCurrency"])],
  ];
  const [title, text, body] = steps[step];
  return (
    <Page title="Set up your office" intro={`Step ${step + 1} of 12. Everything saves as you go, and you can skip any step.`}>
      <ol className="steps" aria-label="Steps">{steps.map(([t], i) => <li key={t} aria-current={i === step ? "step" : undefined}><button type="button" onClick={() => void move(i)}>{t}</button></li>)}</ol>
      <section className="step"><h2>{title}</h2><p>{text}</p>{body}</section>
      {problem && <p className="error" role="alert">{problem}</p>}
      <div className="form-actions">{step > 0 && <button type="button" className="btn small" onClick={() => void move(step - 1)}>Back</button>}{step < 11 ? <button type="button" className="btn" onClick={() => void move(step + 1)}>Next: {steps[step + 1][0].toLowerCase()}</button> : s.onboarded ? <Link className="btn" href="/office">Go to the overview</Link> : <button type="button" className="btn" onClick={() => void move(11, true)}>Finish setup</button>}</div>
      {s.onboarded && step === 11 && <p>Next, read the draft of your <Link href="/office/policy">investment policy</Link> and adopt it when it’s right.</p>}
    </Page>
  );
}
