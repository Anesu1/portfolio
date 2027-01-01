import type { Metadata } from "next";
import Link from "next/link";
import ContactForm from "../../../components/contact-form";
import WhatsApp from "../../../components/whatsapp";
import { experience, profile, skills } from "../../../content/profile";
import { openGraph } from "../../../lib/meta";
import { crumbs, JsonLd, person } from "../../../lib/schema";

export const metadata: Metadata = {
  title: "Hire a full-stack Next.js developer in Zimbabwe",
  description: "Hire Anesu Ndoro, a full-stack Next.js and TypeScript developer in Zimbabwe (UTC+2). Remote roles and contracts: web apps, dashboards, shops, AI features and SEO.",
  alternates: { canonical: "/hire" },
  openGraph: openGraph("/hire"),
};

const jobs = [
  { need: "A product built from an empty folder", proof: "Acta, case management for law firms", href: "/work/acta" },
  { need: "Spreadsheets turned into a proper system", proof: "The Luxe Esscents staff dashboard", href: "/work/luxe-esscents" },
  { need: "Roles, records and money handled carefully", proof: "The school management system", href: "/work/school-system" },
  { need: "An existing codebase picked up and improved with a team", proof: "Uncommon Talent, about 300 commits", href: "/work/uncommon-talent" },
  { need: "An AI feature that does a real job", proof: "CV reading and photo checks on Uncommon Talent", href: "/work/uncommon-talent" },
  { need: "A site that people can find on Google", proof: "The Victoria Falls travel sites", href: "/work/victoria-falls-travel" },
];

export default function HirePage() {
  return (
    <div className="page">
      <JsonLd graph={[crumbs(["Home", "/"], ["Hire me", "/hire"]), person]} />
      <header className="wrap page-head">
        <h1>Hire Anesu Ndoro</h1>
        <p>
          I’m a full-stack software engineer in Zimbabwe. I work in React, Next.js, TypeScript, Node.js and PostgreSQL, and I take projects from the first conversation through to hosting and search. I’m available for remote roles and contracts.
        </p>
        <p className="actions">
          <a className="button" href="#contact">Send me a message</a>
          <a className="quiet" href={profile.cv}>CV as a PDF</a>
        </p>
      </header>

      <section className="wrap section" aria-labelledby="jobs-title">
        <h2 id="jobs-title">What you might need, and where I’ve done it</h2>
        <ul className="jobs">
          {jobs.map((j) => (
            <li key={j.need}>
              <span>{j.need}</span>
              <Link href={j.href}>{j.proof}</Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap section facts" aria-labelledby="facts-title">
        <h2 id="facts-title">The practical details</h2>
        <dl>
          <div><dt>Where</dt><dd>{profile.place}. Harare is home too.</dd></div>
          <div><dt>Hours</dt><dd>{profile.timezone}, the same clock as Johannesburg and an hour or two from London. Flexible on overlap.</dd></div>
          <div><dt>Open to</dt><dd>Full-time remote, contract, or a fixed piece of work.</dd></div>
          <div><dt>Degree</dt><dd>BSc Honours in Computer Science, National University of Science and Technology, 2026. Upper second class (2.1).</dd></div>
          <div><dt>Certificate</dt><dd>Google Cloud Associate Cloud Engineer, July 2025.</dd></div>
        </dl>
      </section>

      <section className="wrap section" aria-labelledby="exp-title">
        <h2 id="exp-title">Experience</h2>
        <ol className="experience">
          {experience.map((e) => (
            <li key={e.title}>
              <span>{e.when}</span>
              <div>
                <h3>{e.title}</h3>
                <p>{e.org}</p>
                <p>{e.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="wrap section facts" aria-labelledby="skills-title">
        <h2 id="skills-title">Tools I use</h2>
        <dl>
          {skills.map((s) => (
            <div key={s.area}><dt>{s.area}</dt><dd>{s.items}</dd></div>
          ))}
        </dl>
      </section>

      <section className="contact" id="contact" aria-labelledby="contact-title">
        <div className="wrap section contact-grid">
          <div>
            <h2 id="contact-title">Tell me about the work</h2>
            <p>What you’re building, when you need it, and who else is on it. That’s enough to start.</p>
            <ul className="contact-links">
              <WhatsApp message="Hello Anesu, I’d like to talk about some work." />
              <li><a href={`mailto:${profile.email}`}>{profile.email}</a></li>
              <li><a href={profile.linkedin}>LinkedIn</a></li>
            </ul>
          </div>
          <ContactForm />
        </div>
      </section>
    </div>
  );
}
