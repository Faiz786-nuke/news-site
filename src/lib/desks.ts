import type { ChannelId, DeskId, IndexId, IpoStage, SkillKind, View } from "./types.ts";

/** Order here is the order everywhere: front page, menus and tab bar. */
export const DESKS: { id: DeskId; path: string; name: string; short: string; note: string }[] = [
  { id: "geo", path: "/geopolitics", name: "Geopolitics", short: "World", note: "World events that could move markets" },
  { id: "ipo", path: "/ipos", name: "Indian IPOs", short: "IPOs", note: "From draft filing to listing day" },
  { id: "founders", path: "/founders", name: "Founders", short: "Founders", note: "Funding, deals and lessons from people building companies" },
  { id: "ai", path: "/ai-skills", name: "AI skills", short: "AI", note: "Things to learn and try. Tick them off as you go" },
  { id: "stocks", path: "/stock-market", name: "Stock market", short: "Stocks", note: "Indices, results and stocks in the news" },
];

/** Every set of stories a page can ask for. */
export const VIEWS: View[] = ["today", "catch-up", "all", ...DESKS.map((d) => d.id)];

/** False on the hosted site, which is built without the portfolio. Set in next.config.ts. */
export const HAS_PORTFOLIO = process.env.HAS_PORTFOLIO === "yes";

export const deskById = (id: DeskId) => DESKS.find((d) => d.id === id)!;

export const CHANNELS: { id: ChannelId; name: string; symbol?: string; unit?: "usd" | "inr" | "pct" }[] = [
  { id: "crude", name: "Crude oil", symbol: "BZ=F", unit: "usd" },
  { id: "gold", name: "Gold", symbol: "GC=F", unit: "usd" },
  { id: "rupee", name: "US dollar in rupees", symbol: "INR=X", unit: "inr" },
  { id: "nifty", name: "Nifty 50", symbol: "^NSEI" },
  { id: "yields", name: "US 10-year yield", symbol: "^TNX", unit: "pct" },
  { id: "chips", name: "Chip stocks", symbol: "^SOX" },
  { id: "shipping", name: "Shipping" },
  { id: "defence", name: "Defence" },
  { id: "trade", name: "Trade and tariffs" },
];

/** Extra prices for the stock market page. They have no stories of their own. */
export const INDICES: { id: IndexId; name: string; symbol: string }[] = [
  { id: "sensex", name: "Sensex", symbol: "^BSESN" },
  { id: "banknifty", name: "Bank Nifty", symbol: "^NSEBANK" },
  { id: "vix", name: "India VIX", symbol: "^INDIAVIX" },
];

/** Short names for chips and sentences. */
export const CHANNEL_LABEL: Record<ChannelId, string> = {
  crude: "Crude oil", gold: "Gold", rupee: "Rupee", nifty: "Nifty 50", yields: "US yields",
  chips: "Chip stocks", shipping: "Shipping", defence: "Defence", trade: "Trade",
};

/** For use inside a sentence: "crude oil", but "Nifty 50". */
export const channelWord = (id: ChannelId) =>
  id === "nifty" || id === "yields" ? CHANNEL_LABEL[id] : id === "rupee" ? "the rupee" : CHANNEL_LABEL[id].toLowerCase();

export const STAGES: { id: IpoStage; name: string }[] = [
  { id: "filed", name: "Filed" },
  { id: "open", name: "Open" },
  { id: "allotment", name: "Allotment" },
  { id: "listed", name: "Listed" },
];

export const SKILL_LABEL: Record<SkillKind, string> = {
  tutorial: "Tutorial", tool: "Tool", reading: "Reading",
};
