import Link from "next/link";
export default function NotFound() {
  return (
    <div className="wrap page page-head">
      <h1>This page ran dry</h1>
      <p>The address may have changed when I rebuilt the site.</p>
      <p className="actions"><Link className="button" href="/work">See the work</Link></p>
    </div>
  );
}
