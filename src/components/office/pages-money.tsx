"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { addMonths, cashflow, compliance, contributions, goalStatus, health, history, monthRange, payoff, performance, position, project, resilience, shares, toUsd, type GoalState } from "../../office/money";
import { settingsOf } from "../../office/types";
import { BLUE, GOLD, Plot, ShareBars, VIOLET } from "./charts";
import { day, money, monthName, NONE, pct, signed, usd, useOffice } from "./context";
import { DEST, PURPOSE } from "./fields";
import { RecordForm } from "./form";
import { Add, byDate, Page, Records, Section, Stats, Status, Table } from "./parts";

export const GOAL: Record<GoalState, [string, "good" | "watch" | "act" | "none"]> = { completed: ["Completed", "good"], onTrack: ["On track", "good"], atRisk: ["At risk", "watch"], behind: ["Behind", "act"], unknown: ["Not enough information", "none"] };
export const lastMonths = (today: string, n: number) => Array.from({ length: n }, (_, i) => addMonths(today.slice(0, 7) + "-01", i - n + 1).slice(0, 7));

export function Overview() {
  const { book, today, updateValues } = useOffice();
  const s = settingsOf(book);
  const p = useMemo(() => position(book, today), [book, today]);
  const past = useMemo(() => history(book, today), [book, today]);
  const perf = performance(book, p), k = contributions(book, today), findings = health(book, p), r = resilience(book, p), rules = compliance(book, p);
  const months = lastMonths(today, 6).map((m) => ({ m, ...cashflow(book, ...monthRange(m)) }));
  const labels = past.map((x, i) => (i === past.length - 1 ? "Now" : monthName(x.date, true)));
  const before = past.at(-2);
  const spendable = p.lines.filter((l) => book.account.some((a) => a.id === l.id && ["everyday", "reserve"].includes(a.data.purpose))).reduce((n, l) => n + (l.usd ?? 0), 0);
  const paid = lastMonths(today, 12).map((m) => ({ m, usd: book.contribution.filter((c) => c.data.date.slice(0, 7) === m).reduce((n, c) => n + (toUsd(book, c.data.received, c.data.currency, c.data.date, c.data.perUsd) ?? 0), 0) }));
  let run = k.total - paid.reduce((n, x) => n + x.usd, 0);
  const cumulative = paid.map((x) => (run += x.usd));
  return (
    <Page title="Overview" intro={`In US dollars, on ${day(today)}`} actions={<><button type="button" className="btn small" onClick={updateValues}>Update values</button><Add to="contribution" /></>}>
      {!s.onboarded && <p className="banner"><span><b>Set up your office.</b> Twelve short steps, and you can leave any of them for later.</span><Link className="btn small" href="/office/start">{s.onboardingStep ? "Carry on" : "Start"}</Link></p>}
      <section className="hero" aria-label="Net worth">
        <div>
          <h2>Net worth</h2>
          <p className="big">{p.known ? usd(p.netWorth) : "Not known yet"}</p>
          {p.known ? <p>{usd(p.assets)} owned, less {usd(p.liabilities)} owed{before && <>. {signed(p.netWorth - before.netWorth)} since the end of {monthName(before.date)}</>}</p> : <p>Add an account and its balance to see it.</p>}
        </div>
        <dl>
          <div><dt>Earn</dt><dd>{r.month ? usd(r.month.income) : NONE}</dd><dd className="sub">{r.month ? `a month, averaged over ${r.month.months}` : "Record a full month first"}</dd></div>
          <div><dt>Preserve</dt><dd>{p.known ? usd(p.preserve) : NONE}</dd><dd className="sub">Cash and savings</dd></div>
          <div><dt>Grow</dt><dd>{p.known ? usd(p.grow) : NONE}</dd><dd className="sub">Your portfolio</dd></div>
        </dl>
      </section>
      <Stats items={[
        ["Cash you can use", p.known ? usd(spendable) : NONE],
        ["Emergency reserve", p.hasEmergency ? usd(p.emergency) : "Not set up", r.emergencyMonths !== null ? `${r.emergencyMonths.toFixed(1)} months of spending` : undefined],
        ["Debt", p.debts.length ? usd(p.liabilities) : "None recorded"],
        ["Put aside so far", usd(k.total), k.next ? `Next payday ${day(k.next)}` : undefined],
        ["Investment result", perf.count ? signed(perf.gain) : "No investments yet", perf.pct !== null ? `${pct(perf.pct)} of what you put in` : undefined],
      ]} />
      <Section title="Where you stand">
        {findings.length ? (
          <ul className="findings">
            {findings.map((f) => <li key={f.title}><Status tone={f.tone}>{{ good: "Going well", watch: "Watch", act: "Act on this" }[f.tone]}</Status><div><h3><Link href={`/office/${f.to}`}>{f.title}</Link></h3><p>{f.text}</p></div></li>)}
          </ul>
        ) : <p className="empty">Nothing to report yet. This fills in as you add records.</p>}
      </Section>
      <div className="charts">
        {past.length > 0 && p.known && <Plot title="Net worth" note="Assets less debts, at each month end" labels={labels} series={[{ name: "Net worth", color: BLUE, values: past.map((x) => x.netWorth) }]} />}
        {perf.count > 0 && <Plot title="Portfolio" note="The gap between the lines is growth, not contributions" labels={labels} series={[{ name: "Value", color: BLUE, values: past.map((x) => x.portfolio) }, { name: "What it cost", color: GOLD, values: past.map((x) => x.cost), dash: true }]} />}
        {p.grow > 0 && <ShareBars title="Asset allocation" note={rules.doc ? "Share of the portfolio, against your policy" : "Share of the portfolio"} rows={rules.allocation.filter((a) => a.usd || a.target != null).map((a) => ({ ...a, flag: a.state === "outside" ? "Outside your range" : undefined }))} />}
        {months.some((m) => m.any) && <Plot kind="bars" title="Money in and out" labels={months.map((m) => monthName(m.m, true))} series={[{ name: "In", color: BLUE, values: months.map((m) => m.inTotal) }, { name: "Out", color: GOLD, values: months.map((m) => m.spent) }]} />}
        {p.debts.length > 0 && past.length > 0 && <Plot title="Debt" note="What you owed at each month end" labels={labels} series={[{ name: "Owed", color: GOLD, values: past.map((x) => x.liabilities) }]} />}
        {k.total > 0 && <Plot title="Contributions" note="Everything put aside so far" labels={paid.map((x) => monthName(x.m, true))} series={[{ name: "Total put aside", color: BLUE, values: cumulative }]} />}
      </div>
      {book.goal.length > 0 && <Section title="Goals" action={<Link href="/office/goals">See all goals</Link>}><GoalBars /></Section>}
    </Page>
  );
}

