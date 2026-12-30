"use client";

import { ArrowRight, GalleryHorizontalEnd } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { DESKS } from "@/lib/desks";
import type { NewsPayload } from "@/lib/types";
import { PageContext, useShell } from "./context";
import { useStored } from "./stored";
import { ago, longDate } from "./format";
import { PressureRings } from "./contours";
import { DESK_ICON } from "./icons";
import { JustIn } from "./JustIn";
import { Lede, MarketBoard } from "./Markets";
import { PageFrame } from "./PageFrame";
import { Chips, Headline, leadStories, Meta, Photo } from "./StoryParts";
import { useNews } from "./use-news";

const JUST_CAUGHT = 3_600_000;

/** The cover: one big story, the markets, and a door to each desk. */
export function TodayPage({ initial }: { initial: NewsPayload }) {
  const { taste } = useShell();
  const [caught] = useStored("caught", 0);
  const choosing = Object.values(taste).includes("hide");
  const { news, now, fresh, added, arrivals, closeArrivals, showFresh, retry } = useNews(initial);
  const page = useMemo(() => ({ now, list: news.stories, market: null, added }), [now, news, added]);
  const hero = leadStories("geo", news.stories.filter((s) => s.desk === "geo"))[0];

  return (
    <PageContext.Provider value={page}>
      <PageFrame news={news} fresh={fresh} onFresh={showFresh}>
        <JustIn arrivals={arrivals} named onClose={closeArrivals} />
        <section className="front">
          <div className="front-head">
            <div>
              <p className="today">{longDate(now)}<span>Updated {ago(news.generatedAt, now).toLowerCase()}</span></p>
              <Lede pressure={news.pressure} />
            </div>
            <Link href="/catch-up" className="catch-link"><GalleryHorizontalEnd size={22} aria-hidden="true" /><span>{now - caught < JUST_CAUGHT ? <strong>You&rsquo;re up to date</strong> : <><strong>Catch up</strong> in 7 stories</>}</span><ArrowRight size={18} aria-hidden="true" /></Link>
          </div>
          <div className="cover">
            {hero ? (
              <article className="hero" data-desk="geo">
                <Photo story={hero} eager />
                <div className="hero-words">
                  <PressureRings level={hero.impact} />
                  <Headline story={hero} className="headline-lg" />
                  {hero.summary && <p className="summary">{hero.summary}</p>}
                  <Meta story={hero} />
                  <Chips story={hero} max={4} />
                </div>
              </article>
            ) : <p className="empty">No world news came through. <button type="button" className="link" onClick={retry}>Try again</button></p>}
            <MarketBoard quotes={news.quotes} count={(c) => news.pressure[c]?.count ?? 0} />
          </div>
        </section>
        <section aria-labelledby="desks-title">
          <h2 id="desks-title" className="doors-title">In today&rsquo;s edition</h2>
          <div className="doors">
            {DESKS.map((d) => {
              const Icon = DESK_ICON[d.id];
              const stories = news.stories.filter((s) => s.desk === d.id && s !== hero);
              const top = stories.find((s) => s.image) ?? stories[0];
              return (
                <Link key={d.id} href={d.path} className="door" data-desk={d.id}>
                  {top && <Photo story={top} />}
                  <span className="door-words">
                    <strong><Icon className="duo" size={24} strokeWidth={1.7} aria-hidden="true" />{d.name}</strong>
                    {top && <span className="door-headline">{top.title}</span>}
                    <span className="door-more">{choosing ? "See all" : `${news.counts[d.id]} stories`}<ArrowRight size={18} aria-hidden="true" /></span>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      </PageFrame>
    </PageContext.Provider>
  );
}
