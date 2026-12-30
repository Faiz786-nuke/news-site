/**
 * Turns raw feed items into ranked stories. Everything here is a plain rule,
 * so the reader panel can always say why a story sits where it does.
 */
import { channelWord, SKILL_LABEL } from "./desks.ts";
import { topicOf } from "./topics.ts";
import type { ChannelId, DeskId, FeedItem, IpoStage, SkillKind, Story } from "./types.ts";

const HOUR = 3_600_000;

const DESK_RULES: Record<DeskId, { halfLife: number; maxAge: number; limit: number }> = {
  geo: { halfLife: 14, maxAge: 96, limit: 150 },
  ipo: { halfLife: 30, maxAge: 120, limit: 90 },
  founders: { halfLife: 36, maxAge: 168, limit: 120 },
  ai: { halfLife: 96, maxAge: 24 * 21, limit: 120 },
  stocks: { halfLife: 14, maxAge: 72, limit: 150 },
};

/** Stories this new always get a place, however full the desk is. */
const BRAND_NEW = 6 * HOUR;

/** Essays and guides fade over weeks, not hours. */
const EVERGREEN = { halfLife: 240, maxAge: 24 * 60 };

const words = (list: string) => new RegExp(`\\b(?:${list})\\b`, "i");

const CHANNEL_WORDS: Record<ChannelId, RegExp> = {
  crude: words("oil|crude|brent|opec\\+?|hormuz|refiner(?:y|ies)|petroleum|lng|natural gas|gas pipelines?|gas fields?|jet fuel|iran(?:ian)?|persian gulf"),
  gold: words("gold (?:price|prices|rate|rates|rally|futures|demand|reserves|imports)|gold|bullion|safe[- ]haven"),
  rupee: words("rupee|rbi|reserve bank of india|forex|currency (?:war|crisis|markets?)|(?:us )?dollar (?:index|rises|falls|slips|gains|weakens|strengthens)"),
  nifty: words("nifty|sensex|dalal street|indian (?:shares|stocks|equities|markets?|economy|exports?)|fiis?|fpis?|india(?:'s|\u2019s)? (?:economy|exports?|gdp|trade)"),
  yields: words("federal reserve|the fed|us fed|fed (?:minutes|chair|rate|cuts?|hikes?)|treasury yields?|treasur(?:y|ies)|bond yields?|10-year yield|interest rates?|inflation"),
  chips: words("semiconductors?|chipmakers?|chip (?:curbs?|stocks?|exports?|makers?|ban|war|industry)|ai chips?|nvidia|tsmc|asml|taiwan(?:ese)?"),
  shipping: words("shipping|vessels?|cargo|tankers?|freight|strait|suez|red sea|hormuz|houthis?|ports|seaports?|maritime|blockade"),
  defence: words("missiles?|air ?strikes?|strikes? on|nato|troops|warships?|weapons?|arms (?:deal|sales?|exports?)|defen[cs]e (?:stocks?|ministry|minister|spending|budget|deal|pact)|military|nuclear|drone (?:attacks?|strikes?)|ceasefire|invasion"),
  trade: words("tariffs?|sanctions?|sanctioned|export controls?|trade (?:deal|war|truce|talks|pact|deficit|agreement)|embargo|wto|import (?:duty|duties|ban)|customs dut(?:y|ies)|rare earths?"),
};

const SEVERE = words("war|wars|invasion|invades?|air ?strikes?|strikes? on|bombs?|bombing|missiles?|nuclear|blockade|attacks? (?:on|island|vessels?|ships?)|coup|martial law");
const SERIOUS = words("sanctions?|tariffs?|embargo|ceasefire|troops|military|export controls?|curbs?|trade war|opec\\+?|federal reserve|the fed|default|debt crisis|border clash(?:es)?|escalat\\w+|retaliat\\w+");
const NOTABLE = words("elections?|summit|talks|treaty|pact|central bank|inflation|recession|protests?|resigns?|parliament|president|prime minister|economy|economic|markets?|oil|trade");
const INDIA = words("india|indian|indians|new delhi|modi|rupee|rbi|jaishankar|nifty|sensex");
/** World-desk noise that can trip a market word without mattering to one. */
const NOT_MARKETS = words("football|cricket|world cup|olympics?|medals?|film|movie|celebrity|festival|zoo|puppy|recipe|obituary|box office");

