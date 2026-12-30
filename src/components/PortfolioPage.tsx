"use client";

import { ArrowLeft, ArrowRight, Check, Copy, Unplug, Wallet } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Holding, Portfolio, Totals } from "@/lib/portfolio";
import { stockPath } from "@/lib/stocks";
import { tune } from "@/lib/taste";
import type { NewsPayload, Story } from "@/lib/types";
import { PageContext, useShell } from "./context";
import { moment, money, plural, rupees, signed } from "./format";
import { Change, SessionLine } from "./Markets";
import { PageFrame } from "./PageFrame";
import { askFresh, foundWords, useRefresh } from "./refresh";
import { StoryCard } from "./StoryParts";

export type Problem = "network" | "start" | "declined" | "signout";
type Stage = "setup" | "ready" | "connected";

const PROBLEMS: Record<Problem, string> = {
  network: "Connecting works only on this computer, at localhost, or over https. On this address your access could be read on the way.",
  start: "That sign-in did not start on this page, or it took too long. Connect again.",
  declined: "Angel One did not confirm the sign-in. Connect again.",
  signout: "This site has forgotten your portfolio, but Angel One did not confirm the sign-out. That access ends by itself at midnight.",
};

const NO_STORIES: Story[] = [];
const SORTS = [
  { id: "value", name: "Value", of: (h: Holding) => h.value },
  { id: "today", name: "Today", of: (h: Holding) => h.todayPercent },
  { id: "profit", name: "Profit", of: (h: Holding) => (h.profit === null || !h.invested ? null : h.profit / h.invested) },
] as const;
type SortId = (typeof SORTS)[number]["id"];

/** A change in rupees, with the sign before the currency. */
const change = (n: number) => `${n > 0 ? "+" : n < 0 ? "\u2212" : ""}${rupees(Math.abs(n))}`;

function CopyAddress({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => navigator.clipboard.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }, () => { /* it can still be selected by hand */ });
  return (
    <span className="copy-address"><code>{text}</code>
      <button type="button" className="button quiet" onClick={copy}>{copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}<span aria-live="polite">{copied ? "Copied" : "Copy"}</span></button>
    </span>
  );
}

function Setup({ back }: { back: string }) {
  return (
    <section className="connect-card" aria-labelledby="setup-title">
      <h2 id="setup-title">Set it up once</h2>
      <ol className="setup-steps">
        <li><div><strong>Create a free key at Angel One</strong>
          <p>Sign in at <a className="link" href="https://smartapi.angelone.in/" target="_blank" rel="noreferrer">smartapi.angelone.in</a> and add an app. If it asks for a static IP, that rule is for placing orders, which this site never does.</p></div></li>
        <li><div><strong>Give the app this redirect address</strong><p>Angel One sends you back here after you sign in.</p><CopyAddress text={back} /></div></li>
        <li><div><strong>Save the key on this computer</strong>
          <p>Open the file <code>.env.local</code> in the site&rsquo;s folder, paste the key after <code>ANGEL_ONE_API_KEY=</code>, save it, then reload this page. Do not share the key or put it anywhere else.</p></div></li>
      </ol>
    </section>
  );
}

function Connect() {
  return (
    <section className="connect-card" aria-labelledby="connect-title">
      <h2 id="connect-title">See your holdings here</h2>
      <p>You sign in on Angel One&rsquo;s own page. This site never sees your PIN.</p>
      {/* A plain link: this must not be fetched ahead of a click. */}
      <a className="button primary" href="/api/portfolio/connect">Connect Angel One<ArrowRight size={17} aria-hidden="true" /></a>
      <ul className="promises">
        <li><Check size={16} aria-hidden="true" />This site only reads your holdings. It has no way to buy or sell.</li>
        <li><Check size={16} aria-hidden="true" />Your access stays in this server&rsquo;s memory and is forgotten at midnight, when you disconnect, or when the site restarts.</li>
        <li><Check size={16} aria-hidden="true" />Stock names go to Yahoo Finance for today&rsquo;s graph. How many you own does not.</li>
        <li><Check size={16} aria-hidden="true" />Angel One is sent this computer&rsquo;s network and hardware address, which it requires.</li>
      </ul>
    </section>
  );
}

