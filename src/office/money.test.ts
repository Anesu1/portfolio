import test from "node:test";
import assert from "node:assert/strict";
import { cashflow, compliance, contributions, debtBalance, directContribution, goalStatus, health, history, payoff, paydays, performance, position, project, rateOn, requiredReturn, toUsd } from "./money.ts";
import { assess, questions } from "./risk.ts";
import { emptyBook, schemas, settingsOf, type Book, type Collection } from "./types.ts";

// Made-up figures only. This repository is public.
let n = 0;
function add(b: Book, c: Collection, data: object, id = `${c}${++n}`) {
  (b[c] as any[]).push({ id, version: 1, createdAt: `2026-01-01T00:00:${String(n % 60).padStart(2, "0")}Z`, updatedAt: "2026-01-01T00:00:00Z", data: schemas[c].parse(data) });
  return id;
}
const near = (a: number | null, b: number, e = 0.01) => assert.ok(a !== null && Math.abs(a - b) <= e, `${a} is not ${b}`);
const fx = (b: Book, date: string, rate: number) => add(b, "fx", { currency: "ZWG", date, rate, source: "test" });

test("no rate means no value, never a guess", () => {
  const b = emptyBook();
  assert.equal(toUsd(b, 100, "ZWG", "2026-05-01"), null);
  fx(b, "2026-06-01", 25);
  assert.equal(rateOn(b, "ZWG", "2026-05-31"), null, "a later rate isn't used for an earlier date");
  assert.equal(toUsd(b, 100, "ZWG", "2026-07-01"), 4);
  assert.equal(toUsd(b, 100, "ZWG", "2026-07-01", 50), 2, "the transaction's own rate wins");
});

test("missing values are listed, not counted as zero", () => {
  const b = emptyBook();
  add(b, "account", { name: "Savings", kind: "savings", purpose: "reserve", currency: "USD" });
  const p = position(b, "2026-06-01");
  assert.equal(p.known, false);
  assert.equal(p.missing.length, 1);
});

test("net worth is assets less debts, and the portfolio is separate", () => {
  const b = emptyBook();
  const a = add(b, "account", { name: "Savings", kind: "savings", purpose: "emergency", currency: "USD" });
  const car = add(b, "account", { name: "Car", kind: "possession", purpose: "personal", currency: "USD" });
  const d = add(b, "debt", { name: "Loan", currency: "USD", rate: 12, minimum: 50 });
  add(b, "valuation", { subjectId: a, date: "2026-01-01", amount: 1000 });
  add(b, "valuation", { subjectId: car, date: "2026-01-01", amount: 3000 });
  add(b, "valuation", { subjectId: d, date: "2026-01-01", amount: 700 });
  add(b, "debtPayment", { debtId: d, date: "2026-02-01", amount: 107, interest: 7 });
  const p = position(b, "2026-03-01");
  assert.deepEqual([p.assets, p.liabilities, p.netWorth, p.grow, p.preserve], [4000, 600, 3400, 0, 1000]);
  assert.equal(debtBalance(b, b.debt[0], "2026-01-15").amount, 700);
});

test("average cost, fees, dividends and a part sale", () => {
  const b = emptyBook();
  const h = add(b, "holding", { name: "Fund", category: "etf", market: "international", currency: "USD" });
  add(b, "trade", { holdingId: h, date: "2026-01-01", type: "buy", units: 10, price: 10, fees: 5 });
  add(b, "trade", { holdingId: h, date: "2026-02-01", type: "buy", units: 10, price: 20, fees: 5 });
  add(b, "trade", { holdingId: h, date: "2026-03-01", type: "sell", units: 5, price: 30, fees: 2 });
  add(b, "trade", { holdingId: h, date: "2026-03-05", type: "dividend", amount: 8 });
  add(b, "trade", { holdingId: h, date: "2026-03-06", type: "tax", amount: 1 });
  add(b, "valuation", { subjectId: h, date: "2026-03-10", amount: 25 });
  const f = performance(b, position(b, "2026-04-01"));
  // Cost 310 for 20 units is 15.50 each. The sale made 148 - 77.50. 15 units left cost 232.50 and are worth 375.
  near(f.realised, 70.5); near(f.unrealised, 142.5); near(f.dividends, 8); near(f.gain, 220); near(f.fees, 12);
  assert.equal(f.yearly, null, "no yearly return with under a year of history");
});

