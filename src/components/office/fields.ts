import { CATEGORY, MARKET, type Book, type Collection } from "../../office/types";

type Options = [string, string][];
export type Field = {
  key: string;
  label: string;
  type: "text" | "long" | "number" | "date" | "select" | "check" | "currency";
  options?: Options | ((b: Book) => Options);
  hint?: string;
  optional?: boolean;
  /** Optional, without saying so, where every field is. */
  quiet?: boolean;
  suggest?: string[];
  when?: (v: any, b: Book) => boolean;
};
const opt = (o: Record<string, string>): Options => Object.entries(o);
const f = (key: string, label: string, type: Field["type"] = "text", more: Partial<Field> = {}): Field => ({ key, label, type, ...more });
const maybe = { optional: true };
const evidence = f("evidence", "How sure are you of this figure?", "select", { options: [["estimated", "It’s an estimate"], ["verified", "Checked against a statement or receipt"]] });
const refs = (c: Collection, empty?: string) => (b: Book): Options => [...(empty ? [["", empty] as [string, string]] : []), ...b[c].map((r) => [r.id, (r.data as any).name] as [string, string])];

/** The currency a record is in, including records that take it from what they belong to. */
export function currencyOf(c: Collection, v: any, b: Book): string {
  if (c === "trade") return b.holding.find((h) => h.id === v.holdingId)?.data.currency ?? "USD";
  if (c === "debtPayment") return b.debt.find((d) => d.id === v.debtId)?.data.currency ?? "USD";
  return v.currency ?? "USD";
}
const fx = (c: Collection) => f("perUsd", "Units of that currency for US$1", "number", { ...maybe, hint: "Leave it blank to use the latest rate you’ve recorded by that date.", when: (v, b) => currencyOf(c, v, b) !== "USD" });

export const INCOME = ["Salary", "Freelance", "Business", "Interest", "Dividends", "Rent received", "Gift", "Other income"];
export const EXPENSE = ["Housing", "Food", "Transport", "Utilities", "Phone and internet", "Family support", "Giving", "Health", "Education", "Business costs", "Insurance", "Taxes", "Personal", "Other"];
export const DEST = { invested: "Invested", saved: "Saved", debt: "Paid towards debt", elsewhere: "Used for something else" };
export const PURPOSE = { everyday: "Everyday money", emergency: "Emergency reserve", reserve: "Other savings", investing: "Cash waiting to be invested", personal: "Something I own, such as a car" };
export const VERDICT = { invest: "Invest", decline: "Don’t invest", wait: "Wait" };
export const ACCESS = { unchecked: "Not checked", open: "Accepts Zimbabwe residents", closed: "Doesn’t accept Zimbabwe residents" };
export const REVIEW = { monthly: "Monthly", quarterly: "Quarterly", annual: "Yearly", lifeEvent: "Life event" };
export const FREQUENCY = { weekly: "Every week", fortnightly: "Every two weeks", twiceMonthly: "Twice a month", monthly: "Every month", irregular: "It varies" };
export const TRADE = { buy: "Bought", sell: "Sold", dividend: "Dividend or interest received", fee: "Fee charged", tax: "Tax paid" };
export const RATE = { official: "Official", bank: "Bank", parallel: "Parallel market" };
const isTrade = (v: any) => v.type === "buy" || v.type === "sell";

