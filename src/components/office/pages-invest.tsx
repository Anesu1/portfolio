"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { compliance, currencyExposure, directContribution, goalStatus, performance, position, requiredReturn, shares } from "../../office/money";
import { draftDoc, SECTIONS, startingRanges } from "../../office/ips";
import { assess, PROFILES, questions } from "../../office/risk";
import { CATEGORY, CLASSES, ipsDoc, MARKET, settingsOf, type AssetClass, type Data, type IpsDoc } from "../../office/types";
import { ShareBars } from "./charts";
import { day, money, newId, NONE, pct, signed, units, usd, useOffice } from "./context";
import { ACCESS, TRADE } from "./fields";
import { Dialog } from "./form";
import { Add, byDate, Page, Records, Section, Stats, Status, Table } from "./parts";

export const latestRisk = (book: any) => byDate(book.risk as any[])[0] as { data: Data<"risk"> } | undefined;

export function Portfolio() {
  const { book, today, edit, updateValues } = useOffice();
  const p = useMemo(() => position(book, today), [book, today]);
  const f = performance(book, p), c = compliance(book, p), s = settingsOf(book);
  const [amount, setAmount] = useState(s.contribution === null ? "" : String(s.contribution));
  const to = directContribution(p, c, Math.max(0, Number(amount) || 0));
  const stop = [
    ...p.debts.filter((d) => (d.amount ?? 0) > 0 && d.data.rate !== null && s.highInterest !== null && d.data.rate >= s.highInterest).map((d) => `${d.data.name} costs ${d.data.rate}% a year. Clear it first.`),
    ...(!latestRisk(book) ? ["Take the risk assessment first."] : []),
    ...(!c.doc ? ["Adopt your policy first."] : []),
  ];
  const by = (title: string, get: Parameters<typeof shares>[1]) => <ShareBars title={title} rows={shares(p, get).map((x) => ({ label: x.key, pct: x.pct, usd: x.usd }))} />;
  return (
    <Page title="Portfolio" intro="Prices are the ones you enter. Nothing here is connected to a broker or a live market." actions={<><button type="button" className="btn small" onClick={updateValues}>Update prices</button><Add to="holding" />{book.holding.length > 0 && <Add to="trade" label="Record a transaction" />}</>}>
      {!book.holding.length ? <p className="empty">No investments yet. Add one, then record what you bought.</p> : (
        <>
          <Stats items={[["Value now", usd(f.value)], ["What it cost", usd(f.cost)], ["Not yet sold", signed(f.unrealised), "gain or loss on paper"], ["Sold", signed(f.realised), "gain or loss made"], ["Dividends", usd(f.dividends)], ["Fees and tax", f.fees === null || f.tax === null ? NONE : usd(f.fees + f.tax)]]} />
          <p className="split">{f.gain === null ? "The result can’t be worked out until each investment has a price and an exchange rate." : <>You put in <b>{usd(f.invested)}</b>, and the result so far is <b>{signed(f.gain)}</b>{f.pct !== null && ` (${pct(f.pct)})`}. {f.assetEffect !== null && f.currencyEffect !== null && Math.abs(f.currencyEffect) > 0.005 && <>Of the paper gain or loss, {signed(f.assetEffect)} came from the investments and {signed(f.currencyEffect)} from exchange rates. </>}{f.yearly !== null ? `That’s ${pct(f.yearly)} a year, weighted by when you invested.` : "A yearly return appears after a full year."}</>}</p>
          <Section title="Investments">
            <Records of="holding" empty="" rows={book.holding} columns={[
              { head: "Name", cell: (r) => <>{r.data.name}{r.data.symbol && ` (${r.data.symbol})`}</> }, { head: "Kind", cell: (r) => <>{CATEGORY[r.data.category].label}<small>{MARKET[r.data.market as keyof typeof MARKET]}</small></> },
              ...([["Units", (h) => units(h.units)], ["Price", (h) => <>{money(h.price, h.data.currency)}<small>{h.priceFrom}{h.priceDate && `, ${day(h.priceDate)}`}</small></>], ["Value", (h) => <>{usd(h.valueUsd)}{h.data.currency !== "USD" && <small>{money(h.value, h.data.currency)}</small>}</>], ["Share", (h) => (h.valueUsd !== null && p.grow ? pct((h.valueUsd / p.grow) * 100) : NONE)], ["Gain", (h) => signed(h.valueUsd === null || h.costUsd === null ? null : h.valueUsd - h.costUsd)]] as [string, (h: (typeof p.holdings)[0]) => React.ReactNode][]).map(([head, cell]) => ({ head, num: true, cell: (r: any) => cell(p.holdings.find((h) => h.id === r.id)!) })),
            ]} />
          </Section>
          {p.grow > 0 && (
            <div className="charts">
              <ShareBars title="By asset class" rows={c.allocation.filter((a) => a.usd || a.target != null).map((a) => ({ ...a, flag: a.state === "outside" ? "Outside your range" : a.state === "drifting" ? "Drifting" : undefined }))} />
              {by("By investment", (l) => l.name)}{by("By country", (l) => l.country)}{by("By sector", (l) => l.sector)}{by("By currency", (l) => l.currency)}
            </div>
          )}
          <Section title="Where new money would go" note="This works from your own policy targets and sells nothing. It’s arithmetic, not advice.">
            {stop.length ? <ul className="stops">{stop.map((x) => <li key={x}><Status tone="act">Not yet</Status> {x}</li>)}</ul> : (
              <>
                <div className="fields"><div className="field"><label htmlFor="new-money">Amount to invest (US$)</label><input id="new-money" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></div></div>
                {to ? <ul className="plain">{to.map((x) => <li key={x.label}><b>{usd(x.usd)}</b> to {x.label.toLowerCase()}</li>)}</ul> : <p className="empty">{Number(amount) > 0 ? "Set targets that add up to 100% in your policy to see this." : "Enter an amount."}</p>}
              </>
            )}
          </Section>
          <Section title="Transactions" action={<Add to="trade" label="Record a transaction" />}>
            <Records of="trade" empty="Record what you bought to give your investments a value." rows={byDate(book.trade)} columns={[
              { head: "Date", cell: (r) => day(r.data.date) }, { head: "Investment", cell: (r) => book.holding.find((h) => h.id === r.data.holdingId)?.data.name ?? "Removed" }, { head: "What", cell: (r) => TRADE[r.data.type as keyof typeof TRADE] },
              { head: "Amount", num: true, cell: (r) => { const cur = book.holding.find((h) => h.id === r.data.holdingId)?.data.currency ?? "USD"; return <>{money(r.data.amount ?? r.data.units * r.data.price, cur)}{cur !== "USD" && <small>{r.data.perUsd ? `${units(r.data.perUsd)} to US$1 on ${day(r.data.fxDate)}` : "No rate recorded"}</small>}</>; } },
              { head: "Fees", num: true, cell: (r) => usd(r.data.fees).replace("$", "") },
            ]} />
          </Section>
        </>
      )}
      <Section title="Platforms" action={<Add to="platform" />} note="Check each one yourself before you send it money. Until you record where you confirmed it, it stays “Not checked”.">
        <Records of="platform" empty="No platforms recorded." rows={book.platform} columns={[
          { head: "Platform", cell: (r) => r.data.name }, { head: "Registered in", cell: (r) => r.data.country || "Not recorded" },
          { head: "Zimbabwe residents", cell: (r) => <><Status tone={r.data.access === "open" ? "good" : r.data.access === "closed" ? "act" : "watch"}>{ACCESS[r.data.access as keyof typeof ACCESS]}</Status>{r.data.checkedOn && <small>{day(r.data.checkedOn)}, {r.data.checkedSource}</small>}</> },
          { head: "Getting money out", cell: (r) => r.data.withdrawal || "Not recorded" }, { head: "Fees", cell: (r) => r.data.fees || "Not recorded" },
        ]} />
      </Section>
    </Page>
  );
}

