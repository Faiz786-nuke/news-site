/** Each desk's topics, in page order, and the rules that pick one per story. */
import type { DeskId, FeedItem, Story } from "./types.ts";

export interface Topic { id: string; name: string }

export const TOPICS: Record<DeskId, Topic[]> = {
  geo: [
    { id: "india", name: "India and neighbours" },
    { id: "energy", name: "Energy and shipping" },
    { id: "trade", name: "Trade and technology" },
    { id: "money", name: "Money and central banks" },
    { id: "conflict", name: "Conflict and defence" },
  ],
  ipo: [
    { id: "open", name: "Open now" },
    { id: "allotment", name: "Allotment" },
    { id: "listed", name: "Just listed" },
    { id: "filed", name: "In the pipeline" },
    { id: "picture", name: "The bigger picture" },
  ],
  founders: [
    { id: "funding", name: "Funding" },
    { id: "deals", name: "Deals" },
    { id: "results", name: "Results" },
    { id: "setbacks", name: "Setbacks" },
    { id: "lessons", name: "Lessons" },
    { id: "company", name: "Company news" },
  ],
  ai: [
    { id: "learn", name: "Learn by doing" },
    { id: "tools", name: "Tools to try" },
    { id: "understand", name: "Worth understanding" },
    { id: "industry", name: "Industry news" },
  ],
  stocks: [
    { id: "today", name: "Market today" },
    { id: "results", name: "Results" },
    { id: "focus", name: "Stocks in focus" },
    { id: "commodities", name: "Gold, oil and currency" },
    { id: "funds", name: "Funds and savings" },
    { id: "companies", name: "Companies" },
  ],
};

type Rule = [id: string, test: RegExp];

const SUBJECT: Record<"founders" | "stocks", Rule[]> = {
  founders: [
    ["setbacks", /\b(?:shuts?|shutting|shut ?down|winds? (?:down|up)|lay ?offs?|lays? off|insolvency|bankrupt\w*|fraud|probe|lawsuit|sues?|sued|losses widen|down round)\b/i],
    ["funding", /\b(?:raises?|raised|raising|funding|seed round|series [a-g]\b|pre-seed|valuation|venture (?:capital|fund|debt)|backed by|led by|investors? (?:pour|back)|fundrais\w+|unicorns?)\b/i],
    ["deals", /\b(?:acquires?|acquired|acquiring|acquisition|merges?|merger|buys?|buyout|takes? over|stake|partners? with|partnership)\b/i],
    ["results", /\b(?:revenues?|profits?|profitab\w+|loss(?:es)?|ebitda|FY\d\d|Q[1-4]|turnover|break ?even)\b/i],
    ["lessons", /\b(?:founders?|interview|journey|how|why|lessons?|guide|playbook|advice|mistakes?|founder(?:'s|\u2019s)? (?:story|journey)|what (?:i|we|founders?)|bootstrapp\w+|habits?|building)\b/i],
  ],
  stocks: [
    ["focus", /\b(?:stocks? to (?:buy|watch|sell)|target price|price target|buy or sell|brokerages?|multibagger|top picks?)\b/i],
    ["results", /\b(?:Q[1-4]|quarterly|earnings|results?|net profit|profit (?:rises|falls|jumps|surges|slips|up|down)|revenue|PAT|guidance|order book)\b/i],
    ["commodities", /\b(?:gold|silver|crude|oil prices?|brent|rupee|dollar|forex|copper|commodit\w+|MCX|bullion|natural gas|aluminium)\b/i],
    ["funds", /\b(?:mutual funds?|SIPs?|NFOs?|ETFs?|index funds?|EPFO?|PPF|NPS|FDs?|fixed deposits?|tax(?:es|payers)?|ITR|pension|insurance|credit cards?|home loans?|personal loans?|retirement|savings|AMC)\b/i],
    ["today", /\b(?:sensex|nifty|dalal street|D-street|market (?:today|wrap|close|opens?|trading guide|outlook)|(?:closing|opening) bell|F&O|FIIs?|FPIs?|DIIs?|indices|wall street|US markets?|global markets?|dow|nasdaq|S&P 500)\b/i],
    ["focus", /\b(?:shares?|stocks?|upgrades?|downgrades?|dividend|bonus issue|block deal|portfolio)\b/i],
  ],
};

const NEAR_INDIA = /\b(?:india|indian|new delhi|modi|jaishankar|rupee|pakistan|islamabad|bangladesh|dhaka|hasina|sri lanka|nepal|kathmandu|bhutan|myanmar|maldives|afghanistan|kashmir)\b/i;
const AI_INDUSTRY = /\b(?:OpenAI|Anthropic|raises?|valuation|lawsuit|sues?|IPO|billion|trillion|CEO|regulat\w+|senate|congress|EU|court|ban(?:s|ned)?|hir(?:es|ing)|layoffs?|acqui\w+|stock|investors?|partners? with|announc\w+|government|policy|energy|data cent(?:er|re)s?)\b/i;

export function topicOf(story: Pick<Story, "desk" | "source" | "title" | "summary" | "channels" | "ipo" | "raised" | "skill"> & Pick<FeedItem, "evergreen">): string {
  const { desk, title, channels } = story;
  const has = (...ids: string[]) => channels.some((c) => ids.includes(c));

  if (desk === "geo") {
    if (NEAR_INDIA.test(title)) return "india";
    if (has("crude", "shipping")) return "energy";
    if (has("trade", "chips")) return "trade";
    if (has("yields", "gold", "rupee", "nifty")) return "money";
    return "conflict";
  }
  if (desk === "ipo") return story.ipo?.stage ?? "picture";
  if (desk === "ai") {
    if (story.source === "The Verge" || (AI_INDUSTRY.test(title) && story.skill !== "tutorial")) return "industry";
    return story.skill === "tutorial" ? "learn" : story.skill === "tool" ? "tools" : "understand";
  }
  // The headline decides; the summary only breaks a tie when it says nothing.
  const rules = SUBJECT[desk];
  if (desk === "founders") {
    if (story.evergreen) return "lessons";
    if (story.raised) return "funding";
  }
  const hit = rules.find(([, re]) => re.test(title))
    ?? (desk === "founders" ? rules.find(([id, re]) => id !== "lessons" && re.test(story.summary)) : undefined);
  return hit?.[0] ?? (desk === "founders" ? "company" : "companies");
}