/** Notices, programme listings and chart readings that carry no news. */
const NOT_NEWS = /monetary penalty|\btechnical analysis\b|price (?:forecast|analysis|prediction):|\bprop trading\b|news brief$|evening news$|\bkey levels\b/i;

const MARKET_TALK = words("markets?|stocks|shares|investors?|econom(?:y|ic|ies)|prices?|exports?|imports?|yields?|currency|recession");
const LOOKING_BACK = /that defined|year[- ](?:end|in review)|look(?:ing)? back|biggest .* of 20\d\d/i;

const IPO = /\bIPOs?\b|\bD?RHP\b|\bGMP\b|initial public offer|draft (?:papers|prospectus)|grey market premium|anchor investors?/i;
const FOREIGN_IPO = words("wall street|nasdaq|nyse|hong kong|spacex|anthropic|openai|london stock exchange|saudi|kospi|shanghai|china(?:'s|\u2019s)?");
const FOUNDER_TOPIC = words("founders?|co-?founders?|startups?|raises?|raised|funding|valuation|acquires?|acquisition|revenue|profit|unicorn|bootstrapped|shuts?|winds? down|entrepreneurs?|layoffs?");

/** Outlets with their own reporting, preferred over aggregators and tip sheets. */
const NEWSROOMS = /economic times|businessline|business line|mint|business standard|moneycontrol|ndtv|reuters|bloomberg|cnbc|entrackr|inc42|yourstory|financial express|the hindu|fortune india|times of india/i;

const TUTORIAL = /\bhow (?:to|i)\b|\bguide\b|tutorial|step[- ]by[- ]step|\bbuild(?:ing)?\b|\blearn(?:ing path)?\b|\bcourses?\b|roadmap|projects? to|hands-on|from scratch|\bexplained\b|\bfor beginners\b|cheat ?sheet|\bimplement(?:ing)?\b|\btechniques?\b|\btips\b/i;
const TOOL = /\btools?\b|\blibrar(?:y|ies)\b|\brepositor(?:y|ies)\b|\bopen[- ]source\b|\bframeworks?\b|\breleas(?:e|es|ed|ing)\b|\bintroducing\b|\bplugins?\b|\btoolkits?\b|\bSDK\b|\bCLI\b|\b\d+\.\d+(?:\.\d+)?\b/i;

/** What a broad source must talk about to appear on a desk. */
const ON_SUBJECT: Partial<Record<DeskId, RegExp>> = {
  ai: /\b(?:AI|A\.I\.|LLMs?|GPT\S*|chatbots?|agents?|agentic|machine learning|deep learning|neural|Claude|Codex|Gemini|Copilot|RAG|prompts?|prompting|transformers?|embeddings?|fine-?tun\w+|inference|pytorch|tensorflow|MCP|language models?|generative|diffusion)\b/,
  founders: /\b(?:startups?|founders?|funding|venture|YC|entrepreneurs?)\b/i,
  stocks: /\b(?:shares?|stocks?|sensex|nifty|markets?|crore|profit|revenue|IPO|bank|RBI|SEBI|tax|funds?|gold|silver|rupee|crude|investors?|economy|GDP|inflation|tariffs?|company|companies|Ltd|budget|insurance|loans?|deal)\b/i,
};
const TIP_SHEET_LIMIT = 3;

const AMOUNT = String.raw`(?:US\$|\$|Rs\.?|₹|INR|€|£)\s?\d[\d,.]*`;

/* ---------- enrichment ---------- */

export function findChannels(item: Pick<FeedItem, "title" | "summary">): ChannelId[] {
  const text = `${item.title} ${item.summary}`;
  return (Object.keys(CHANNEL_WORDS) as ChannelId[]).filter((id) => CHANNEL_WORDS[id].test(text));
}

