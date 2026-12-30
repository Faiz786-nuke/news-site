import { searchStocks } from "@/lib/stocks";

export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 60);
  if (q.length < 2) return Response.json([]);
  try {
    return Response.json(await searchStocks(q));
  } catch {
    return Response.json({ error: "Stock search did not answer" }, { status: 502 });
  }
}
