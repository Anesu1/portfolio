"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type NowItem = { slug: string; title: string; summary: string; stack: string; next: string; why: string; learned: string; href: string; pushed: string; image: string; alt: string; note?: string; url?: string; urlLabel?: string };

export default function Now({ items }: { items: NowItem[] }) {
  // The outgoing picture stays whole underneath while the new one wipes in over it.
  const [[current, previous], setShown] = useState([0, 0]);
  const [near, setNear] = useState(false);
  // A picture that hasn’t arrived stays hidden, so its caption never sits on the wrong one.
  const [loaded, setLoaded] = useState<number[]>([]);
  const arrived = (i: number) => setLoaded((l) => (l.includes(i) ? l : [...l, i]));
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const watch = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const i = Number((e.target as HTMLElement).dataset.i);
          setShown(([now, before]) => (i === now ? [now, before] : [i, now]));
        }),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    list.current?.querySelectorAll("li").forEach((li) => watch.observe(li));
    const approach = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "1200px 0px" });
    if (list.current) approach.observe(list.current);
    return () => {
      watch.disconnect();
      approach.disconnect();
    };
  }, []);

  return (
    <div className="now">
      <ol className="now-list" ref={list}>
        {items.map((p, i) => (
          <li key={p.slug} data-i={i} data-current={i === current || undefined}>
            <Image className="now-inline" src={p.image} alt={p.alt} width={1440} height={900} sizes="(max-width: 900px) 92vw, 1px" />
            {p.note && <p className="now-inline now-note">{p.note}</p>}
            <h3>
              <Link href={p.href}>{p.title}</Link>
            </h3>
            <p className="now-summary">{p.summary}</p>
            <p className="learned"><b>Why</b> {p.why}</p>
            <p className="learned"><b>What it’s teaching me</b> {p.learned}</p>
            <p className="tools"><span>Built with</span> {p.stack}</p>
            <p className="now-next">{p.next}</p>
            <p className="now-meta">
              <span>Last code change {p.pushed}</span>
              {p.url && <a href={p.url}>{p.urlLabel}</a>}
            </p>
          </li>
        ))}
      </ol>
      <div className="now-stage" aria-hidden="true">
        <div className="now-frame">
          {items.map((p, i) => (
            <figure key={p.slug} data-on={i === current || undefined} data-waiting={(near && !loaded.includes(i)) || undefined} data-under={(i === previous && i !== current) || undefined}>
              <Image ref={(img) => { if (img?.complete && img.naturalWidth) arrived(i); }} onLoad={() => arrived(i)} loading={near ? "eager" : "lazy"} src={p.image} alt="" width={1440} height={900} sizes="(max-width: 900px) 1px, 56vw" />
              {p.note && <figcaption>{p.note}</figcaption>}
            </figure>
          ))}
        </div>
      </div>
    </div>
  );
}
