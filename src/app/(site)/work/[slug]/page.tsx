import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Trial from "../../../../components/trial";
import { lessons } from "../../../../content/story";
import { studies } from "../../../../content/work";
import { openGraph } from "../../../../lib/meta";
import { crumbs, JsonLd, personId } from "../../../../lib/schema";
import { SITE_ORIGIN } from "../../../../lib/site";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => studies.map((w) => ({ slug: w.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const found = studies.find((x) => x.slug === slug);
  if (!found) return {};
  return {
    title: found.study!.headline.startsWith(found.title) ? found.study!.headline : `${found.study!.headline}: ${found.title}`,
    description: `${found.summary} Built with ${found.stack.slice(0, 3).join(", ")}. A case study by Anesu Ndoro.`,
    alternates: { canonical: `/work/${slug}` },
    openGraph: openGraph(`/work/${slug}`, "article"),
  };
}

export default async function StudyPage({ params }: Props) {
  const { slug } = await params;
  const at = studies.findIndex((x) => x.slug === slug);
  if (at < 0) notFound();
  const w = studies[at];
  const s = w.study!;
  const lesson = lessons[w.slug];
  const next = studies[(at + 1) % studies.length];
  return (
    <article className="study">
      <JsonLd
        graph={[
          crumbs(["Home", "/"], ["Work", "/work"], [w.title, `/work/${w.slug}`]),
          { "@type": "CreativeWork", name: w.title, description: w.summary, url: `${SITE_ORIGIN}/work/${w.slug}`, contributor: { "@id": personId }, ...(w.image && { image: SITE_ORIGIN + w.image }) },
        ]}
      />
      <header className="wrap page-head">
        <p className="back"><Link href="/work">All work</Link></p>
        <h1>
          {w.title}
          {!s.headline.startsWith(w.title) && <span className="headline"><span className="sr">: </span>{s.headline}</span>}
        </h1>
        <p>{w.summary}</p>
        {w.url && <a className="button" href={w.url}>{w.linkLabel ?? "Visit the live site"}</a>}
      </header>
      {w.image && (
        <figure className="study-image">
          <Image src={w.image} alt={w.imageAlt ?? ""} width={1440} height={900} sizes="(max-width: 1200px) 100vw, 1200px" priority />
          {w.imageNote && <figcaption>{w.imageNote}</figcaption>}
        </figure>
      )}
      <div className="wrap study-body">
        <aside>
          <dl>
            <dt>My part</dt>
            <dd>{s.part}</dd>
            <dt>Built with</dt>
            <dd>{w.stack.join(", ")}</dd>
            <dt>Where it stands</dt>
            <dd>{s.state}</dd>
          </dl>
        </aside>
        <div className="prose">
          <h2>Why I built it</h2>
          <p>{lesson.why}</p>
          <h2>The problem</h2>
          <p>{s.problem}</p>
          <h2>What I built</h2>
          <ul>{s.built.map((b) => <li key={b}>{b}</li>)}</ul>
          <section className="decision">
            <h2>{s.decision.title}</h2>
            <p>{s.decision.text}</p>
            <div id="try">
              <Trial slug={w.slug} />
            </div>
          </section>
          <h2>What it taught me</h2>
          <p className="lesson">{lesson.learned}</p>
        </div>
      </div>
      <nav className="wrap study-next" aria-label="Next project">
        <Link href={`/work/${next.slug}`}>
          <span>Next project</span>
          {next.title}
        </Link>
      </nav>
    </article>
  );
}
