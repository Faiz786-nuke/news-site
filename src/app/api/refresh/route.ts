import { revalidatePath, revalidateTag } from "next/cache";
import { VIEWS } from "@/lib/desks";
import { dropRound, loadNews, mostlyFailed, NEWS_TAG, startRound } from "@/lib/load-news";
import { loadStockView } from "@/lib/stock-page";
import { isSymbol, PRICE_TAG } from "@/lib/stocks";
import type { View } from "@/lib/types";

export const maxDuration = 30;

/** Asks every outlet again, then answers with what the page on screen needs. */
export async function POST(request: Request) {
  const query = new URL(request.url).searchParams;
  const view = (query.get("view") ?? "today") as View;
  const stock = query.get("stock");
  if (!VIEWS.includes(view) || (stock !== null && !isSymbol(stock))) return Response.json({ error: "No such page" }, { status: 400 });
  try {
    const round = startRound();
    if (round) {
      revalidateTag(NEWS_TAG);
      revalidateTag(PRICE_TAG);
    }
    const news = await loadNews(view);
    if (mostlyFailed(news)) throw new Error("Most outlets did not answer");
    let added = 0;
    if (round) {
      // The other pages were built from the old round.
      revalidatePath("/", "layout");
      added = (await loadNews("all")).stories.filter((s) => s.seenAt === news.generatedAt).length;
    }
    return Response.json({ news, added, stock: stock ? await loadStockView(stock) : null }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    dropRound();
    return Response.json({ error: "The news did not load" }, { status: 502 });
  }
}
