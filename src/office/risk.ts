export type Question = { id: string; side: "tolerance" | "capacity"; ask: string; options: [string, number][] };

// Willingness and ability are scored apart and never averaged.
export const questions: Question[] = [
  { id: "drop10", side: "tolerance", ask: "Your investments fall 10% in a month. What do you do?", options: [["Sell everything", 0], ["Sell some", 30], ["Nothing", 75], ["Buy more, if my plan allows it", 100]] },
  { id: "drop20", side: "tolerance", ask: "They fall 20%. What do you do?", options: [["Sell everything", 0], ["Sell some", 25], ["Nothing", 80], ["Buy more, if my plan allows it", 100]] },
  { id: "drop30", side: "tolerance", ask: "They fall 30%, and the news is bad.", options: [["Sell everything", 0], ["Sell some", 25], ["Nothing", 85], ["Buy more, if my plan allows it", 100]] },
  { id: "drop40", side: "tolerance", ask: "They fall 40% and stay down for two years.", options: [["Sell everything", 0], ["Sell some", 30], ["Nothing", 90], ["Buy more, if my plan allows it", 100]] },
  { id: "experience", side: "tolerance", ask: "How much investing have you done?", options: [["None", 10], ["I’ve saved, but not invested", 25], ["Under three years", 55], ["Three years or more", 85], ["I’ve held on through a large fall", 100]] },
  { id: "knowledge", side: "tolerance", ask: "How well could you explain what an index fund is, and how it can lose money?", options: [["I couldn’t", 10], ["Roughly", 45], ["Clearly", 80], ["Well enough to teach it", 100]] },
  { id: "horizon", side: "capacity", ask: "When will you need most of this money?", options: [["Within 2 years", 0], ["3 to 5 years", 30], ["6 to 10 years", 65], ["More than 10 years", 100]] },
  { id: "income", side: "capacity", ask: "How steady is your income?", options: [["It could stop at any time", 10], ["It varies a lot", 35], ["Mostly steady", 70], ["Very steady, from more than one source", 100]] },
  { id: "reserve", side: "capacity", ask: "How many months could you live on savings alone?", options: [["None", 0], ["Less than one", 15], ["1 to 3", 45], ["3 to 6", 80], ["More than 6", 100]] },
  { id: "debt", side: "capacity", ask: "What do you owe?", options: [["Several debts, or one at a high rate", 0], ["A short-term debt", 35], ["One manageable loan", 65], ["Nothing", 100]] },
  { id: "dependants", side: "capacity", ask: "Who depends on your income?", options: [["Several people, fully", 15], ["One or two people, fully", 40], ["I help family now and then", 70], ["Only me", 100]] },
  { id: "liquidity", side: "capacity", ask: "How likely is it that you’ll need this money early?", options: [["Very likely", 0], ["Quite likely", 35], ["Unlikely", 75], ["I can leave it alone", 100]] },
  { id: "recover", side: "capacity", ask: "If you lost half of it, how long would it take to earn it back?", options: [["I couldn’t", 0], ["More than 5 years", 30], ["2 to 5 years", 60], ["Under 2 years", 100]] },
];

export const PROFILES = ["Conservative", "Moderately conservative", "Moderate", "Moderately aggressive", "Aggressive"] as const;
const profile = (n: number) => PROFILES[Math.min(4, Math.floor(n / 20))];

export function assess(answers: Record<string, number>, requiredReturn: number | null) {
  const score = (side: Question["side"]) => {
    const qs = questions.filter((q) => q.side === side);
    return Math.round(qs.reduce((n, q) => n + (answers[q.id] ?? 0), 0) / qs.length);
  };
  const tolerance = score("tolerance"), capacity = score("capacity");
  const requirement = requiredReturn === null ? null : requiredReturn <= 0 ? 0 : requiredReturn <= 4 ? 25 : requiredReturn <= 6 ? 45 : requiredReturn <= 8 ? 65 : requiredReturn <= 10 ? 85 : 100;
  const lower = Math.min(tolerance, capacity);
  const notes: string[] = [];
  if (Math.abs(tolerance - capacity) >= 20)
    notes.push(
      tolerance > capacity
        ? "You’re more willing to take risk than you can afford to be. The profile follows what you can afford, so work on the reserve, debts or income before the risk."
        : "You could afford more risk than you’re comfortable with. The profile follows your comfort, because a plan you abandon in a fall is worse than a slower one.",
    );
  else notes.push("What you’re willing to risk and what you can afford to risk are close, so the profile rests on both. It uses the lower of the two.");
  if (requirement !== null && requirement > lower + 15) notes.push("Your goals need more risk than this profile supports. The safer ways to close that gap are to put in more, allow more time or lower the target.");
  if ((answers.reserve ?? 0) <= 15) notes.push("With almost no reserve, one bad month could force you to sell at the worst time.");
  if ((answers.debt ?? 100) === 0) notes.push("Several debts, or one at a high rate, usually cost more than investments can be expected to earn.");
  return { tolerance, capacity, requirement, profile: profile(lower), notes };
}