export const forms: Partial<Record<Collection, { one: string; fields: Field[] }>> = {
  settings: { one: "settings", fields: [
    f("payFrequency", "How often are you paid?", "select", { options: [["", "Not answered yet"], ...opt(FREQUENCY)], optional: true }),
    f("firstPayday", "Track contributions from which payday?", "date", { ...maybe, hint: "Paydays after this are worked out from it.", when: (v) => v.payFrequency && v.payFrequency !== "irregular" }),
    f("contribution", "How much will you put aside from each pay?", "number", maybe),
    f("contributionCurrency", "In which currency?", "currency"),
    f("emergencyMonths", "How many months of spending should your reserve cover?", "number", maybe),
    f("highInterest", "From what yearly rate is a debt high-interest? (%)", "number", { ...maybe, hint: "Debts at or above this come before investing." }),
    f("fee", "Investment fees to assume in projections (% a year)", "number", maybe),
    f("inflation", "Inflation to assume in projections (% a year)", "number", { ...maybe, hint: "Use the inflation of the currency you measure in, which is US dollars." }),
    f("fxKind", "Which exchange rate should totals use?", "select", { options: opt(RATE) }),
    f("dependants", "How many people depend on your income?", "number", maybe),
    f("obligations", "Commitments you’ll always keep", "long", { ...maybe, hint: "Giving, family support or school fees, for example." }),
    f("context", "Notes about your situation", "long", maybe),
  ] },
  fx: { one: "exchange rate", fields: [f("currency", "Currency", "currency"), f("date", "Date of the rate", "date"), f("rate", "Units for US$1", "number"), f("kind", "Kind of rate", "select", { options: opt(RATE) }), f("source", "Where it came from", "text", { hint: "Such as a bank’s page or the Reserve Bank’s daily rate." })] },
  account: { one: "account", fields: [
    f("name", "Name"), f("purpose", "What is it for?", "select", { options: opt(PURPOSE) }),
    f("kind", "Kind", "select", { options: [["bank", "Bank account"], ["mobileMoney", "Mobile money"], ["cash", "Cash"], ["savings", "Savings club or other savings"], ["possession", "Possession"]] }),
    f("currency", "Currency", "currency"), f("institution", "Bank or provider", "text", maybe), f("country", "Country", "text", maybe),
  ] },
  valuation: { one: "value", fields: [f("date", "Date", "date"), f("amount", "Value", "number"), f("source", "Where the figure came from", "select", { options: [["manual", "I entered it"], ["delayed", "A delayed market price"], ["live", "A live market price"]] }), evidence, f("note", "Note", "text", maybe)] },
  platform: { one: "platform", fields: [
    f("name", "Name"), f("country", "Where it’s registered", "text", maybe), f("accountCurrency", "Account currency", "currency", maybe),
    f("access", "Does it accept Zimbabwe residents?", "select", { options: opt(ACCESS) }),
    f("checkedOn", "When did you check?", "date", { when: (v) => v.access !== "unchecked" }), f("checkedSource", "Where did you confirm it?", "text", { hint: "A link, or the person you spoke to.", when: (v) => v.access !== "unchecked" }),
    f("funding", "How money goes in", "long", maybe), f("withdrawal", "How money comes back out", "long", maybe), f("fees", "Transaction fees", "text", maybe), f("fxFees", "Currency conversion fees", "text", maybe), f("custody", "Who regulates it, and who holds the assets", "long", maybe),
  ] },
  holding: { one: "investment", fields: [
    f("name", "Name"), f("category", "What is it?", "select", { options: Object.entries(CATEGORY).map(([k, v]) => [k, v.label]) }), f("market", "Where does it trade?", "select", { options: opt(MARKET) }),
    f("currency", "Currency it’s priced in", "currency"), f("symbol", "Ticker", "text", maybe), f("country", "Country it depends on most", "text", maybe), f("sector", "Sector", "text", maybe), f("platformId", "Platform", "select", { options: refs("platform", "None recorded"), optional: true }),
  ] },
  trade: { one: "transaction", fields: [
    f("holdingId", "Investment", "select", { options: refs("holding") }), f("type", "What happened?", "select", { options: opt(TRADE) }), f("date", "Date", "date"),
    f("units", "Units", "number", { when: isTrade, hint: "For property, land or a business, use 1." }), f("price", "Price per unit", "number", { when: isTrade }),
    f("amount", "Amount", "number", { when: (v) => !isTrade(v) }), f("fees", "Fees", "number", { when: (v) => v.type !== "fee" && v.type !== "tax" }), fx("trade"), evidence, f("note", "Note", "text", maybe),
  ] },
  contribution: { one: "contribution", fields: [f("date", "Date", "date"), f("received", "Amount you put aside", "number", { hint: "Enter 0 if nothing went in." }), f("planned", "Amount you’d planned", "number", maybe), f("currency", "Currency", "currency"), fx("contribution"), f("destination", "Where did it go?", "select", { options: opt(DEST) }), f("note", "Note", "text", maybe)] },
  debt: { one: "debt", fields: [
    f("name", "Name"), f("creditor", "Who you owe", "text", maybe), f("category", "Kind", "select", { options: [["loan", "Loan"], ["card", "Card"], ["mortgage", "Mortgage"], ["family", "Family or friend"], ["store", "Store credit"], ["other", "Other"]] }),
    f("currency", "Currency", "currency"), f("original", "Amount first borrowed", "number", maybe), f("rate", "Interest rate (% a year)", "number", { ...maybe, hint: "Use 0 for an interest-free debt. For a monthly rate, multiply by 12." }), f("minimum", "Minimum monthly payment", "number", maybe), f("dueDay", "Day of the month it’s due", "number", maybe), f("startDate", "Start date", "date", maybe), f("payoffDate", "Agreed end date", "date", maybe),
  ] },
  debtPayment: { one: "payment", fields: [f("debtId", "Debt", "select", { options: refs("debt") }), f("date", "Date", "date"), f("amount", "Amount paid", "number"), f("interest", "How much of it was interest?", "number", { ...maybe, hint: "Without this, the whole payment is taken off the balance until your next statement." }), fx("debtPayment"), f("note", "Note", "text", maybe)] },
  goal: { one: "goal", fields: [
    f("name", "Name"), f("description", "Why it matters", "long", maybe), f("target", "Target amount", "number", maybe), f("currency", "Currency", "currency"), f("targetDate", "Target date", "date", maybe), f("priority", "Priority", "select", { options: [["high", "High"], ["medium", "Medium"], ["low", "Low"]] }),
    f("measure", "Measure progress by", "select", { options: [["manual", "An amount I enter"], ["netWorth", "Net worth"], ["portfolio", "Portfolio value"], ["emergency", "Emergency reserve"], ["property", "Property and land"], ["business", "Business ownership"]] }),
    f("current", "Amount so far", "number", { ...maybe, when: (v) => v.measure === "manual" }), f("perMonth", "What you’ll put towards it each month", "number", maybe), f("funding", "Where that money comes from", "text", maybe),
  ] },
  flow: { one: "entry", fields: [
    f("kind", "Money in or out?", "select", { options: [["income", "In"], ["expense", "Out"]] }), f("date", "Date", "date"), f("category", "Category", "text"), f("amount", "Amount", "number"), f("currency", "Currency", "currency"), fx("flow"),
    f("recurring", "I can count on this every month", "check"), evidence, f("note", "Note", "text", { ...maybe, hint: "Leave out debt payments and contributions. They’re recorded on their own pages." }),
  ] },
  decision: { one: "decision", fields: [
    f("date", "Date", "date"), f("investment", "Investment"), f("verdict", "What did you decide?", "select", { options: opt(VERDICT) }), f("amount", "Amount", "number", maybe), f("currency", "Currency", "currency"),
    f("reason", "Why?", "long"), f("expected", "What do you expect to happen?", "long", maybe), f("risks", "What could go wrong?", "long", maybe), f("provision", "Which part of your policy supports it?", "text", maybe), f("deviation", "This goes against my policy", "check"), f("outcome", "What actually happened?", "long", { ...maybe, hint: "Come back to this later." }), f("lessons", "What did you learn?", "long", maybe),
  ] },
  review: { one: "review", fields: [f("date", "Date", "date"), f("kind", "Kind", "select", { options: opt(REVIEW) }), f("followed", "Did you follow your policy?", "select", { options: [["yes", "Yes"], ["partly", "Partly"], ["no", "No"]] }), f("summary", "What stands out?", "long", maybe), f("deviations", "Where did you go off the policy, and why?", "long", maybe), f("actions", "What will you do next?", "long", maybe)] },
  taxRule: { one: "tax rate", fields: [f("topic", "Tax", "text", { suggest: ["Income tax", "Dividend withholding tax, ZSE", "Dividend withholding tax, VFEX", "Dividend withholding tax, foreign", "Interest withholding tax", "Capital gains tax, listed shares", "Capital gains tax, property"] }), f("rate", "Rate (%)", "number", maybe), f("applies", "What it applies to", "long", maybe), f("checkedOn", "When did you check?", "date", maybe), f("source", "Official source", "text", { ...maybe, hint: "Such as a ZIMRA page or the Finance Act." })] },
  inflation: { one: "inflation figure", fields: [f("currency", "Currency", "currency"), f("date", "Month it covers", "date"), f("annual", "Yearly inflation (%)", "number"), f("source", "Source")] },
  benchmark: { one: "benchmark value", fields: [f("name", "Index", "text", { suggest: ["S&P 500", "ZSE All Share", "VFEX All Share"] }), f("date", "Date", "date"), f("value", "Value", "number"), f("source", "Source")] },
};
