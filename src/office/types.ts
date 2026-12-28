import { z } from "zod";

// Record types for the private office at /office. This repository is public:
// never put a real balance, income or target in the code. Those live only in the database.

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date");
const currency = z.string().regex(/^[A-Z]{3}$/, "Use a three-letter currency code");
const amount = z.number().finite();
const positive = amount.min(0, "Can’t be negative");
const text = z.string().max(8000).default("");
const name = z.string().trim().min(1, "Needs a name").max(200);
const evidence = z.enum(["verified", "estimated"]).default("estimated");
/** Units of the currency for one US dollar, on the date of the transaction. */
const perUsd = z.number().positive().nullable().default(null);
/** The date that rate was for. It can be earlier than the transaction. */
const fxDate = date.nullable().default(null);

export const PAY = { weekly: 52, fortnightly: 26, twiceMonthly: 24, monthly: 12 } as const;
export const CLASSES = { equities: "Equities", funds: "ETFs and index funds", fixedIncome: "Fixed income", cash: "Cash to invest", realEstate: "Real estate", business: "Business ownership", alternative: "Alternatives" } as const;
export type AssetClass = keyof typeof CLASSES;

export const CATEGORY: Record<string, { label: string; cls: AssetClass }> = {
  stock: { label: "Listed share", cls: "equities" },
  etf: { label: "ETF", cls: "funds" },
  indexFund: { label: "Index or unit fund", cls: "funds" },
  bond: { label: "Bond", cls: "fixedIncome" },
  fixedDeposit: { label: "Fixed deposit", cls: "fixedIncome" },
  moneyMarket: { label: "Money market", cls: "fixedIncome" },
  property: { label: "Property", cls: "realEstate" },
  land: { label: "Land", cls: "realEstate" },
  business: { label: "Private business", cls: "business" },
  digital: { label: "Digital product or venture", cls: "business" },
  other: { label: "Other investment", cls: "alternative" },
};
export const MARKET = { zse: "Zimbabwe Stock Exchange", vfex: "Victoria Falls Stock Exchange", international: "International", private: "Private", physical: "Physical asset", other: "Other" } as const;

const band = z.object({ min: positive.max(100).nullable().default(null), target: positive.max(100).nullable().default(null), max: positive.max(100).nullable().default(null) });

export const ipsDoc = z.object({
  sections: z.record(z.string(), z.string().max(20000)),
  allocation: z.record(z.string(), band),
  limits: z.object({
    asset: positive.max(100).nullable().default(null),
    sector: positive.max(100).nullable().default(null),
    country: positive.max(100).nullable().default(null),
    currency: positive.max(100).nullable().default(null),
    drift: positive.max(100).nullable().default(null),
    drawdown: positive.max(100).nullable().default(null),
  }),
});
export type IpsDoc = z.infer<typeof ipsDoc>;

