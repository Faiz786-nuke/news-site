"use client";

import { ArrowRight, Search, Wallet } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { HAS_PORTFOLIO } from "@/lib/desks";
import type { Series } from "@/lib/stocks";
import type { MarketQuote, StockQuote } from "@/lib/types";
import { useShell } from "./context";
import { IndexTiles, StockTile } from "./Markets";

/** Prices for the stocks this reader chose, which the server does not know about. */
function useWatched(known: StockQuote[]): StockQuote[] {
  const { watch } = useShell();
  const [extra, setExtra] = useState<Record<string, StockQuote>>({});
  const missing = watch.filter((w) => !known.some((k) => k.symbol === w.symbol) && !extra[w.symbol]).map((w) => w.symbol).join(" ");
  useEffect(() => {
    if (!missing) return;
    let current = true;
    for (const symbol of missing.split(" ")) {
      fetch(`/api/stocks/${encodeURIComponent(symbol)}?range=today`)
        .then((r) => (r.ok ? (r.json() as Promise<Series>) : Promise.reject(new Error(String(r.status)))))
        .then((s) => {
          if (!current) return;
          const quote = { symbol, name: s.name, price: s.price, change: ((s.price - s.base) / s.base) * 100, points: s.points.map((p) => p[1]) };
          setExtra((all) => ({ ...all, [symbol]: quote }));
        })
        .catch(() => { /* the tile appears once its price does */ });
    }
    return () => { current = false; };
  }, [missing]);
  return watch.flatMap((w) => known.find((k) => k.symbol === w.symbol) ?? extra[w.symbol] ?? []);
}

export function MarketDesk({ quotes, stocks }: { quotes: MarketQuote[]; stocks: StockQuote[] }) {
  const { openSearch } = useShell();
  const mine = useWatched(stocks);
  const rest = stocks.filter((s) => !mine.some((m) => m.symbol === s.symbol));
  return (
    <section className="instrument" aria-label="Prices">
      <div className="stock-doors">
        <button type="button" className="find-stock" onClick={openSearch}>
          <Search size={20} aria-hidden="true" /><span>Find any NSE or BSE stock and see its price history</span>
        </button>
        {HAS_PORTFOLIO && <Link className="portfolio-link" href="/portfolio"><Wallet size={20} aria-hidden="true" />My portfolio<ArrowRight size={17} aria-hidden="true" /></Link>}
      </div>
      <div className="row"><IndexTiles quotes={quotes} /></div>
      {mine.length + rest.length > 0 && (
        <>
          <h2 className="instrument-title">{mine.length > 0 ? "Your stocks, then big names" : "Big names"}</h2>
          <div className="tiles strip">{[...mine, ...rest].map((s) => <StockTile key={s.symbol} stock={s} />)}</div>
        </>
      )}
    </section>
  );
}
