import { CATEGORY, CLASSES, PAY, settingsOf, type AssetClass, type Book, type Data, type Rec } from "./types.ts";

// Every figure in the office comes from here. A value that can't be worked out is null, never zero.

const DAY = 86400000;
const at = (d: string) => Date.parse(d + "T00:00:00Z");
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
export const addMonths = (d: string, n: number) => {
  const [y, m, day] = d.split("-").map(Number);
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return iso(Date.UTC(y, m - 1 + n, Math.min(day, last)));
};
export const monthsBetween = (a: string, b: string) => (at(b) - at(a)) / DAY / 30.4375;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const latest = <T extends { data: { date: string }; createdAt: string }>(rows: T[], on: string): T | undefined =>
  rows.filter((r) => r.data.date <= on).sort((a, b) => a.data.date.localeCompare(b.data.date) || a.createdAt.localeCompare(b.createdAt)).at(-1);

/** Units of a currency for one US dollar on a date, or null when no rate has been recorded by then. */
export function rateOn(b: Book, currency: string, on: string): { rate: number; date: string } | null {
  if (currency === "USD") return { rate: 1, date: on };
  const kind = settingsOf(b).fxKind;
  const r = latest(b.fx.filter((f) => f.data.currency === currency && f.data.kind === kind), on);
  return r ? { rate: r.data.rate, date: r.data.date } : null;
}
export function toUsd(b: Book, amount: number, currency: string, on: string, perUsd?: number | null): number | null {
  if (currency === "USD") return amount;
  const rate = perUsd || rateOn(b, currency, on)?.rate;
  return rate ? amount / rate : null;
}

export type Held = {
  id: string; data: Data<"holding">; cls: AssetClass; units: number; cost: number; costUsd: number | null; price: number | null; priceDate: string | null; priceFrom: string;
  value: number | null; valueUsd: number | null; realisedUsd: number | null; dividendsUsd: number | null; feesUsd: number | null; taxUsd: number | null; investedUsd: number | null;
  /** The unrealised gain split into what the asset did and what the currency did. */
  assetEffect: number | null; currencyEffect: number | null; estimated: boolean;
};

/** Average cost, in the original currency and in dollars at each trade's own rate. */
export function held(b: Book, h: Rec<"holding">, on: string): Held {
  const cur = h.data.currency;
  let units = 0, cost = 0, costUsd: number | null = 0, realisedUsd: number | null = 0, dividendsUsd: number | null = 0, feesUsd: number | null = 0, taxUsd: number | null = 0, investedUsd: number | null = 0;
  let lastPrice: { price: number; date: string } | null = null;
  let estimated = false;
  const plus = (a: number | null, x: number | null) => (a === null || x === null ? null : a + x);
  const trades = b.trade.filter((t) => t.data.holdingId === h.id && t.data.date <= on).sort((x, y) => x.data.date.localeCompare(y.data.date) || x.createdAt.localeCompare(y.createdAt));
  for (const { data: t } of trades) {
    const usd = (n: number) => toUsd(b, n, cur, t.date, t.perUsd);
    if (t.evidence === "estimated") estimated = true;
    if (t.type === "buy") {
      const paid = t.units! * t.price! + t.fees;
      units += t.units!;
      cost += paid;
      costUsd = plus(costUsd, usd(paid));
      investedUsd = plus(investedUsd, usd(paid));
    } else if (t.type === "sell") {
      const share = units > 0 ? Math.min(1, t.units! / units) : 0;
      const got = usd(t.units! * t.price! - t.fees);
      realisedUsd = plus(realisedUsd, got === null || costUsd === null ? null : got - costUsd * share);
      cost -= cost * share;
      if (costUsd !== null) costUsd -= costUsd * share;
      units = Math.max(0, units - t.units!);
      if (units < 1e-9) units = 0;
    } else if (t.type === "dividend") dividendsUsd = plus(dividendsUsd, usd(t.amount! - t.fees));
    else if (t.type === "tax") taxUsd = plus(taxUsd, usd(t.amount!));
    else feesUsd = plus(feesUsd, usd(t.amount!));
    if (t.type === "buy" || t.type === "sell") {
      feesUsd = plus(feesUsd, usd(t.fees));
      lastPrice = { price: t.price!, date: t.date };
    }
  }
  const v = latest(b.valuation.filter((x) => x.data.subjectId === h.id), on);
  const useValuation = v && (!lastPrice || v.data.date >= lastPrice.date);
  const price = useValuation ? v.data.amount : (lastPrice?.price ?? null);
  const priceDate = useValuation ? v.data.date : (lastPrice?.date ?? null);
  const priceFrom = useValuation ? { manual: "Entered by hand", delayed: "Delayed price", live: "Live price" }[v.data.source] : price === null ? "No price yet" : "Last trade price";
  if (useValuation && v.data.evidence === "estimated") estimated = true;
  const value = units === 0 ? 0 : price === null ? null : units * price;
  const rate = rateOn(b, cur, on)?.rate ?? null;
  const valueUsd = value === null ? null : value === 0 ? 0 : rate ? value / rate : null;
  const known = valueUsd !== null && costUsd !== null && rate !== null && value !== null;
  return {
    id: h.id, data: h.data, cls: CATEGORY[h.data.category].cls, units, cost, costUsd, price, priceDate, priceFrom, value, valueUsd, realisedUsd, dividendsUsd, feesUsd, taxUsd, investedUsd, estimated,
    assetEffect: known ? (value! - cost) / rate! : null,
    currencyEffect: known ? cost / rate! - costUsd! : null,
  };
}

