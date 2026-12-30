import { askHoldings } from "./angel-one.ts";
import { inTurn, loadNews } from "./load-news.ts";
import { isSymbol, loadSeries, storiesAbout, type Series } from "./stocks.ts";
import type { Story } from "./types.ts";

export interface Holding {
  /** Short name on the exchange, such as TATASTEEL */
  ticker: string;
  /** The same with its series, such as TATASTEEL-EQ */
  code: string;
  exchange: string;
  name: string;
  /** Opens the stock's own page. Null when there is no price history for it. */
  symbol: string | null;
  quantity: number;
  /** Bought, but not in the demat account yet */
  unsettled: number;
  /** Null for shares that came without a buying price, such as a transfer or gift */
  average: number | null;
  price: number;
  value: number;
  invested: number | null;
  profit: number | null;
  /** Change in rupees since the last close */
  today: number | null;
  todayPercent: number | null;
  points: number[];
  storyIds: string[];
}

export interface Totals {
  value: number;
  invested: number;
  profit: number;
  profitPercent: number | null;
  today: number;
  todayPercent: number | null;
  /** Holdings left out of profit because their buying price is unknown */
  noCost: number;
}

export interface Portfolio { holdings: Holding[]; totals: Totals; stories: Story[]; at: number }

/** Series codes on NSE, such as EQ for ordinary shares. */
const SERIES = /-(?:EQ|BE|BZ|SM|ST|BL|IL|IV|RR|GB|GS|MF|E1|N\d|W\d)$/;

const num = (v: unknown): number | null => {
  const n = typeof v === "string" && v.trim() ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) ? n : null;
};

export function readHoldings(data: unknown): Holding[] {
  const rows = (data as { holdings?: unknown } | null)?.holdings;
  if (!Array.isArray(rows)) return [];
  return (rows as Record<string, unknown>[]).flatMap((row): Holding[] => {
    const full = typeof row.tradingsymbol === "string" ? row.tradingsymbol.trim() : "";
    const quantity = num(row.quantity);
    const price = num(row.ltp);
    if (!full || quantity === null || quantity <= 0 || price === null) return [];
    const paid = num(row.averageprice);
    const average = paid !== null && paid > 0 ? paid : null;
    const close = num(row.close);
    const known = close !== null && close > 0;
    const invested = average === null ? null : average * quantity;
    const ticker = full.replace(SERIES, "");
    return [{
      ticker, code: full, exchange: String(row.exchange ?? ""), name: ticker, symbol: null,
      quantity, unsettled: num(row.t1quantity) ?? 0, average, price,
      value: price * quantity, invested, profit: invested === null ? null : price * quantity - invested,
      today: known ? (price - close) * quantity : null, todayPercent: known ? ((price - close) / close) * 100 : null,
      points: [], storyIds: [],
    }];
  }).sort((a, b) => b.value - a.value);
}

const sum = (list: Holding[], of: (h: Holding) => number | null) => list.reduce((n, h) => n + (of(h) ?? 0), 0);
const percent = (part: number, whole: number) => (whole > 0 ? (part / whole) * 100 : null);

export function addUp(holdings: Holding[]): Totals {
  const value = sum(holdings, (h) => h.value);
  const invested = sum(holdings, (h) => h.invested);
  const profit = sum(holdings, (h) => h.profit);
  const today = sum(holdings, (h) => h.today);
  const before = sum(holdings, (h) => (h.today === null ? 0 : h.value - h.today));
  return { value, invested, profit, profitPercent: percent(profit, invested), today, todayPercent: percent(today, before), noCost: holdings.filter((h) => h.average === null).length };
}

/** What Yahoo may call the stock. Small companies keep their series code there. */
export function symbolsFor(full: string, exchange: string): string[] {
  const end = exchange === "BSE" ? ".BO" : ".NS";
  return [...new Set([full.replace(SERIES, ""), full])].map((s) => s + end).filter(isSymbol);
}

async function history(h: Holding): Promise<Series | null> {
  for (const symbol of symbolsFor(h.code, h.exchange)) {
    const series = await loadSeries(symbol, "today").catch(() => null);
    if (series) return series;
  }
  return null;
}

const MAX_POINTS = 40;

/** Amounts come from Angel One. Yahoo adds the company's name and today's line, and is only told the stock's name. */
export async function loadPortfolio(token: string): Promise<Portfolio> {
  const holdings = readHoldings(await askHoldings(token));
  const [lines, news] = await Promise.all([
    inTurn(holdings, 5, history),
    loadNews("all").catch(() => null),
  ]);
  const named = new Set<string>();
  const full = holdings.map((h, i): Holding => {
    const line = lines[i];
    const series = line.status === "fulfilled" ? line.value : null;
    const name = series?.name ?? h.name;
    const symbol = series?.symbol ?? null;
    const about = storiesAbout(news?.stories ?? [], symbol ?? h.ticker, name);
    about.forEach((s) => named.add(s.id));
    const step = Math.max(1, Math.ceil((series?.points.length ?? 0) / MAX_POINTS));
    return { ...h, name: name.replace(/ (?:Limited|Ltd\.?)$/i, ""), symbol, storyIds: about.map((s) => s.id), points: series?.points.filter((_, n, all) => n % step === 0 || n === all.length - 1).map((p) => p[1]) ?? [] };
  });
  return { holdings: full, totals: addUp(full), stories: (news?.stories ?? []).filter((s) => named.has(s.id)), at: Date.now() };
}
