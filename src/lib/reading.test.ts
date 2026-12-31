import assert from "node:assert/strict";
import { test } from "node:test";
import { isPublicUrl, readArticle } from "./article.ts";
import { isSymbol, readHits, readSeries, storiesAbout } from "./stocks.ts";
import type { Story } from "./types.ts";

const para = (n: number) => `<p>${`Sentence ${n} explains the shipment and its cost in plain detail. `.repeat(6)}</p>`;
const page = (body: string, head = "") => `<!doctype html><html><head><title>T</title>${head}</head><body><nav><a href="/">Home</a></nav><article><h1>Oil jumps</h1>${body}</article></body></html>`;

test("reads an article into plain blocks", () => {
  const a = readArticle(page(`${para(1)}<h2>Why now</h2>${para(2)}<p>Also read: Ten stocks to buy</p>
    <figure><img src="/photo.jpg" alt="A tanker"></figure><ul><li>One</li><li>Two</li></ul>${para(3)}<script>alert(1)</script>`), "https://example.com/a/b", "Oil jumps");
  assert.equal(a.state, "full");
  assert.ok(a.blocks.some((b) => b.type === "h" && b.text === "Why now"));
  assert.ok(a.blocks.some((b) => b.type === "image" && b.src === "https://example.com/photo.jpg" && b.alt === "A tanker"));
  assert.ok(a.blocks.some((b) => b.type === "list" && b.items.length === 2));
  assert.ok(!JSON.stringify(a.blocks).match(/Also read|alert|Home/));
});

test("leaves subscriber articles to the publisher", () => {
  const a = readArticle(page(para(1) + para(2), `<script type="application/ld+json">{"isAccessibleForFree": "False"}</script>`), "https://example.com", "Oil");
  assert.deepEqual(a, { state: "subscribers", blocks: [] });
});

test("says so when there is too little to read", () => {
  assert.equal(readArticle(page("<p>Loading</p>"), "https://example.com", "Oil").state, "unreadable");
});

test("never opens local or private addresses", () => {
  for (const bad of ["http://localhost/x", "http://127.0.0.1/", "http://10.0.0.1", "http://[::1]/", "file:///etc/passwd", "http://a.internal", "https://example.com:8080/", "nope"]) {
    assert.equal(isPublicUrl(bad), false, bad);
  }
  assert.equal(isPublicUrl("https://www.livemint.com/x"), true);
});

const chart = (meta: object, close: (number | null)[]) =>
  ({ chart: { result: [{ meta: { symbol: "ACME.NS", regularMarketPrice: 110, currency: "INR", ...meta }, timestamp: close.map((_, i) => i * 60), indicators: { quote: [{ close }] } }] } });

test("measures today from the last close and longer ranges from their start", () => {
  const data = chart({ previousClose: 100 }, [80, null, 110]);
  assert.equal(readSeries(data, "today")!.base, 100);
  assert.equal(readSeries(data, "5y")!.base, 80);
  assert.equal(readSeries(data, "5y")!.points.length, 2);
  assert.equal(readSeries({ chart: { result: null } }, "today"), null);
});

test("an index has no currency", () => {
  assert.equal(readSeries(chart({ instrumentType: "INDEX" }, [1]), "today")!.currency, "");
});

test("lists a company once, on NSE where it can", () => {
  const q = (symbol: string, exchange: string, longname: string, quoteType = "EQUITY") => ({ symbol, exchange, longname, quoteType });
  const hits = readHits({ quotes: [q("TCS.BO", "BSE", "TCS Ltd"), q("TCS.NS", "NSI", "TCS Ltd"), q("ONLY.BO", "BSE", "Only Ltd"), q("TCS", "NYQ", "Container"), q("X.NS", "NSI", "X", "FUTURE")] });
  assert.deepEqual(hits.map((h) => h.symbol), ["TCS.NS", "ONLY.BO"]);
});

test("accepts real symbols only", () => {
  for (const ok of ["RELIANCE.NS", "^NSEI", "M&M.NS", "BAJAJ-AUTO.NS", "BZ=F"]) assert.ok(isSymbol(ok), ok);
  for (const bad of ["", "../x", "a b", "x/y", "<b>"]) assert.ok(!isSymbol(bad), bad);
});

test("finds a company's stories by name, not by part of a word", () => {
  const s = (title: string) => ({ title, summary: "", channels: [] }) as unknown as Story;
  const found = storiesAbout([s("ITC shares rise"), s("Losing ITC over GST lapses"), s("SWITCH to EVs"), s("Tata Steel gains"), s("L&T wins order")], "ITC.NS", "ITC Limited");
  assert.deepEqual(found.map((x) => x.title), ["ITC shares rise"]);
  assert.equal(storiesAbout([s("L&T wins order")], "LT.NS", "Larsen & Toubro Limited").length, 1);
});

test("a publisher found by one route is known to the others", async () => {
  // Next loads the file once per route. Another route has already fetched the news here, so nothing is fetched.
  Object.assign(globalThis, {
    newsDesk: { current: { at: Date.now(), edition: Promise.resolve({}) }, refreshedAt: 0, last: new Map() },
    newsPublishers: new Set(["paper.test"]),
  });
  const { isKnownPublisher } = await import("./load-news.ts");
  assert.equal(await isKnownPublisher("https://paper.test/story"), true);
  assert.equal(await isKnownPublisher("https://stranger.test/story"), false);
  // Its feed did not answer this server, but an earlier page can still show its stories.
  assert.equal(await isKnownPublisher("https://www.arabnews.com/node/1"), true);
  assert.equal(await isKnownPublisher("https://www.bing.com/news"), false);
});
