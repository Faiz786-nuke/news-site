"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import type { Story } from "@/lib/types";
import { Photo } from "./StoryParts";

export interface Door { label: string; name: string; story?: Story; href?: string; onOpen?: () => void }

/** The end of a page: a way back, and a look at what comes next. */
export function Turn({ back, next }: { back?: Door; next?: Door }) {
  const wrap = (door: Door, className: string, inner: React.ReactNode) => door.href
    ? <Link className={className} href={door.href}>{inner}</Link>
    : <button type="button" className={className} onClick={door.onOpen}>{inner}</button>;
  return (
    <nav className="turn" aria-label="More pages">
      {back && wrap(back, "turn-back", <><ArrowLeft size={20} aria-hidden="true" /><span><small>{back.label}</small><strong>{back.name}</strong></span></>)}
      {next && wrap(next, "turn-next", (
        <>
          <span className="turn-words"><small>{next.label}</small><strong>{next.name}<ArrowRight size={24} aria-hidden="true" /></strong>
            {next.story && <span className="turn-headline">{next.story.title}</span>}</span>
          {next.story && <Photo story={next.story} />}
        </>
      ))}
    </nav>
  );
}

export function Pages({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  if (pages < 2) return null;
  return (
    <nav className="pages" aria-label="Pages in this section">
      {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
        <button key={p} type="button" aria-current={p === page ? "page" : undefined} aria-label={`Page ${p} of ${pages}`} onClick={() => onPage(p)}>{p}</button>
      ))}
    </nav>
  );
}
