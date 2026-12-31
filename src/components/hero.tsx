import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import HeroLens from "./hero-lens";

export type HeroProject = { slug: string; name: string; summary: string; note?: string; href: string; image: string; alt: string };

/** Name on the left, one project on the right. The switcher is radio buttons and CSS, so it works without JavaScript. */
export default function Hero({ projects, children }: { projects: HeroProject[]; children: ReactNode }) {
  return (
    <section className="hero">
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <h1><span>Anesu</span> <span>Ndoro</span></h1>
          {children}
        </div>
        <div className="hero-stage">
          {projects.map((p, i) => (
            <figure key={p.slug}>
              <div className="hero-shot">
                <Image src={p.image} alt={p.alt} width={1440} height={900} sizes="(max-width: 900px) 100vw, 64vw" priority={i === 0} fetchPriority={i === 0 ? "high" : "low"} />
              </div>
              <figcaption>
                <span>{p.summary} {p.note}</span>
                <Link href={p.href}>See this project</Link>
              </figcaption>
            </figure>
          ))}
          <HeroLens />
        </div>
        <fieldset className="hero-picks">
          <legend>Choose a project to show</legend>
          {projects.map((p, i) => (
            <label key={p.slug}>
              <input type="radio" name="hero-project" value={p.slug} defaultChecked={i === 0} />
              {p.name}
            </label>
          ))}
        </fieldset>
      </div>
    </section>
  );
}
