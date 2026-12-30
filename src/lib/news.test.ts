import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanText, parseFeed, safeUrl } from "./parse-feed.ts";
import { amountRaised, findChannels, ipoCompany, ipoFacts, rankStories, routeDesk, sameStory, skillKind } from "./rank.ts";
import { SOURCES } from "./sources.ts";
import { TOPICS } from "./topics.ts";
import type { DeskId, FeedItem } from "./types.ts";

const NOW = Date.parse("2026-12-29T16:00:00Z");
const item = (over: Partial<FeedItem>): FeedItem => ({
  title: "Title", summary: "", link: `https://x.test/${Math.random()}`, image: null,
  publishedAt: NOW - 3_600_000, source: "BBC News", desk: "geo", ...over,
});
const src = (name = "BBC News", desk: FeedItem["desk"] = "geo") => ({ name, desk, url: "https://x.test" });

test("parses RSS with CDATA, entities and media", () => {
  const [a] = parseFeed(`<rss><channel><item><title><![CDATA[Oil &amp; gas]]></title><description>&lt;p&gt;Iran&apos;s move&lt;/p&gt;</description><link>https://a.test/1?x=1&amp;y=2</link><pubDate>Tue, 29 Dec 2026 15:00:00 GMT</pubDate><media:thumbnail width="240" url="https://a.test/i.jpg"/></item></channel></rss>`, src(), NOW);
  assert.equal(a.title, "Oil & gas");
  assert.equal(a.summary, "Iran's move");
  assert.equal(a.link, "https://a.test/1?x=1&y=2");
  assert.equal(a.image, "https://a.test/i.jpg");
  assert.equal(a.publishedAt, Date.parse("2026-12-29T15:00:00Z"));
});

test("parses Atom and RDF", () => {
  const [atom] = parseFeed(`<feed><entry><title>T</title><link href="https://a.test/a" rel="alternate"/><published>2026-12-27T12:00:00Z</published><summary type="html">&lt;b&gt;Hi&lt;/b&gt;</summary></entry></feed>`, src(), NOW);
  assert.equal(atom.link, "https://a.test/a");
  assert.equal(atom.summary, "Hi");
  const [rdf] = parseFeed(`<rdf:RDF><channel/><item><title>D</title><link>https://a.test/d</link><dc:date>2026-12-29T12:00:00Z</dc:date></item></rdf:RDF>`, src(), NOW);
  assert.equal(rdf.publishedAt, Date.parse("2026-12-29T12:00:00Z"));
});

test("drops unsafe links and strips scripts", () => {
  assert.equal(safeUrl("javascript:alert(1)"), null);
  assert.equal(cleanText("&lt;script&gt;alert(1)&lt;/script&gt;ok &amp;lt;img src=x onerror=1&amp;gt;"), "ok");
  assert.equal(parseFeed(`<rss><channel><item><title>x</title><link>javascript:alert(1)</link></item></channel></rss>`, src(), NOW).length, 0);
});

test("keeps comparisons that only look like tags", () => {
  assert.equal(cleanText("Growth &lt; 5% and 3 > 2"), "Growth < 5% and 3 > 2");
});

test("takes the publisher's own address from a Bing News item", () => {
  const xml = `<rss xmlns:News="x"><channel><item><title>Acme IPO opens</title>
    <link>http://www.bing.com/news/apiclick.aspx?aid=&amp;url=https%3a%2f%2fwww.livemint.com%2facme&amp;c=1</link>
    <pubDate>Tue, 29 Dec 2026 15:00:00 GMT</pubDate><News:Source>Live Mint</News:Source><News:Image>http://www.bing.com/th?id=abc&amp;pid=News</News:Image></item>
    <item><title>Copy</title><link>http://www.bing.com/news/apiclick.aspx?url=https%3a%2f%2fwww.msn.com%2fx</link></item></channel></rss>`;
  const [one, ...rest] = parseFeed(xml, { ...src("Bing News", "ipo"), format: "bing-news" }, NOW);
  assert.equal(rest.length, 0);
  assert.equal(one.link, "https://www.livemint.com/acme");
  assert.equal(one.source, "Mint");
  assert.match(one.image!, /^https:\/\/www\.bing\.com\/th\?id=abc&pid=News&w=800/);
});