/** The last statement, less anything repaid since. */
export function debtBalance(b: Book, d: Rec<"debt">, on: string): { amount: number | null; asOf: string | null; estimated: boolean } {
  const s = latest(b.valuation.filter((v) => v.data.subjectId === d.id), on);
  if (!s) return { amount: null, asOf: null, estimated: true };
  const since = b.debtPayment.filter((p) => p.data.debtId === d.id && p.data.date > s.data.date && p.data.date <= on);
  const principal = sum(since.map((p) => p.data.amount - (p.data.interest ?? 0)));
  return { amount: Math.max(0, s.data.amount - principal), asOf: s.data.date, estimated: since.length > 0 || s.data.evidence === "estimated" };
}

export type Line = { id: string; name: string; group: "preserve" | "grow" | "personal"; cls: AssetClass | null; currency: string; country: string; sector: string; market: string; native: number | null; usd: number | null; asOf: string | null; estimated: boolean };

export function position(b: Book, on: string) {
  const missing: string[] = [];
  const need = (label: string, native: number | null, currency: string) => {
    if (native === null) missing.push(`${label} has no value recorded`);
    else if (native !== 0 && !rateOn(b, currency, on)) missing.push(`${label} is in ${currency}, and there’s no ${settingsOf(b).fxKind} rate recorded`);
  };
  const holdings = b.holding.map((h) => held(b, h, on));
  const lines: Line[] = [];
  for (const a of b.account) {
    const v = latest(b.valuation.filter((x) => x.data.subjectId === a.id), on);
    const native = v?.data.amount ?? null;
    need(a.data.name, native, a.data.currency);
    lines.push({
      id: a.id, name: a.data.name, group: a.data.purpose === "personal" ? "personal" : a.data.purpose === "investing" ? "grow" : "preserve", cls: a.data.purpose === "investing" ? "cash" : null,
      currency: a.data.currency, country: a.data.country, sector: "", market: "", native, usd: native === null ? null : toUsd(b, native, a.data.currency, on), asOf: v?.data.date ?? null, estimated: v?.data.evidence !== "verified",
    });
  }
  for (const h of holdings) {
    if (h.units === 0 && !b.trade.some((t) => t.data.holdingId === h.id && t.data.date <= on)) continue;
    if (h.units > 0) need(h.data.name, h.value, h.data.currency);
    lines.push({ id: h.id, name: h.data.name, group: "grow", cls: h.cls, currency: h.data.currency, country: h.data.country, sector: h.data.sector, market: h.data.market, native: h.value, usd: h.valueUsd, asOf: h.priceDate, estimated: h.estimated });
  }
  const debts = b.debt.map((d) => {
    const bal = debtBalance(b, d, on);
    need(d.data.name, bal.amount, d.data.currency);
    return { id: d.id, data: d.data, ...bal, usd: bal.amount === null ? null : toUsd(b, bal.amount, d.data.currency, on) };
  });
  const total = (f: (l: Line) => boolean) => sum(lines.filter(f).map((l) => l.usd ?? 0));
  const known = lines.some((l) => l.usd !== null) || debts.some((d) => d.usd !== null);
  const assets = total(() => true);
  const liabilities = sum(debts.map((d) => d.usd ?? 0));
  const investing = lines.filter((l) => l.group === "grow");
  const emergencyIds = new Set(b.account.filter((a) => a.data.purpose === "emergency").map((a) => a.id));
  return {
    on, lines, debts, holdings, missing, known, assets, liabilities, netWorth: assets - liabilities,
    preserve: total((l) => l.group === "preserve"), grow: total((l) => l.group === "grow"), personal: total((l) => l.group === "personal"),
    emergency: total((l) => emergencyIds.has(l.id)), hasEmergency: emergencyIds.size > 0, investing,
  };
}
export type Position = ReturnType<typeof position>;

