import { profile } from "../content/profile";
import { SITE_ORIGIN } from "./site";

export const personId = `${SITE_ORIGIN}/#anesu`;

// Everything here is also stated in visible text on the site.
export const person = {
  "@type": "Person",
  "@id": personId,
  name: profile.name,
  alternateName: profile.fullName,
  url: SITE_ORIGIN,
  jobTitle: profile.role,
  description: profile.description,
  worksFor: { "@type": "Organization", name: "Uncommon.org", url: "https://uncommon.org" },
  alumniOf: { "@type": "CollegeOrUniversity", name: "National University of Science and Technology, Zimbabwe" },
  address: { "@type": "PostalAddress", addressLocality: "Victoria Falls", addressCountry: "ZW" },
  knowsAbout: ["Next.js", "React", "TypeScript", "Node.js", "PostgreSQL", "Technical SEO", "LLM integration"],
  sameAs: [profile.github, profile.linkedin],
};

export const crumbs = (...items: [name: string, path: string][]) => ({
  "@type": "BreadcrumbList",
  itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE_ORIGIN + path })),
});

export function JsonLd({ graph }: { graph: object[] }) {
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