test("leaves out a story without a date, which would pass for a new one", () => {
  const xml = `<rss><channel><item><title>Undated</title><link>https://x.test/1</link></item>
    <item><title>Dated</title><link>https://x.test/2</link><pubDate>Tue, 29 Dec 2026 15:00:00 GMT</pubDate></item></channel></rss>`;
  assert.deepEqual(parseFeed(xml, src("BBC News", "geo"), NOW).map((i) => i.title), ["Dated"]);
});

test("an outlet's stock picture is not a photo", () => {
  const xml = (img: string) => `<rss><channel><item><title>A</title><link>https://x.test/1</link><pubDate>Tue, 29 Dec 2026 15:00:00 GMT</pubDate><enclosure url="${img}" type="image/jpeg"/></item></channel></rss>`;
  const image = (img: string) => parseFeed(xml(img), src("BBC News", "geo"), NOW)[0].image;
  assert.equal(image("https://www.hindustantimes.com/logo/ht-generic_world2_17.jpg"), null);
  assert.equal(image("https://www.hindustantimes.com/logo/cuba_17.jpg"), "https://www.hindustantimes.com/logo/cuba_17.jpg");
});

test("a story from the last few hours is kept however full the desk is", () => {
  const word = (n: number) => String.fromCharCode(97 + (n % 26), 97 + (Math.floor(n / 26) % 26), 113, 122);
  const many = Array.from({ length: 200 }, (_, n) => item({
    title: `Shares of ${word(n)} ${word(n + 7)}${word(n)} jump`, desk: "stocks", source: `Outlet ${n}`, publishedAt: NOW - 8 * 3_600_000,
  }));
  const late = Array.from({ length: 30 }, (_, n) => item({
    title: `Bank ${word(n + 300)} ${word(n + 411)}${word(n)} falls`, desk: "stocks", source: "One outlet", publishedAt: NOW - 3_600_000,
  }));
  const out = new Set(rankStories([...many, ...late], NOW).map((s) => s.link));
  assert.equal(late.filter((s) => out.has(s.link)).length, 30);
  assert.ok(out.size < 200);
});

test("tags markets by whole words", () => {
  assert.deepEqual(findChannels({ title: "Tankers attacked near Hormuz", summary: "" }), ["crude", "shipping"]);
  assert.deepEqual(findChannels({ title: "Turmoil spoils a golden evening", summary: "" }), []);
});

test("world news without a market link does not appear", () => {
  assert.equal(routeDesk(item({ title: "Pope welcomes puppy to Vatican" })), null);
  assert.equal(routeDesk(item({ title: "New tariffs on steel announced" })), "geo");
});

test("Indian IPO stories reach the IPO desk from any Indian feed", () => {
  assert.equal(routeDesk(item({ title: "FarEye files DRHP for IPO", source: "Entrackr", desk: "founders", indian: true })), "ipo");
  assert.equal(routeDesk(item({ title: "SpaceX IPO breaks records", source: "Mint", desk: "ipo" })), null);
});

test("extracts IPO facts only when stated", () => {
  const f = ipoFacts({
    title: "Oswal Cables IPO booked 89% so far on Day 2. Should you subscribe?",
    summary: "Oswal Cables' Rs 435 crore IPO was subscribed 0.89 times. The issue, priced at Rs 100–106 per share, comprises a fresh issue of Rs 300 crore.",
  });
  assert.deepEqual(f, { stage: "open", priceBand: "₹100–106", size: "₹435 crore", subscribed: "89%" });
  assert.deepEqual(ipoFacts({ title: "Acme files DRHP with SEBI", summary: "" }), { stage: "filed" });
  assert.deepEqual(ipoFacts({ title: "49 IPOs trade below issue price", summary: "Rs 10-20" }), { stage: null });
  assert.equal(ipoFacts({ title: "Acme to raise Rs 200-300 crore via IPO", summary: "" }).priceBand, undefined);
});

