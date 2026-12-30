import { loadArticle } from "@/lib/article";
import { isKnownPublisher } from "@/lib/load-news";

export const maxDuration = 30;

/** Opens only pages from publishers in the feeds, so this cannot be used to fetch anything else. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const url = params.get("url") ?? "";
  if (!(await isKnownPublisher(url))) return Response.json({ error: "Not a publisher this site follows" }, { status: 400 });
  try {
    return Response.json(await loadArticle(url, params.get("title") ?? ""), {
      headers: { "Cache-Control": "private, max-age=3600", "X-Robots-Tag": "noindex" },
    });
  } catch {
    return Response.json({ error: "The publisher did not answer" }, { status: 502 });
  }
}