/** Share of the portfolio by some property, largest first. */
export function shares(p: Position, by: (l: Line) => string): { key: string; usd: number; pct: number }[] {
  const m = new Map<string, number>();
  for (const l of p.investing) if (l.usd) m.set(by(l) || "Not recorded", (m.get(by(l) || "Not recorded") ?? 0) + l.usd);
  return [...m].map(([key, usd]) => ({ key, usd, pct: p.grow ? (usd / p.grow) * 100 : 0 })).sort((a, b) => b.usd - a.usd);
}

/** What the net position is exposed to in each currency: assets less debts. */
export function currencyExposure(p: Position) {
  const m = new Map<string, { assets: number; debts: number }>();
  const slot = (c: string) => m.get(c) ?? m.set(c, { assets: 0, debts: 0 }).get(c)!;
  for (const l of p.lines) slot(l.currency).assets += l.usd ?? 0;
  for (const d of p.debts) slot(d.data.currency).debts += d.usd ?? 0;
  return [...m].map(([currency, x]) => ({ currency, ...x, net: x.assets - x.debts })).sort((a, b) => b.assets + b.debts - a.assets - a.debts);
}

export const firstDate = (b: Book) => [...b.valuation, ...b.trade].map((r) => r.data.date).sort()[0] ?? null;

/** Month ends from the first record to today. */
export function history(b: Book, on: string, months = 36) {
  const first = firstDate(b);
  if (!first) return [];
  const points: string[] = [];
  let [y, m] = on.split("-").map(Number);
  points.push(on);
  while (points.length < months) {
    const end = iso(Date.UTC(y, m - 1, 0));
    if (end < first) break;
    points.unshift(end);
    [y, m] = end.split("-").map(Number);
  }
  return points.map((d) => {
    const p = position(b, d);
    const put = sum(p.holdings.map((h) => h.costUsd ?? 0)) + sum(p.lines.filter((l) => l.cls === "cash").map((l) => l.usd ?? 0));
    return { date: d, netWorth: p.netWorth, assets: p.assets, liabilities: p.liabilities, portfolio: p.grow, cost: put, preserve: p.preserve };
  });
}

export function performance(b: Book, p: Position) {
  const hs = p.holdings.filter((h) => b.trade.some((t) => t.data.holdingId === h.id));
  const add = (f: (h: Held) => number | null) => (hs.some((h) => f(h) === null) ? null : sum(hs.map((h) => f(h)!)));
  const invested = add((h) => h.investedUsd), value = add((h) => h.valueUsd), cost = add((h) => h.costUsd);
  const realised = add((h) => h.realisedUsd), dividends = add((h) => h.dividendsUsd), fees = add((h) => h.feesUsd), tax = add((h) => h.taxUsd);
  const separate = hs.length ? sum(b.trade.filter((t) => (t.data.type === "fee" || t.data.type === "tax") && t.data.date <= p.on).map((t) => { const h = b.holding.find((x) => x.id === t.data.holdingId); return h ? (toUsd(b, t.data.amount!, h.data.currency, t.data.date, t.data.perUsd) ?? 0) : 0; })) : 0;
  const unrealised = value === null || cost === null ? null : value - cost;
  const gain = unrealised === null || realised === null || dividends === null ? null : unrealised + realised + dividends - separate;
  return {
    count: hs.length, invested, value, cost, realised, dividends, fees, tax, unrealised, gain, pct: gain === null || !invested ? null : (gain / invested) * 100,
    assetEffect: add((h) => h.assetEffect), currencyEffect: add((h) => h.currencyEffect), yearly: moneyWeighted(b, p),
  };
}