test("extracts amounts raised", () => {
  assert.equal(amountRaised({ title: "KleeNest raises $2.4 Mn led by Sharrp", summary: "" }), "$2.4 Mn");
  assert.equal(amountRaised({ title: "Acme posts Rs 1,339 Cr revenue", summary: "" }), undefined);
});

test("sorts AI items by how usable they are", () => {
  assert.equal(skillKind({ title: "How to build an agent from scratch", summary: "" }), "tutorial");
  assert.equal(skillKind({ title: "5 Open-Source Tools to Debug Agents", summary: "" }), "tool");
  assert.equal(skillKind({ title: "Endings and beginnings", summary: "" }), "reading");
});

test("groups the same event and counts outlets", () => {
  assert.ok(sameStory("PhysicsWallah to acquire majority stake in SmartSchool", "PhysicsWallah to acquire 65.85% stake in SmartSchool Education"));
  assert.ok(!sameStory("Markets shrug off U.S. strike on Cuba", "Top Democrats push war powers measure after strikes on Cuba"));
  const out = rankStories([
    item({ title: "Iran blockade shuts Hormuz strait to tankers", source: "CNBC", summary: "Detail" }),
    item({ title: "Iran blockade shuts Hormuz strait to oil tankers" }),
  ], NOW);
  assert.equal(out.length, 1);
  assert.equal(out[0].source, "CNBC");
  assert.equal(out[0].alsoReportedBy.length, 1);
  assert.ok(out[0].reasons.includes("Reported by 2 outlets"));
});

test("severe fresh news outranks mild and old news", () => {
  const out = rankStories([
    item({ title: "Leaders discuss trade deal at summit" }),
    item({ title: "Missile attack on Hormuz tankers halts oil exports", publishedAt: NOW - 7_200_000 }),
    item({ title: "Air strikes on refinery cut crude supply", publishedAt: NOW - 60 * 3_600_000 }),
  ], NOW);
  assert.match(out[0].title, /^Missile/);
  assert.match(out.at(-1)!.title, /^Air strikes/);
  assert.equal(out[0].impact, 4);
});

test("one filing is one story, whichever way it is worded", () => {
  assert.equal(ipoCompany("Microsoft-Backed FarEye Files DRHP For OFS-Only IPO"), "fareye");
  assert.equal(ipoCompany("India IPO market breaks records"), null);
  const ipo = (title: string, source: string) => item({ title, source, desk: "ipo" });
  const out = rankStories([
    ipo("FarEye files DRHP for OFS-only IPO; Microsoft among sellers", "Entrackr"),
    ipo("FarEye Technologies files IPO papers", "YourStory"),
    ipo("FarEye IPO subscribed 3x on day 2", "Mint"),
  ], NOW);
  assert.equal(out.length, 2);
});

test("one event cannot fill the desk", () => {
  const out = rankStories([
    ...["condemned by lawyers", "divides Miami voters", "splits Congress leaders", "alarms neighbours nearby"].map((t) => item({ title: `Strike on Cuba ${t}` })),
    item({ title: "Tariffs on steel exports raised again" }),
  ], NOW);
  assert.ok(out.findIndex((s) => /Tariffs/.test(s.title)) <= 1);
});

test("software shipping is not sea shipping", () => {
  const [s] = rankStories([item({ title: "How I build and release plugins", summary: "Shipping often helps", desk: "ai", source: "Simon Willison" })], NOW);
  assert.deepEqual(s.channels, []);
});