const LIMITS = [["asset", "Most in any single investment"], ["sector", "Most in any sector"], ["country", "Most in any country"], ["currency", "Most in any currency"], ["drift", "Rebalance when a class drifts by"], ["drawdown", "Largest fall I’d accept in a year"]] as const;

export function Policy() {
  const { book, today, save } = useOffice();
  const versions = book.ipsVersion.slice().sort((a, b) => b.data.number - a.data.number);
  const saved = book.ips[0];
  const [doc, setDoc] = useState<IpsDoc>(() => structuredClone(saved?.data ?? versions[0]?.data.doc ?? draftDoc()));
  const [tab, setTab] = useState<"write" | "read">(versions.length ? "read" : "write");
  const [state, setState] = useState("");
  const [problem, setProblem] = useState("");
  const [adopt, setAdopt] = useState(false);
  const [note, setNote] = useState("");
  const [dirty, setDirty] = useState(false);
  const [reading, setReading] = useState(0);
  const risk = latestRisk(book);
  const p = useMemo(() => position(book, today), [book, today]);
  const change = (fn: (d: IpsDoc) => void) => { setDoc((d) => { const n = structuredClone(d); fn(n); return n; }); setDirty(true); setState(""); };
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const total = Object.values(doc.allocation).reduce((n, a) => n + (a.target ?? 0), 0);
  const set = Object.values(doc.allocation).some((a) => a.target !== null);
  const store = async (extra: any[] = [], reason = "") => {
    const parsed = ipsDoc.safeParse(doc);
    const crossed = Object.entries(doc.allocation).find(([, a]) => (a.min ?? 0) > (a.max ?? 100) || (a.target !== null && (a.target < (a.min ?? 0) || a.target > (a.max ?? 100))));
    if (!parsed.success) return setProblem("One of the percentages isn’t between 0 and 100."), false;
    if (crossed) return setProblem(`Check ${CLASSES[crossed[0] as AssetClass].toLowerCase()}: the target has to sit between the lowest and the highest.`), false;
    if (extra.length && set && Math.abs(total - 100) > 0.5) return setProblem(`Your targets add up to ${total}%. They need to reach 100% before you adopt the policy.`), false;
    setProblem("");
    try {
      await save([{ collection: "ips", id: "main", version: saved?.version, data: parsed.data }, ...extra], reason);
      setDirty(false);
      setState(extra.length ? "Adopted" : "Draft saved");
      return true;
    } catch (e) { setProblem((e as Error).message); return false; }
  };
  const number = (label: string, value: number | null, put: (n: number | null) => void) => <input inputMode="decimal" aria-label={label} defaultValue={value ?? ""} key={`${label}-${value}`} onBlur={(e) => { const s = e.target.value.trim(); const n = s === "" ? null : Number(s); if (n !== value) put(Number.isNaN(n as number) ? value : n); if (Number.isNaN(n as number)) e.target.value = String(value ?? ""); }} />;
  const ranges = risk && startingRanges(risk.data.profile);
  return (
    <Page title="Investment policy" intro={versions.length ? `Version ${versions[0].data.number}, adopted on ${day(versions[0].data.adopted)}` : "A draft. Nothing is checked against it until you adopt it."} actions={<>
      <button type="button" className="btn small" aria-pressed={tab === "write"} onClick={() => setTab("write")}>Edit draft</button>
      <button type="button" className="btn small" aria-pressed={tab === "read"} onClick={() => setTab("read")}>Read as a document</button>
      {tab === "read" && <button type="button" className="btn small" onClick={() => window.print()}>Print or save as PDF</button>}
    </>}>
      {tab === "write" ? (
        <>
          {SECTIONS.map((s) => (
            <div key={s.id} className="field wide policy-field">
              <label htmlFor={`ips-${s.id}`}>{s.title}</label>
              {s.hint && <p className="hint">{s.hint}</p>}
              <textarea id={`ips-${s.id}`} rows={Math.max(4, (doc.sections[s.id] ?? "").split("\n").length + 2)} value={doc.sections[s.id] ?? ""} onChange={(e) => change((d) => { d.sections[s.id] = e.target.value; })} />
            </div>
          ))}
          <Section title="Allocation" note={risk ? `Your latest assessment came out as ${risk.data.profile.toLowerCase()}.` : <>Take the <Link href="/office/risk">risk assessment</Link> before you set targets, so they rest on something.</>}>
            {ranges && !set && <p>A common starting split for that profile is {ranges.funds!.target}% in broad funds and {ranges.fixedIncome!.target}% in fixed income. It’s a rule of thumb, not advice about your situation. <button type="button" className="link" onClick={() => change((d) => { for (const [k, r] of Object.entries(ranges)) d.allocation[k] = { ...r }; })}>Start from that</button></p>}
            <Table head={[["Asset class"], ["Lowest %", true], ["Target %", true], ["Highest %", true]]} foot={<tr><th scope="row">Total</th><td /><td className="num">{total}%</td><td /></tr>}>
              {(Object.keys(CLASSES) as AssetClass[]).map((k) => <tr key={k}><th scope="row">{CLASSES[k]}</th>{(["min", "target", "max"] as const).map((b) => <td key={b} className="num" data-label={{ min: "Lowest", target: "Target", max: "Highest" }[b]}>{number(`${CLASSES[k]}, ${{ min: "lowest", target: "target", max: "highest" }[b]} percent`, doc.allocation[k]?.[b] ?? null, (n) => change((d) => { (d.allocation[k] ??= { min: null, target: null, max: null })[b] = n; }))}</td>)}</tr>)}
            </Table>
          </Section>
          <Section title="Limits" note="Leave a limit blank if you don’t want one.">
            <ul className="limits">{LIMITS.map(([k, l]) => <li key={k}><span>{l}</span>{number(`${l}, percent`, doc.limits[k], (n) => change((d) => { d.limits[k] = n; }))}<span>%</span></li>)}</ul>
          </Section>
          {problem && <p className="error" role="alert">{problem}</p>}
          <div className="form-actions sticky">
            <button type="button" className="btn" onClick={() => void store()}>Save draft</button>
            <button type="button" className="btn gold" onClick={() => setAdopt(true)}>Adopt as version {(versions[0]?.data.number ?? 0) + 1}</button>
            <span role="status">{state || (dirty ? "Not saved yet" : "")}</span>
          </div>
          {adopt && (
            <Dialog title="Adopt this policy" onClose={() => setAdopt(false)}>
              <p>Version {(versions[0]?.data.number ?? 0) + 1} will be kept exactly as it is. Later changes make a new version.</p>
              {!risk && <p className="warning">You haven’t taken the risk assessment, so the allocation isn’t based on one.</p>}
              <div className="field wide"><label htmlFor="why">What changed, and why? <small>(optional)</small></label><textarea id="why" rows={3} value={note} onChange={(e) => setNote(e.target.value)} /></div>
              {problem && <p className="error" role="alert">{problem}</p>}
              <div className="form-actions"><button type="button" className="btn" onClick={async () => { if (await store([{ collection: "ipsVersion", id: newId(), data: { number: (versions[0]?.data.number ?? 0) + 1, adopted: today, note, doc } }], note)) { setAdopt(false); setReading(0); setTab("read"); } }}>Adopt</button></div>
            </Dialog>
          )}
        </>
      ) : (
        <>
          {versions.length > 1 && <div className="filter"><label htmlFor="version">Version</label><select id="version" value={reading} onChange={(e) => setReading(Number(e.target.value))}>{versions.map((v, i) => <option key={v.id} value={i}>{v.data.number}, adopted {day(v.data.adopted)}</option>)}</select></div>}
          <PolicyDocument doc={versions[reading]?.data.doc ?? doc} version={versions[reading]?.data} risk={risk?.data} p={p} />
        </>
      )}
    </Page>
  );
}

