import Image from "next/image";
import Link from "next/link";
import { chapters } from "../content/story";
import { hrefFor, work } from "../content/work";

export default function Story() {
  return (
    <ol className="story">
      {chapters.map((c) => {
        const projects = (c.slugs ?? []).map((slug) => work.find((w) => w.slug === slug)!);
        return (
          <li key={c.when}>
            <p className="story-when">{c.when}</p>
            <div className="story-body">
              <h3>{c.title}</h3>
              {c.text.map((t) => <p key={t}>{t}</p>)}
              <p className="story-learned"><b>What it taught me</b> <span className="lit">{c.learned}</span></p>
              {projects.length > 0 && (
                <ul className="story-work" data-count={projects.length}>
                  {projects.map((w) => (
                    <li key={w.slug}>
                      <Link href={hrefFor(w)}>
                        {!w.image && <span className="story-private">Private client work</span>}
                        {w.image && <Image src={w.image} alt="" width={1440} height={900} sizes="(max-width: 700px) 92vw, 340px" />}
                        <span>{w.title}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