test("reads Hacker News and Dev.to answers", () => {
  const hn = parseFeed(JSON.stringify({ hits: [
    { title: "Show HN: A tiny LLM", url: "https://a.test/1", points: 90, num_comments: 12, created_at: "2026-12-29T10:00:00Z" },
    { title: "Ask HN: no link", points: 50 },
    { title: "Bad", url: "javascript:alert(1)" },
  ] }), { ...src("Hacker News", "ai"), format: "hacker-news" }, NOW);
  assert.equal(hn.length, 1);
  assert.equal(hn[0].title, "A tiny LLM");
  assert.match(hn[0].summary, /90 points/);
  const dev = parseFeed(JSON.stringify([{ title: "Agents", description: "Hi", url: "https://dev.to/x", cover_image: null, published_timestamp: "2026-12-28T10:00:00Z" }]), { ...src("Dev.to", "ai"), format: "dev-to" }, NOW);
  assert.equal(dev[0].image, null);
  assert.equal(dev[0].publishedAt, Date.parse("2026-12-28T10:00:00Z"));
  assert.deepEqual(parseFeed("{}", { ...src("Hacker News", "ai"), format: "hacker-news" }, NOW), []);
});

test("every story lands on one of its desk's topics", () => {
  const cases: [DeskId, string, string][] = [
    ["geo", "India signs trade pact with EU on tariffs", "india"],
    ["geo", "Tankers avoid Hormuz as oil climbs", "energy"],
    ["geo", "New tariffs on steel announced", "trade"],
    ["geo", "Federal Reserve holds interest rates", "money"],
    ["geo", "Missiles strike port city overnight", "conflict"],
    ["ipo", "Acme files DRHP for IPO", "filed"],
    ["ipo", "IPO market has record year", "picture"],
    ["founders", "Acme raises $5 million seed round", "funding"],
    ["founders", "Acme to acquire Beta Labs", "deals"],
    ["founders", "Acme shuts down after five years", "setbacks"],
    ["founders", "Acme opens Pune office", "company"],
    ["ai", "How to build an agent from scratch", "learn"],
    ["ai", "5 open-source tools for agents", "tools"],
    ["stocks", "Sensex, Nifty close lower", "today"],
    ["stocks", "Gold slips as dollar firms", "commodities"],
    ["stocks", "Best mutual funds for a SIP", "funds"],
    ["stocks", "Infosys Q3 net profit rises 8%", "results"],
  ];
  for (const [desk, title, topic] of cases) {
    const [s] = rankStories([item({ title, desk })], NOW);
    assert.equal(s?.topic, topic, title);
    assert.ok(TOPICS[desk].some((t) => t.id === s.topic));
  }
});

test("essays stay on the page for weeks, news does not", () => {
  const old = NOW - 30 * 24 * 3_600_000;
  const out = rankStories([
    item({ title: "How we found our first customers", desk: "founders", evergreen: true, publishedAt: old }),
    item({ title: "Acme raises seed funding round", desk: "founders", publishedAt: old }),
  ], NOW);
  assert.deepEqual(out.map((s) => s.topic), ["lessons"]);
});

test("no feed is listed twice", () => {
  assert.equal(new Set(SOURCES.map((s) => s.url)).size, SOURCES.length);
});

test("notices and chart readings are not world news", () => {
  assert.equal(routeDesk(item({ title: "RBI imposes monetary penalty on Acme Co-operative Bank" })), null);
  assert.equal(routeDesk(item({ title: "Silver Price Forecast: bears eye $40 as gold slips" })), null);
  assert.equal(routeDesk(item({ title: "Gold slides to one-month low on Fed outlook" })), "geo");
});

test("a broad source only counts when it is on the subject", () => {
  assert.equal(routeDesk(item({ title: "Star's romantic post wins hearts", desk: "stocks", broad: true })), null);
  assert.equal(routeDesk(item({ title: "Acme shares jump 8%", desk: "stocks", broad: true })), "stocks");
  assert.equal(routeDesk(item({ title: "Python's assignment operator", desk: "ai", broad: true })), null);
  assert.equal(routeDesk(item({ title: "Prompting tips for agents", desk: "ai", broad: true })), "ai");
});

test("a tip sheet cannot crowd out the IPO desk", () => {
  const names = ["Alpha", "Bravo", "Cobalt", "Delta", "Everest", "Falcon"];
  const out = rankStories(names.map((n) => item({ title: `${n} Foods IPO subscribed twice today`, source: "Tip Sheet", desk: "ipo" })), NOW);
  assert.ok(out.length <= 3);
});
