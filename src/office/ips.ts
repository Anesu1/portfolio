import { CLASSES, type AssetClass, type IpsDoc } from "./types.ts";

/** The policy's sections, with a proposed wording to edit. It says nothing about the owner’s own figures. */
export const SECTIONS: { id: string; title: string; proposed: string; hint?: string }[] = [
  { id: "purpose", title: "Purpose", proposed: "This policy sets out how I’ll save, invest and protect money. I’ll read it before making a decision, and hold myself to it when markets or my own mood change." },
  { id: "philosophy", title: "Investment philosophy", proposed: "1. Financial stability comes before aggressive accumulation.\n2. I invest consistently. I don’t try to time the market.\n3. I spread money across assets, currencies and countries.\n4. I invest to a written risk profile, not to a feeling.\n5. I build assets that produce income.\n6. I protect capital and avoid obligations I don’t need." },
  { id: "objectives", title: "Objectives", proposed: "", hint: "What the money is for, in order. Your goals appear below this in the document." },
  { id: "risk", title: "Risk profile", proposed: "", hint: "Add anything the risk assessment doesn’t capture. The latest assessment appears below this." },
  { id: "liquidity", title: "Reserves and debt", proposed: "I keep an emergency reserve before I take investment risk. I clear high-interest debt before I invest new money. I don’t borrow to invest." },
  { id: "currency", title: "Currency and country", proposed: "I measure wealth in US dollars. Each transaction keeps its own currency, rate and date. A rise in ZWG terms isn’t a gain until it holds in US dollars. I use a platform only after confirming that it accepts Zimbabwe residents and how money gets back out." },
  { id: "restrictions", title: "Restrictions", proposed: "I don’t buy anything I can’t explain in two sentences. I don’t put money into anything that promises a guaranteed high return.", hint: "Add ethical limits, or investments you won’t make." },
  { id: "rebalancing", title: "Rebalancing", proposed: "I check the allocation every quarter. When it drifts, I send new contributions to whatever is below target first. I sell only when that isn’t enough, after counting fees and tax." },
  { id: "monitoring", title: "Monitoring and review", proposed: "Monthly: record contributions, spending and balances.\nQuarterly: a full review of performance, allocation, debts and goals.\nYearly: reread and re-adopt this policy, and retake the risk assessment.\nAfter a life event: review before making changes." },
];

export const draftDoc = (): IpsDoc => ({
  sections: Object.fromEntries(SECTIONS.map((s) => [s.id, s.proposed])),
  allocation: Object.fromEntries(Object.keys(CLASSES).map((k) => [k, { min: null, target: null, max: null }])),
  limits: { asset: null, sector: null, country: null, currency: null, drift: null, drawdown: null },
});

const GROWTH: Record<string, number> = { Conservative: 20, "Moderately conservative": 35, Moderate: 50, "Moderately aggressive": 65, Aggressive: 80 };
/** A common split of growth and defensive assets for each profile. A place to start, not advice. */
export function startingRanges(profile: string): Partial<Record<AssetClass, { min: number; target: number; max: number }>> | null {
  const g = GROWTH[profile];
  return g ? { funds: { min: g - 10, target: g, max: g + 10 }, fixedIncome: { min: 90 - g, target: 100 - g, max: 110 - g } } : null;
}
