import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DeskPage } from "@/components/DeskPage";
import { DESKS } from "@/lib/desks";
import { loadNews } from "@/lib/load-news";

export const revalidate = 300;
export const maxDuration = 30;
// Do not add `dynamicParams = false` here: after a refresh clears the saved pages, Next then answers 404 for every desk.

type Props = { params: Promise<{ desk: string }> };

export const generateStaticParams = () => DESKS.map((d) => ({ desk: d.path.slice(1) }));

const find = async (params: Props["params"]) => {
  const { desk } = await params;
  return DESKS.find((d) => d.path === `/${desk}`);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const desk = await find(params);
  return desk ? { title: desk.name, description: `${desk.note}.` } : {};
}

export default async function Page({ params }: Props) {
  const desk = await find(params);
  if (!desk) notFound();
  return <DeskPage key={desk.id} deskId={desk.id} initial={await loadNews(desk.id)} />;
}
