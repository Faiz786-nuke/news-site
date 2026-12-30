/** What this reader wants more or less of. Kept on their device. */
import { TOPICS } from "./topics.ts";
import type { DeskId, Story } from "./types.ts";

export type Wish = "more" | "hide";
/** Keys look like "outlet:NDTV", "topic:geo:energy" or "word:cricket". */
export type Taste = Record<string, Wish>;

export const outletKey = (s: Pick<Story, "source">) => `outlet:${s.source}`;
export const topicKey = (s: Pick<Story, "desk" | "topic">) => `topic:${s.desk}:${s.topic}`;
export const wordKey = (word: string) => `word:${word.trim().replace(/\s+/g, " ").toLowerCase()}`;

export function wishName(key: string): string {
  const [kind, ...rest] = key.split(":");
  if (kind === "topic") return TOPICS[rest[0] as DeskId]?.find((t) => t.id === rest[1])?.name ?? rest[1];
  return kind === "word" ? `\u201c${rest.join(":")}\u201d` : rest.join(":");
}

/** Whole words only, so hiding "war" leaves "award" alone. A plural counts. */
const wordTest = (key: string) => {
  const word = key.slice(5).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\p{L}\\p{N}])${word}s?(?![\\p{L}\\p{N}])`, "iu");
};

/** How far up a favoured story moves: the tenth becomes roughly the fourth. */
const LIFT = 0.35;

/** Hidden stories go, favoured ones move up, and the rest keep their order. Hiding wins. */
export function tune(stories: Story[], taste: Taste): Story[] {
  const keys = Object.keys(taste);
  if (keys.length === 0) return stories;
  const words = keys.filter((k) => k.startsWith("word:")).map((k) => ({ wish: taste[k], test: wordTest(k) }));
  return stories
    .flatMap((story, i) => {
      const text = `${story.title} ${story.summary}`;
      const wishes = [taste[outletKey(story)], taste[topicKey(story)], ...words.filter((w) => w.test.test(text)).map((w) => w.wish)];
      return wishes.includes("hide") ? [] : [{ story, at: wishes.includes("more") ? i * LIFT : i }];
    })
    .sort((a, b) => a.at - b.at)
    .map((x) => x.story);
}