/** Yearly money-weighted return. Null with under a year of history, where it would mislead. */
function moneyWeighted(b: Book, p: Position): number | null {
  const flows: [number, number][] = [];
  for (const t of b.trade) {
    const h = b.holding.find((x) => x.id === t.data.holdingId);
    if (!h || t.data.date > p.on) continue;
    const d = t.data;
    const native = d.type === "buy" ? -(d.units! * d.price! + d.fees) : d.type === "sell" ? d.units! * d.price! - d.fees : d.type === "dividend" ? d.amount! - d.fees : -d.amount!;
    const usd = toUsd(b, native, h.data.currency, d.date, d.perUsd);
    if (usd === null) return null;
    flows.push([at(d.date), usd]);
  }
  if (!flows.length || p.holdings.some((h) => h.valueUsd === null)) return null;
  const end = at(p.on);
  if (end - Math.min(...flows.map((f) => f[0])) < 365 * DAY) return null;
  flows.push([end, sum(p.holdings.map((h) => h.valueUsd!))]);
  const npv = (r: number) => sum(flows.map(([t, v]) => v * (1 + r) ** ((end - t) / DAY / 365.25)));
  let lo = -0.99, hi = 10;
  if (npv(lo) * npv(hi) > 0) return null;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (npv(lo) * npv(mid) <= 0) hi = mid;
    else lo = mid;
  }
  return ((lo + hi) / 2) * 100;
}

/** Paydays from the first one up to a date. Empty when pay is irregular or not set. */
export function paydays(s: Data<"settings">, until: string): string[] {
  if (!s.firstPayday || !s.payFrequency || s.payFrequency === "irregular") return [];
  const out: string[] = [];
  for (let i = 0; i < 3000; i++) {
    const d =
      s.payFrequency === "monthly" ? addMonths(s.firstPayday, i)
      : s.payFrequency === "twiceMonthly" ? (i % 2 ? iso(at(addMonths(s.firstPayday, (i - 1) / 2)) + 15 * DAY) : addMonths(s.firstPayday, i / 2))
      : iso(at(s.firstPayday) + i * DAY * (s.payFrequency === "weekly" ? 7 : 14));
    if (d > until) break;
    out.push(d);
  }
  return out;
}
export const perYear = (s: Data<"settings">) => (s.payFrequency && s.payFrequency !== "irregular" ? PAY[s.payFrequency] : null);

export function contributions(b: Book, on: string) {
  const s = settingsOf(b);
  const rows = b.contribution.filter((c) => c.data.date <= on);
  const usd = (c: Rec<"contribution">) => toUsd(b, c.data.received, c.data.currency, c.data.date, c.data.perUsd) ?? 0;
  const due = paydays(s, on);
  const next = paydays(s, iso(at(on) + 40 * DAY)).find((d) => d > on) ?? null;
  // Each payday owns the days until the next one. Today's payday isn't missed until it has passed.
  const schedule = due.map((d, i) => {
    const end = due[i + 1] ?? next ?? "9999";
    const got = rows.filter((c) => c.data.date >= d && c.data.date < end);
    const paid = sum(got.map(usd));
    const planned = s.contribution === null ? null : toUsd(b, s.contribution, s.contributionCurrency, d);
    const state = paid > 0 ? (planned !== null && paid + 0.005 < planned ? "short" : "made") : i === due.length - 1 ? "due" : "missed";
    return { date: d, planned, paid, state: state as "made" | "short" | "due" | "missed" };
  });
  const year = on.slice(0, 4), month = on.slice(0, 7);
  const n = perYear(s);
  const planUsd = s.contribution === null ? null : toUsd(b, s.contribution, s.contributionCurrency, on);
  const to = (d: string) => sum(rows.filter((c) => c.data.destination === d).map(usd));
  return {
    total: sum(rows.map(usd)), invested: to("invested"), saved: to("saved"), debt: to("debt"), elsewhere: to("elsewhere"),
    thisYear: sum(rows.filter((c) => c.data.date.startsWith(year)).map(usd)), thisMonth: sum(rows.filter((c) => c.data.date.startsWith(month)).map(usd)),
    schedule, missed: schedule.filter((x) => x.state === "missed").length, next,
    yearlyPlan: n && planUsd !== null ? n * planUsd : null, monthlyPlan: n && planUsd !== null ? (n * planUsd) / 12 : null, perYear: n, planUsd,
  };
}