const rupees = (s: string) => s.replace(/^(?:Rs\.?|INR|₹)\s?/i, "₹");
const trimEnd = (s: string) => s.replace(/[.,]+$/, "");

export function ipoFacts(item: Pick<FeedItem, "title" | "summary">): NonNullable<Story["ipo"]> {
  const text = `${item.title}. ${item.summary}`;
  const facts: NonNullable<Story["ipo"]> = { stage: ipoStage(item) };

  // A roundup of several IPOs has no single band, size or demand figure.
  if (/\bIPOs\b/.test(item.title)) return facts;

  const band = text.match(/(?:Rs\.?|₹)\s?(\d[\d,]*)\s?(?:-|–|—|to)\s?(?:Rs\.?\s?|₹\s?)?(\d[\d,]*)(?!\s*(?:crore|cr\b|lakh|million|[\d.]))/i);
  if (band) facts.priceBand = `₹${trimEnd(band[1])}–${trimEnd(band[2])}`;

  const size =
    text.match(/((?:Rs\.?|₹)\s?\d[\d,.]*)[\s-]?(?:crore|cr)\b[\s-]+(?:\S+\s+){0,2}?(?:IPO|issue|offer|public)/i) ??
    text.match(/(?:raise|worth|size of|IPO of|mop up)\s+(?:up to\s+|about\s+|around\s+|over\s+)?((?:Rs\.?|₹)\s?\d[\d,.]*)[\s-]?(?:crore|cr)\b/i);
  if (size) facts.size = `${rupees(size[1])} crore`;

  const demand =
    text.match(/(?:subscribed|booked)\s+(?:(?:nearly|over|about|around|almost|at|by|so far)\s+)*(\d[\d.]*)\s?(x\b|times|%)/i) ??
    text.match(/(\d[\d.]*)\s?(x)\s+(?:subscribed|subscription)/i);
  if (demand) {
    const n = trimEnd(demand[1]);
    facts.subscribed = demand[2] === "%" ? `${n}%` : `${n}×`;
  }
  return facts;
}

function ipoStage({ title, summary }: Pick<FeedItem, "title" | "summary">): IpoStage | null {
  if (/\bIPOs\b/.test(title)) return null;
  const tests: [IpoStage, RegExp][] = [
    ["allotment", /\ballotment\b/i],
    ["open", /\bsubscri(?:bed|ption|be)\b|\bbooked\b|\bday (?:[1-4]|one|two|three|four)\b|\b(?:retail|QIB|NII) (?:demand|portion)\b|\bGMP\b|\bbidding\b|\b(?:opens?|closes?) (?:for|on|today|tomorrow)\b|should you apply|price band|anchor investors?/i],
    ["listed", /\b(?:debuts?|debuted|lists? (?:at|on|with)|listed (?:at|on|with)|listing (?:day|gains?|price)|shares? list)\b/i],
    ["filed", /\bD?RHP\b|\bfiles?\b|\bfiled\b|\bdraft\b|\bconfidential(?:ly)?\b|\bsebi\b/i],
  ];
  for (const text of [title, summary]) {
    const hit = tests.find(([, re]) => re.test(text));
    if (hit) return hit[0];
  }
  return null;
}

export function amountRaised(item: Pick<FeedItem, "title" | "summary">): string | undefined {
  const re = new RegExp(
    String.raw`\b(?:raises?|raised|secures?|secured|bags?|bagged|lands?|landed|nets)\s+(?:[\w-]+\s+){0,3}?(${AMOUNT}\s?(?:million|billion|crore|lakh|mn|bn|cr|[MBK])\b)`, "i");
  const hit = `${item.title}. ${item.summary}`.match(re);
  return hit ? rupees(hit[1]) : undefined;
}

export function skillKind(item: Pick<FeedItem, "title" | "summary">): SkillKind {
  if (TUTORIAL.test(item.title)) return "tutorial";
  if (TOOL.test(item.title)) return "tool";
  return TUTORIAL.test(item.summary) ? "tutorial" : "reading";
}

