import { loadIpoCalendar } from "@/lib/ipo-calendar";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  try {
    return Response.json(await loadIpoCalendar());
  } catch {
    return Response.json({ error: "The IPO dates did not load" }, { status: 502 });
  }
}
