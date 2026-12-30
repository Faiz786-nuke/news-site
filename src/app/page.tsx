import { TodayPage } from "@/components/TodayPage";
import { loadNews } from "@/lib/load-news";

export const revalidate = 300;
export const maxDuration = 30;

export default async function Page() {
  return <TodayPage initial={await loadNews("today")} />;
}