test("a ZWG rise caused by the currency isn't a gain", () => {
  const b = emptyBook();
  fx(b, "2026-01-01", 20); fx(b, "2026-06-01", 40);
  const h = add(b, "holding", { name: "Share", category: "stock", market: "zse", currency: "ZWG" });
  add(b, "trade", { holdingId: h, date: "2026-01-01", type: "buy", units: 100, price: 20 });
  add(b, "valuation", { subjectId: h, date: "2026-06-01", amount: 40 });
  const x = position(b, "2026-06-01").holdings[0];
  // Doubled in ZWG, unchanged in dollars.
  near(x.valueUsd, 100); near(x.costUsd, 100); near(x.assetEffect, 50); near(x.currencyEffect, -50);
});

test("yearly money-weighted return", () => {
  const b = emptyBook();
  const h = add(b, "holding", { name: "Fund", category: "etf", market: "international", currency: "USD" });
  add(b, "trade", { holdingId: h, date: "2024-01-01", type: "buy", units: 1, price: 100 });
  add(b, "valuation", { subjectId: h, date: "2026-01-01", amount: 121 });
  near(performance(b, position(b, "2026-01-01")).yearly, 10, 0.05);
});

test("paydays follow the chosen frequency", () => {
  const s = (o: object) => schemas.settings.parse(o);
  assert.deepEqual(paydays(s({ payFrequency: "monthly", firstPayday: "2026-01-31" }), "2026-04-30"), ["2026-01-31", "2026-02-28", "2026-03-31", "2026-04-30"]);
  assert.equal(paydays(s({ payFrequency: "fortnightly", firstPayday: "2026-01-02" }), "2026-12-31").length, 26);
  assert.deepEqual(paydays(s({ payFrequency: "twiceMonthly", firstPayday: "2026-01-10" }), "2026-02-28"), ["2026-01-10", "2026-01-25", "2026-02-10", "2026-02-25"]);
  assert.deepEqual(paydays(s({ payFrequency: "irregular", firstPayday: "2026-01-02" }), "2026-12-31"), []);
});

test("missed and short contributions", () => {
  const b = emptyBook();
  add(b, "settings", { payFrequency: "monthly", firstPayday: "2026-01-25", contribution: 40 }, "main");
  add(b, "contribution", { date: "2026-01-25", received: 40, currency: "USD", destination: "saved" });
  add(b, "contribution", { date: "2026-02-27", received: 10, currency: "USD", destination: "invested" });
  const c = contributions(b, "2026-04-26");
  assert.deepEqual(c.schedule.map((x) => x.state), ["made", "short", "missed", "due"]);
  assert.deepEqual([c.missed, c.total, c.yearlyPlan, c.next], [1, 50, 480, "2026-05-25"]);
});

test("projections match the annuity formula", () => {
  const flat = project(0, 10, 12, 0, 0, null, 5).at(-1)!;
  assert.equal(flat.value, 600);
  assert.equal(flat.real, null);
  const r = 1.06 ** (1 / 12) - 1;
  near(project(500, 10, 12, 6, 0, null, 10).at(-1)!.value, 500 * 1.06 ** 10 + 10 * ((1 + r) ** 120 - 1) / r);
  near(project(100, 0, 12, 8, 1, 7, 10).at(-1)!.real, 100, 0.01);
  near(requiredReturn(100, 0, 24, 121), 10, 0.01);
  assert.equal(requiredReturn(100, 10, 12, 200), 0);
});

test("avalanche costs less, snowball clears a debt sooner", () => {
  const debts = [{ id: "a", name: "Big", balance: 1000, rate: 40, minimum: 40 }, { id: "b", name: "Small", balance: 200, rate: 5, minimum: 10 }];
  const av = payoff(debts, 60, "avalanche", "2026-01-01"), sn = payoff(debts, 60, "snowball", "2026-01-01");
  assert.ok(av.ok && sn.ok && av.interest < sn.interest);
  assert.equal(sn.cleared[0].name, "Small");
  assert.ok(sn.cleared[0].date < av.cleared[0].date || av.cleared[0].name === "Big");
  const one = payoff([{ id: "a", name: "A", balance: 100, rate: 0, minimum: 25 }], 0, "avalanche", "2026-01-31");
  assert.deepEqual([one.months, one.date, one.interest], [4, "2026-05-31", 0]);
  assert.equal(payoff([{ id: "a", name: "A", balance: 1000, rate: 60, minimum: 10 }], 0, "avalanche", "2026-01-01").ok, false);
  // The most lopsided case: a debt cleared by its minimum frees that money for the next one.
  const roll = payoff([{ id: "a", name: "A", balance: 100, rate: 0, minimum: 100 }, { id: "b", name: "B", balance: 300, rate: 0, minimum: 100 }], 0, "avalanche", "2026-01-01");
  assert.equal(roll.months, 2);
});

