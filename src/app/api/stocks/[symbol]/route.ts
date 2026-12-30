import { isRange, isSymbol, loadSeries } from "@/lib/stocks";

export async function GET(request: Request, { params }: { params: Promise<{ symbol: string }> }) {
  const symbol = decodeURIComponent((await params).symbol);
  const range = new URL(request.url).searchParams.get("range") ?? "today";
  if (!isSymbol(symbol) || !isRange(range)) return Response.json({ error: "No such stock or range" }, { status: 400 });
  try {
    const series = await loadSeries(symbol, range);
    return series ? Response.json(series) : Response.json({ error: "No such stock" }, { status: 404 });
  } catch {
    return Response.json({ error: "Prices did not answer" }, { status: 502 });
  }
}
