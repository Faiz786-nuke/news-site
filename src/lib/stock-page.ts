import { loadNews } from "./load-news.ts";
import { loadSeries, storiesAbout, type Series } from "./stocks.ts";
import type { NewsPayload, Story } from "./types.ts";

export interface StockView { series: Series; stories: Story[]; news: Pick<NewsPayload, "outletCount" | "failedSources" | "generatedAt"> }

/** Everything a stock's own page shows. */
export async function loadStockView(symbol: string): Promise<StockView | null> {
  const series = await loadSeries(symbol, "today");
  if (!series) return null;
  const { stories, outletCount, failedSources, generatedAt } = await loadNews("all");
  return { series, stories: storiesAbout(stories, series.symbol, series.name).slice(0, 9), news: { outletCount, failedSources, generatedAt } };
}
