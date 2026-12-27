import { formatNumber, SEARCH_FROM, type getSearch } from "../lib/data";
import SearchChart from "./search-chart";

export default function SearchTable({ sites, to }: { sites: ReturnType<typeof getSearch>["sites"]; to: string }) {
  return (
    <table className="search-table">
      <thead>
        <tr>
          <th scope="col">Site</th>
          <th scope="col">Seen in Google, day by day</th>
          <th scope="col" className="num">Seen</th>
          <th scope="col" className="num">Clicked</th>
        </tr>
      </thead>
      <tbody>
        {sites.map((s) => (
          <tr key={s.domain}>
            <th scope="row">
              <a href={`https://${s.domain}`}>{s.name}</a>
            </th>
            <td className="cell-chart">
              <SearchChart name={s.name} days={s.days} from={SEARCH_FROM} to={to} />
            </td>
            <td className="num" data-label="Seen">{formatNumber(s.impressions)}</td>
            <td className="num" data-label="Clicked">{formatNumber(s.clicks)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