function PolicyDocument({ doc, version, risk, p }: { doc: IpsDoc; version?: Data<"ipsVersion">; risk?: Data<"risk">; p: ReturnType<typeof position> }) {
  const { book } = useOffice();
  const bands = (Object.keys(CLASSES) as AssetClass[]).filter((k) => Object.values(doc.allocation[k] ?? {}).some((x) => x !== null));
  const limits = LIMITS.filter(([k]) => doc.limits[k] !== null);
  return (
    <article className="paper">
      <header><p>AN Personal Investment Office</p><h2>Investment Policy Statement</h2><p>{version ? `Version ${version.number}. Adopted ${day(version.adopted)}.` : "Draft. Not adopted."}{version?.note && ` ${version.note}`}</p></header>
      {SECTIONS.map((s, i) => (
        <section key={s.id}>
          <h3>{i + 1}. {s.title}</h3>
          {doc.sections[s.id]?.trim() ? doc.sections[s.id].split(/\n+/).map((x, j) => <p key={j}>{x}</p>) : s.id !== "objectives" && s.id !== "risk" && <p className="empty">Not written yet.</p>}
          {s.id === "objectives" && (book.goal.length ? <ul>{book.goal.map((g) => { const st = goalStatus(book, g, p); return <li key={g.id}>{g.data.name}{st.target !== null && `, ${usd(st.target, true)}`}{g.data.targetDate && ` by ${day(g.data.targetDate)}`}</li>; })}</ul> : <p className="empty">No goals recorded.</p>)}
          {s.id === "risk" && (risk ? <p>Assessed on {day(risk.date)}: {risk.profile}. Willingness {risk.tolerance}, ability {risk.capacity}{risk.requirement !== null && `, need ${risk.requirement}`}, each out of 100.</p> : <p className="empty">Not assessed yet.</p>)}
        </section>
      ))}
      <section>
        <h3>{SECTIONS.length + 1}. Allocation and limits</h3>
        {bands.length ? <Table head={[["Asset class"], ["Lowest", true], ["Target", true], ["Highest", true]]}>{bands.map((k) => <tr key={k}><th scope="row">{CLASSES[k]}</th>{(["min", "target", "max"] as const).map((b) => <td key={b} className="num" data-label={b}>{doc.allocation[k][b] === null ? "–" : `${doc.allocation[k][b]}%`}</td>)}</tr>)}</Table> : <p className="empty">No targets set yet.</p>}
        {limits.length > 0 && <ul>{limits.map(([k, l]) => <li key={k}>{l}: {doc.limits[k]}%</li>)}</ul>}
      </section>
      <footer className="sign"><span>Signed</span><span>Date</span></footer>
    </article>
  );
}