export type Projection = { year: number; put: number; value: number; real: number | null };
/** Hypothetical growth. The fee comes off the return, and "real" is in today's money. */
export function project(start: number, each: number, times: number, returnPct: number, feePct: number, inflationPct: number | null, years: number): Projection[] {
  const step = (1 + (returnPct - feePct) / 100) ** (1 / times);
  const out: Projection[] = [{ year: 0, put: start, value: start, real: start }];
  let value = start, put = start;
  for (let y = 1; y <= years; y++) {
    for (let i = 0; i < times; i++) {
      value = value * step + each;
      put += each;
    }
    out.push({ year: y, put, value, real: inflationPct === null ? null : value / (1 + inflationPct / 100) ** y });
  }
  return out;
}
/** The yearly return needed to reach a target, or null if it's beyond 100% a year. */
export function requiredReturn(start: number, monthly: number, months: number, target: number): number | null {
  if (months <= 0) return null;
  const end = (r: number) => {
    const step = (1 + r) ** (1 / 12);
    let v = start;
    for (let i = 0; i < months; i++) v = v * step + monthly;
    return v;
  };
  if (end(0) >= target) return 0;
  if (end(1) < target) return null;
  let lo = 0, hi = 1;
  for (let i = 0; i < 60; i++) end((lo + hi) / 2) < target ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2);
  return hi * 100;
}

export type Owed = { id: string; name: string; balance: number; rate: number; minimum: number };
/** Pays every minimum, then puts whatever is left on one debt at a time. */
export function payoff(debts: Owed[], extra: number, order: "avalanche" | "snowball", from: string) {
  const live = debts.filter((d) => d.balance > 0).map((d) => ({ ...d }));
  const budget = sum(live.map((d) => d.minimum)) + extra;
  const series = [{ month: 0, balance: sum(live.map((d) => d.balance)) }];
  const cleared: { name: string; date: string }[] = [];
  let interest = 0;
  for (let m = 1; m <= 600 && live.some((d) => d.balance > 0); m++) {
    for (const d of live) {
      const i = d.balance * (d.rate / 1200);
      interest += i;
      d.balance += i;
    }
    let left = budget;
    const pay = (d: Owed, most: number) => {
      if (d.balance <= 0) return;
      const x = Math.min(d.balance, most, left);
      d.balance -= x;
      left -= x;
      if (d.balance < 0.005) {
        d.balance = 0;
        cleared.push({ name: d.name, date: addMonths(from, m) });
      }
    };
    for (const d of live) pay(d, d.minimum);
    for (const d of [...live].sort((a, b) => (order === "avalanche" ? b.rate - a.rate || a.balance - b.balance : a.balance - b.balance || b.rate - a.rate))) pay(d, left);
    series.push({ month: m, balance: sum(live.map((d) => d.balance)) });
    // Not shrinking after a year of payments means it never will.
    if (m === 12 && series[12].balance >= series[0].balance) return { ok: false as const, series, cleared, interest, months: null, date: null };
  }
  const ok = live.every((d) => d.balance <= 0);
  const months = series.length - 1;
  return ok ? { ok: true as const, series, cleared, interest, months, date: addMonths(from, months) } : { ok: false as const, series, cleared, interest, months: null, date: null };
}

