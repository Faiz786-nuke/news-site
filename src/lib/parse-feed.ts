import { XMLParser } from "fast-xml-parser";
import type { FeedItem } from "./types.ts";
import type { Source } from "./sources.ts";

const SUMMARY_LIMIT = 280;
const MAX_ITEMS = 80;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@",
  textNodeName: "#text",
  parseTagValue: false,
  // Entities are decoded by cleanText, after tags are stripped or revealed.
  processEntities: false,
  isArray: (name) => name === "item" || name === "entry",
});

type Node = Record<string, unknown>;

const NAMED: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  rsquo: "\u2019", lsquo: "\u2018", rdquo: "\u201d", ldquo: "\u201c",
  ndash: "\u2013", mdash: "\u2014", hellip: "\u2026",
};

function decode(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] !== "#") return NAMED[code.toLowerCase()] ?? whole;
    const n = /^#x/i.test(code) ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : "";
  });
}

function text(node: unknown): string {
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return text(node[0]);
  if (node && typeof node === "object") return text((node as Node)["#text"] ?? "");
  return "";
}

/** Feeds escape HTML once or twice, so decode and strip until it settles. */
export function cleanText(raw: string): string {
  let s = raw;
  for (let i = 0; i < 3; i++) {
    const next = decode(
      s.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<\/?[a-z!][^>]*>/gi, " "),
    );
    if (next === s) break;
    s = next;
  }
  return s.replace(/<\/?[a-z!][^>]*>/gi, " ").replace(/\s+/g, " ").trim();
}

export function safeUrl(raw: string): string | null {
  try {
    const url = new URL(decode(raw.trim()));
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

function shorten(s: string): string {
  if (s.length <= SUMMARY_LIMIT) return s;
  const cut = s.slice(0, SUMMARY_LIMIT);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:.\s]+$/, "") + "\u2026";
}

function findLink(item: Node): string {
  const link = item.link;
  if (Array.isArray(link)) {
    const alt = link.find((l) => typeof l === "string" || (l as Node)["@rel"] === "alternate") ?? link[0];
    return typeof alt === "string" ? alt : String((alt as Node)["@href"] ?? text(alt));
  }
  if (link && typeof link === "object") return String((link as Node)["@href"] ?? text(link));
  return text(link);
}

/** Outlets' stock pictures, counting pixels and video players listed where a photo should be. */
const NOT_A_PHOTO = /ht-generic|pixel\.(?:gif|png)|\/images\/logo\/|\/Breaking-news\.png|lm-img\/img\/2024\/12\/06\/|\.html\b/i;
const photo = (url: string | null) => (url && NOT_A_PHOTO.test(url) ? null : url);

function findImage(item: Node, html: string): string | null {
  for (const key of ["media:content", "media:thumbnail", "enclosure"]) {
    const nodes = ([] as unknown[]).concat(item[key] ?? []) as Node[];
    // Largest first when the feed offers several sizes.
    const best = nodes
      .filter((n) => n?.["@url"] && !/^(audio|video)/.test(String(n["@type"] ?? n["@medium"] ?? "")))
      .sort((a, b) => Number(b["@width"] ?? 0) - Number(a["@width"] ?? 0))[0];
    if (best) return photo(upsize(safeUrl(String(best["@url"]))));
  }
  const inline = decode(html).match(/<img[^>]+src=["']([^"']+)["']/i);
  return inline ? photo(upsize(safeUrl(inline[1]))) : null;
}

/** BBC lists a 240px thumbnail; the same path serves a larger one. */
function upsize(url: string | null): string | null {
  return url?.replace(/(ichef\.bbci\.co\.uk\/ace\/standard\/)240\//, "$1800/") ?? null;
}

/** Null without a date, because an old story would pass for a new one. Future dates count as current. */
const when = (raw: unknown, now: number) => {
  const stamp = Date.parse(String(raw ?? "").trim());
  return Number.isFinite(stamp) ? Math.min(stamp, now) : null;
};

const origin = (s: Source) => ({ source: s.name, desk: s.desk, indian: s.indian, evergreen: s.evergreen, broad: s.broad });

/** Bing wraps each address in a counting link and lists a small photo. */
function fromBing(item: Node): { link: string | null; image: string | null } {
  const wrapped = safeUrl(findLink(item));
  const photo = safeUrl(text(item["News:Image"]));
  return {
    link: wrapped && safeUrl(new URL(wrapped).searchParams.get("url") ?? wrapped),
    image: photo && `${photo.replace(/^http:/, "https:")}&w=800&h=450&c=14`,
  };
}

/** News searches spell some outlets differently from their own feeds. */
const ALIAS: Record<string, string> = {
  "The Economic Times": "Economic Times", ETMarkets: "Economic Times", mint: "Mint", "livemint.com": "Mint",
  "The Hindu BusinessLine": "BusinessLine", "BusinessLine.com": "BusinessLine", "Live Mint": "Mint", hdfcsky: "HDFC Sky", "Moneycontrol.com": "Moneycontrol",
};

/** Hacker News and Dev.to answer in JSON rather than RSS. */
function parseJson(body: string, source: Source, now: number): FeedItem[] {
  const data = JSON.parse(body);
  const rows: Node[] = source.format === "hacker-news" ? data?.hits : data;
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((row) => {
    const link = safeUrl(String(row.url ?? ""));
    const title = cleanText(String(row.title ?? "")).replace(/^Show HN:\s*/i, "");
    const hn = source.format === "hacker-news";
    const publishedAt = when(hn ? row.created_at : row.published_timestamp, now);
    if (!link || !title || publishedAt === null) return [];
    return [{
      ...origin(source),
      title,
      link,
      summary: hn
        ? `${Number(row.points) || 0} points and ${Number(row.num_comments) || 0} comments on Hacker News.`
        : shorten(cleanText(String(row.description ?? ""))),
      image: hn ? null : safeUrl(String(row.cover_image ?? "")),
      publishedAt,
    }];
  });
}

export function parseFeed(xml: string, source: Source, now: number): FeedItem[] {
  if (source.format === "hacker-news" || source.format === "dev-to") return parseJson(xml, source, now);
  const doc = parser.parse(xml) as Node;
  const root = (doc.rss ?? doc["rdf:RDF"] ?? doc.feed ?? {}) as Node;
  const channel = (root.channel ?? root) as Node;
  const raw = ((channel.item ?? root.item ?? channel.entry ?? []) as Node[]).slice(0, MAX_ITEMS);

  const items: FeedItem[] = [];
  for (const item of raw) {
    const bing = source.format === "bing-news" ? fromBing(item) : null;
    const link = bing ? bing.link : safeUrl(findLink(item));
    const title = cleanText(text(item.title));
    // MSN copies cannot be opened outside MSN.
    const publishedAt = when(text(item.pubDate ?? item.published ?? item.updated ?? item["dc:date"]), now);
    if (!link || !title || publishedAt === null || (bing && /\bmsn\.com$/.test(new URL(link).hostname))) continue;

    const html = text(item.description ?? item.summary ?? "");
    const body = text(item["content:encoded"] ?? item.content ?? "");
    const summary = shorten(cleanText(html || body));

    let outlet = source.name;
    if (bing) {
      const named = cleanText(text(item["News:Source"]));
      outlet = ALIAS[named] ?? (named || outlet);
    }

    items.push({
      ...origin(source),
      title,
      link,
      summary: summary === title ? "" : summary,
      image: bing ? bing.image : findImage(item, html + body),
      publishedAt,
      source: outlet,
    });
  }
  return items;
}
