import { loadArticle, type Article } from "./article.ts";
import { dayOf, daysBetween, inOrder, sentences, STEPS, stepsIn, withEstimates, type DatedSteps, type Day, type IpoStep } from "./ipo-dates.ts";
import { inTurn, loadNews, refreshedAt } from "./load-news.ts";
import type { Story } from "./types.ts";

export interface IpoEntry {
  key: string;
  name: string;
  steps: DatedSteps;
  priceBand?: string;
  size?: string;
  subscribed?: string;
  /** The fullest report on this issue */
  story: Story;
}
export interface IpoCalendar { entries: IpoEntry[]; checkedAt: number }

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const same = (a: string, b: string) => a === b || a.startsWith(`${b} `) || b.startsWith(`${a} `);

export const articleText = (article: Pick<Article, "blocks">) => article.blocks.map((b) =>
  b.type === "list" ? b.items.join("\n") : b.type === "table" ? b.rows.map((r) => r.join(" | ")).join("\n") : b.type === "image" ? "" : b.text).join("\n");

/** "Sagar Defence" in a headline is usually "Sagar Defence Engineering" in the text. */
function fullName(name: string, texts: string[]): string {
  const counts = new Map<string, number>();
  const re = new RegExp(`\\b${escape(name)}((?:\\s+[A-Z][a-z]+){0,3}?)(?=\\s+(?:IPO|Ltd|Limited)\\b)`, "g");
  for (const text of texts) for (const m of text.matchAll(re)) counts.set(m[1].trim(), (counts.get(m[1].trim()) ?? 0) + 1);
  const [best] = [...counts].filter(([rest]) => rest).sort((a, b) => b[1] - a[1]);
  return best ? `${name} ${best[0]}` : name;
}

/** Weighs what each report says, one vote per outlet and date. */
export function buildCalendar(reports: { story: Story; text: string }[], now: number): IpoEntry[] {
  const today = dayOf(now);
  const names: string[] = [];
  for (const { story } of reports) {
    const name = story.ipo?.company;
    if (!name) continue;
    const i = names.findIndex((n) => same(n.toLowerCase(), name.toLowerCase()));
    // The shorter form finds every mention.
    if (i < 0) names.push(name);
    else if (name.length < names[i].length) names[i] = name;
  }

  return names.flatMap((name) => {
    const mention = new RegExp(`\\b${escape(name)}\\b`, "i");
    const votes = new Map<string, { step: IpoStep; day: Day; outlets: Set<string>; latest: number }>();
    const about: { story: Story; text: string; found: number }[] = [];
    for (const { story, text } of reports) {
      const own = !!story.ipo?.company && same(story.ipo.company.toLowerCase(), name.toLowerCase());
      if (!own && !mention.test(text)) continue;
      const found = new Set<IpoStep>();
      for (const sentence of sentences(`${story.title}.\n${story.summary}\n${text}`)) {
        const others = names.filter((n) => n !== name && new RegExp(`\\b${escape(n)}\\b`, "i").test(sentence)).length;
        const named = mention.test(sentence);
        if (others ? !named : !named && !own) continue;
        const steps = stepsIn(sentence, story.publishedAt);
        for (const { id: step } of STEPS) {
          const day = steps[step];
          // Several companies in one sentence share a bidding window at most.
          if (!day || (others && (step === "allotment" || step === "lists"))) continue;
          const vote = votes.get(`${step}${day}`) ?? { step, day, outlets: new Set<string>(), latest: 0 };
          vote.outlets.add(story.source);
          vote.latest = Math.max(vote.latest, story.publishedAt);
          votes.set(`${step}${day}`, vote);
          found.add(step);
        }
      }
      if (own) about.push({ story, text, found: found.size });
    }

    const steps: DatedSteps = {};
    for (const { id } of STEPS) {
      const [best] = [...votes.values()].filter((v) => v.step === id).sort((a, b) => b.outlets.size - a.outlets.size || b.latest - a.latest);
      if (best) steps[id] = { day: best.day, source: [...best.outlets][0] };
    }
    const dated = withEstimates(inOrder(steps));
    const last = (dated.lists ?? dated.allotment ?? dated.closes ?? dated.opens)?.day;
    // Old listings leave after a few days, and a name with no dates never enters.
    if (!last || daysBetween(last, today) > 4 || about.length === 0) return [];
    about.sort((a, b) => b.found - a.found || b.story.publishedAt - a.story.publishedAt);
    const newest = [...about].sort((a, b) => b.story.publishedAt - a.story.publishedAt);
    const fact = (k: "priceBand" | "size" | "subscribed") => newest.find((x) => x.story.ipo?.[k])?.story.ipo?.[k];
    const full = fullName(name, about.map((x) => `${x.story.title}\n${x.text}`));
    return [{
      key: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), name: full, steps: dated,
      priceBand: fact("priceBand"), size: fact("size"), subscribed: fact("subscribed"), story: about[0].story,
    }];
  }).sort((a, b) => nextDay(a, today).localeCompare(nextDay(b, today)) || a.name.localeCompare(b.name));
}