const PRIORITY = { high: 0, medium: 1, low: 2 };
function GoalBars() {
  const { book, today, edit } = useOffice();
  const p = useMemo(() => position(book, today), [book, today]);
  return (
    <ul className="goals">
      {book.goal.slice().sort((a, b) => PRIORITY[a.data.priority] - PRIORITY[b.data.priority]).map((g) => {
        const s = goalStatus(book, g, p);
        return (
          <li key={g.id}>
            <h3><button type="button" className="row" onClick={() => edit("goal", g)}>{g.data.name}</button></h3>
            <Status tone={GOAL[s.state][1]}>{GOAL[s.state][0]}</Status>
            <p className="goal-sum">{s.current === null ? NONE : usd(s.current)}{s.target !== null && <> of {usd(s.target)}</>}{s.pct !== null && <b>{Math.min(100, s.pct).toFixed(0)}%</b>}</p>
            {s.pct !== null && <span className="track" aria-hidden="true"><i className="fill" style={{ width: `${Math.min(100, s.pct)}%` }} /></span>}
            <p className="why">{g.data.targetDate && `By ${day(g.data.targetDate)}. `}{s.why && `${s.why}.`}</p>
          </li>
        );
      })}
    </ul>
  );
}
export function Goals() {
  const { book } = useOffice();
  const dated = book.goal.filter((g) => g.data.targetDate).sort((a, b) => a.data.targetDate!.localeCompare(b.data.targetDate!));
  return (
    <Page title="Goals" intro="Status counts only what you’ve saved and plan to add. It doesn’t assume any growth." actions={<Add to="goal" />}>
      <Section title="Progress">{book.goal.length ? <GoalBars /> : <p className="empty">No goals yet. Start with the one that matters most.</p>}</Section>
      {dated.length > 0 && <Section title="Timeline"><ol className="timeline">{dated.map((g) => <li key={g.id}><time dateTime={g.data.targetDate!}>{day(g.data.targetDate)}</time><span>{g.data.name}</span><span className="num">{money(g.data.target, g.data.currency)}</span></li>)}</ol></Section>}
    </Page>
  );
}

