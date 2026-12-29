"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { hrefFor, type Kind, type Work } from "../content/work";

export default function WorkIndex({ items, filters = false }: { items: Work[]; filters?: boolean }) {
  const [kind, setKind] = useState<Kind | null>(null);
  const kinds = [...new Set(items.map((w) => w.kind))];
  const shown = kind ? items.filter((w) => w.kind === kind) : items;
  return (
    <>
      {filters && (
        <div className="filters" role="group" aria-label="Filter projects by type">
          <button type="button" aria-pressed={!kind} onClick={() => setKind(null)}>
            Everything
          </button>
          {kinds.map((k) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>
              {k}
            </button>
          ))}
          <span role="status">{shown.length} {shown.length === 1 ? "project" : "projects"}</span>
        </div>
      )}
      <ul className="index">
        {shown.map((w) => {
          const href = hrefFor(w);
          const inner = (
            <>
              {w.image ? (
                <Image className="index-image" src={w.image} alt="" width={1440} height={900} sizes="(max-width: 900px) 110px, 200px" />
              ) : (
                <span className="index-image index-private">Private</span>
              )}
              <span className="index-title">{w.title}</span>
              <span className="index-summary">
                {w.summary}
                <span className="tools"><span className="sr">Built with </span>{w.stack.slice(0, 4).join(", ")}</span>
              </span>
              <span className="index-kind">
                {w.kind}, {w.year}
                {!href.startsWith("/") && <span className="index-out">Opens the live site</span>}
              </span>
            </>
          );
          return <li key={w.slug}>{href.startsWith("/") ? <Link href={href}>{inner}</Link> : <a href={href}>{inner}</a>}</li>;
        })}
      </ul>
    </>
  );
}