/** The next thing to happen, or a date past everything once it is all done. */
export const nextStep = (e: Pick<IpoEntry, "steps">, today: Day) => STEPS.find((s) => (e.steps[s.id]?.day ?? "") >= today);
const nextDay = (e: IpoEntry, today: Day) => { const s = nextStep(e, today); return s ? e.steps[s.id]!.day : "9999"; };

const ROUNDUP = /\bIPOs\b|\bIPO calendar\b|\bpublic issues\b/i;
const MOST = 26;
const FRESH_FOR = 30 * 60_000;
let kept: { at: number; work: Promise<IpoCalendar> } | null = null;

async function read(): Promise<IpoCalendar> {
  const { stories } = await loadNews("ipo");
  const now = Date.now();
  const useful = stories.filter((s) => (s.ipo?.company && s.ipo.stage && s.ipo.stage !== "filed") || ROUNDUP.test(s.title)).slice(0, MOST);
  const articles = await inTurn(useful, 5, (s) => loadArticle(s.link, s.title));
  // A report that would not open still has its headline and summary.
  const reports = useful.map((story, i) => { const a = articles[i]; return { story, text: a.status === "fulfilled" ? articleText(a.value) : "" }; });
  return { entries: buildCalendar(reports, now), checkedAt: now };
}

export function loadIpoCalendar(): Promise<IpoCalendar> {
  if (!kept || Date.now() - kept.at > FRESH_FOR || kept.at < refreshedAt()) {
    const entry = { at: Date.now(), work: read() };
    entry.work.catch(() => { if (kept === entry) kept = null; });
    kept = entry;
  }
  return kept.work;
}

/* ---------- calendar file ---------- */

const plain = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
/** Lines may hold 75 bytes; longer ones continue after a space. */
function fold(line: string): string {
  const out: string[] = [];
  let part = "";
  for (const ch of line) {
    if (new TextEncoder().encode(part + ch).length > 73) { out.push(part); part = ""; }
    part += ch;
  }
  return [...out, part].join("\r\n ");
}

/** All-day events for what is still ahead, each with a reminder at 9 in the morning. */
export function toIcs(entries: IpoEntry[], now: number): string {
  const today = dayOf(now);
  const compact = (day: Day) => day.replace(/-/g, "");
  const stamp = `${new Date(now).toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`;
  const events = entries.flatMap((e) => STEPS.flatMap(({ id, verb }) => {
    const step = e.steps[id];
    if (!step || step.day < today) return [];
    const after = new Date(Date.parse(`${step.day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
    const note = `${step.source ? `Date reported by ${step.source}.` : "Estimated from the closing date."} Check with your broker, as dates can change.${e.priceBand ? ` Price band ${e.priceBand}.` : ""}`;
    return ["BEGIN:VEVENT", `UID:${e.key}-${id}@newsportal`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${compact(step.day)}`, `DTEND;VALUE=DATE:${compact(after)}`,
      `SUMMARY:${plain(`${e.name} IPO ${verb}${step.source ? "" : " (estimate)"}`)}`, `DESCRIPTION:${plain(note)}`, "TRANSP:TRANSPARENT",
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${plain(`${e.name} IPO ${verb} today`)}`, "TRIGGER:PT9H", "END:VALARM", "END:VEVENT"];
  }));
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//NewsPortal//IPO calendar//EN", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Indian IPOs", ...events, "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
}
