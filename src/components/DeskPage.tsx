"use client";

import { LineChart, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CHANNELS, channelWord, DESKS, deskById } from "@/lib/desks";
import { stockPath, symbolOf } from "@/lib/stocks";
import { TOPICS } from "@/lib/topics";
import type { ChannelId, DeskId, NewsPayload } from "@/lib/types";
import { PageContext, useShell, type UrlState } from "./context";
import { ago, joinNames, plural } from "./format";
import { DESK_ICON } from "./icons";
import { Instrument } from "./Instruments";
import { IpoCalendar } from "./IpoCalendar";
import { JustIn } from "./JustIn";
import { MarketDesk } from "./MarketDesk";
import { PageFrame } from "./PageFrame";
import { LeadGroup, leadStories, StoryList } from "./StoryParts";
import { Pages, Turn, type Door } from "./Turn";
import { useNews } from "./use-news";

const WINDOWS = [{ hours: 6, name: "6 hours", short: "6h" }, { hours: 24, name: "24 hours", short: "24h" }, { hours: 0, name: "All", short: "All" }];
const PER_PAGE = 12;
const BESIDE_LEAD = 6;
/** A section of dates rather than stories. */
const CALENDAR = "calendar";

/** One section to a page. The first holds the desk's best; each topic after it has its own. */
export function DeskPage({ deskId, initial }: { deskId: DeskId; initial: NewsPayload }) {
  const { url, setUrl } = useShell();
  const { news, hidden, now, fresh, added, arrivals, closeArrivals, showFresh, retry } = useNews(initial);
  const [hours, setHours] = useState(0);
  const desk = deskById(deskId);
  const Icon = DESK_ICON[deskId];
  const market = (deskId === "geo" && CHANNELS.find((c) => c.id === url.market)?.id) || null;

  const inWindow = useMemo(
    () => news.stories.filter((s) => !hours || now - s.publishedAt <= hours * 3_600_000),
    [news, hours, now],
  );
  const inMarket = useMemo(() => inWindow.filter((s) => !market || s.channels.includes(market)), [inWindow, market]);
  const sections = useMemo(() => [
    { id: null as string | null, name: "Top stories", stories: inMarket },
    ...(deskId === "ipo" ? [{ id: CALENDAR, name: "Calendar", stories: [] }] : []),
    ...TOPICS[deskId].map((t) => ({ ...t, stories: inMarket.filter((s) => s.topic === t.id) })),
  ], [deskId, inMarket]);
  const at = Math.max(0, sections.findIndex((s) => s.id === (url.topic ?? null)));
  const section = sections[at];
  const isTop = at === 0;
  const isCalendar = section.id === CALENDAR;

  const lead = useMemo(() => (isTop ? leadStories(deskId, section.stories) : []), [isTop, deskId, section]);
  const rest = useMemo(() => section.stories.filter((s) => !lead.includes(s)), [section, lead]);
  const pages = isTop ? 1 : Math.max(1, Math.ceil(rest.length / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Number(url.page) || 1));
  const shown = isTop ? rest.slice(0, lead.length ? BESIDE_LEAD : PER_PAGE) : rest.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  /* ---------- a new section starts at the top, and says where you are ---------- */

  const title = useRef<HTMLHeadingElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const turned = useRef(false);
  const place = `${section.id}-${page}`;
  const turnTo = useCallback((change: { [K in keyof UrlState]: UrlState[K] | null }) => {
    turned.current = true;
    setUrl(change);
  }, [setUrl]);
  useEffect(() => {
    const bar = tabs.current;
    const tab = bar?.querySelector<HTMLElement>("[aria-current]");
    if (bar && tab) bar.scrollTo({ left: tab.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2, behavior: "smooth" });
    if (!turned.current) return;
    turned.current = false;
    scrollTo({ top: 0, behavior: "instant" });
    title.current?.focus({ preventScroll: true });
  }, [place]);

  const open = (i: number) => turnTo({ topic: sections[i].id, page: null });
  const filled = (i: number) => sections[i].id === CALENDAR || sections[i].stories.length > 0;
  const ahead = sections.findIndex((_, i) => i > at && filled(i));
  const behind = sections.findLastIndex((_, i) => i < at && filled(i));
  const following = DESKS[(DESKS.findIndex((d) => d.id === deskId) + 1) % DESKS.length];
  const next: Door = page < pages
    ? { label: `Page ${page + 1} of ${pages}`, name: section.name, story: rest[page * PER_PAGE], onOpen: () => turnTo({ page: String(page + 1) }) }
    : ahead > 0
      ? { label: "Next section", name: sections[ahead].name, story: sections[ahead].stories.find((s) => s.image && !lead.includes(s) && !shown.includes(s)) ?? sections[ahead].stories[0], onOpen: () => open(ahead) }
      : { label: "Next desk", name: following.name, href: following.path };
  const back: Door | undefined = page > 1
    ? { label: `Page ${page - 1} of ${pages}`, name: section.name, onOpen: () => turnTo({ page: page === 2 ? null : String(page - 1) }) }
    : behind >= 0 ? { label: "Back to", name: sections[behind].name, onOpen: () => open(behind) } : undefined;

  const context = useMemo(() => ({ now, list: isTop ? [...lead, ...rest] : rest, market, added }), [now, isTop, lead, rest, market, added]);
  const outlets = useMemo(() => new Set(news.stories.map((s) => s.source)).size, [news]);
  const filters = [
    market && `could move ${channelWord(market)}`,
    hours && `came out in the last ${hours} hours`,
    !isTop && `are about \u201c${section.name.toLowerCase()}\u201d`,
  ].filter(Boolean) as string[];
  const symbol = market && symbolOf(market);

  return (
    <PageContext.Provider value={context}>
      <PageFrame news={news} fresh={fresh} onFresh={showFresh}>
        <div className="desk-page" data-desk={deskId}>
          <header className="intro">
            <h1><Icon className="duo" size={38} strokeWidth={1.6} aria-hidden="true" />{desk.name}</h1>
            <p>{plural(news.stories.length, "story", "stories")} from {plural(outlets, "outlet", "outlets")}<span>Updated {ago(news.generatedAt, now).toLowerCase()}</span>
              {hidden > 0 && <span><Link href="/your-news">{hidden} hidden by you</Link></span>}</p>
            <div className="segments" role="group" aria-label="How recent">
              {WINDOWS.map((w) => (
                <button key={w.hours} type="button" aria-pressed={hours === w.hours} onClick={() => setHours(w.hours)}
                  aria-label={w.hours ? `Last ${w.name}` : "Any time"}><span className="full">{w.name}</span><span className="short">{w.short}</span></button>
              ))}
            </div>
          </header>

          <nav className="tabs" ref={tabs} aria-label={`${desk.name} sections`}>
            {sections.map((s, i) => (
              <button key={s.name} type="button" aria-current={i === at ? "page" : undefined} disabled={!filled(i) && i !== at} onClick={() => open(i)}>
                {s.name}{i > 0 && s.id !== CALENDAR && <> <span className="count">{s.stories.length}</span></>}
              </button>
            ))}
          </nav>

          <JustIn arrivals={arrivals} onClose={closeArrivals} />

          {isTop && (deskId === "stocks"
            ? <MarketDesk quotes={news.quotes} stocks={news.stocks} />
            : <Instrument desk={deskId} stories={inWindow} quotes={news.quotes} count={(c: ChannelId) => inWindow.filter((s) => s.channels.includes(c)).length} />)}

          {market && (
            <p className="filter-note" role="status">
              {plural(section.stories.length, "story", "stories")} that could move <strong>{channelWord(market)}</strong>
              {symbol && <Link className="button quiet" href={stockPath(symbol)}><LineChart size={16} aria-hidden="true" />Price history</Link>}
              <button type="button" className="button quiet" onClick={() => setUrl({ market: null })}><X size={16} aria-hidden="true" />Clear market</button>
            </p>
          )}

          <section key={`${place}-${market}-${hours}`} className="sheet" aria-labelledby="section-title">
            <header className={isTop ? "sheet-head quiet-head" : "sheet-head"}>
              <h2 id="section-title" ref={title} tabIndex={-1}>{section.name}</h2>
              <p>Section {at + 1} of {sections.length}{pages > 1 && `, page ${page} of ${pages}`}</p>
            </header>
            {isCalendar ? <IpoCalendar stamp={news.generatedAt} /> : section.stories.length === 0 ? (
              <p className="empty">
                {filters.length
                  ? <>No stories here that {joinNames(filters)}. <button type="button" className="link" onClick={() => { setHours(0); setUrl({ topic: null, market: null, page: null }); }}>Clear filters</button></>
                  : hidden ? <>Your choices hide every story here. <Link className="link" href="/your-news">Change them</Link></>
                  : <>Nothing came through for this desk. <button type="button" className="link" onClick={retry}>Try again</button></>}
              </p>
            ) : (
              <>
                <LeadGroup stories={lead} />
                {shown.length > 0 && <StoryList stories={shown} />}
              </>
            )}
            <Pages page={page} pages={pages} onPage={(p) => turnTo({ page: p === 1 ? null : String(p) })} />
            <Turn back={back} next={next} />
          </section>
        </div>
      </PageFrame>
    </PageContext.Provider>
  );
}