export function Accounts() {
  const { book, today, updateValues } = useOffice();
  const p = useMemo(() => position(book, today), [book, today]);
  const line = (id: string) => p.lines.find((l) => l.id === id)!;
  const groups = [["Cash and savings", ["everyday", "emergency", "reserve"]], ["Waiting to be invested", ["investing"]], ["Possessions", ["personal"]]] as const;
  return (
    <Page title="Accounts" intro="Money you can reach, and things you own. Investments have their own page." actions={<><button type="button" className="btn small" onClick={updateValues}>Update values</button><Add to="account" /></>}>
      {p.missing.length > 0 && <p className="warning"><b>Not in the totals:</b> {p.missing.join(". ")}.</p>}
      {!book.account.length && <p className="empty">Add your bank, mobile money and cash, each with the balance you see today.</p>}
      {groups.map(([title, purposes]) => {
        const rows = book.account.filter((a) => (purposes as readonly string[]).includes(a.data.purpose));
        return rows.length ? (
          <Section key={title} title={title} note={title === "Possessions" ? "These count towards net worth, but they aren’t investments." : undefined}>
            <Records of="account" empty="" rows={rows} columns={[
              { head: "Account", cell: (r) => r.data.name }, { head: "Purpose", cell: (r) => PURPOSE[r.data.purpose as keyof typeof PURPOSE] },
              { head: "Balance", num: true, cell: (r) => money(line(r.id).native, r.data.currency) }, { head: "In US dollars", num: true, cell: (r) => (line(r.id).usd === null && line(r.id).native !== null ? "No rate recorded" : usd(line(r.id).usd)) },
              { head: "As of", cell: (r) => <>{day(line(r.id).asOf)}{line(r.id).asOf && <small>{line(r.id).estimated ? "Estimate" : "Verified"}</small>}</> },
            ]} />
          </Section>
        ) : null;
      })}
      {book.valuation.length > 0 && (
        <Section title="Recorded values" note="Every balance and price you’ve entered. Correct one here, and the old figure stays in its history.">
          <Records of="valuation" empty="" rows={byDate(book.valuation).slice(0, 60)} columns={[
            { head: "For", cell: (r) => [...book.account, ...book.holding, ...book.debt].find((x) => x.id === r.data.subjectId)?.data.name ?? "Removed record" }, { head: "Date", cell: (r) => day(r.data.date) },
            { head: "Value", num: true, cell: (r) => money(r.data.amount, [...book.account, ...book.holding, ...book.debt].find((x) => x.id === r.data.subjectId)?.data.currency ?? "USD") },
            { head: "Source", cell: (r) => <>{{ manual: "Entered by hand", delayed: "Delayed price", live: "Live price" }[r.data.source as string]}<small>{r.data.evidence === "verified" ? "Verified" : "Estimate"}</small></> },
          ]} />
        </Section>
      )}
    </Page>
  );
}

