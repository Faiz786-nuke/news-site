import assert from "node:assert/strict";
import { test } from "node:test";
import { catchUpFrom, deal, unseen } from "./catch-up.ts";
import { buildCalendar, toIcs } from "./ipo-calendar.ts";
import { inOrder, stepsIn, withEstimates, workdaysAfter } from "./ipo-dates.ts";
import { tune, wishName, wordKey } from "./taste.ts";
import type { Story } from "./types.ts";

const NOW = Date.parse("2026-12-29T10:00:00Z");
let n = 0;
const story = (over: Partial<Story>): Story => ({
  id: `s${n++}`, title: "Title", summary: "", link: "https://x.test/a", image: null, publishedAt: NOW - 3_600_000, source: "Mint", desk: "geo",
  topic: "energy", channels: [], impact: 1, score: 1, reasons: [], alsoReportedBy: [], ...over,
});

test("hides by outlet, topic and whole word, and hiding beats favouring", () => {
  const list = [story({ source: "NDTV" }), story({ topic: "trade" }), story({ title: "War in the north" }), story({ title: "An award for wars" }), story({ title: "Award night" })];
  assert.deepEqual(tune(list, { "outlet:NDTV": "hide", "topic:geo:trade": "hide", "word:war": "hide" }).map((s) => s.title), ["Award night"]);
  assert.equal(tune(list, { "outlet:NDTV": "hide", "topic:geo:energy": "more" }).some((s) => s.source === "NDTV"), false);
  assert.equal(tune(list, {}), list);
});

test("moves favoured stories up without putting them all first", () => {
  const list = Array.from({ length: 12 }, (_, i) => story({ id: `n${i}`, source: i === 9 ? "Reuters" : "Mint" }));
  const at = tune(list, { "outlet:Reuters": "more" }).findIndex((s) => s.id === "n9");
  assert.ok(at > 0 && at < 5, String(at));
});

test("names choices and survives odd characters in a word", () => {
  assert.equal(wishName("topic:geo:energy"), "Energy and shipping");
  assert.equal(wordKey("  C++  Tips "), "word:c++ tips");
  assert.equal(tune([story({ title: "Learn C++ fast" })], { [wordKey("C++")]: "hide" }).length, 0);
});

test("deals seven across the desks, skipping what was seen or is old", () => {
  const many = (["geo", "ipo", "founders", "ai", "stocks"] as const).flatMap((desk) => Array.from({ length: 5 }, () => story({ desk })));
  const deck = deal(many);
  assert.equal(deck.length, 7);
  assert.equal(new Set(deck.map((s) => s.id)).size, 7);
  assert.equal(new Set(deck.map((s) => s.desk)).size, 5);
  assert.equal(deal(many.slice(0, 3)).length, 3);
  const old = story({ publishedAt: NOW - 90 * 3_600_000 });
  const seen = story({});
  assert.deepEqual(unseen([old, seen], catchUpFrom(0, NOW), new Set([seen.id])), []);
  const guide = story({ desk: "ai", skill: "tutorial", publishedAt: NOW - 90 * 3_600_000 });
  assert.deepEqual(unseen([guide], NOW - 1000, new Set()), []);
  assert.equal(unseen([guide, story({})], 0, new Set()).length, 2);
  assert.equal(catchUpFrom(NOW - 1000, NOW), NOW - 1000);
  assert.equal(catchUpFrom(1, NOW), NOW - 72 * 3_600_000);
});

test("reads IPO steps from ordinary sentences", () => {
  const read = (s: string) => stepsIn(s, NOW);
  assert.deepEqual(read("The IPO opened for subscription on December 28 and will close on December 30, 2026."), { opens: "2026-12-28", closes: "2026-12-30" });
  assert.deepEqual(read("The bidding window will remain open until tomorrow, December 30."), { closes: "2026-12-30" });
  assert.deepEqual(read("Three issues are open for subscription between December 28 and 30."), { opens: "2026-12-28", closes: "2026-12-30" });
  assert.deepEqual(read("The basis of allotment is to be finalised today, December 28, while the shares are set to list on the BSE and NSE on Wednesday, December 30."), { allotment: "2026-12-28", lists: "2026-12-30" });
  assert.deepEqual(read("Oswal Cables plans to list on the NSE and BSE on January 4, 2027."), { lists: "2027-01-04" });
  assert.deepEqual(read("Track Dec 30 listing"), { lists: "2026-12-30" });
  assert.deepEqual(read("Basis of allotment | Thursday, 31st December 2026"), { allotment: "2026-12-31" });
});

test("ignores prices, refunds and dates from another year", () => {
  assert.deepEqual(stepsIn("The stock closed above its issue price on December 24.", NOW), {});
  assert.deepEqual(stepsIn("Refunds and credit of shares are scheduled for January 1, 2027.", NOW), {});
  assert.deepEqual(stepsIn("The IPO was open from 24 Jun 2025 to 26 Jun 2025.", NOW), {});
  assert.deepEqual(stepsIn("The issue closes after bids for 30 December contracts.", NOW).opens, undefined);
});

test("estimates only what is missing, over weekends and holidays", () => {
  assert.equal(workdaysAfter("2026-12-30", 3), "2027-01-04");
  assert.equal(workdaysAfter("2026-12-24", 1), "2026-12-28");
  const steps = withEstimates({ closes: { day: "2026-12-30", source: "Mint" }, lists: { day: "2027-01-05", source: "Mint" } });
  assert.deepEqual(steps.allotment, { day: "2026-12-31" });
  assert.equal(steps.lists?.day, "2027-01-05");
  assert.deepEqual(withEstimates({ lists: { day: "2026-12-30", source: "Mint" } }), { lists: { day: "2026-12-30", source: "Mint" } });
  assert.equal(inOrder({ closes: { day: "2026-12-30" }, lists: { day: "2026-12-18" } }).lists, undefined);
});

test("builds a calendar by outlet vote and writes a calendar file", () => {
  const ipo = (company: string, source: string, title = `${company} IPO day 2`) => story({ desk: "ipo", source, title, ipo: { stage: "open", company, priceBand: "₹100–₹106" } });
  const entries = buildCalendar([
    { story: ipo("Oswal Cables", "Mint"), text: "Oswal Cables Limited IPO closes on December 30." },
    { story: ipo("Oswal Cables", "Zee Business"), text: "The issue closes on December 30." },
    { story: ipo("Oswal Cables", "Tips"), text: "The issue closes on December 31." },
    { story: ipo("Sagar Defence", "Mint"), text: "Sagar Defence Engineering IPO closed on December 24. Listings include Sagar Defence and Oswal Cables on December 30." },
  ], NOW);
  const oswal = entries.find((e) => e.key === "oswal-cables")!;
  assert.equal(oswal.steps.closes?.day, "2026-12-30");
  assert.equal(oswal.steps.lists?.source, undefined);
  assert.equal(entries.find((e) => e.key === "sagar-defence")?.name, "Sagar Defence Engineering");
  const ics = toIcs([oswal], NOW);
  assert.match(ics, /DTSTART;VALUE=DATE:20261230/);
  assert.match(ics, /SUMMARY:Oswal Cables IPO lists \(estimate\)/);
  assert.ok(ics.split("\r\n").every((l) => new TextEncoder().encode(l).length <= 75));
});