export function cashflow(b: Book, from: string, to: string) {
  const inside = <T extends { data: { date: string } }>(rows: T[]) => rows.filter((r) => r.data.date >= from && r.data.date <= to);
  let unconverted = 0;
  const usd = (n: number, cur: string, d: string, per?: number | null) => {
    const x = toUsd(b, n, cur, d, per);
    if (x === null) unconverted++;
    return x ?? 0;
  };
  const by = (kind: string) => {
    const m = new Map<string, number>();
    for (const { data: f } of inside(b.flow)) if (f.kind === kind) m.set(f.category, (m.get(f.category) ?? 0) + usd(f.amount, f.currency, f.date, f.perUsd));
    return [...m].map(([category, usd]) => ({ category, usd })).sort((x, y) => y.usd - x.usd);
  };
  const income = by("income"), expenses = by("expense");
  const debt = sum(inside(b.debtPayment).map((p) => usd(p.data.amount, b.debt.find((d) => d.id === p.data.debtId)?.data.currency ?? "USD", p.data.date, p.data.perUsd)));
  const puts = inside(b.contribution);
  const put = (d: string) => sum(puts.filter((c) => c.data.destination === d).map((c) => usd(c.data.received, c.data.currency, c.data.date, c.data.perUsd)));
  const invested = put("invested"), saved = put("saved");
  const inTotal = sum(income.map((x) => x.usd)), spent = sum(expenses.map((x) => x.usd)) + debt;
  const recurring = sum(inside(b.flow).filter((f) => f.data.kind === "income" && f.data.recurring).map((f) => usd(f.data.amount, f.data.currency, f.data.date, f.data.perUsd)));
  const pct = (n: number) => (inTotal > 0 ? (n / inTotal) * 100 : null);
  return { from, to, income, expenses, debt, invested, saved, inTotal, spent, recurring, surplus: inTotal - spent, savingsRate: pct(inTotal - spent), investmentRate: pct(invested), expenseRatio: pct(spent), unconverted, any: inTotal > 0 || spent > 0 };
}
export const monthRange = (month: string): [string, string] => [`${month}-01`, iso(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0))];
/** Average over the last full months that have any records, up to six. */
export function typicalMonth(b: Book, on: string) {
  const months = [...Array(6)].map((_, i) => addMonths(on.slice(0, 7) + "-01", -(i + 1)).slice(0, 7)).map((m) => cashflow(b, ...monthRange(m))).filter((m) => m.any);
  if (!months.length) return null;
  const avg = (f: (m: (typeof months)[0]) => number) => sum(months.map(f)) / months.length;
  return { months: months.length, income: avg((m) => m.inTotal), recurring: avg((m) => m.recurring), spent: avg((m) => m.spent), surplus: avg((m) => m.surplus) };
}
export function resilience(b: Book, p: Position) {
  const m = typicalMonth(b, p.on);
  const minimums = sum(p.debts.filter((d) => (d.amount ?? 0) > 0).map((d) => (d.data.minimum === null ? 0 : (toUsd(b, d.data.minimum, d.data.currency, p.on) ?? 0))));
  return {
    month: m, minimums,
    runway: m && m.spent > 0 ? p.preserve / m.spent : null,
    emergencyMonths: m && m.spent > 0 ? p.emergency / m.spent : null,
    debtToIncome: m && m.recurring > 0 ? (minimums / m.recurring) * 100 : null,
  };
}

export type GoalState = "completed" | "onTrack" | "atRisk" | "behind" | "unknown";
export function goalStatus(b: Book, g: Rec<"goal">, p: Position) {
  const d = g.data;
  const measured = {
    manual: d.current === null ? null : toUsd(b, d.current, d.currency, p.on),
    netWorth: p.known ? p.netWorth : null, portfolio: p.known ? p.grow : null, emergency: p.hasEmergency ? p.emergency : null,
    property: p.known ? sum(p.investing.filter((l) => l.cls === "realEstate").map((l) => l.usd ?? 0)) : null,
    business: p.known ? sum(p.investing.filter((l) => l.cls === "business").map((l) => l.usd ?? 0)) : null,
  }[d.measure];
  const target = d.target === null ? null : toUsd(b, d.target, d.currency, p.on);
  const perMonth = d.perMonth === null ? null : toUsd(b, d.perMonth, d.currency, p.on);
  const pct = target && measured !== null ? Math.max(0, (measured / target) * 100) : null;
  const left = d.targetDate ? Math.max(0, monthsBetween(p.on, d.targetDate)) : null;
  const gap = target !== null && measured !== null ? Math.max(0, target - measured) : null;
  const needed = gap !== null && left ? gap / left : null;
  let state: GoalState = "unknown", why = "";
  if (target === null) why = "Add a target amount";
  else if (measured === null) why = "Nothing recorded to measure it against yet";
  else if (measured >= target) state = "completed";
  else if (left === null) why = "Add a target date to see whether it’s on track";
  else if (left === 0) (state = "behind"), (why = "The date has passed");
  else {
    // Contributions only: no growth is assumed.
    const reach = (measured + (perMonth ?? 0) * left) / target;
    state = reach >= 1 ? "onTrack" : reach >= 0.85 ? "atRisk" : "behind";
    why = `Before any growth, it needs about $${Math.ceil(needed!).toLocaleString("en-US")} a month`;
  }
  return { current: measured, target, pct, state, why, needed, perMonth, left };
}

