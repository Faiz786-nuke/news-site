/** Turns a publisher's page into plain blocks the reader can lay out itself. */
import { Readability } from "@mozilla/readability";
import { parseHTML } from "linkedom";

export type Block =
  | { type: "p" | "h" | "quote" | "code"; text: string }
  | { type: "list"; items: string[]; ordered: boolean }
  | { type: "image"; src: string; alt: string }
  | { type: "table"; rows: string[][] };

export interface Article {
  /** "subscribers" and "refused" are the publisher's choice, and are respected. */
  state: "full" | "subscribers" | "refused" | "unreadable";
  blocks: Block[];
  byline?: string;
  minutes?: number;
}

const MIN_WORDS = 80;
const MAX_BLOCKS = 400;
const FURNITURE = /^(?:also read|read more|read also|also see|recommended|advertisement|follow us|subscribe|click here|share this|sign up|download the|join our|watch:|\(?catch all|tags?:|trending|comments?$|share$|published (?:on|by)|updated (?:on|at))/i;

const tidy = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

function imageOf(el: Element, base: string): Block | null {
  const raw = el.getAttribute("data-src") || el.getAttribute("src") || el.getAttribute("data-lazy-src") || "";
  const width = Number(el.getAttribute("width"));
  if (!raw || raw.startsWith("data:") || (width && width < 200)) return null;
  try {
    const url = new URL(raw, base);
    if (!/^https?:$/.test(url.protocol) || /\b(?:logo|icon|avatar|pixel|spacer|badge)\b/i.test(url.pathname)) return null;
    return { type: "image", src: url.href, alt: tidy(el.getAttribute("alt")) };
  } catch {
    return null;
  }
}

const BLOCK_TAGS = "p,h1,h2,h3,h4,h5,h6,ul,ol,blockquote,pre,figure,img,table,div,section,article";

function collect(node: Element, base: string, out: Block[]): void {
  for (const child of Array.from(node.childNodes)) {
    if (out.length >= MAX_BLOCKS) return;
    if (child.nodeType === 3) {
      const text = tidy(child.textContent);
      if (text.length > 40) out.push({ type: "p", text });
      continue;
    }
    if (child.nodeType !== 1) continue;
    const el = child as Element;
    const tag = el.tagName.toLowerCase();
    const images = () => {
      for (const img of Array.from(el.querySelectorAll("img"))) {
        const block = imageOf(img, base);
        if (block) out.push(block);
      }
    };
    if (tag === "img") {
      const block = imageOf(el, base);
      if (block) out.push(block);
    } else if (tag === "figure") images();
    else if (tag === "p") {
      images();
      out.push({ type: "p", text: tidy(el.textContent) });
    } else if (/^h[1-6]$/.test(tag)) out.push({ type: "h", text: tidy(el.textContent) });
    else if (tag === "ul" || tag === "ol") {
      const items = Array.from(el.children).map((li) => tidy(li.textContent)).filter((t) => t && !FURNITURE.test(t));
      if (items.length) out.push({ type: "list", items, ordered: tag === "ol" });
    } else if (tag === "blockquote") out.push({ type: "quote", text: tidy(el.textContent) });
    else if (tag === "pre") out.push({ type: "code", text: (el.textContent ?? "").trim() });
    else if (tag === "table") {
      const rows = Array.from(el.querySelectorAll("tr"))
        .map((tr) => Array.from(tr.querySelectorAll("th,td")).map((c) => tidy(c.textContent))).filter((r) => r.some(Boolean));
      if (rows.length) out.push({ type: "table", rows });
    } else if (el.querySelector(BLOCK_TAGS)) collect(el, base, out);
    else out.push({ type: "p", text: tidy(el.textContent) });
  }
}

export function readArticle(html: string, url: string, title: string): Article {
  if (/"isAccessibleForFree"\s*:\s*"?false/i.test(html)) return { state: "subscribers", blocks: [] };
  const { document } = parseHTML(html);
  const parsed = new Readability(document as unknown as Document, { charThreshold: 300 }).parse();
  if (!parsed?.content) return { state: "unreadable", blocks: [] };

  const found: Block[] = [];
  collect(parseHTML(`<!doctype html><html><body>${parsed.content}</body></html>`).document.body as unknown as Element, url, found);
  const seen = new Set<string>([tidy(title).toLowerCase()]);
  const blocks = found.filter((b) => {
    if (b.type === "list" || b.type === "table") return true;
    const key = b.type === "image" ? b.src.split("?")[0] : b.text.toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return b.type === "image" || b.type === "code" || !(b.text.length < 160 && FURNITURE.test(b.text));
  });
  // A heading with nothing under it was the title of something left behind.
  while (blocks.length && blocks[blocks.length - 1].type === "h") blocks.pop();

  const count = blocks.reduce((n, b) => n + (b.type === "list" ? words(b.items.join(" ")) : "text" in b ? words(b.text) : 0), 0);
  if (count < MIN_WORDS) return { state: "unreadable", blocks: [] };
  const byline = tidy(parsed.byline);
  return { state: "full", blocks, byline: byline && byline.length < 80 ? byline : undefined, minutes: Math.max(1, Math.round(count / 220)) };
}

/* ---------- fetching ---------- */

const PRIVATE = /^(?:localhost|.*\.(?:local|localhost|internal)|[\d.]+|\[.*\])$/i;

export function isPublicUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    return /^https?:$/.test(url.protocol) && !url.port && !url.username && !PRIVATE.test(url.hostname);
  } catch {
    return false;
  }
}

async function fetchPage(start: string): Promise<{ html: string; url: string } | Article["state"]> {
  let url = start;
  // Each hop is checked, so a redirect cannot reach into the local network.
  for (let hop = 0; hop < 6; hop++) {
    if (!isPublicUrl(url)) return "unreadable";
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; NewsReader/1.0)", Accept: "text/html" },
      redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(10_000),
    });
    const next = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && next) {
      url = new URL(next, url).href;
      continue;
    }
    if ([401, 402].includes(res.status)) return "subscribers";
    if ([403, 429, 451].includes(res.status)) return "refused";
    if (!res.ok || !/html/.test(res.headers.get("content-type") ?? "html")) return "unreadable";
    return { html: await res.text(), url };
  }
  return "unreadable";
}

const KEEP = 150;
const cache = new Map<string, Promise<Article>>();

export function loadArticle(url: string, title: string): Promise<Article> {
  const hit = cache.get(url);
  if (hit) return hit;
  const work = fetchPage(url).then((page) => (typeof page === "string" ? { state: page, blocks: [] } : readArticle(page.html, page.url, title)));
  cache.set(url, work);
  work.catch(() => cache.delete(url));
  if (cache.size > KEEP) cache.delete(cache.keys().next().value!);
  return work;
}
