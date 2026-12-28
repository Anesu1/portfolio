const pages = ["accounts", "cashflow", "contributions", "debts", "portfolio", "goals", "policy", "risk", "decisions", "reviews", "reports", "settings", "start"];
export const dynamicParams = false;
export const generateStaticParams = () => [{ page: [] }, ...pages.map((p) => ({ page: [p] }))];

// The layout draws every page, so moving between them keeps the data in memory.
export default function OfficePage() {
  return null;
}
