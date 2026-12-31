import searchSnapshot from "../data/search.json";

export type SearchDay = [date: string, clicks: number, impressions: number];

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
