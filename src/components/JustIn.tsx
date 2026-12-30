"use client";

import { X } from "lucide-react";
import { useMemo, useState, type CSSProperties } from "react";
import { deskById } from "@/lib/desks";
import { tune } from "@/lib/taste";
import type { Story } from "@/lib/types";
import { PageContext, usePage, useShell } from "./context";
import { moment, plural } from "./format";
import { Headline, Meta, Photo } from "./StoryParts";
import { TuneMenu } from "./TuneMenu";

/** What one refresh brought. */
export interface Arrivals {
  /** When it was asked for */
  at: number;
  /** When the stories shown before it were fetched */
  since: number;
  /** Found since then, newest first */
  fresh: Story[];
  /** Already known, but not opened or shown at the top of this page */
  more: Story[];
}

const FIRST = 9;

function Grid({ stories, named }: { stories: Story[]; named: boolean }) {
  return (
    <ul className="arrival-list">
      {stories.map((s, i) => (
        <li key={s.id} style={{ "--i": Math.min(i, FIRST) } as CSSProperties}>
          <article className="card arrival" data-desk={s.desk}>
            <div>
              <Headline story={s} className="headline-sm" />
              <div className="meta-row"><Meta story={s} kind={named ? deskById(s.desk).name : undefined} /><TuneMenu story={s} /></div>
            </div>
            <Photo story={s} art={false} />
          </article>
        </li>
      ))}
    </ul>
  );
}

/** The answer to a press on refresh, at the top of the page and in order of time. */
export function JustIn({ arrivals, named = false, onClose }: { arrivals: Arrivals | null; named?: boolean; onClose: () => void }) {
  const { taste } = useShell();
  const page = usePage();
  const [opened, setOpened] = useState(0);
  const fresh = useMemo(() => tune(arrivals?.fresh ?? [], taste), [arrivals, taste]);
  const more = useMemo(() => tune(arrivals?.more ?? [], taste), [arrivals, taste]);
  const context = useMemo(() => ({ ...page, list: [...fresh, ...more], added: new Set(fresh.map((s) => s.id)) }), [page, fresh, more]);
  if (!arrivals || fresh.length + more.length === 0) return null;
  const all = opened === arrivals.at;
  const since = moment(arrivals.since / 1000, "time");
  return (
    <PageContext.Provider value={context}>
      <section key={arrivals.at} className="arrivals" aria-labelledby="arrivals-title">
        <header>
          <h2 id="arrivals-title">{fresh.length ? "Just in" : "More to read"}</h2>
          <p>{!fresh.length ? `Nothing newer here since ${since}. You have not opened these yet.`
            : `${plural(fresh.length, "new story", "new stories")} since ${since}${more.length ? `, and ${more.length} you have not opened` : ""}`}</p>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close this list"><X size={20} aria-hidden="true" /></button>
        </header>
        <Grid stories={[...(all ? fresh : fresh.slice(0, FIRST)), ...more]} named={named} />
        {!all && fresh.length > FIRST && <button type="button" className="button quiet" onClick={() => setOpened(arrivals.at)}>Show all {fresh.length}</button>}
      </section>
    </PageContext.Provider>
  );
}
