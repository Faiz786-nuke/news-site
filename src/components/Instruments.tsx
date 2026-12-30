"use client";

import type { ReactNode } from "react";
import type { ChannelId, DeskId, MarketQuote, Story } from "@/lib/types";
import { usePage, useShell } from "./context";
import { ago } from "./format";
import { MarketBoard } from "./Markets";
import { leadStories } from "./StoryParts";

/** A row of facts, each opening the story it came from. */
function FactTiles({ label, items }: { label: string; items: { story: Story; name: string; value: string; note: string }[] }) {
  const { open } = useShell();
  if (items.length === 0) return null;
  return (
    <>
      <h2 className="instrument-title">{label}</h2>
      <div className="tiles facts-row">
        {items.map(({ story, name, value, note }) => (
          <button key={story.id} type="button" className="tile" onClick={() => open(story, items.map((i) => i.story))}>
            <span className="tile-name">{name}</span>
            <span className="tile-price">{value}</span>
            <span className="tile-count">{note}</span>
          </button>
        ))}
      </div>
    </>
  );
}

/** Keeps the first story for each name. */
function firstOf<T extends { name: string }>(items: T[], limit = 6): T[] {
  const seen = new Set<string>();
  return items.filter(({ name }) => {
    const key = name.toLowerCase();
    return !seen.has(key) && seen.add(key);
  }).slice(0, limit);
}

export function Instrument({ desk, stories, quotes, count }: {
  desk: Exclude<DeskId, "stocks">; stories: Story[]; quotes: MarketQuote[]; count: (c: ChannelId) => number;
}) {
  const { pickMarket, learned, open } = useShell();
  const { now, market, list } = usePage();
  const box = (children: ReactNode) => <section className="instrument" aria-label="At a glance">{children}</section>;

  if (desk === "geo") return box(<MarketBoard quotes={quotes} count={count} market={market} onPick={pickMarket} />);

  if (desk === "ipo") {
    const live = firstOf(stories.flatMap((story) => {
      const { stage, company, subscribed, priceBand, size } = story.ipo ?? {};
      if (stage !== "open" || !company || !(subscribed ?? priceBand ?? size)) return [];
      return [{
        story, name: company, value: subscribed ?? priceBand ?? size!,
        note: [subscribed && "subscribed", subscribed && priceBand, subscribed && !priceBand && size].filter(Boolean).join(", ") || (priceBand ? "price band" : "issue size"),
      }];
    }));
    return live.length ? box(<FactTiles label="Taking bids" items={live} />) : null;
  }

  if (desk === "founders") {
    const raises = firstOf(stories.flatMap((story) => story.raised && story.raisedBy
      ? [{ story, name: story.raisedBy, value: story.raised, note: ago(story.publishedAt, now) }] : []));
    return raises.length ? box(<FactTiles label="Money raised lately" items={raises} />) : null;
  }

  const lessons = stories.filter((s) => s.topic === "learn" || s.topic === "tools");
  const done = lessons.filter((s) => learned.includes(s.id)).length;
  // The lead stories are right below, so suggest something else.
  const lead = leadStories(desk, stories);
  const next = lessons.find((s) => !learned.includes(s.id) && !lead.includes(s));
  if (!lessons.length) return null;
  return box(
    <div className="progress">
      <div>
        <p className="progress-count"><strong>{done}</strong> of {lessons.length} tutorials and tools learned</p>
        <progress value={done} max={lessons.length} aria-label="Learned" />
      </div>
      {next && (
        <button type="button" className="next-up" onClick={() => open(next, list)}>
          <span>{done ? "Next up" : "Start with"}</span>{next.title}
        </button>
      )}
    </div>,
  );
}
