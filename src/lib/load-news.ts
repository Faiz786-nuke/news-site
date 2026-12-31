import { CHANNELS, DESKS, INDICES } from "./desks.ts";
import { parseFeed } from "./parse-feed.ts";
import { rankStories } from "./rank.ts";
import { SOURCES, type Source } from "./sources.ts";
import { BIG_NAMES, loadSeries } from "./stocks.ts";
import type { ChannelId, DeskId, FeedItem, MarketQuote, NewsPayload, StockQuote, Story, View } from "./types.ts";

const REFRESH_SECONDS = 300;
const TIMEOUT_MS = 6000;
/** Marks everything a refresh must fetch again. */
export const NEWS_TAG = "news";

interface Edition {
  stories: Story[];
  quotes: MarketQuote[];
  stocks: StockQuote[];
  failedSources: string[];
  generatedAt: number;
}

async function get(url: string): Promise<Response> {
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; NewsReader/1.0)" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    next: { revalidate: REFRESH_SECONDS, tags: [NEWS_TAG] },
  });
  if (!res.ok) throw new Error(`${res.status} from ${new URL(url).host}`);
  return res;
}

async function loadFeed(source: Source, now: number): Promise<FeedItem[]> {
  const items = parseFeed(await (await get(source.url)).text(), source, now);
  if (items.length === 0) throw new Error(`Nothing readable from ${source.name}`);
  return items;
}

/** Runs jobs a few at a time. Price and search services turn away bursts. */
export async function inTurn<T, R>(jobs: T[], width: number, run: (job: T) => Promise<R>): Promise<PromiseSettledResult<R>[]> {
  const out: PromiseSettledResult<R>[] = new Array(jobs.length);
  let next = 0;
  await Promise.all(Array.from({ length: width }, async () => {
    while (next < jobs.length) {
      const i = next++;
      [out[i]] = await Promise.allSettled([run(jobs[i])]);
    }
  }));
  return out;
}

async function loadFeeds(now: number): Promise<PromiseSettledResult<FeedItem[]>[]> {
  const load = (s: Source) => loadFeed(s, now);
  const searches = SOURCES.filter((s) => s.format === "bing-news");
  const [direct, found] = await Promise.all([
    Promise.allSettled(SOURCES.map((s) => (s.format === "bing-news" ? Promise.resolve([]) : load(s)))),
    inTurn(searches, 4, load),
  ]);
  return SOURCES.map((s, i) => (s.format === "bing-news" ? found[searches.indexOf(s)] : direct[i]));
}

const MAX_POINTS = 40;

async function loadPrice({ symbol, unit }: { symbol: string; unit?: string }) {
  const series = await loadSeries(symbol, "today");
  if (!series?.base) throw new Error("No price");
  const { price, base, points } = series;
  const step = Math.max(1, Math.ceil(points.length / MAX_POINTS));
  return {
    price,
    change: unit === "pct" ? price - base : ((price - base) / base) * 100,
    points: points.filter((_, i) => i % step === 0 || i === points.length - 1).map((p) => p[1]),
  };
}

async function loadEdition(): Promise<Edition> {
  const now = Date.now();
  const priced = [...CHANNELS.flatMap((c) => (c.symbol ? [{ ...c, symbol: c.symbol }] : [])), ...INDICES];
  const [feeds, prices] = await Promise.all([loadFeeds(now), inTurn([...priced, ...BIG_NAMES], 5, loadPrice)]);
  const got = <T extends object>(list: T[], from: number) =>
    list.flatMap((entry, i) => { const p = prices[from + i]; return p.status === "fulfilled" ? [{ ...entry, ...p.value }] : []; });
  feeds.forEach((f, i) => {
    if (f.status !== "fulfilled") return;
    desk.last.set(SOURCES[i].url, f.value);
    f.value.forEach((item) => publishers.add(new URL(item.link).hostname));
  });
  const stories = markFound(
    // A feed that does not answer keeps its last stories, so refreshing never empties a page.
    rankStories(feeds.flatMap((f, i) => (f.status === "fulfilled" ? f.value : desk.last.get(SOURCES[i].url) ?? [])), now), now);
  return {
    stories,
    quotes: got(priced.map(({ id }) => ({ id })), 0),
    stocks: got(BIG_NAMES, priced.length),
    failedSources: SOURCES.filter((_, i) => feeds[i].status === "rejected")
      .map((s) => (s.section ? `${s.name} (${s.section})` : s.name)),
    generatedAt: now,
  };
}

