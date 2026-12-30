/**
 * Reads IPO dates out of news articles. A date counts only when it follows the
 * word it belongs to in the same sentence, and outlets are weighed against each other.
 */
export type IpoStep = "opens" | "closes" | "allotment" | "lists";
export const STEPS: { id: IpoStep; name: string; verb: string }[] = [
  { id: "opens", name: "Opens", verb: "opens" },
  { id: "closes", name: "Closes", verb: "closes" },
  { id: "allotment", name: "Allotment", verb: "allotment" },
  { id: "lists", name: "Lists", verb: "lists" },
];

/** Days are "2026-12-30", which also sorts correctly. */
export type Day = string;
export type Steps = Partial<Record<IpoStep, Day>>;
/** `source` is the outlet that gave the date. Without one it is our own estimate. */
export type DatedSteps = Partial<Record<IpoStep, { day: Day; source?: string }>>;

const DAY = 86_400_000;
export const dayOf = (t: number): Day => new Date(t + 5.5 * 3_600_000).toISOString().slice(0, 10);
export const timeOf = (day: Day) => Date.parse(`${day}T00:00:00Z`);
export const daysBetween = (a: Day, b: Day) => Math.round((timeOf(b) - timeOf(a)) / DAY);

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH = "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sept?(?:ember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\\b\\.?";
const NUMBER = "(\\d{1,2})(?:st|nd|rd|th)?(?![\\d:.,]*\\d)";
const DATE = `(?:(${MONTH})\\s+${NUMBER}|${NUMBER}\\s+(${MONTH}))(?:,?\\s+(20\\d\\d))?`;

interface Found { at: number; end: number; day: Day }

function dayFrom(month: string, date: number, year: number | undefined, near: number): Day | null {
  const m = MONTHS.indexOf(month.slice(0, 3).toLowerCase());
  const y = new Date(near).getUTCFullYear();
  // With no year given, the one closest to publication is meant.
  const options = (year ? [year] : [y - 1, y, y + 1]).map((x) => Date.UTC(x, m, date)).filter((t) => new Date(t).getUTCDate() === date);
  const best = options.sort((a, b) => Math.abs(a - near) - Math.abs(b - near))[0];
  return best === undefined || Math.abs(best - near) > 45 * DAY ? null : new Date(best).toISOString().slice(0, 10);
}

function datesIn(text: string, near: number): Found[] {
  return [...text.matchAll(new RegExp(DATE, "g"))].flatMap((m) => {
    const day = dayFrom(m[1] ?? m[4], Number(m[2] ?? m[3]), m[5] ? Number(m[5]) : undefined, near);
    return day ? [{ at: m.index, end: m.index + m[0].length, day }] : [];
  });
}

/** Each word that a date can belong to. Shares also open and close at a price, which is not this. */
const AT_PRICE = "(?!\\s+(?:above|below|at|up|down|higher|lower|nearly|with)\\b)";
const CUES: [IpoStep | "other", string][] = [
  ["closes", `\\bopen (?:until|till)\\b`],
  ["opens", `\\bopen(?:s|ed|ing)?\\b${AT_PRICE}`],
  ["closes", `\\bclos(?:es?|ed|ing)\\b${AT_PRICE}`],
  ["allotment", `\\ballot(?:ment|ted)\\b`],
  ["lists", `\\blist(?:s|ed|ing)?\\b(?!\\s+of\\b)`],
  ["other", `\\b(?:refunds?|credit(?:ed)?|demat|anchor|GMP|filed|approval|DRHP|RHP|ended|raised)\\b`],
];
const REACH = 110;
const BIDDING = /\b(?:bid(?:ding)?|subscri\w+|open|IPO|issue)\b/i;

/** The steps one sentence dates. */
export function stepsIn(sentence: string, published: number): Steps {
  const dates = datesIn(sentence, published);
  if (dates.length === 0) return {};
  const steps: Steps = {};
  const set = (step: IpoStep, day: Day) => { steps[step] ??= day; };

  // "between December 28 and 30", "from 24 June to 26 June"
  const span = sentence.match(new RegExp(`\\b(?:between|from)\\s+${DATE}\\s*(?:and|to|till|until|-|\u2013)\\s*(?:${DATE}|${NUMBER}\\b)`));
  if (span && BIDDING.test(sentence)) {
    const from = dayFrom(span[1] ?? span[4], Number(span[2] ?? span[3]), span[5] ? Number(span[5]) : undefined, published);
    const to = span[11]
      ? dayFrom(span[1] ?? span[4], Number(span[11]), span[5] ? Number(span[5]) : undefined, published)
      : dayFrom(span[6] ?? span[9], Number(span[7] ?? span[8]), span[10] ? Number(span[10]) : undefined, published);
    if (from && to) { set("opens", from); set("closes", to); }
  }

  const cues = CUES.flatMap(([step, source]) => [...sentence.matchAll(new RegExp(source, "gi"))].map((m) => ({ step, at: m.index, end: m.index + m[0].length })))
    .sort((a, b) => a.at - b.at || b.end - a.end)
    .filter((c, i, all) => !i || c.at >= all[i - 1].end);
  cues.forEach((cue, i) => {
    if (cue.step === "other") return;
    const before = dates.find((d) => d.end <= cue.at && cue.at - d.end <= 3);
    if (cue.step === "lists" && before) return set("lists", before.day);
    const date = dates.find((d) => d.at >= cue.end);
    const nextCue = cues[i + 1]?.at ?? Infinity;
    if (date && date.at - cue.end <= REACH && nextCue > date.at) set(cue.step, date.day);
  });
  return steps;
}

export const sentences = (text: string) => text.split(/(?<=[.!?])\s+(?=[A-Z0-9\u201c"])|\n+/).map((s) => s.trim()).filter(Boolean);

/** Steps must follow one another within a normal issue. Those that do not are dropped. */
export function inOrder(steps: DatedSteps): DatedSteps {
  const out: DatedSteps = { ...steps };
  const { opens, closes } = out;
  if (opens && closes && !(daysBetween(opens.day, closes.day) >= 0 && daysBetween(opens.day, closes.day) <= 14)) delete out.opens;
  const start = (out.closes ?? out.opens)?.day;
  if (start) for (const step of ["allotment", "lists"] as const) if (out[step] && (out[step].day <= start || daysBetween(start, out[step].day) > 21)) delete out[step];
  if (out.allotment && out.lists && out.lists.day <= out.allotment.day) delete out.allotment;
  return out;
}

/** National holidays that fall on the same date every year. Others vary, hence "estimate". */
const HOLIDAYS = new Set(["01-26", "05-01", "08-15", "10-02", "12-25"]);
export const isWorkday = (day: Day) => ![0, 6].includes(new Date(timeOf(day)).getUTCDay()) && !HOLIDAYS.has(day.slice(5));

export function workdaysAfter(day: Day, count: number): Day {
  let t = timeOf(day);
  while (count > 0) {
    t += DAY;
    if (isWorkday(new Date(t).toISOString().slice(0, 10))) count--;
  }
  return new Date(t).toISOString().slice(0, 10);
}

/** Shares are allotted one working day after an issue closes and list on the third. */
export function withEstimates(steps: DatedSteps): DatedSteps {
  if (!steps.closes) return steps;
  const out = {
    ...steps,
    allotment: steps.allotment ?? { day: workdaysAfter(steps.closes.day, 1) },
    lists: steps.lists ?? { day: workdaysAfter(steps.closes.day, 3) },
  };
  return out.lists.day > out.allotment.day ? out : steps;
}
