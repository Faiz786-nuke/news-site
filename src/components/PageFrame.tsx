"use client";

import { ArrowUp, GalleryHorizontalEnd, SlidersHorizontal, Wallet } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { HAS_PORTFOLIO } from "@/lib/desks";
import { BIG_NAMES, stockPath, symbolOf } from "@/lib/stocks";
import type { NewsPayload } from "@/lib/types";
import { useShell } from "./context";
import { ContourArt } from "./contours";
import { joinNames, plural } from "./format";
import { PAGES } from "./icons";

const MARKETS = [["nifty", "Nifty 50"], ["sensex", "Sensex"], ["banknifty", "Bank Nifty"], ["crude", "Crude oil"], ["gold", "Gold"], ["rupee", "US dollar in rupees"]];
const KEYS = [["/", "Search"], ["J", "Next story"], ["K", "Previous story"], ["N", "Get new stories"], ["T", "Bright or dark"], ["Esc", "Close"]];

export function PageFrame({ news, fresh = 0, onFresh, children }: {
  news: Pick<NewsPayload, "outletCount" | "failedSources">; fresh?: number; onFresh?: () => void; children: ReactNode;
}) {
  const { openSearch } = useShell();
  return (
    <>
      <main id="main" className="wrap">{children}</main>
      {/* A night chart at the foot of every page, in both modes. */}
      <footer data-mode="dark">
        <ContourArt id="footer" />
        <div className="wrap">
          <div className="foot-top">
            <p className="foot-line">News that could<br />move your money</p>
            <div className="foot-actions">
              <button type="button" className="button primary" onClick={openSearch}>Search news and stocks</button>
              <button type="button" className="button quiet" onClick={() => { scrollTo({ top: 0 }); document.querySelector<HTMLElement>(".wordmark")?.focus({ preventScroll: true }); }}>
                <ArrowUp size={17} aria-hidden="true" />Back to top
              </button>
            </div>
          </div>
          <div className="foot-columns">
            <nav aria-labelledby="foot-pages"><h2 id="foot-pages">Pages</h2>
              <ul>{PAGES.map(({ id, path, name, icon: Icon }) => <li key={id}><Link href={path}><Icon size={17} aria-hidden="true" />{name}</Link></li>)}
                {HAS_PORTFOLIO && <li><Link href="/portfolio"><Wallet size={17} aria-hidden="true" />My portfolio</Link></li>}
                <li><Link href="/catch-up"><GalleryHorizontalEnd size={17} aria-hidden="true" />Catch up</Link></li>
                <li><Link href="/your-news"><SlidersHorizontal size={17} aria-hidden="true" />Your news</Link></li></ul></nav>
            <nav aria-labelledby="foot-markets"><h2 id="foot-markets">Market prices</h2>
              <ul>{MARKETS.map(([id, name]) => <li key={id}><Link href={stockPath(symbolOf(id)!)}>{name}</Link></li>)}</ul></nav>
            <nav aria-labelledby="foot-stocks"><h2 id="foot-stocks">Big names</h2>
              <ul>{BIG_NAMES.slice(0, 6).map((s) => <li key={s.symbol}><Link href={stockPath(s.symbol)}>{s.name}</Link></li>)}</ul></nav>
            <div className="keys"><h2>Keyboard</h2>
              <dl>{KEYS.map(([k, what]) => <div key={k}><dt><kbd>{k}</kbd></dt><dd>{what}</dd></div>)}</dl></div>
            <div className="foot-about"><h2>About the news</h2>
              <p>Stories come from {news.outletCount} feeds and searches, and always credit and link to their publishers. Keyword rules sort them, and can be wrong.</p>
              <p>Prices are from Yahoo Finance and may be delayed. Nothing here is investment advice.</p>
              {news.failedSources.length > 0 && <p>Not responding right now: {joinNames(news.failedSources)}.</p>}
            </div>
          </div>
        </div>
      </footer>
      {fresh > 0 && (
        <button type="button" className="button primary fresh" onClick={onFresh}>Show {plural(fresh, "new story", "new stories")}</button>
      )}
    </>
  );
}
