import contributionsSnapshot from "../data/contributions.json";
import searchSnapshot from "../data/search.json";

export type Day = [date: string, count: number];
export type SearchDay = [date: string, clicks: number, impressions: number];

const LOGIN = "Anesu1";

/** Live from GitHub when GITHUB_TOKEN is set (refreshed every six hours), otherwise the committed snapshot. */
export async function getContributions(): Promise<{ total: number; days: Day[] }> {
  const snapshot = { total: contributionsSnapshot.total, days: contributionsSnapshot.days as Day[] };
  const token = process.env.GITHUB_TOKEN;
  if (!token) return snapshot;
  try {
    const res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({
        query: `{user(login:"${LOGIN}"){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}`,
      }),
      next: { revalidate: 21600 },
      signal: AbortSignal.timeout(8000),
    });
    const calendar = (await res.json()).data.user.contributionsCollection.contributionCalendar;
    const days: Day[] = calendar.weeks.flatMap((w: { contributionDays: { date: string; contributionCount: number }[] }) =>
      w.contributionDays.map((d) => [d.date, d.contributionCount] as Day),
    );
    // A token without access to private counts would shrink the falls. Keep whichever is fuller.
    return calendar.totalContributions >= snapshot.total * 0.6 ? { total: calendar.totalContributions, days } : snapshot;
  } catch (error) {
    console.error("GitHub contributions unavailable, using snapshot", error);
    return snapshot;
  }
}

const SITE_NAMES: Record<string, string> = {
  "victoriafallsaccommodation.co.zw": "Victoria Falls Accommodation",
  "victoriafallsactivities.co.zw": "Victoria Falls Activities",
  "luxeesscents.co.zw": "Luxe Esscents",
  "tigzozomedia.com": "Tigzozo Media",
  "thenarrativenetwork.org": "The Narrative Network",
  "africadreamadventures.co.zw": "Africa Dream Adventures",
  "victoriafallshelicopters.co.zw": "Victoria Falls Helicopters",
  "fallsviewguesthouse.co.zw": "Fallsview Guest House",
  "victoriafallscarrentals.co.zw": "Victoria Falls Car Rentals",
  "victoriafallstransfers.co.zw": "Victoria Falls Transfers",
  "africacampingrentals.com": "Africa Camping Rentals",
};

export const SEARCH_FROM = "2026-09-29";

export function getSearch() {
  const sites = Object.entries(searchSnapshot.sites as unknown as Record<string, SearchDay[]>)
    .map(([domain, all]) => {
      const days = all.filter(([d]) => d >= SEARCH_FROM);
      return {
        domain,
        name: SITE_NAMES[domain] ?? domain,
        days,
        clicks: days.reduce((n, d) => n + d[1], 0),
        impressions: days.reduce((n, d) => n + d[2], 0),
      };
    })
    .filter((s) => s.days.length)
    .sort((a, b) => b.clicks - a.clicks);
  return {
    sites,
    to: sites.map((s) => s.days.at(-1)![0]).sort().at(-1)!,
    clicks: sites.reduce((n, s) => n + s.clicks, 0),
    impressions: sites.reduce((n, s) => n + s.impressions, 0),
  };
}

const utc = (iso: string) => new Date(iso + "T00:00:00Z");
export const formatDay = (iso: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) =>
  new Intl.DateTimeFormat("en-GB", { ...opts, timeZone: "UTC" }).format(utc(iso));
export const formatNumber = (n: number) => n.toLocaleString("en-GB");
