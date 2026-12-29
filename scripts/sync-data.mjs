// Refreshes the numbers the site is drawn from.
//
//   npm run sync                         GitHub only (needs `gh auth login`)
//   npm run sync -- C:/path/to/exports   GitHub + every Search Console .xlsx in that folder
//
// Search Console: Performance > Export > Download Excel. Leave the file names as Google writes them.
// Overlapping exports are merged by day; the newest export wins.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const today = new Date().toISOString().slice(0, 10);
const gh = (...args) => JSON.parse(execFileSync("gh", ["api", ...args], { encoding: "utf8" }));
const write = (name, data) => {
  writeFileSync(path.join("src/data", name), JSON.stringify(data) + "\n");
  console.log("wrote src/data/" + name);
};

const LOGIN = "Anesu1";
const calendar = gh("graphql", "-f",
  `query={user(login:"${LOGIN}"){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}`,
).data.user.contributionsCollection.contributionCalendar;
write("contributions.json", {
  asOf: today,
  total: calendar.totalContributions,
  days: calendar.weeks.flatMap((w) => w.contributionDays.map((d) => [d.date, d.contributionCount])),
});

// Last push per project shown under "Working on now". Only the date is stored.
const REPOS = {
  "luxe-esscents": ["luxe-esscents", "luxe-esscents-platform"],
  "school-system": ["school-app"],
  acta: ["acta"],
  invitations: ["wedding-template-1", "wedding-template-3"],
  "narrative-network": ["tnn"],
  "victoria-falls-travel": ["victoria-falls-accommodation", "victoriafallsactivities", "victoriafallscarrentals"],
};
const pushed = {};
for (const [slug, repos] of Object.entries(REPOS)) {
  pushed[slug] = repos.map((r) => gh(`repos/${LOGIN}/${r}`).pushed_at.slice(0, 10)).sort().at(-1);
}
write("activity.json", pushed);

const folders = process.argv.slice(2);
if (folders.length) {
  const { default: readXlsx } = await import("read-excel-file/node");
  const files = folders
    .flatMap((dir) => readdirSync(dir).map((f) => path.join(dir, f)))
    .filter((f) => /-Performance-on-Search-\d{4}-\d\d-\d\d.*\.xlsx$/.test(f))
    .sort((a, b) => a.match(/(\d{4}-\d\d-\d\d)/)[1].localeCompare(b.match(/(\d{4}-\d\d-\d\d)/)[1]));
  const previous = existsSync("src/data/search.json") ? JSON.parse(readFileSync("src/data/search.json", "utf8")).sites : {};
  const sites = Object.fromEntries(
    Object.entries(previous).map(([d, rows]) => [d, new Map(rows.map(([date, c, i]) => [date, [c, i]]))]),
  );
  for (const file of files) {
    const domain = path.basename(file).split("-Performance-on-Search")[0];
    const [, ...rows] = await readXlsx(file, { sheet: "Chart" });
    sites[domain] ??= new Map();
    for (const [date, clicks, impressions] of rows) {
      const day = date instanceof Date ? date.toISOString().slice(0, 10) : String(date);
      if (/^\d{4}-\d\d-\d\d$/.test(day)) sites[domain].set(day, [Number(clicks), Number(impressions)]);
    }
  }
  write("search.json", {
    asOf: today,
    sites: Object.fromEntries(
      Object.entries(sites).map(([d, rows]) => [d, [...rows].sort().map(([date, [c, i]]) => [date, c, i])]),
    ),
  });
}
