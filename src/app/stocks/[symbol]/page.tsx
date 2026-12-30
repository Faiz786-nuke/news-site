import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StockPage } from "@/components/StockPage";
import { loadStockView } from "@/lib/stock-page";
import { isSymbol, loadSeries } from "@/lib/stocks";

export const maxDuration = 30;

type Props = { params: Promise<{ symbol: string }> };

const read = async (params: Props["params"]) => {
  const symbol = decodeURIComponent((await params).symbol);
  return isSymbol(symbol) ? symbol : null;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const symbol = await read(params);
  const series = symbol ? await loadSeries(symbol, "today").catch(() => null) : null;
  return series ? { title: `${series.name} share price`, description: `${series.name}: price today, this week, and over 1, 3 and 5 years.` } : {};
}

export default async function Page({ params }: Props) {
  const symbol = await read(params);
  const view = symbol ? await loadStockView(symbol) : null;
  if (!view) notFound();
  return <StockPage key={view.series.symbol} initial={view} />;
}