/** 0 to 3, by the most serious thing the story describes. */
function severity(text: string): number {
  return SEVERE.test(text) ? 3 : SERIOUS.test(text) ? 2 : NOTABLE.test(text) ? 1 : 0;
}

/** The desk a story belongs on, or null when it should not appear at all. */
export function routeDesk(item: FeedItem): DeskId | null {
  const text = `${item.title} ${item.summary}`;
  if (item.broad && !ON_SUBJECT[item.desk]?.test(text)) return null;
  if (item.desk === "ipo") return IPO.test(text) && !FOREIGN_IPO.test(item.title) ? "ipo" : null;
  if (item.indian && (item.desk === "stocks" || item.desk === "founders")) {
    if (IPO.test(item.title) && !FOREIGN_IPO.test(item.title)) return "ipo";
  }
  if (item.desk === "geo") {
    if (NOT_MARKETS.test(text) || NOT_NEWS.test(item.title)) return null;
    const channels = findChannels(item);
    if (channels.length === 0 || tokens(item.title).size < 3) return null;
    // "Military" alone is common in world news; ask for something weightier.
    if (channels.length === 1 && channels[0] === "defence" && severity(text) < 3) return null;
  }
  return item.desk;
}

/* ---------- duplicates ---------- */

const STOP = new Set("a an and are as at be by for from has have how in into is it its of on or over says say said that the their this to up was what why will with after amid new you your".split(" "));

