"use client";

import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { CHANNELS, channelWord, INDICES } from "@/lib/desks";
import { stockPath, symbolOf } from "@/lib/stocks";
import type { ChannelId, MarketQuote, NewsPayload, StockQuote } from "@/lib/types";
import { change, plural, price, rupees, signed } from "./format";

const way = (n: number) => (n > 0 ? "rise" : n < 0 ? "fall" : "");

export function Change({ value, children }: { value: number; children: ReactNode }) {
  const Arrow = value === 0 ? Minus : value > 0 ? ArrowUp : ArrowDown;
  return <span className={`change ${way(value)}`}><Arrow size={14} strokeWidth={2.5} aria-hidden="true" />{children}</span>;
}

/** Green when the price is up on the day, red when it is down. */
export function SessionLine({ points, move }: { points: number[]; move: number }) {
  if (points.length < 2) return null;
  const min = Math.min(...points);
  const span = Math.max(...points) - min || 1;
  const xy = points.map((p, i) => [(i / (points.length - 1)) * 92 + 4, 34 - ((p - min) / span) * 28] as const);
  const line = xy.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" ");
  const [x, y] = xy[xy.length - 1];
  return (
    <svg className={`session ${way(move)}`} viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
      <polygon points={`4,40 ${line} 96,40`} />
      <polyline points={line} />
      <line className="now" x1={x} x2={x + 0.01} y1={y} y2={y} />
    </svg>
  );
}

function Tile({ name, amount, move, moveText, points, note }: {
  name: string; amount?: string; move?: number; moveText?: string; points?: number[]; note?: ReactNode;
}) {
  return (
    <>
      <span className="tile-name">{name}</span>
      {amount !== undefined && move !== undefined ? (
        <>
          <span className="tile-price">{amount}</span>
          <Change value={move}>{moveText}</Change>
          <SessionLine points={points ?? []} move={move} />
        </>
      ) : <span className="tile-none">No price</span>}
      {note && <span className="tile-count">{note}</span>}
    </>
  );
}

const quoteTile = (name: string, q?: MarketQuote, note?: ReactNode) =>
  <Tile name={name} amount={q && price(q)} move={q?.change} moveText={q && change(q)} points={q?.points} note={note} />;

export function StockTile({ stock }: { stock: StockQuote }) {
  return (
    <Link className="tile" href={stockPath(stock.symbol)}>
      <Tile name={stock.name} amount={rupees(stock.price)} move={stock.change} moveText={signed(stock.change)} points={stock.points} />
    </Link>
  );
}

const marketLink = (c: ChannelId) => `/geopolitics?market=${c}`;

/** The day in one sentence, with each market a way into its stories. */
export function Lede({ pressure }: { pressure: NewsPayload["pressure"] }) {
  const top = CHANNELS.map((c) => ({ id: c.id, n: pressure[c.id]?.weight ?? 0 }))
    .filter((c) => c.n > 0).sort((a, b) => b.n - a.n).slice(0, 3);
  if (top.length === 0) return <h1 className="lede">No world news is pressing on markets right now.</h1>;
  const word = (id: ChannelId) => <Link href={marketLink(id)}>{channelWord(id)}</Link>;
  return (
    <h1 className="lede">
      Today&rsquo;s world news presses hardest on {word(top[0].id)}
      {top[1] && <>, then {word(top[1].id)}</>}
      {top[2] && <> and {word(top[2].id)}</>}.
    </h1>
  );
}

/** On the front page a market leads to its stories. On Geopolitics it filters them. */
export function MarketBoard({ quotes, count, market, onPick }: {
  quotes: MarketQuote[]; count: (c: ChannelId) => number; market?: ChannelId | null; onPick?: (c: ChannelId) => void;
}) {
  const quote = (id: ChannelId) => quotes.find((q) => q.id === id);
  const wrap = (id: ChannelId, className: string, children: ReactNode) => {
    if (count(id) > 0 || market === id) {
      return onPick
        ? <button key={id} type="button" className={className} aria-pressed={market === id} onClick={() => onPick(id)}>{children}</button>
        : <Link key={id} className={className} href={marketLink(id)}>{children}</Link>;
    }
    // No stories to show, so it opens the price history instead.
    const symbol = symbolOf(id);
    return symbol ? <Link key={id} className={className} href={stockPath(symbol)}>{children}</Link> : <span key={id} className={className}>{children}</span>;
  };
  return (
    <div className="board">
      <div className="tiles">
        {CHANNELS.filter((c) => c.symbol).map((c) => wrap(c.id, "tile", quoteTile(c.name, quote(c.id),
          <>{market === c.id && "Showing "}{count(c.id) ? plural(count(c.id), "story", "stories") : "Price history"}</>)))}
      </div>
      <div className="board-more">
        {CHANNELS.filter((c) => !c.symbol).map((c) => wrap(c.id, "chip", <>{c.name} <span className="count">{count(c.id)}</span></>))}
      </div>
    </div>
  );
}

export function IndexTiles({ quotes }: { quotes: MarketQuote[] }) {
  const named = (id: MarketQuote["id"]) => CHANNELS.find((c) => c.id === id)?.name ?? INDICES.find((i) => i.id === id)!.name;
  return (
    <div className="tiles">
      {(["nifty", "sensex", "banknifty", "vix", "rupee", "gold"] as const).map((id) => (
        <Link key={id} className="tile" href={stockPath(symbolOf(id)!)}>{quoteTile(named(id), quotes.find((q) => q.id === id))}</Link>
      ))}
    </div>
  );
}