export function Cashflow() {
  const { book, today } = useOffice();
  const [month, setMonth] = useState(today.slice(0, 7));
  const m = cashflow(book, ...monthRange(month));
  const p = useMemo(() => position(book, today), [book, today]);
  const r = resilience(book, p);
  const all = lastMonths(today, 12).map((x) => ({ x, ...cashflow(book, ...monthRange(x)) }));
  const rows = byDate(book.flow.filter((f) => f.data.date.startsWith(month)));
  return (
    <Page title="Cash flow" intro="What comes in, what goes out and what’s left" actions={<><Add to="flow" preset={{ kind: "income" }} label="Add income" /><Add to="flow" preset={{ kind: "expense" }} label="Add spending" /></>}>
      <div className="filter"><label htmlFor="month">Month</label><input id="month" type="month" value={month} max={today.slice(0, 7)} onChange={(e) => e.target.value && setMonth(e.target.value)} /></div>
      {!m.any && <p className="empty">Nothing recorded for {monthName(month)}.</p>}
      {m.any && <Stats items={[["In", usd(m.inTotal), m.recurring < m.inTotal ? `${usd(m.recurring)} of it is regular` : undefined], ["Out", usd(m.spent), m.debt ? `Includes ${usd(m.debt)} to debt` : undefined], ["Left over", usd(m.surplus), m.savingsRate !== null ? `${pct(m.savingsRate)} of income` : undefined], ["Invested", usd(m.invested), m.investmentRate !== null ? `${pct(m.investmentRate)} of income` : undefined], ["Spent", pct(m.expenseRatio), "of income"]]} />}
      {m.unconverted > 0 && <p className="warning">{m.unconverted} {m.unconverted === 1 ? "entry has" : "entries have"} no exchange rate, so {m.unconverted === 1 ? "it isn’t" : "they aren’t"} counted.</p>}
      <Stats items={[["Runway", r.runway === null ? NONE : `${r.runway.toFixed(1)} months`, "How long your savings would last with no income"], ["Usual month", r.month ? usd(r.month.surplus) : NONE, r.month ? `left over, averaged over ${r.month.months}` : "Needs one full month of records"], ["Debt repayments", pct(r.debtToIncome), "of regular income"]]} />
      {all.some((x) => x.any) && <Plot kind="bars" title="The last 12 months" labels={all.map((x) => monthName(x.x, true))} series={[{ name: "In", color: BLUE, values: all.map((x) => x.inTotal) }, { name: "Out", color: GOLD, values: all.map((x) => x.spent) }]} />}
      {m.expenses.length > 0 && <ShareBars title={`Where ${monthName(month)} went`} rows={[...m.expenses, ...(m.debt ? [{ category: "Debt payments", usd: m.debt }] : [])].map((x) => ({ label: x.category, usd: x.usd, pct: (x.usd / m.spent) * 100 }))} />}
      <Section title={`Entries in ${monthName(month)}`} note="Income you can’t count on is left out of your regular income, and out of the debt measure above.">
        <Records of="flow" empty="No entries for this month." rows={rows} columns={[{ head: "Category", cell: (x) => x.data.category }, { head: "Date", cell: (x) => day(x.data.date) }, { head: "Kind", cell: (x) => (x.data.kind === "income" ? (x.data.recurring ? "Regular income" : "One-off income") : "Spending") }, { head: "Amount", num: true, cell: (x) => money(x.data.amount, x.data.currency) }]} />
      </Section>
    </Page>
  );
}