/** Where the portfolio sits against the limits in the policy. */
export function compliance(b: Book, p: Position) {
  const doc = b.ipsVersion.slice().sort((x, y) => y.data.number - x.data.number)[0]?.data.doc ?? null;
  const cls = shares(p, (l) => l.cls ?? "");
  const allocation = (Object.keys(CLASSES) as AssetClass[]).map((k) => {
    const have = cls.find((s) => s.key === k);
    const rule = doc?.allocation[k] ?? { min: null, target: null, max: null };
    const pct = have?.pct ?? 0;
    const drift = rule.target === null ? null : pct - rule.target;
    const state = !doc || !p.grow ? "none" : (rule.max !== null && pct > rule.max + 0.05) || (rule.min !== null && pct < rule.min - 0.05) ? "outside" : drift !== null && doc.limits.drift !== null && Math.abs(drift) > doc.limits.drift ? "drifting" : rule.target === null && rule.min === null && rule.max === null ? "none" : "inside";
    return { key: k, label: CLASSES[k], pct, usd: have?.usd ?? 0, ...rule, drift, state: state as "none" | "inside" | "drifting" | "outside" };
  });
  const limits = !doc || !p.grow ? [] : ([["asset", "Largest single investment", (l: Line) => l.name], ["sector", "Largest sector", (l: Line) => l.sector], ["country", "Largest country", (l: Line) => l.country], ["currency", "Largest currency", (l: Line) => l.currency]] as const).map(([key, label, by]) => {
    const top = shares(p, by)[0];
    const max = doc.limits[key];
    return { key, label, top: top?.key ?? "", pct: top?.pct ?? 0, max, ok: max === null ? null : (top?.pct ?? 0) <= max + 0.05 };
  });
  return { doc, allocation, limits, breaches: allocation.filter((a) => a.state === "outside").length + limits.filter((l) => l.ok === false).length };
}

/** New money goes to whatever is furthest below its target. Nothing is sold. */
export function directContribution(p: Position, c: ReturnType<typeof compliance>, amount: number) {
  const rows = c.allocation.filter((a) => a.target !== null);
  if (!rows.length || Math.abs(sum(rows.map((r) => r.target!)) - 100) > 0.5) return null;
  const after = p.grow + amount;
  const gaps = rows.map((r) => ({ label: r.label, gap: Math.max(0, (after * r.target!) / 100 - r.usd) }));
  const all = sum(gaps.map((g) => g.gap));
  return all ? gaps.map((g) => ({ label: g.label, usd: (g.gap / all) * amount })).filter((g) => g.usd >= 0.01) : null;
}

const DUE = { monthly: 1, quarterly: 3, annual: 12 } as const;
export function reviewsDue(b: Book, on: string) {
  const start = b.settings[0]?.createdAt.slice(0, 10) ?? on;
  return (Object.keys(DUE) as (keyof typeof DUE)[]).map((kind) => {
    const last = b.review.filter((r) => r.data.kind === kind).map((r) => r.data.date).sort().at(-1) ?? null;
    const due = addMonths(last ?? start, DUE[kind]);
    return { kind, last, due, late: due <= on };
  });
}