export const schemas = {
  settings: z.object({
    payFrequency: z.enum(["weekly", "fortnightly", "twiceMonthly", "monthly", "irregular"]).nullable().default(null),
    firstPayday: date.nullable().default(null),
    contribution: positive.nullable().default(null),
    contributionCurrency: currency.default("USD"),
    currencies: z.array(currency).default(["USD", "ZWG"]),
    fxKind: z.enum(["official", "bank", "parallel"]).default("official"),
    fee: positive.max(20).nullable().default(null),
    inflation: positive.max(1000).nullable().default(null),
    highInterest: positive.max(1000).nullable().default(null),
    emergencyMonths: positive.max(60).nullable().default(null),
    dependants: z.number().int().min(0).nullable().default(null),
    obligations: text,
    context: text,
    onboardingStep: z.number().int().min(0).default(0),
    onboarded: z.boolean().default(false),
  }),
  fx: z.object({ currency, date, rate: z.number().positive(), kind: z.enum(["official", "bank", "parallel"]).default("official"), source: name }),
  account: z.object({
    name, kind: z.enum(["bank", "mobileMoney", "cash", "savings", "possession"]),
    purpose: z.enum(["everyday", "emergency", "reserve", "investing", "personal"]),
    institution: text, currency, country: text,
  }),
  valuation: z.object({ subjectId: z.string().min(1), date, amount: positive, source: z.enum(["manual", "delayed", "live"]).default("manual"), evidence, note: text }),
  platform: z.object({
    name, country: text, accountCurrency: currency.nullable().default(null), funding: text, withdrawal: text, fees: text, fxFees: text,
    access: z.enum(["unchecked", "open", "closed"]).default("unchecked"), checkedOn: date.nullable().default(null), checkedSource: text, custody: text,
  }).refine((p) => p.access === "unchecked" || (p.checkedOn && p.checkedSource.trim()), { message: "Record when you checked and where, or leave it as not checked", path: ["checkedSource"] }),
  holding: z.object({ name, symbol: text, category: z.enum(Object.keys(CATEGORY) as [string, ...string[]]), market: z.enum(Object.keys(MARKET) as [string, ...string[]]), country: text, sector: text, currency, platformId: z.string().default("") }),
  trade: z.object({
    holdingId: z.string().min(1), date, type: z.enum(["buy", "sell", "dividend", "fee", "tax"]),
    units: positive.nullable().default(null), price: positive.nullable().default(null), amount: positive.nullable().default(null),
    fees: positive.default(0), perUsd, fxDate, evidence, note: text,
  }).superRefine((t, ctx) => {
    const trade = t.type === "buy" || t.type === "sell";
    if (trade && (!t.units || t.price === null)) ctx.addIssue({ code: "custom", message: "Buying and selling need units and a price", path: ["units"] });
    if (!trade && t.amount === null) ctx.addIssue({ code: "custom", message: "Needs an amount", path: ["amount"] });
  }),
  contribution: z.object({ date, planned: positive.nullable().default(null), received: positive, currency, perUsd, fxDate, destination: z.enum(["invested", "saved", "debt", "elsewhere"]), note: text }),
  debt: z.object({
    name, creditor: text, original: positive.nullable().default(null), rate: positive.max(1000).nullable().default(null), minimum: positive.nullable().default(null),
    dueDay: z.number().int().min(1).max(31).nullable().default(null), currency, startDate: date.nullable().default(null), payoffDate: date.nullable().default(null),
    category: z.enum(["loan", "card", "mortgage", "family", "store", "other"]).default("other"),
  }),
  debtPayment: z.object({ debtId: z.string().min(1), date, amount: positive, interest: positive.nullable().default(null), perUsd, fxDate, note: text })
    .refine((p) => p.interest === null || p.interest <= p.amount, { message: "Interest can’t be more than the payment", path: ["interest"] }),
  goal: z.object({
    name, description: text, target: positive.nullable().default(null), currency: currency.default("USD"), targetDate: date.nullable().default(null),
    priority: z.enum(["high", "medium", "low"]).default("medium"), funding: text,
    measure: z.enum(["manual", "netWorth", "portfolio", "emergency", "property", "business"]).default("manual"),
    current: positive.nullable().default(null), perMonth: positive.nullable().default(null),
  }),
  flow: z.object({ date, kind: z.enum(["income", "expense"]), category: name, amount: positive, currency, perUsd, fxDate, recurring: z.boolean().default(false), evidence, note: text }),
  decision: z.object({
    date, investment: name, amount: positive.nullable().default(null), currency: currency.default("USD"), verdict: z.enum(["invest", "decline", "wait"]),
    reason: z.string().trim().min(1, "Write down why").max(8000), expected: text, risks: text, provision: text, deviation: z.boolean().default(false), outcome: text, lessons: text,
  }),
  ips: ipsDoc,
  ipsVersion: z.object({ number: z.number().int().min(1), adopted: date, note: text, doc: ipsDoc }),
  risk: z.object({
    date, answers: z.record(z.string(), z.number()),
    tolerance: positive, capacity: positive, requirement: positive.nullable(), requiredReturn: amount.nullable(), profile: z.string(),
  }),
  review: z.object({ date, kind: z.enum(["monthly", "quarterly", "annual", "lifeEvent"]), followed: z.enum(["yes", "partly", "no"]), summary: text, deviations: text, actions: text, netWorth: amount.nullable().default(null), portfolio: amount.nullable().default(null) }),
  taxRule: z.object({ topic: name, rate: positive.max(100).nullable().default(null), applies: text, checkedOn: date.nullable().default(null), source: text }),
  inflation: z.object({ currency, date, annual: amount, source: name }),
  benchmark: z.object({ name, date, value: z.number().positive(), source: name }),
};

export type Collection = keyof typeof schemas;
export type Data<C extends Collection> = z.infer<(typeof schemas)[C]>;
export type Rec<C extends Collection> = { id: string; version: number; createdAt: string; updatedAt: string; data: Data<C> };
export type Book = { [C in Collection]: Rec<C>[] };
export const collections = Object.keys(schemas) as Collection[];
/** One record each, always with the id "main". */
export const SINGLE: Collection[] = ["settings", "ips"];
/** Kept exactly as they were first written. */
export const FROZEN: Collection[] = ["ipsVersion", "risk"];
export const emptyBook = () => Object.fromEntries(collections.map((c) => [c, []])) as unknown as Book;
export const settingsOf = (b: Book): Data<"settings"> => schemas.settings.parse(b.settings[0]?.data ?? {});