const RATES = [0, 4, 6, 8, 10], YEARS = [1, 3, 5, 10, 20];
export function Contributions() {
  const { book, today } = useOffice();
  const s = settingsOf(book), k = contributions(book, today);
  const p = useMemo(() => position(book, today), [book, today]);
  const [start, setStart] = useState(p.grow.toFixed(2)), [each, setEach] = useState(k.planUsd?.toFixed(2) ?? ""), [times, setTimes] = useState(k.perYear ? String(k.perYear) : ""), [fee, setFee] = useState(String(s.fee ?? "")), [inf, setInf] = useState(String(s.inflation ?? ""));
  const n = (x: string) => (x.trim() === "" ? null : Number(x.replace(/[,$\s]/g, "")));
  const a = { start: n(start) ?? 0, each: n(each), times: n(times), fee: n(fee) ?? 0, inf: n(inf) };
  const ready = a.each !== null && a.each >= 0 && a.times !== null && Number.isInteger(a.times) && a.times >= 1 && a.times <= 366 && a.start >= 0 && a.fee >= 0 && a.fee < 100 && (a.inf === null || a.inf >= 0);
  const lines = ready ? RATES.map((r) => project(a.start, a.each!, a.times!, r, a.fee, a.inf, 20)) : [];
  const box = (label: string, v: string, set: (x: string) => void) => <div className="field"><label htmlFor={label}>{label}</label><input id={label} inputMode="decimal" value={v} onChange={(e) => set(e.target.value)} /></div>;
  return (
    <Page title="Contributions" intro="What you put aside from each pay. This is money you added, not money it earned." actions={<Add to="contribution" />}>
      <Stats items={[["This month", usd(k.thisMonth), k.monthlyPlan !== null ? `Plan ${usd(k.monthlyPlan)}` : undefined], ["This year", usd(k.thisYear), k.yearlyPlan !== null ? `A full year’s plan is ${usd(k.yearlyPlan)}` : undefined], ["All time", usd(k.total)], ["Invested", usd(k.invested)], ["Saved", usd(k.saved)], ["Missed", k.schedule.length ? String(k.missed) : NONE]]} />
      {!k.schedule.length && <Section title="Your plan" note={s.payFrequency === "irregular" ? "Your pay varies, so there’s no schedule to miss. Record each contribution as you make it." : "Say when you’re paid, and paydays will appear here with anything you missed."}><RecordForm inline collection="settings" rec={book.settings[0]} only={["payFrequency", "firstPayday", "contribution", "contributionCurrency"]} onDone={() => {}} /></Section>}
      {k.schedule.length > 0 && <Section title="Paydays"><ol className="paydays">{k.schedule.slice(-12).reverse().map((x) => <li key={x.date}><time dateTime={x.date}>{day(x.date)}</time><Status tone={{ made: "good", short: "watch", due: "none", missed: "act" }[x.state] as any}>{{ made: "Made", short: "Less than planned", due: "Due now", missed: "Missed" }[x.state]}</Status><span className="num">{usd(x.paid)}{x.planned !== null && <> of {usd(x.planned)}</>}</span></li>)}</ol></Section>}
      <Section title="What it could become" note="Hypothetical. These returns are assumptions, not forecasts, and real ones go up and down. You could end with less than you put in.">
        <div className="fields">{box("Starting amount (US$)", start, setStart)}{box("Each contribution (US$)", each, setEach)}{box("Contributions a year", times, setTimes)}{box("Fees (% a year)", fee, setFee)}{box("Inflation (% a year, optional)", inf, setInf)}</div>
        {!ready ? <p className="empty">Fill in the contribution and how many you make in a year.</p> : (
          <>
            <Plot title="Three of the five cases" labels={lines[0].map((x) => (x.year ? `Year ${x.year}` : "Now"))} series={[{ name: "8% a year", color: BLUE, values: lines[3].map((x) => x.value) }, { name: "4% a year", color: VIOLET, values: lines[1].map((x) => x.value) }, { name: "What you put in", color: GOLD, values: lines[0].map((x) => x.put), dash: true }]} />
            <Table head={[["Assumed return"], ...YEARS.map((y): [string, boolean] => [y === 1 ? "1 year" : `${y} years`, true])]} foot={<tr><th scope="row">You’d have put in</th>{YEARS.map((y) => <td key={y} className="num" data-label={y === 1 ? "1 year" : `${y} years`}>{usd(lines[0][y].put, true)}</td>)}</tr>}>
              {RATES.map((r, i) => <tr key={r}><th scope="row">{r}% a year</th>{YEARS.map((y) => <td key={y} className="num" data-label={y === 1 ? "1 year" : `${y} years`}>{usd(lines[i][y].value, true)}{lines[i][y].real !== null && <small>{usd(lines[i][y].real, true)} in today’s money</small>}</td>)}</tr>)}
            </Table>
          </>
        )}
      </Section>
      <Section title="Every contribution"><Records of="contribution" empty="None recorded yet." rows={byDate(book.contribution)} columns={[{ head: "Date", cell: (r) => day(r.data.date) }, { head: "Amount", num: true, cell: (r) => money(r.data.received, r.data.currency) }, { head: "Planned", num: true, cell: (r) => (r.data.planned === null ? "–" : money(r.data.planned, r.data.currency)) }, { head: "Went to", cell: (r) => DEST[r.data.destination as keyof typeof DEST] }, { head: "Note", cell: (r) => r.data.note || "–" }]} /></Section>
    </Page>
  );
}

