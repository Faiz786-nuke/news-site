import type { Metadata } from "next";
import { YourNewsPage } from "@/components/YourNewsPage";
import { loadNews } from "@/lib/load-news";
import { outletsOf } from "@/lib/types";

export const revalidate = 300;
export const maxDuration = 30;
export const metadata: Metadata = { title: "Your news", description: "Choose what you see more of and what stays out." };

export default async function Page() {
  const { stories, outletCount, failedSources, generatedAt } = await loadNews("all");
  return <YourNewsPage outlets={outletsOf(stories)} news={{ outletCount, failedSources, generatedAt }} />;
}