interface Desk {
  /** Pages rendered at the same moment share one round of fetching. */
  current: { at: number; edition: Promise<Edition> } | null;
  /** When someone last asked for a refresh */
  refreshedAt: number;
  /** What each feed last gave, for when it does not answer */
  last: Map<string, FeedItem[]>;
}
// Next can load this file once per route, and a refresh has to reach them all.
const shared = globalThis as typeof globalThis & { newsDesk?: Desk; newsFound?: Map<string, number>; newsPublishers?: Set<string> };
const desk = (shared.newsDesk ??= { current: null, refreshedAt: 0, last: new Map() });

/** When each story was first found, so a page can tell what came after it was made. */
const found = (shared.newsFound ??= new Map<string, number>());
const DAY = 86_400_000;

function markFound(stories: Story[], now: number): Story[] {
  // Nothing is known after a start, so go by the outlets' own times.
  const start = found.size === 0;
  const marked = stories.map((s) => {
    // An old story that turns up late, say from an outlet that was down, is not new.
    const seenAt = found.get(s.id) ?? (start || now - s.publishedAt > DAY ? s.publishedAt : now);
    return { ...s, seenAt };
  });
  marked.forEach((s) => found.set(s.id, s.seenAt));
  if (found.size > 20_000) [...found.keys()].slice(0, 10_000).forEach((id) => found.delete(id));
  return marked;
}

/** Every site a story has linked to since the server started. */
const publishers = (shared.newsPublishers ??= new Set<string>());
/** Outlets with a feed of their own. A page can show their stories after the feed stops answering. */
const OUTLETS = new Set(SOURCES.filter((s) => !s.format).map((s) => new URL(s.url).hostname));

export async function isKnownPublisher(url: string): Promise<boolean> {
  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    return false;
  }
  if (OUTLETS.has(host)) return true;
  if (!publishers.has(host)) await edition();
  return publishers.has(host);
}

function edition(): Promise<Edition> {
  if (!desk.current || Date.now() - desk.current.at > 60_000) {
    const entry = { at: Date.now(), edition: loadEdition() };
    entry.edition.catch(() => { if (desk.current === entry) desk.current = null; });
    desk.current = entry;
  }
  return desk.current.edition;
}

/** The least time between two rounds, so that pressing again and again does not bother the outlets. */
const REST_MS = 30_000;

export const refreshedAt = () => desk.refreshedAt;

/**
 * Starts a new round unless one just ran, and says whether it did.
 * The caller must clear Next's own copy of the feeds and load the news before waiting for anything,
 * or a page opening at that moment could bring the old copy back.
 */
export function startRound(now = Date.now()): boolean {
  if (now - desk.refreshedAt < REST_MS) return false;
  desk.refreshedAt = now;
  desk.current = null;
  return true;
}

/** Lets the next press try at once, after a round that failed. */
export const dropRound = () => { desk.refreshedAt = 0; };

/** True when so few outlets answered that the trouble is probably the connection. */
export const mostlyFailed = (news: Pick<NewsPayload, "failedSources">) => news.failedSources.length > SOURCES.length / 2;

/** How many stories of each desk the front page carries. */
const FRONT: Record<DeskId, number> = { geo: 5, ipo: 6, founders: 4, ai: 6, stocks: 6 };
/** The newest stories the front page has at hand for a refresh. */
const LATEST = 60;
/** Enough to deal from after choices and read stories are taken out. */
const CATCH_UP = 24;

export async function loadNews(view: View): Promise<NewsPayload> {
  const { stories, stocks, ...rest } = await edition();
  const onDesk = (id: DeskId) => stories.filter((s) => s.desk === id);

  const pressure: NewsPayload["pressure"] = {};
  for (const s of onDesk("geo")) {
    for (const c of s.channels as ChannelId[]) {
      const p = (pressure[c] ??= { count: 0, weight: 0 });
      p.count += 1;
      p.weight += s.impact;
    }
  }

  const carried = view === "all" ? stories
    : view === "today" ? DESKS.flatMap((d) => onDesk(d.id).filter((s) => s.topic !== "industry").slice(0, FRONT[d.id]))
    : view === "catch-up" ? DESKS.flatMap((d) => onDesk(d.id).slice(0, CATCH_UP))
    : onDesk(view);
  return {
    ...rest,
    view,
    stories: carried,
    ...(view === "today" && { latest: [...stories].sort((a, b) => b.publishedAt - a.publishedAt).slice(0, LATEST) }),
    stocks: view === "stocks" ? stocks : [],
    counts: Object.fromEntries(DESKS.map((d) => [d.id, onDesk(d.id).length])) as Record<DeskId, number>,
    pressure,
    outletCount: new Set(SOURCES.map((s) => s.name)).size,
  };
}