export function Debts() {
  const { book, today, updateValues } = useOffice();
  const s = settingsOf(book);
  const p = useMemo(() => position(book, today), [book, today]);
  const [extra, setExtra] = useState("0");
  const live = p.debts.filter((d) => (d.amount ?? 1) > 0);
  const known = live.filter((d) => d.usd !== null && d.data.rate !== null && d.data.minimum !== null);
  const owed = known.map((d) => ({ id: d.id, name: d.data.name, balance: d.usd!, rate: d.data.rate!, minimum: toUsd(book, d.data.minimum!, d.data.currency, today) ?? 0 }));
  const more = Math.max(0, Number(extra.replace(/[,$\s]/g, "")) || 0);
  const av = payoff(owed, more, "avalanche", today), sn = payoff(owed, more, "snowball", today);
  const r = resilience(book, p);
  const len = Math.max(av.series.length, sn.series.length);
  const step = Math.max(1, Math.ceil(len / 60));
  const idx = Array.from({ length: Math.ceil(len / step) }, (_, i) => i * step);
  if (idx.at(-1) !== len - 1) idx.push(len - 1);
  return (
    <Page title="Debts" intro="What you owe, what it costs and when it ends" actions={<><button type="button" className="btn small" onClick={updateValues}>Update values</button><Add to="debt" />{book.debt.length > 0 && <Add to="debtPayment" label="Record a payment" />}</>}>
      {!book.debt.length ? <p className="empty">No debts recorded. If you owe nothing, that’s one of the strongest places to start from.</p> : (
        <>
          <Stats items={[["Total owed", usd(p.liabilities)], ["Minimum payments", usd(r.minimums), "a month"], ["Share of regular income", pct(r.debtToIncome)]]} />
          <Section title="Register">
            <Records of="debt" empty="" rows={book.debt} columns={[
              { head: "Debt", cell: (d) => d.data.name }, { head: "Owed", num: true, cell: (d) => { const x = p.debts.find((y) => y.id === d.id)!; return <>{money(x.amount, d.data.currency)}{x.asOf && <small>{x.estimated ? "Estimate" : "Verified"}, from {day(x.asOf)}</small>}</>; } },
              { head: "Interest", num: true, cell: (d) => <>{pct(d.data.rate)}{s.highInterest !== null && d.data.rate !== null && d.data.rate >= s.highInterest && <small>High-interest</small>}</> }, { head: "Minimum", num: true, cell: (d) => money(d.data.minimum, d.data.currency) }, { head: "Due", cell: (d) => (d.data.dueDay ? `Day ${d.data.dueDay}` : "Not recorded") },
            ]} />
          </Section>
          <Section title="Paying it off" note="A projection from today’s balances and rates, in US dollars. When one debt clears, its payment moves to the next.">
            {known.length < live.length && <p className="warning">Left out: {live.filter((d) => !known.includes(d)).map((d) => d.data.name).join(", ")}. Each needs a balance, a rate and a minimum payment.</p>}
            {owed.length > 0 && (
              <>
                <div className="fields"><div className="field"><label htmlFor="extra">Extra each month, on top of the minimums (US$)</label><input id="extra" inputMode="decimal" value={extra} onChange={(e) => setExtra(e.target.value)} /></div></div>
                <Table head={[["Method"], ["Debt-free", true], ["Interest you’d pay", true], ["First debt cleared"]]}>
                  {([["Avalanche: highest rate first", av], ["Snowball: smallest balance first", sn]] as const).map(([name, x]) => <tr key={name}><th scope="row">{name}</th><td className="num" data-label="Debt-free">{x.ok ? <>{monthName(x.date)}<small>{x.months} {x.months === 1 ? "month" : "months"}</small></> : "Never, at this rate"}</td><td className="num" data-label="Interest">{x.ok ? usd(x.interest) : "–"}</td><td data-label="First cleared">{x.cleared[0] ? `${x.cleared[0].name}, ${monthName(x.cleared[0].date)}` : "–"}</td></tr>)}
                </Table>
                {!av.ok ? <p className="warning">These payments don’t cover the interest, so the debt grows. It needs a larger payment or a lower rate.</p> : sn.ok && <p>{sn.interest - av.interest > 0.5 ? `Avalanche saves ${usd(sn.interest - av.interest)} in interest. Snowball gives you an earlier win. The better one is the one you’ll keep to.` : "Both methods cost about the same here."}</p>}
                {av.ok && <Plot title="Balance over time" labels={idx.map((i) => (i ? monthName(addMonths(today, i), true) : "Now"))} series={[{ name: "Avalanche", color: BLUE, values: idx.map((i) => av.series[i]?.balance ?? 0) }, ...(owed.length > 1 ? [{ name: "Snowball", color: GOLD, values: idx.map((i) => sn.series[i]?.balance ?? 0), dash: true }] : [])]} />}
              </>
            )}
          </Section>
          <Section title="Payments"><Records of="debtPayment" empty="No payments recorded yet." rows={byDate(book.debtPayment)} columns={[{ head: "Date", cell: (r) => day(r.data.date) }, { head: "Debt", cell: (r) => book.debt.find((d) => d.id === r.data.debtId)?.data.name ?? "Removed" }, { head: "Paid", num: true, cell: (r) => money(r.data.amount, book.debt.find((d) => d.id === r.data.debtId)?.data.currency ?? "USD") }, { head: "Interest", num: true, cell: (r) => (r.data.interest === null ? NONE : money(r.data.interest, book.debt.find((d) => d.id === r.data.debtId)?.data.currency ?? "USD")) }]} /></Section>
        </>
      )}
    </Page>
  );
}
