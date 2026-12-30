import { loadIpoCalendar, toIcs } from "@/lib/ipo-calendar";

export const maxDuration = 60;

/** A calendar file for one IPO (?ipo=its-key) or for all of them. */
export async function GET(request: Request) {
  const key = new URL(request.url).searchParams.get("ipo");
  let entries;
  try {
    ({ entries } = await loadIpoCalendar());
  } catch {
    return new Response("The IPO dates did not load. Try again in a minute.", { status: 502 });
  }
  const chosen = key ? entries.filter((e) => e.key === key) : entries;
  if (chosen.length === 0) return new Response("No dates for that IPO", { status: 404 });
  return new Response(toIcs(chosen, Date.now()), {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `inline; filename="${key ? chosen[0].key : "indian-ipos"}.ics"` },
  });
}