test("cash flow counts investing as surplus, not spending", () => {
  const b = emptyBook();
  add(b, "flow", { date: "2026-03-25", kind: "income", category: "Salary", amount: 800, currency: "USD", recurring: true });
  add(b, "flow", { date: "2026-03-26", kind: "expense", category: "Rent", amount: 300, currency: "USD" });
  add(b, "contribution", { date: "2026-03-26", received: 80, currency: "USD", destination: "invested" });
  const m = cashflow(b, "2026-03-01", "2026-03-31");
  assert.deepEqual([m.surplus, m.savingsRate, m.investmentRate, m.expenseRatio], [500, 62.5, 10, 37.5]);
});

test("goals", () => {
  const b = emptyBook();
  add(b, "goal", { name: "A", target: 1000, targetDate: "2027-01-01", current: 400, perMonth: 60 });
  add(b, "goal", { name: "B", target: 1000, targetDate: "2027-01-01", current: 400, perMonth: 10 });
  add(b, "goal", { name: "C", target: 1000, current: 1000 });
  add(b, "goal", { name: "D" });
  const p = position(b, "2026-01-01");
  assert.deepEqual(b.goal.map((g) => goalStatus(b, g, p).state), ["onTrack", "behind", "completed", "unknown"]);
});

test("policy limits and where new money goes", () => {
  const b = emptyBook();
  const buy = (name: string, category: string, value: number) => {
    const h = add(b, "holding", { name, category, market: "international", currency: "USD" });
    add(b, "trade", { holdingId: h, date: "2026-01-01", type: "buy", units: 1, price: value });
  };
  buy("Fund", "etf", 800); buy("Bond", "bond", 200);
  add(b, "ipsVersion", { number: 1, adopted: "2026-01-01", doc: { sections: {}, allocation: { funds: { min: 40, target: 60, max: 70 }, fixedIncome: { min: 20, target: 40, max: 50 } }, limits: { asset: 50 } } });
  const p = position(b, "2026-02-01"), c = compliance(b, p);
  assert.equal(c.allocation.find((a) => a.key === "funds")!.state, "outside");
  assert.equal(c.breaches, 2);
  const to = directContribution(p, c, 100)!;
  assert.deepEqual(to.map((x) => [x.label, x.usd]), [["Fixed income", 100]]);
  assert.ok(health(b, p).some((f) => f.tone === "act" && f.to === "policy"));
});

test("history runs from the first record to today", () => {
  const b = emptyBook();
  const a = add(b, "account", { name: "S", kind: "savings", purpose: "reserve", currency: "USD" });
  add(b, "valuation", { subjectId: a, date: "2026-01-15", amount: 10 });
  assert.deepEqual(history(b, "2026-03-10").map((x) => [x.date, x.netWorth]), [["2026-01-31", 10], ["2026-02-28", 10], ["2026-03-10", 10]]);
});

test("risk: willingness and ability are never averaged", () => {
  const all = (side: string, pick: number) => Object.fromEntries(questions.filter((q) => q.side === side).map((q) => [q.id, q.options.at(pick)![1]]));
  const r = assess({ ...all("tolerance", -1), ...all("capacity", 0) }, 12);
  assert.equal(r.tolerance, 100);
  assert.equal(r.profile, "Conservative");
  assert.match(r.notes[0], /more willing/);
  assert.equal(assess(all("tolerance", 0), null).requirement, null);
});

test("platform access needs a date and a source", () => {
  assert.equal(schemas.platform.safeParse({ name: "X", access: "open" }).success, false);
  assert.equal(schemas.platform.safeParse({ name: "X" }).success, true);
  assert.equal(settingsOf(emptyBook()).payFrequency, null);
});
