"use client";

import { Check } from "lucide-react";
import { useCallback, useState } from "react";
import { CHANNEL_LABEL, SKILL_LABEL, STAGES } from "@/lib/desks";
import type { DeskId, Story } from "@/lib/types";
import { usePage, useShell } from "./context";
import { ContourArt, PressureRings } from "./contours";
import { ago } from "./format";
import { TuneMenu } from "./TuneMenu";

export function Photo({ story, eager = false, art = true, onFail }: {
  story: Story; eager?: boolean; art?: boolean; onFail?: () => void;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  // An image can fail before React attaches onError, so check on mount too.
  const image = story.image;
  const fail = useCallback(() => { setFailed(image); onFail?.(); }, [image, onFail]);
  const check = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth === 0) fail();
  }, [fail]);
  const shown = story.image && failed !== story.image;
  if (!shown && !art) return null;
  return (
    <div className="photo">
      {shown ? (
        // Remote publishers vary too much for next/image's host allow-list.
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={check} src={story.image!} alt="" loading={eager ? "eager" : "lazy"} decoding="async"
          referrerPolicy="no-referrer" onError={fail} />
      ) : <ContourArt id={story.id} />}
    </div>
  );
}

export function Headline({ story, className = "headline-md" }: { story: Story; className?: string }) {
  const { open, isRead } = useShell();
  const { list } = usePage();
  return (
    <h3 className={`headline ${className}`}>
      <button type="button" onClick={() => open(story, list)} data-read={isRead(story.id) || undefined}>{story.title}</button>
    </h3>
  );
}

export function Meta({ story, kind }: { story: Story; kind?: string }) {
  const { isRead } = useShell();
  const { now, added } = usePage();
  return (
    <p className="meta">
      {added?.has(story.id) && <strong className="just-in">New</strong>}
      {kind && <strong>{kind}</strong>}
      <span>{story.source}</span>
      <span>{ago(story.publishedAt, now)}</span>
      {story.alsoReportedBy.length > 0 && <span>{story.alsoReportedBy.length + 1} outlets</span>}
      {isRead(story.id) && <span>Read</span>}
    </p>
  );
}

export function Chips({ story, max = 3 }: { story: Story; max?: number }) {
  const { pickMarket } = useShell();
  const { market } = usePage();
  if (story.channels.length === 0) return null;
  // Keep the chosen market visible even when the list is cut short.
  const shown = [...story.channels].sort((a, b) => Number(b === market) - Number(a === market)).slice(0, max);
  return (
    <div className="chips">
      {shown.map((c) => (
        <button key={c} type="button" className="chip small" aria-pressed={market === c} onClick={() => pickMarket(c)}
          aria-label={`World news that could move ${CHANNEL_LABEL[c]}`}>
          {CHANNEL_LABEL[c]}
        </button>
      ))}
    </div>
  );
}

const World = ({ story }: { story: Story }) => (story.desk === "geo" ? <PressureRings level={story.impact} /> : null);

const LEADS = 5;

/** The stories that open a desk. One with a photo goes first, and AI skills opens on something to learn. */
export function leadStories(desk: DeskId, stories: Story[]): Story[] {
  if (desk === "ipo") return []; // The figures are the point there, so it opens on its table.
  const top = stories.filter((s) => s.topic !== "industry").slice(0, LEADS);
  const first = top.find((s) => s.image);
  return first ? [first, ...top.filter((s) => s !== first)] : top;
}

/** One large story with up to four beside it. */
export function LeadGroup({ stories }: { stories: Story[] }) {
  // If the lead's photo will not load, the next story with one takes its place.
  const [broken, setBroken] = useState<string[]>([]);
  const lead = stories.find((s) => s.image && !broken.includes(s.id)) ?? stories[0];
  const leadId = lead?.id;
  const onFail = useCallback(() => {
    if (leadId) setBroken((ids) => (ids.includes(leadId) ? ids : [...ids, leadId]));
  }, [leadId]);
  if (!lead) return null;
  const side = stories.filter((s) => s !== lead);
  return (
    <div className="lead-group" data-alone={side.length === 0 || undefined}>
      <article className="card lead">
        <div className="card-body">
          <World story={lead} />
          <Headline story={lead} className="headline-lg" />
          {lead.summary && <p className="summary">{lead.summary}</p>}
          <div className="meta-row"><Meta story={lead} /><TuneMenu story={lead} /></div>
          {lead.desk === "geo" && <Chips story={lead} max={5} />}
        </div>
        <Photo key={lead.id} story={lead} eager onFail={onFail} />
      </article>
      {side.length > 0 && <div className="lead-side">{side.map((s) => <StoryCard key={s.id} story={s} small />)}</div>}
    </div>
  );
}

/** Photo on top where there is room, beside the words on a phone. */
export function StoryCard({ story, small = false }: { story: Story; small?: boolean }) {
  const { learned, toggleLearned } = useShell();
  const done = learned.includes(story.id);
  return (
    <article className={`card story${small ? "" : " tall"}`} data-desk={story.desk} data-done={(story.desk === "ai" && done) || undefined}>
      <div className="card-body">
        <World story={story} />
        {story.raised && <p className="raised">Raised {story.raised}</p>}
        <Headline story={story} />
        <div className="meta-row"><Meta story={story} kind={story.skill && SKILL_LABEL[story.skill]} /><TuneMenu story={story} /></div>
        {story.desk === "geo" && <Chips story={story} />}
        {story.desk === "ai" && !small && (
          <button type="button" className="tick" aria-pressed={done} aria-label={`Mark as learned: ${story.title}`} onClick={() => toggleLearned(story.id)}>
            <span><Check size={13} strokeWidth={3} aria-hidden="true" /></span>{done ? "Learned" : "Mark as learned"}
          </button>
        )}
      </div>
      <Photo story={story} art={!small} />
    </article>
  );
}

const ipoFigures = (s: Story) => [
  ["Stage", STAGES.find((x) => x.id === s.ipo?.stage)?.name],
  ["Price band", s.ipo?.priceBand],
  ["Issue size", s.ipo?.size],
  ["Subscribed", s.ipo?.subscribed],
] as const;

export function IpoTable({ stories }: { stories: Story[] }) {
  return (
    <div className="ipo-table card">
      <div className="ipo-row ipo-labels" aria-hidden="true">
        <span>Story</span><span>Stage</span><span>Price band</span><span>Issue size</span><span>Subscribed</span>
      </div>
      {stories.map((s) => (
        <article key={s.id} className="ipo-row">
          <div className="ipo-story"><Photo story={s} art={false} /><div><Headline story={s} className="headline-sm" /><div className="meta-row"><Meta story={s} /><TuneMenu story={s} /></div></div></div>
          {ipoFigures(s).map(([label, value]) => (
            <p key={label} className="figure" data-empty={!value || undefined}>
              {value && <><span className="figure-label">{label} </span>{value}</>}
            </p>
          ))}
        </article>
      ))}
    </div>
  );
}

/** IPOs are compared down a column. Everything else is cards. */
export function StoryList({ stories }: { stories: Story[] }) {
  if (stories[0]?.desk === "ipo") return <IpoTable stories={stories} />;
  return <div className="grid-3">{stories.map((s) => <StoryCard key={s.id} story={s} />)}</div>;
}
