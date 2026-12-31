import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import ContactForm from "../../components/contact-form";
import Contours from "../../components/contours";
import Crossing from "../../components/crossing";
import Hero from "../../components/hero";
import Now from "../../components/now";
import Reel from "../../components/reel";
import SearchTable from "../../components/search-table";
import Trial from "../../components/trial";
import Story from "../../components/story";
import WhatsApp from "../../components/whatsapp";
import { profile } from "../../content/profile";
import { lessons } from "../../content/story";
import { hrefFor, nowSlugs, work } from "../../content/work";
import activity from "../../data/activity.json";
import { formatDay, formatNumber, getSearch, SEARCH_FROM } from "../../lib/data";
import { openGraph } from "../../lib/meta";
import { JsonLd, person, personId } from "../../lib/schema";
import { SITE_ORIGIN } from "../../lib/site";

export const metadata: Metadata = { alternates: { canonical: "/" }, openGraph: openGraph("/", "profile") };

const FEATURED = ["pozozo-sports", "uncommon-global", "studio5-architects", "zimsec-vault", "scam-detector", "website-cloner"];

const NEXT: Record<string, string> = {
  "luxe-esscents": "Now: stock, reports and loyalty credit for the staff dashboard.",
  "school-system": "Latest: corrections to past registers, each with a reason on record.",
  acta: "Now: getting it ready for its first law firm.",
  invitations: "Now: more designs, and a domain of its own.",
  "narrative-network": "Now: topic pages and a new column, Seriously Speaking.",
  "victoria-falls-travel": "Now: faster pages on phones, and more answers to what guests ask.",
};

// The full titles are too long for one row of the hero.
const SHORT: Record<string, string> = {
  "school-system": "School system",
  invitations: "Invitations",
  "victoria-falls-travel": "Victoria Falls travel",
};

export default function Home() {
  const search = getSearch();
  const lead = search.sites.slice(0, 4);
  const rest = search.sites.slice(4);
  const now = nowSlugs.map((slug) => {
    const w = work.find((x) => x.slug === slug)!;
    return {
      slug,
      title: w.title,
      summary: w.summary,
      stack: w.stack.slice(0, 4).join(", "),
      next: NEXT[slug],
      ...lessons[slug],
      href: hrefFor(w),
      pushed: formatDay(activity[slug as keyof typeof activity], { day: "numeric", month: "long" }),
      image: w.image!,
      alt: w.imageAlt!,
      note: w.imageNote,
      url: w.url,
      urlLabel: w.linkLabel ?? "Visit the live site",
    };
  });

  return (
    <>
      <JsonLd
        graph={[
          { "@type": "WebSite", "@id": `${SITE_ORIGIN}/#site`, url: SITE_ORIGIN, name: profile.name, publisher: { "@id": personId } },
          { "@type": "ProfilePage", "@id": `${SITE_ORIGIN}/#page`, url: SITE_ORIGIN, mainEntity: person },
        ]}
      />

      <Hero projects={now.map((p) => ({ slug: p.slug, name: SHORT[p.slug] ?? p.title, summary: p.summary, note: p.note, href: p.href, image: p.image, alt: p.alt }))}>
        <p>
          Full-stack software engineer in Victoria Falls, Zimbabwe. I build web apps, staff dashboards and online shops with React, Next.js, TypeScript, Node.js and PostgreSQL.
        </p>
        <p className="actions">
          <a className="button" href="#contact"><span className="roll"><span>Work with me</span></span></a>
          <a className="quiet" href={profile.cv}>Read my CV</a>
        </p>
      </Hero>

      <Crossing />

      <section className="wrap section" id="story" aria-labelledby="story-title">
        <header className="section-head">
          <h2 id="story-title">How I got here</h2>
          <p>Seven years, told by what each one taught me. 71 of those repositories are from 2026.</p>
        </header>
        <Story />
      </section>

      <section className="wrap section now-section" aria-labelledby="now-title">
        <header className="section-head">
          <h2 id="now-title">What I’m building now</h2>
          <p>Six projects are open: why each one exists, and what it’s teaching me. The dates come from their repositories.</p>
        </header>
        <Now items={now} />
      </section>

      <section className="try" aria-labelledby="try-title">
        <div className="wrap section try-grid">
          <div>
            <h2 id="try-title">Try to break one</h2>
            <p>
              In Acta, a partner approves a conflict check before the firm takes a client. My first version had a hole: someone could add another party afterwards and the approval still stood. This is how it works now.
            </p>
            <p>
              There’s one of these for <Link href="/work/luxe-esscents#try">the perfume shop’s importer</Link> and <Link href="/work/school-system#try">the school’s fees</Link> too.
            </p>
          </div>
          <Trial slug="acta" />
        </div>
      </section>

      <section className="search" aria-labelledby="search-title">
        <div className="wrap section">
          <header className="section-head">
            <h2 id="search-title">What happens after launch</h2>
            <p>
              This is Google Search Console for {search.sites.length} sites I look after. Between {formatDay(SEARCH_FROM, { day: "numeric", month: "long" })} and{" "}
              {formatDay(search.to)} they were seen {formatNumber(search.impressions)} times in search and clicked {formatNumber(search.clicks)} times. Several
              are weeks old. Being seen comes first; turning that into visits is the work I’m doing now.
            </p>
          </header>
          <SearchTable sites={lead} to={search.to} />
          <details className="more-sites">
            <summary>Show the other {rest.length} sites</summary>
            <SearchTable sites={rest} to={search.to} />
          </details>
          <p className="fine">
            Sorted by clicks. Rows share the same dates, and each has its own height scale. A line stops where my last export for that site ends.
          </p>
        </div>
      </section>

      <section className="reel-section" aria-labelledby="work-title">
        <Reel>
        <header className="reel-head">
          <h2 id="work-title">More work</h2>
          <p>
            Six more I learned from. <Link href="/work">See all {work.length} projects</Link>
          </p>
        </header>
        <ul className="reel-cards">
          {FEATURED.map((slug) => work.find((w) => w.slug === slug)!).map((w) => (
            <li key={w.slug}>
            <Link href={hrefFor(w)}>
              <span className="reel-shot"><Image src={w.image!} alt={w.imageAlt!} width={1440} height={900} sizes="(max-width: 900px) 80vw, 60vw" /></span>
              <h3>{w.title}</h3>
              <p>{w.summary}</p>
              <p className="learned"><b>What it taught me</b> {lessons[w.slug].learned}</p>
            </Link>
            </li>
          ))}
        </ul>
        </Reel>
      </section>

      <section className="contact" id="contact" aria-labelledby="contact-title">
        <Contours />
        <div className="wrap section contact-grid">
          <div>
            <h2 id="contact-title">Have something to build?</h2>
            <p>I’m open to remote roles and contract work, on {profile.timezone}, with flexible overlap hours. My <Link href="/hire">experience, skills and practical details</Link> are on one page.</p>
            <ul className="contact-links">
              <WhatsApp message="Hello Anesu, I found your website." />
              <li><a href={`mailto:${profile.email}`}>{profile.email}</a></li>
              <li><a href={profile.linkedin}>LinkedIn</a></li>
              <li><a href={profile.github}>GitHub</a></li>
            </ul>
          </div>
          <ContactForm />
        </div>
      </section>
    </>
  );
}
