import type { Metadata } from "next";
import WorkIndex from "../../../components/work-index";
import { hrefFor, work } from "../../../content/work";
import { openGraph } from "../../../lib/meta";
import { crumbs, JsonLd } from "../../../lib/schema";
import { SITE_ORIGIN } from "../../../lib/site";

export const metadata: Metadata = {
  title: "Full-stack web projects in Next.js and TypeScript",
  description: `${work.length} projects by Anesu Ndoro: online shops, Victoria Falls travel sites, a newsroom, law-firm software, a talent marketplace and experiments.`,
  alternates: { canonical: "/work" },
  openGraph: openGraph("/work"),
};

export default function WorkPage() {
  return (
    <div className="wrap page">
      <JsonLd
        graph={[
          crumbs(["Home", "/"], ["Work", "/work"]),
          {
            "@type": "ItemList",
            itemListElement: work.filter((w) => hrefFor(w).startsWith("/")).map((w, i) => ({ "@type": "ListItem", position: i + 1, name: w.title, url: SITE_ORIGIN + hrefFor(w) })),
          },
        ]}
      />
      <header className="page-head">
        <h1>Full-stack web projects</h1>
        <p>Some of these I built from nothing. Some began as a template, and some belong to a team. Each case study says which.</p>
      </header>
      <WorkIndex items={work} filters />
    </div>
  );
}