export type Finding = { tone: "good" | "watch" | "act"; title: string; text: string; to: string };
export function health(b: Book, p: Position): Finding[] {
  const s = settingsOf(b), r = resilience(b, p), c = compliance(b, p), k = contributions(b, p.on), out: Finding[] = [];
  const add = (tone: Finding["tone"], title: string, text: string, to: string) => out.push({ tone, title, text, to });
  if (p.missing.length) add("watch", `${p.missing.length} ${p.missing.length === 1 ? "item is" : "items are"} left out of the totals`, `${p.missing.slice(0, 3).join(". ")}.`, p.missing[0].includes("rate") ? "settings" : "accounts");
  const costly = p.debts.filter((d) => (d.amount ?? 0) > 0 && d.data.rate !== null && s.highInterest !== null && d.data.rate >= s.highInterest);
  if (costly.length) add("act", "High-interest debt comes first", `${costly.map((d) => `${d.data.name} at ${d.data.rate}%`).join(", ")}. Paying this down is a certain saving, and an investment return isn’t.`, "debts");
  const noRate = p.debts.filter((d) => (d.amount ?? 0) > 0 && d.data.rate === null);
  if (noRate.length) add("watch", "A debt has no interest rate", `${noRate.map((d) => d.data.name).join(", ")}. Without it, the cost can’t be worked out.`, "debts");
  if (r.emergencyMonths !== null && s.emergencyMonths) r.emergencyMonths >= s.emergencyMonths
    ? add("good", "Your emergency reserve is full", `It covers ${r.emergencyMonths.toFixed(1)} months of spending.`, "accounts")
    : add(r.emergencyMonths < 1 ? "act" : "watch", "The emergency reserve is short", `It covers ${r.emergencyMonths.toFixed(1)} of the ${s.emergencyMonths} months you’re aiming for.`, "accounts");
  else if (p.known) add("watch", "Your reserve can’t be measured yet", s.emergencyMonths ? "Record a full month of spending first." : "Choose how many months of spending it should cover.", s.emergencyMonths ? "cashflow" : "settings");
  if (r.debtToIncome !== null && r.debtToIncome > 0) add(r.debtToIncome > 36 ? "act" : "good", `Debt repayments take ${r.debtToIncome.toFixed(0)}% of regular income`, r.debtToIncome > 36 ? "Many lenders treat more than about 36% as stretched." : "That’s under the 36% many lenders treat as stretched.", "debts");
  if (r.month && r.month.surplus < 0) add("act", "You’re spending more than you earn", `About $${Math.round(-r.month.surplus)} a month, averaged over ${r.month.months} ${r.month.months === 1 ? "month" : "months"}.`, "cashflow");
  if (k.missed) add("watch", `${k.missed} missed ${k.missed === 1 ? "contribution" : "contributions"}`, "Record what happened, even when the answer is nothing.", "contributions");
  else if (k.schedule.filter((x) => x.state === "made").length >= 3) add("good", "Every contribution has been made", `${k.schedule.filter((x) => x.state === "made").length} paydays in a row.`, "contributions");
  if (!c.doc) add("watch", "Your policy isn’t adopted yet", "Until it is, nothing can be checked against it.", "policy");
  else if (c.breaches) add("act", `${c.breaches} policy ${c.breaches === 1 ? "limit is" : "limits are"} broken`, "Review it before you put new money in.", "policy");
  else if (p.grow > 0) add("good", "The portfolio is inside your policy", "Every limit you’ve set is being kept.", "policy");
  const stale = p.lines.filter((l) => l.asOf && (l.usd ?? 0) > 0 && at(p.on) - at(l.asOf) > 45 * DAY);
  if (stale.length) add("watch", `${stale.length} ${stale.length === 1 ? "value is" : "values are"} more than 45 days old`, stale.slice(0, 4).map((l) => l.name).join(", ") + ".", "accounts");
  const open = b.platform.filter((x) => x.data.access === "unchecked" && b.holding.some((h) => h.data.platformId === x.id));
  if (open.length) add("watch", "A platform you use hasn’t been checked", `${open.map((x) => x.data.name).join(", ")}. Confirm that it accepts Zimbabwe residents.`, "portfolio");
  const zwg = p.lines.filter((l) => l.currency === "ZWG" && (l.usd ?? 0) > 0);
  if (zwg.length) add("watch", "Part of your wealth is in ZWG", "Judge it by its dollar value. A rise in ZWG may only be the currency falling.", "reports");
  const late = reviewsDue(b, p.on).filter((x) => x.late);
  if (late.length) add("watch", `Your ${late.map((x) => x.kind).join(" and ")} review is due`, "It takes the current figures with it.", "reviews");
  return out.sort((x, y) => "act watch good".indexOf(x.tone) - "act watch good".indexOf(y.tone));
}

/** A shock applied to today's figures, to see what would be left. */
export function stress(p: Position, drop: number, zwgFall: number) {
  const f = (l: Line) => (l.usd ?? 0) * (l.group === "grow" && l.cls !== "cash" ? 1 - drop / 100 : 1) * (l.currency === "ZWG" ? 1 - zwgFall / 100 : 1);
  const assets = sum(p.lines.map(f));
  const debts = sum(p.debts.map((d) => (d.usd ?? 0) * (d.data.currency === "ZWG" ? 1 - zwgFall / 100 : 1)));
  return { netWorth: assets - debts, lost: p.netWorth - (assets - debts), portfolio: sum(p.investing.map(f)) };
}