function Summary({ totals, count }: { totals: Totals; count: number }) {
  return (
    <section className="card portfolio-sum" aria-label="Total">
      <div>
        <p className="muted">Your shares in {plural(count, "company", "companies")} are worth</p>
        <p className="stock-price">{money(totals.value, "INR", 0)}</p>
      </div>
      <dl>
        <div><dt>Today</dt><dd><Change value={totals.today}>{change(totals.today)}{totals.todayPercent !== null && ` (${signed(totals.todayPercent)})`}</Change></dd></div>
        <div><dt>Profit or loss</dt><dd><Change value={totals.profit}>{change(totals.profit)}{totals.profitPercent !== null && ` (${signed(totals.profitPercent)})`}</Change></dd></div>
        <div><dt>You paid</dt><dd>{money(totals.invested, "INR", 0)}</dd></div>
      </dl>
      {totals.noCost > 0 && <p className="muted sum-note">{plural(totals.noCost, "holding has", "holdings have")} no buying price at Angel One, so profit leaves {totals.noCost === 1 ? "it" : "them"} out.</p>}
    </section>
  );
}

function Row({ h, stories }: { h: Holding; stories: number }) {
  const cells: ReactNode = (
    <>
      <div className="holding-name">
        <strong>{h.name}</strong>
        <span className="meta"><span>{h.quantity.toLocaleString("en-IN")} {h.quantity === 1 ? "share" : "shares"}</span>{h.average !== null && <span>bought at {rupees(h.average)}</span>}
          {h.unsettled > 0 && <span>{h.unsettled} still arriving</span>}{stories > 0 && <span>{plural(stories, "story", "stories")}</span>}</span>
      </div>
      <div className="holding-line"><SessionLine points={h.points} move={h.today ?? 0} /></div>
      <div className="holding-price"><span className="figure-label">Price </span><strong>{rupees(h.price)}</strong>{h.todayPercent !== null && <Change value={h.todayPercent}>{signed(h.todayPercent)}</Change>}</div>
      <div className="holding-value"><span className="figure-label">Value </span><strong>{rupees(h.value)}</strong></div>
      <div className="holding-profit"><span className="figure-label">Profit </span>{h.profit === null ? <span className="muted">Not known</span>
        : <><Change value={h.profit}>{change(h.profit)}</Change>{!!h.invested && <span className={`change ${h.profit > 0 ? "rise" : h.profit < 0 ? "fall" : ""}`}>{signed((h.profit / h.invested) * 100)}</span>}</>}</div>
    </>
  );
  return <li>{h.symbol ? <Link className="holding" href={stockPath(h.symbol)}>{cells}</Link> : <div className="holding">{cells}</div>}</li>;
}

function Holdings({ portfolio, stories }: { portfolio: Portfolio; stories: Story[] }) {
  const [sort, setSort] = useState<SortId>("value");
  const rows = useMemo(() => {
    const of = SORTS.find((s) => s.id === sort)!.of;
    return [...portfolio.holdings].sort((a, b) => (of(b) ?? -Infinity) - (of(a) ?? -Infinity) || b.value - a.value);
  }, [portfolio, sort]);
  const shown = useMemo(() => new Set(stories.map((s) => s.id)), [stories]);
  if (rows.length === 0) return <p className="empty">Angel One lists no shares in this account.</p>;
  return (
    <>
      <Summary totals={portfolio.totals} count={rows.length} />
      <section aria-labelledby="holdings-title">
        <div className="holdings-head">
          <h2 id="holdings-title">Holdings</h2>
          <div className="segments" role="group" aria-label="Highest first by">{SORTS.map((s) => <button key={s.id} type="button" aria-pressed={sort === s.id} onClick={() => setSort(s.id)}>{s.name}</button>)}</div>
        </div>
        <div className="card holdings">
          <div className="holding holding-labels" aria-hidden="true"><span>Company</span><span>Today</span><span>Price</span><span>Value</span><span>Profit or loss</span></div>
          <ul>{rows.map((h) => <Row key={`${h.exchange}:${h.code}`} h={h} stories={h.storyIds.filter((id) => shown.has(id)).length} />)}</ul>
        </div>
      </section>
      <section className="topic" aria-labelledby="owned-news">
        <header><h2 id="owned-news">News about companies you own</h2></header>
        {stories.length ? <div className="grid-3">{stories.slice(0, 9).map((s) => <StoryCard key={s.id} story={s} />)}</div>
          : <p className="muted">No story names one of your companies right now.</p>}
      </section>
    </>
  );
}

