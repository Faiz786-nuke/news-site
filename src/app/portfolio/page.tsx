import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { PortfolioPage, type Problem } from "@/components/PortfolioPage";
import { angelKey } from "@/lib/angel-one";
import { SESSION_COOKIE, siteOrigin, tokenOf } from "@/lib/broker-session";
import { loadNews } from "@/lib/load-news";

export const maxDuration = 30;
export const metadata: Metadata = { title: "My portfolio", description: "Your holdings from Angel One, and the news about them.", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ problem?: string; done?: string }> }) {
  const { problem, done } = await searchParams;
  const connected = !!tokenOf((await cookies()).get(SESSION_COOKIE)?.value);
  const { outletCount, failedSources, generatedAt } = await loadNews("today");
  return <PortfolioPage stage={!angelKey() ? "setup" : connected ? "connected" : "ready"} problem={problem as Problem | undefined} done={!!done}
    back={`${siteOrigin(await headers())}/api/portfolio/callback`} news={{ outletCount, failedSources, generatedAt }} />;
}
