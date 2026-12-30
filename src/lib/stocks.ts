/** Prices and stock search from Yahoo Finance. No key needed; prices may be delayed. */
import { CHANNELS, INDICES } from "./desks.ts";
import type { Story } from "./types.ts";

export type RangeId = "today" | "week" | "1y" | "3y" | "5y";

export const RANGES: { id: RangeId; name: string; since: string }[] = [
  { id: "today", name: "Today", since: "since the last close" },
  { id: "week", name: "This week", since: "over the last 5 trading days" },
  { id: "1y", name: "1 year", since: "over 1 year" },
  { id: "3y", name: "3 years", since: "over 3 years" },
  { id: "5y", name: "5 years", since: "over 5 years" },
];

export interface Series {
  symbol: string;
  name: string;
  exchange: string;
  /** "INR", "USD", or "" for an index, which has no currency */
  currency: string;
  price: number;
  /** What the change is measured from: the last close for today, else the first price shown */
  base: number;
  range: RangeId;
  /** [epoch seconds, price] */
  points: [number, number][];
  day?: { low: number; high: number };
  year?: { low: number; high: number };
  volume?: number;
  at: number;
}

export interface StockHit { symbol: string; name: string; exchange: string }

/** Large, widely followed companies for the stock market page. */
export const BIG_NAMES: { symbol: string; name: string }[] = [
  { symbol: "RELIANCE.NS", name: "Reliance" },
  { symbol: "HDFCBANK.NS", name: "HDFC Bank" },
  { symbol: "TCS.NS", name: "TCS" },
  { symbol: "ICICIBANK.NS", name: "ICICI Bank" },
  { symbol: "INFY.NS", name: "Infosys" },
  { symbol: "BHARTIARTL.NS", name: "Bharti Airtel" },
  { symbol: "SBIN.NS", name: "SBI" },
  { symbol: "ITC.NS", name: "ITC" },
  { symbol: "LT.NS", name: "L&T" },
  { symbol: "MARUTI.NS", name: "Maruti Suzuki" },
  { symbol: "SUNPHARMA.NS", name: "Sun Pharma" },
  { symbol: "TATASTEEL.NS", name: "Tata Steel" },
];

export const isSymbol = (s: string) => /^[\^A-Z0-9][A-Z0-9&.=-]{0,24}$/i.test(s);
export const isRange = (s: string): s is RangeId => RANGES.some((r) => r.id === s);
export const stockPath = (symbol: string) => `/stocks/${encodeURIComponent(symbol)}`;
export const symbolOf = (id: string) => [...CHANNELS, ...INDICES].find((c) => c.id === id)?.symbol;

function query(range: RangeId, now: number): string {
  const end = Math.floor(now / 1000);
  return {
    today: "range=1d&interval=5m",
    week: "range=5d&interval=15m",
    "1y": "range=1y&interval=1d",
    // Yahoo has no 3 year range, so ask by date.
    "3y": `period1=${end - 3 * 31_557_600}&period2=${end}&interval=1d`,
    "5y": "range=5y&interval=1wk",
  }[range];
}

const num = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);

export function readSeries(data: unknown, range: RangeId): Series | null {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result = (data as any)?.chart?.result?.[0];
  const meta = result?.meta;
  if (!meta || !num(meta.regularMarketPrice)) return null;
  const closes: unknown[] = result.indicators?.quote?.[0]?.close ?? [];
  const points = ((result.timestamp ?? []) as number[]).flatMap((t, i): [number, number][] => (num(closes[i]) ? [[t, closes[i]]] : []));
  const previous = meta.previousClose ?? meta.chartPreviousClose;
  const known = [...CHANNELS, ...INDICES].find((c) => c.symbol === meta.symbol)?.name ?? BIG_NAMES.find((b) => b.symbol === meta.symbol)?.name;
  const pair = (low: unknown, high: unknown) => (num(low) && num(high) && high > low ? { low, high } : undefined);
  return {
    symbol: meta.symbol,
    name: meta.longName ?? known ?? meta.shortName ?? meta.symbol,
    exchange: meta.fullExchangeName ?? "",
    currency: meta.instrumentType === "INDEX" ? "" : meta.currency ?? "",
    price: meta.regularMarketPrice,
    base: range === "today" && num(previous) ? previous : points[0]?.[1] ?? meta.regularMarketPrice,
    range,
    points,
    day: pair(meta.regularMarketDayLow, meta.regularMarketDayHigh),
    year: pair(meta.fiftyTwoWeekLow, meta.fiftyTwoWeekHigh),
    volume: num(meta.regularMarketVolume) && meta.regularMarketVolume > 0 ? meta.regularMarketVolume : undefined,
    at: (meta.regularMarketTime ?? 0) * 1000,
  };
}

