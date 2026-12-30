import { VIEWS } from "@/lib/desks";
import { loadNews } from "@/lib/load-news";
import type { View } from "@/lib/types";

export const revalidate = 300;
export const maxDuration = 30;

export const generateStaticParams = () => VIEWS.map((view) => ({ view }));

export async function GET(_: Request, { params }: { params: Promise<{ view: string }> }) {
  const view = (await params).view as View;
  return VIEWS.includes(view) ? Response.json(await loadNews(view)) : Response.json({ error: "No such page" }, { status: 404 });
}
