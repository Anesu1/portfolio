import Link from "next/link";
import Shell from "../components/shell";

export default function NotFound() {
  return (
    <Shell>
      <div className="wrap page page-head">
        <h1>This page ran dry</h1>
        <p>The address may have changed when I rebuilt the site.</p>
        <p className="actions"><Link className="button" href="/work">See the work</Link></p>
      </div>
    </Shell>
  );
}