/** Marks the prices a refresh must fetch again. Long histories can wait. */
export const PRICE_TAG = "prices";

async function yahoo(path: string, seconds: number): Promise<unknown> {
  const res = await fetch(`https://query1.finance.yahoo.com/${path}`, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; NewsReader/1.0)" },
    signal: AbortSignal.timeout(8000),
    next: { revalidate: seconds, tags: seconds <= 60 ? [PRICE_TAG] : [] },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Prices answered ${res.status}`);
  return res.json();
}

/** Rounded so that repeated requests can share one cached answer. */
const steady = (now: number) => Math.floor(now / 3_600_000) * 3_600_000;

export async function loadSeries(symbol: string, range: RangeId): Promise<Series | null> {
  const live = range === "today" || range === "week";
  return readSeries(await yahoo(`v8/finance/chart/${encodeURIComponent(symbol)}?${query(range, steady(Date.now()))}`, live ? 60 : 3600), range);
}

export function readHits(data: unknown): StockHit[] {
  const quotes = ((data as { quotes?: Record<string, string>[] })?.quotes ?? [])
    .filter((q) => /^(?:NSI|BSE)$/.test(q.exchange) && /^(?:EQUITY|INDEX|ETF)$/.test(q.quoteType) && isSymbol(q.symbol ?? ""));
  const hits = quotes.map((q) => ({ symbol: q.symbol, name: q.longname ?? q.shortname ?? q.symbol, exchange: q.exchange === "NSI" ? "NSE" : "BSE" }));
  // The same company on both exchanges is one answer, and NSE trades more.
  return hits.filter((h) => h.exchange === "NSE" || !hits.some((o) => o.exchange === "NSE" && o.name === h.name));
}

/** Names people still use, which the stock search only knows by the new one. */
const RENAMED: Record<string, string> = { zomato: "eternal" };

export const searchStocks = async (q: string) =>
  readHits(await yahoo(`v1/finance/search?q=${encodeURIComponent(RENAMED[q.toLowerCase()] ?? q)}&quotesCount=10&newsCount=0&region=IN`, 3600));

/** Short names that also mean something else: ITC is a company, and a GST input tax credit. */
const NOT_THE_COMPANY: Record<string, RegExp> = { ITC: /\bGST\b|input tax|e-invoic/i };

/** Stories that name the company, or that touch the market if it is one of the board's. */
export function storiesAbout(stories: Story[], symbol: string, name: string): Story[] {
  const channel = CHANNELS.find((c) => c.symbol === symbol);
  if (channel) return stories.filter((s) => s.channels.includes(channel.id) || s.title.includes(channel.name));
  const ticker = symbol.replace(/\.(?:NS|BO)$/, "");
  const short = name.replace(/\b(?:Limited|Ltd\.?|Industries|Company|Corporation|Corp\.?|Services|The)\b/g, "").replace(/\s+/g, " ").trim();
  const names = [short, BIG_NAMES.find((b) => b.symbol === symbol)?.name, INDICES.find((i) => i.symbol === symbol)?.name, /^[A-Z]{3,}$/.test(ticker) ? ticker : undefined]
    .filter((n): n is string => !!n && n.length > 2).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!names.length) return [];
  const mention = new RegExp(`(?<![\\w&])(?:${names.join("|")})(?![\\w&])`);
  return stories.filter((s) => {
    const text = `${s.title} ${s.summary}`;
    return mention.test(text) && !NOT_THE_COMPANY[ticker]?.test(text);
  });
}
