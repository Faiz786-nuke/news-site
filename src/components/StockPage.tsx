"use client";

import { ArrowLeft, Search, Star } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { RANGES, type RangeId, type Series } from "@/lib/stocks";
import type { StockView } from "@/lib/stock-page";
import { PageContext, useShell } from "./context";
import { money, moment, plural, signed } from "./format";
import { Change } from "./Markets";
import { PageFrame } from "./PageFrame";
import { askFresh, useRefresh } from "./refresh";
import { StockChart } from "./StockChart";
import { StoryCard } from "./StoryParts";

const inWords = (n: number) => {
  const [size, word] = n >= 1e7 ? [1e7, " crore"] : n >= 1e5 ? [1e5, " lakh"] : [1, ""];
  return `${(n / size).toLocaleString("en-IN", { maximumFractionDigits: 2 })}${word}`;
};

/** Where the price sits between a low and a high. */
function Between({ name, low, high, price, currency }: { name: string; low: number; high: number; price: number; currency: string }) {
  const share = Math.max(0, Math.min(1, (price - low) / (high - low)));
  return (
    <div className="between">
      <h3>{name}</h3>
      <div className="between-bar" aria-hidden="true"><span style={{ left: `${share * 100}%` }} /></div>
      <p><span>Low {money(low, currency)}</span><span>High {money(high, currency)}</span></p>
    </div>
  );
}

export function StockPage({ initial: sent }: { initial: StockView }) {
  const { watch, toggleWatch, openSearch, register } = useShell();
  const [{ series: initial, stories, news }, setView] = useState(sent);
  const [range, setRange] = useState<RangeId>("today");
  const [loaded, setLoaded] = useState<Partial<Record<RangeId, Series>>>({ today: initial });
  const [failed, setFailed] = useState(false);
  const asked = useRef<RangeId>("today");
  // The last graph stays up, dimmed, until the next one is ready.
  const [drawn, setDrawn] = useState<RangeId>("today");
  const { symbol } = initial;

  useEffect(() => register(stories), [stories, register]);

  const pick = async (next: RangeId) => {
    asked.current = next;
    setRange(next);
    setFailed(false);
    if (loaded[next]) return setDrawn(next);
    try {
      const res = await fetch(`/api/stocks/${encodeURIComponent(symbol)}?range=${next}`);
      if (!res.ok) throw new Error(String(res.status));
      const series = (await res.json()) as Series;
      setLoaded((all) => ({ ...all, [next]: series }));
      if (asked.current === next) setDrawn(next);
    } catch {
      if (asked.current === next) setFailed(true);
    }
  };

  useRefresh(news.generatedAt, async () => {
    const { stock } = await askFresh(`view=today&stock=${encodeURIComponent(symbol)}`);
    if (!stock) throw new Error("No price");
    // This week moves with the price. Years do not, within a visit.
    let week: Series | undefined;
    if (loaded.week) week = await fetch(`/api/stocks/${encodeURIComponent(symbol)}?range=week`).then((r) => (r.ok ? r.json() : undefined), () => undefined);
    const have = new Set(stories.map((s) => s.id));
    const more = stock.stories.filter((s) => !have.has(s.id)).length;
    setView(stock);
    setLoaded((all) => ({ ...all, today: stock.series, week: week ?? all.week }));
    return more ? `Price updated, ${plural(more, "new story", "new stories")}` : "Price updated, no new stories";
  });

  const series = loaded[drawn] ?? initial;
  const { since } = RANGES.find((r) => r.id === drawn)!;
  const move = series.price - series.base;
  const watched = watch.some((w) => w.symbol === symbol);
  const page = useMemo(() => ({ now: news.generatedAt, list: stories, market: null }), [news, stories]);
  const ticker = symbol.replace(/\.(?:NS|BO)$/, "").replace(/^\^/, "");

  return (
    <PageContext.Provider value={page}>
      <PageFrame news={news}>
        <div className="stock-page">
          <nav className="crumb" aria-label="Back">
            <Link className="see-all" href="/stock-market"><ArrowLeft size={16} aria-hidden="true" />Stock market</Link>
            <button type="button" className="button quiet" onClick={openSearch}><Search size={17} aria-hidden="true" />Find another stock</button>
          </nav>

          <header className="stock-head">
            <div>
              <h1>{initial.name}</h1>
              <p className="meta"><span>{ticker}</span>{initial.exchange && <span>{initial.exchange}</span>}<span>{moment(initial.at / 1000, "day-time")}</span></p>
            </div>
            <button type="button" className="button quiet" aria-pressed={watched} onClick={() => toggleWatch({ symbol, name: initial.name })}>
              <Star size={18} aria-hidden="true" />{watched ? "In your stocks" : "Add to your stocks"}
            </button>
          </header>

          <section className="card stock-card" aria-label="Price history">
            <div className="stock-now">
              <div aria-live="polite">
                <p className="stock-price">{money(initial.price, initial.currency)}</p>
                <p className="stock-move"><Change value={move}>{signed(move, "")} ({signed((move / series.base) * 100)})</Change> <span>{since}</span></p>
              </div>
              <div className="segments" role="group" aria-label="Period">
                {RANGES.map((r) => <button key={r.id} type="button" aria-pressed={range === r.id} onClick={() => pick(r.id)}>{r.name}</button>)}
              </div>
            </div>
            {failed && <p className="article-note" role="alert">Those prices did not load. <button type="button" className="link" onClick={() => pick(range)}>Try again</button></p>}
            <div className="chart-hold" aria-busy={drawn !== range && !failed}><StockChart series={series} since={since} /></div>
          </section>

          <section className="stock-facts" aria-label="Key figures">
            {initial.day && <Between name="Today's range" {...initial.day} price={initial.price} currency={initial.currency} />}
            {initial.year && <Between name="52-week range" {...initial.year} price={initial.price} currency={initial.currency} />}
            <dl className="facts">
              <div><dt>Last close</dt><dd>{money(initial.base, initial.currency)}</dd></div>
              {initial.volume && <div><dt>Shares traded today</dt><dd>{inWords(initial.volume)}</dd></div>}
            </dl>
          </section>

          <section className="topic" aria-labelledby="about">
            <header><h2 id="about">In the news</h2></header>
            {stories.length
              ? <div className="grid-3">{stories.map((s) => <StoryCard key={s.id} story={s} />)}</div>
              : <p className="empty">No story mentions {initial.name} right now.</p>}
          </section>
        </div>
      </PageFrame>
    </PageContext.Provider>
  );
}