function tokens(title: string): Set<string> {
  return new Set(
    title.toLowerCase().replace(/u\.s\./g, "us").replace(/['\u2019]s\b/g, "").split(/[^\p{L}\p{N}]+/u)
      .filter((w) => w.length > 1 && !STOP.has(w))
      .map((w) => w.replace(/(?:ing|es|ed|s)$/, "")),
  );
}

export function sameStory(a: string, b: string): boolean {
  return overlap(tokens(a), tokens(b));
}

/** The company an IPO headline is about, so one filing is one story. */
export function ipoName(title: string): string | null {
  const hit = title
    .replace(/\S+-backed\s+/gi, "")
    .match(/((?:[A-Z][\w&.-]*\s+){1,4}?)(?:(?:Technologies|Systems|Industries|India|Ltd\.?|Limited)\s+)*(?:IPO\b|[Ff]iles?\b|[Pp]lans?\b|[Gg]ets?\b|[Ss]hares?\b|[Ll]ists?\b|[Dd]ebuts?\b|to (?:file|raise|list)\b)/);
  const name = hit?.[1].trim();
  return !name || /^(?:india|indian|ipo|crore|lakh|rs|sebi|upcoming|the|new|this|sme|mainboard|exclusive|why|how|top|year)\b/i.test(name) ? null : name;
}

export const ipoCompany = (title: string) => ipoName(title)?.toLowerCase() ?? null;

/** Who raised the money: the capitalised name just before the verb. */
export function raiser(title: string): string | undefined {
  return title.match(/((?:[A-Z][\w.&'\u2019-]*\s+){1,3})(?:raises?|raised|secures?|secured|bags?|bagged|lands?|landed|nets|gets)\b/)?.[1].trim();
}

const sameCompany = (a: string | null, b: string | null) =>
  !!a && !!b && (a === b || a.startsWith(`${b} `) || b.startsWith(`${a} `));

function overlap(a: Set<string>, b: Set<string>): boolean {
  let shared = 0;
  for (const t of a) if (b.has(t)) shared++;
  return shared >= 3 && shared / (a.size + b.size - shared) >= 0.42;
}

/* ---------- ranking ---------- */

function storyId(link: string): string {
  let h = 5381;
  let g = 52711;
  for (let i = 0; i < link.length; i++) {
    h = (h * 33) ^ link.charCodeAt(i);
    g = (g * 31) ^ link.charCodeAt(i);
  }
  return (h >>> 0).toString(36) + (g >>> 0).toString(36);
}

const list = (names: string[]) =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;

function judge(item: FeedItem, desk: DeskId, others: FeedItem[], now: number): Story {
  const text = `${item.title} ${item.summary}`;
  // In AI writing, "shipping" and "attack" rarely mean ships and wars.
  const channels = findChannels(item).filter((c) => desk !== "ai" || c === "chips");
  const outlets = 1 + others.length;
  const reasons: string[] = [];
  let base = 1;
  let impact = 0;

  const story: Story = {
    ...item,
    desk,
    id: storyId(item.link),
    topic: "",
    channels,
    impact: 0,
    score: 0,
    reasons,
    alsoReportedBy: others.map((o) => ({ source: o.source, link: o.link })),
  };

  if (desk === "geo") {
    const level = severity(text);
    const india = INDIA.test(text);
    const defenceOnly = channels.every((c) => c === "defence");
    const markets = MARKET_TALK.test(text);
    impact = (defenceOnly ? Math.min(level, 2) : level) + (channels.length >= 3 ? 1 : 0) + (india ? 0.5 : 0) + Math.min(outlets - 1, 2) * 0.5;
    impact = Math.max(1, Math.min(4, Math.round(impact)));
    story.impact = impact;
    base += impact + channels.filter((c) => c !== "defence").length * 0.4 + (india ? 0.6 : 0) + (markets ? 0.8 : 0);
    if (markets) reasons.push("Talks about markets or the economy directly");
    if (level === 3) reasons.push("Describes conflict or a direct threat of it");
    if (level === 2) reasons.push("Describes sanctions, tariffs, troops or central bank action");
    if (india) reasons.push("Mentions India");
  } else if (desk === "ipo") {
    const ipo = ipoFacts(item);
    story.ipo = { ...ipo, company: ipoName(item.title) ?? undefined };
    const facts = [ipo.priceBand, ipo.size, ipo.subscribed].filter(Boolean).length;
    base += { open: 1.3, allotment: 1.1, listed: 0.9, filed: 0.8 }[ipo.stage ?? "filed"] * (ipo.stage ? 1 : 0.2) + facts * 0.25 + (NEWSROOMS.test(item.source) ? 0.5 : 0);
    if (ipo.stage === "open") reasons.push("The issue is at the bidding stage");
    if (ipo.stage === "allotment") reasons.push("The issue is at the allotment stage");
    if (ipo.stage === "listed") reasons.push("About the stock's market debut");
    if (ipo.stage === "filed") reasons.push("About a draft filing or approval");
    if (facts) reasons.push("Gives actual figures for the issue");
  } else if (desk === "founders") {
    story.raised = amountRaised(item);
    if (story.raised) story.raisedBy = raiser(item.title);
    const indian = !!item.indian;
    const onTopic = FOUNDER_TOPIC.test(text);
    base += (story.raised ? 0.8 : 0) + (indian ? 0.7 : 0) + (onTopic ? 0.8 : 0);
    if (story.raised) reasons.push(`Reports a raise of ${story.raised}`);
    if (indian) reasons.push("From the Indian startup press");
    else if (onTopic) reasons.push("About building or funding a company");
  } else if (desk === "ai") {
    const kind = skillKind(item);
    story.skill = kind;
    base += { tutorial: 1.8, tool: 1.1, reading: 0.2 }[kind];
    if (item.source === "OpenAI" && kind === "reading") base *= 0.6;
    reasons.push(kind === "reading" ? "Background reading, so it ranks below practical items" : `${SKILL_LABEL[kind]} you can put to use`);
  }

  if (channels.length) reasons.push(`Touches ${list(channels.map(channelWord))}`);
  if (outlets > 1) {
    base += Math.min(outlets - 1, 3) * 0.5;
    reasons.push(`Reported by ${outlets} outlets`);
  }

  if (LOOKING_BACK.test(item.title)) {
    base *= 0.55;
    reasons.push("Looks back rather than reporting something new, so it ranks lower");
  }

  const ageHours = Math.max(0, now - item.publishedAt) / HOUR;
  if (ageHours < 3) reasons.push("Published in the last 3 hours");
  if (item.evergreen) reasons.push("A longer read that stays useful for weeks");
  story.topic = topicOf(story);
  story.score = base * 0.5 ** (ageHours / (item.evergreen ? EVERGREEN : DESK_RULES[desk]).halfLife);
  return story;
}

/**
 * Picks the best story each time, marking down outlets and subjects that
 * already appear, so one big event cannot fill a desk.
 */
function spread(stories: Story[], limit: number): Story[] {
  const left = stories.map((story) => ({ story, words: tokens(story.title) }));
  const outlets = new Map<string, number>();
  const subjects = new Map<string, number>();
  const out: Story[] = [];
  const bump = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);

  while (left.length && out.length < limit) {
    let best = 0;
    let bestScore = -1;
    left.forEach(({ story, words }, i) => {
      const repeats = Math.max(0, ...[...words].map((w) => subjects.get(w) ?? 0));
      const score = story.score * 0.88 ** (outlets.get(story.source) ?? 0) * 0.82 ** repeats;
      if (score > bestScore) [best, bestScore] = [i, score];
    });
    const [pick] = left.splice(best, 1);
    // Tip sheets publish the same IPO many times over; a few each is plenty.
    if (pick.story.desk === "ipo" && !NEWSROOMS.test(pick.story.source) && (outlets.get(pick.story.source) ?? 0) >= TIP_SHEET_LIMIT) continue;
    bump(outlets, pick.story.source);
    // Common subject words on a desk ("IPO", "India", "AI") say nothing about repetition.
    pick.words.forEach((w) => { if (!DESK_WORDS.has(w)) bump(subjects, w); });
    out.push(pick.story);
  }
  return out;
}

const DESK_WORDS = new Set("ipo india indian drhp file issue listing share price ai agent model llm python startup raise crore cr rs mn market stock nifty sensex us 2026 2027 day".split(" "));

export function rankStories(items: FeedItem[], now: number): Story[] {
  const byDesk = new Map<DeskId, { item: FeedItem; tokens: Set<string>; company: string | null; stage: IpoStage | null }[][]>();
  const seen = new Set<string>();

  for (const item of [...items].sort((a, b) => b.publishedAt - a.publishedAt)) {
    const desk = routeDesk(item);
    if (!desk || seen.has(item.link)) continue;
    if (now - item.publishedAt > (item.evergreen ? EVERGREEN : DESK_RULES[desk]).maxAge * HOUR) continue;
    seen.add(item.link);
    const groups = byDesk.get(desk) ?? [];
    byDesk.set(desk, groups);
    const entry = {
      item,
      tokens: tokens(item.title),
      company: desk === "ipo" ? ipoCompany(item.title) : null,
      stage: desk === "ipo" ? ipoStage(item) : null,
    };
    const match = groups.find(([g]) =>
      overlap(g.tokens, entry.tokens) || (g.stage === entry.stage && sameCompany(g.company, entry.company)));
    if (match) match.push(entry);
    else groups.push([entry]);
  }

  return (Object.keys(DESK_RULES) as DeskId[]).flatMap((desk) => {
    const stories = (byDesk.get(desk) ?? []).map((group) => {
      // Lead with the version that tells the reader most.
      const [lead, ...rest] = group.map((g) => g.item).sort((a, b) =>
        Number(!!b.summary) - Number(!!a.summary) || Number(!!b.image) - Number(!!a.image) || b.publishedAt - a.publishedAt);
      const others = rest.filter((o, i) =>
        o.source !== lead.source && rest.findIndex((r) => r.source === o.source) === i);
      return judge(lead, desk, others, now);
    });
    const picked = spread(stories, DESK_RULES[desk].limit);
    // IPO tip sheets are held back on purpose, so nothing is added there.
    if (desk === "ipo") return picked;
    const have = new Set(picked);
    return [...picked, ...stories.filter((s) => !have.has(s) && now - s.publishedAt < BRAND_NEW).sort((a, b) => b.score - a.score)];
  });
}
