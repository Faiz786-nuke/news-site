import type { DeskId, Story } from "./types.ts";

const HOUR = 3_600_000;
export const DECK_SIZE = 7;
/** Seven places, in the order the desks matter. */
const PLACES: DeskId[] = ["geo", "ipo", "geo", "stocks", "founders", "ai", "ipo"];
const FIRST_LOOK = 24 * HOUR;
const LONGEST = 72 * HOUR;

/** The moment to catch up from: the last time, but never more than three days. */
export const catchUpFrom = (last: number, now: number) => (last ? Math.max(last, now - LONGEST) : now - FIRST_LOOK);

/** New stories not yet seen. A guide is not news, so one joins only when there is news and none of it is about AI. */
export function unseen(stories: Story[], since: number, seen: ReadonlySet<string>): Story[] {
  const open = stories.filter((s) => !seen.has(s.id) && s.topic !== "industry");
  const news = open.filter((s) => s.publishedAt > since);
  if (news.length === 0 || news.some((s) => s.desk === "ai")) return news;
  return [...news, ...open.filter((s) => s.desk === "ai" && s.skill !== "reading").slice(0, 1)];
}

/** The best of each desk, then whatever is left in order, up to seven. */
export function deal(fresh: Story[]): Story[] {
  const left = [...fresh];
  const take = (desk?: DeskId) => {
    const i = desk ? left.findIndex((s) => s.desk === desk) : 0;
    return i < 0 ? [] : left.splice(i, 1);
  };
  const deck = PLACES.flatMap((desk) => take(desk));
  while (deck.length < DECK_SIZE && left.length) deck.push(...take());
  return deck;
}
