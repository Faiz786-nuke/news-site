import type { Metadata } from "next";
import { CatchUpPage } from "@/components/CatchUpPage";
import { loadNews } from "@/lib/load-news";

export const revalidate = 300;
export const maxDuration = 30;
export const metadata: Metadata = { title: "Catch up", description: "Seven new stories, one at a time." };

export default async function Page() {
  return <CatchUpPage initial={await loadNews("catch-up")} />;
}