export function Risk() {
  const { book, today, save } = useOffice();
  const past = byDate(book.risk);
  const [taking, setTaking] = useState(false);
  const [a, setA] = useState<Record<string, number>>({});
  const [goal, setGoal] = useState("");
  const [problem, setProblem] = useState("");
  const form = useRef<HTMLFormElement>(null);
  const p = useMemo(() => position(book, today), [book, today]);
  const usable = book.goal.filter((g) => g.data.target !== null && g.data.targetDate && g.data.targetDate > today);
  const need = (id: string) => {
    const g = usable.find((x) => x.id === id);
    if (!g) return null;
    const s = goalStatus(book, g, p);
    return s.target === null ? null : requiredReturn(s.current ?? 0, s.perMonth ?? 0, Math.round(s.left ?? 0), s.target) ?? 100;
  };
  const latest = past[0]?.data;
  const meaning = latest && assess(latest.answers, latest.requiredReturn);
  const send = async () => {
    const open = questions.find((q) => a[q.id] === undefined);
    if (open) { setProblem(`${questions.filter((q) => a[q.id] === undefined).length} still to answer.`); form.current?.querySelector<HTMLElement>(`[name="${open.id}"]`)?.focus(); return; }
    const r = need(goal), x = assess(a, r);
    try {
      await save([{ collection: "risk", id: newId(), data: { date: today, answers: a, tolerance: x.tolerance, capacity: x.capacity, requirement: x.requirement, requiredReturn: r, profile: x.profile } }]);
      setTaking(false); setA({}); setProblem(""); window.scrollTo(0, 0);
    } catch (e) { setProblem((e as Error).message); }
  };
  if (taking)
    return (
      <Page title="Risk assessment" intro="Answer for how things are now, not how you’d like them to be.">
        <form ref={form} onSubmit={(e) => { e.preventDefault(); void send(); }} noValidate className="questions">
          {(["tolerance", "capacity"] as const).map((side) => (
            <Section key={side} title={side === "tolerance" ? "How much risk you’re willing to take" : "How much risk you can afford to take"}>
              {questions.filter((q) => q.side === side).map((q) => <fieldset key={q.id}><legend>{q.ask}</legend>{q.options.map(([l, n]) => <label key={l} className="check"><input type="radio" name={q.id} checked={a[q.id] === n} onChange={() => setA((o) => ({ ...o, [q.id]: n }))} />{l}</label>)}</fieldset>)}
            </Section>
          ))}
          <Section title="How much risk your goals need">
            {usable.length ? <div className="field"><label htmlFor="risk-goal">Which goal should this measure?</label><select id="risk-goal" value={goal} onChange={(e) => setGoal(e.target.value)}><option value="">None for now</option>{usable.map((g) => <option key={g.id} value={g.id}>{g.data.name}</option>)}</select></div> : <p className="empty">This needs a goal with an amount and a future date. You can finish without it.</p>}
          </Section>
          {problem && <p className="error" role="alert">{problem}</p>}
          <div className="form-actions"><button className="btn">See the result</button><button type="button" className="link" onClick={() => setTaking(false)}>Cancel</button></div>
        </form>
      </Page>
    );
  return (
    <Page title="Risk profile" intro={latest ? `Assessed on ${day(latest.date)}` : "Thirteen questions, about three minutes"} actions={<button type="button" className="btn small" onClick={() => setTaking(true)}>{latest ? "Assess again" : "Start the assessment"}</button>}>
      {!latest ? <p className="empty">It scores three things separately: the risk you’re willing to take, the risk you can afford, and the risk your goals need.</p> : (
        <>
          <section className="profile"><h2>{latest.profile}</h2><ol aria-label="Profiles, from least to most risk">{PROFILES.map((x) => <li key={x} aria-current={x === latest.profile || undefined}>{x}</li>)}</ol></section>
          <ul className="scores">
            {([["Willing to take", latest.tolerance], ["Can afford", latest.capacity], ["Goals need", latest.requirement]] as const).map(([l, n]) => <li key={l}><span>{l}</span><b>{n === null ? "Not measured" : `${n} of 100`}</b><span className="track" aria-hidden="true">{n !== null && <i className="fill" style={{ width: `${n}%` }} />}</span></li>)}
          </ul>
          {latest.requiredReturn !== null && <p>The goal you chose needs about {latest.requiredReturn >= 100 ? "more than 100" : latest.requiredReturn.toFixed(1)}% a year on top of what you plan to add.</p>}
          <Section title="Why"><ul className="plain">{meaning!.notes.map((x) => <li key={x}>{x}</li>)}</ul></Section>
          {past.length > 1 && <Section title="Earlier assessments"><Table head={[["Date"], ["Profile"], ["Willing", true], ["Can afford", true], ["Need", true]]}>{past.map((r) => <tr key={r.id}><th scope="row">{day(r.data.date)}</th><td data-label="Profile">{r.data.profile}</td><td className="num" data-label="Willing">{r.data.tolerance}</td><td className="num" data-label="Can afford">{r.data.capacity}</td><td className="num" data-label="Need">{r.data.requirement ?? "–"}</td></tr>)}</Table></Section>}
        </>
      )}
    </Page>
  );
}