export function PortfolioPage({ stage: first, problem, done, back, news: sent }: {
  stage: Stage; problem?: Problem; done: boolean; back: string; news: Pick<NewsPayload, "outletCount" | "failedSources" | "generatedAt">;
}) {
  const { register, taste } = useShell();
  const [stage, setStage] = useState(first);
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [state, setState] = useState<"loading" | "idle" | "failed">("loading");
  const [ended, setEnded] = useState(false);

  /** Resolves to true once the holdings are on screen. */
  const load = useCallback(async (): Promise<boolean> => {
    setState("loading");
    try {
      const res = await fetch("/api/portfolio", { cache: "no-store" });
      if (res.status === 401) {
        setPortfolio(null);
        setEnded(true);
        setStage("ready");
        return false;
      }
      if (!res.ok) throw new Error(String(res.status));
      setPortfolio((await res.json()) as Portfolio);
      setState("idle");
      return true;
    } catch {
      setState("failed");
      return false;
    }
  }, []);
  useEffect(() => { if (stage === "connected") void load(); }, [stage, load]);

  const stories = useMemo(() => tune(portfolio?.stories ?? NO_STORIES, taste), [portfolio, taste]);
  useEffect(() => register(stories), [stories, register]);
  const [news, setNews] = useState(sent);
  useRefresh(news.generatedAt, async () => {
    // News first, so the holdings come back with today's stories.
    const { news: next, added } = await askFresh("view=today");
    setNews(next);
    if (stage !== "connected") return foundWords(added);
    if (!(await load())) throw new Error("No holdings");
    return "Holdings and news updated";
  });
  const page = useMemo(() => ({ now: portfolio?.at ?? news.generatedAt, list: stories, market: null }), [portfolio, news, stories]);
  const said = ended ? "Your Angel One sign-in has ended. It lasts until midnight, so connect again." : problem && Object.hasOwn(PROBLEMS, problem) ? PROBLEMS[problem] : null;

  return (
    <PageContext.Provider value={page}>
      <PageFrame news={news}>
        <div className="stock-page portfolio-page">
          <nav className="crumb" aria-label="Back"><Link className="see-all" href="/stock-market"><ArrowLeft size={16} aria-hidden="true" />Stock market</Link></nav>
          <header className="stock-head">
            <div>
              <h1><Wallet className="duo" size={34} strokeWidth={1.6} aria-hidden="true" />My portfolio</h1>
              {portfolio && <p className="meta"><span>From Angel One</span><span>{moment(portfolio.at / 1000, "day-time")}</span></p>}
            </div>
            {stage === "connected" && (
              <div className="portfolio-actions">
                <form method="post" action="/api/portfolio/disconnect"><button type="submit" className="button quiet"><Unplug size={17} aria-hidden="true" />Disconnect</button></form>
              </div>
            )}
          </header>
          {said && stage !== "connected" && <p className="connect-note" role="alert">{said}</p>}
          {done && stage !== "connected" && !said && <p className="connect-note" role="status">Disconnected. This site has forgotten your portfolio.</p>}
          {stage === "setup" && <Setup back={back} />}
          {stage === "ready" && <Connect />}
          {stage === "connected" && (
            <>
              {state === "failed" && <p className="connect-note" role="alert">Angel One did not answer{portfolio ? ", so these are the last figures" : ""}. <button type="button" className="link" onClick={load}>Try again</button></p>}
              {portfolio ? <div className="chart-hold portfolio-body" aria-busy={state === "loading"}><Holdings portfolio={portfolio} stories={stories} /></div>
                : state === "loading" && <div className="calendar-wait" role="status">Loading your holdings<span /></div>}
              {portfolio && <p className="muted calendar-note">Amounts are Angel One&rsquo;s. Small graphs are from Yahoo Finance and may be delayed. Mutual funds are not included. Nothing here is investment advice.</p>}
            </>
          )}
        </div>
      </PageFrame>
    </PageContext.Provider>
  );
}
