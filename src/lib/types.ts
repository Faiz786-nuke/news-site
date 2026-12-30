export type DeskId = "geo" | "ipo" | "founders" | "ai" | "stocks";

export type ChannelId =
  | "crude" | "gold" | "rupee" | "nifty" | "yields" | "chips"
  | "shipping" | "defence" | "trade";

export type IpoStage = "filed" | "open" | "allotment" | "listed";
export type SkillKind = "tutorial" | "tool" | "reading";

/** One entry as it came from a feed, cleaned but not yet judged. */
export interface FeedItem {
  title: string;
  link: string;
  summary: string;
  image: string | null;
  /** Epoch ms */
  publishedAt: number;
  source: string;
  desk: DeskId;
  indian?: boolean;
  evergreen?: boolean;
  broad?: boolean;
}

export interface Story extends FeedItem {
  id: string;
  /** One of the desk's topics, see topics.ts */
  topic: string;
  channels: ChannelId[];
  /** 1 to 4 for geopolitics, 0 elsewhere */
  impact: number;
  score: number;
  /** When the site first found it. Outlets often list a story well after its own date. */
  seenAt?: number;
  /** Plain-language reasons for the ranking, shown in the reader */
  reasons: string[];
  alsoReportedBy: { source: string; link: string }[];
  ipo?: { stage: IpoStage | null; company?: string; priceBand?: string; size?: string; subscribed?: string };
  raised?: string;
  raisedBy?: string;
  skill?: SkillKind;
}

export type IndexId = "sensex" | "banknifty" | "vix";

/** A company's price today, for the stock market page */
export interface StockQuote { symbol: string; name: string; price: number; change: number; points: number[] }

export interface MarketQuote {
  id: ChannelId | IndexId;
  price: number;
  /** Percent change, or change in percentage points for yields */
  change: number;
  points: number[];
}

/** What one page needs. `view` is a desk, the front page, or everything for search. */
export type View = DeskId | "today" | "catch-up" | "all";

export interface NewsPayload {
  view: View;
  stories: Story[];
  /** On the front page only: the newest stories of every desk */
  latest?: Story[];
  /** Stories available on each desk, whichever of them this page carries */
  counts: Record<DeskId, number>;
  /** How many world stories touch each market, and how heavily */
  pressure: Partial<Record<ChannelId, { count: number; weight: number }>>;
  quotes: MarketQuote[];
  /** Only on the stock market page */
  stocks: StockQuote[];
  failedSources: string[];
  outletCount: number;
  generatedAt: number;
}

/** Outlets with stories today, busiest first. */
export function outletsOf(stories: Pick<Story, "source">[]): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const s of stories) counts.set(s.source, (counts.get(s.source) ?? 0) + 1);
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}
