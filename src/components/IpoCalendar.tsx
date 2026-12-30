"use client";

import { CalendarPlus, Check } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { IpoCalendar as Calendar, IpoEntry } from "@/lib/ipo-calendar";
import { dayOf, daysBetween, isWorkday, STEPS, timeOf, type Day, type IpoStep } from "@/lib/ipo-dates";
import { usePage, useShell } from "./context";

const day = (d: Day, options: Intl.DateTimeFormatOptions) => new Date(timeOf(d)).toLocaleDateString("en-IN", { ...options, timeZone: "UTC" });
const short = (d: Day) => day(d, { day: "numeric", month: "short" });
const nextOf = (d: Day, by: number): Day => new Date(timeOf(d) + by * 86_400_000).toISOString().slice(0, 10);

function when(d: Day, today: Day): string {
  const n = daysBetween(today, d);
  return n === 0 ? "today" : n === 1 ? "tomorrow" : n > 1 && n < 7 ? `on ${day(d, { weekday: "long" })}` : `on ${short(d)}`;
}

/** Monday to Friday, from this week, for as long as there is something ahead. */
function weeks(entries: IpoEntry[], today: Day): Day[] {
  const back = (new Date(timeOf(today)).getUTCDay() + 6) % 7;
  // At a weekend the week ahead is the one that matters.
  const monday = nextOf(today, back >= 5 ? 7 - back : -back);
  const last = entries.flatMap((e) => STEPS.map((s) => e.steps[s.id]?.day ?? "")).sort().at(-1) ?? monday;
  const count = Math.min(4, Math.max(2, Math.floor(daysBetween(monday, last) / 7) + 1));
  return Array.from({ length: count * 5 }, (_, i) => nextOf(monday, Math.floor(i / 5) * 7 + (i % 5)));
}

function Track({ entry, today }: { entry: IpoEntry; today: Day }) {
  const next = STEPS.find((s) => (entry.steps[s.id]?.day ?? "") >= today)?.id;
  return (
    <ol className="track">
      {STEPS.map((s) => {
        const step = entry.steps[s.id];
        const done = !!step && step.day < today;
        return (
          <li key={s.id} data-done={done || undefined} data-next={s.id === next || undefined}>
            <span className="track-dot" aria-hidden="true">{done && <Check size={11} strokeWidth={3.5} />}</span>
            <span>{s.name}{done && <span className="sr-only">, done</span>}</span>
            <strong>{step ? short(step.day) : "Not known"}</strong>
            {step && !step.source && <small>estimate</small>}
          </li>
        );
      })}
    </ol>
  );
}

const PHRASE: Record<IpoStep, string> = { opens: "Opens", closes: "Closes", allotment: "Allotment", lists: "Lists" };

/** `stamp` changes when the news does, and the dates are read again. */
export function IpoCalendar({ stamp }: { stamp: number }) {
  const { open } = useShell();
  const { now } = usePage();
  const [calendar, setCalendar] = useState<Calendar | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let current = true;
    // Dates already on screen stay until the new ones are ready.
    setState((s) => (s === "ready" ? s : "loading"));
    fetch("/api/ipos").then((r) => (r.ok ? (r.json() as Promise<Calendar>) : Promise.reject(new Error(String(r.status)))))
      .then((c) => { if (current) { setCalendar(c); setState("ready"); } })
      .catch(() => { if (current) setState((s) => (s === "ready" ? s : "failed")); });
    return () => { current = false; };
  }, [tries, stamp]);

  const today = dayOf(now);
  const entries = useMemo(() => calendar?.entries ?? [], [calendar]);
  const days = useMemo(() => weeks(entries, today), [entries, today]);
  const list = useMemo(() => entries.map((e) => e.story), [entries]);
  const ahead = entries.filter((e) => STEPS.some((s) => (e.steps[s.id]?.day ?? "") >= today));

  if (state === "loading") return <p className="calendar-wait" role="status">Reading the dates from today&rsquo;s IPO reports<span aria-hidden="true" /></p>;
  if (state === "failed") return <p className="empty">The IPO dates did not load. <button type="button" className="link" onClick={() => setTries((n) => n + 1)}>Try again</button></p>;
  if (entries.length === 0) return <p className="empty">No report today gives dates for an open or coming IPO. They appear here once one does.</p>;

  return (
    <div className="ipo-calendar">
      <ol className="days">
        {days.map((d) => {
          const events = STEPS.flatMap((s) => entries.filter((e) => e.steps[s.id]?.day === d).map((e) => ({ entry: e, step: s.id, sure: !!e.steps[s.id]?.source })));
          return (
            <li key={d} className="day" data-today={d === today || undefined} data-past={d < today || undefined} data-empty={events.length === 0 || undefined}>
              <h3><span>{day(d, { weekday: "short" })}</span> {short(d)}{d === today && <em>Today</em>}</h3>
              {events.length > 0 ? (
                <ul>{events.map(({ entry, step, sure }) => (
                  <li key={`${entry.key}-${step}`}>
                    <button type="button" className="event" data-step={step} onClick={() => open(entry.story, list)}>
                      <span>{PHRASE[step]}{!sure && " (estimate)"}</span><strong>{entry.name}</strong>
                    </button>
                  </li>
                ))}</ul>
              ) : !isWorkday(d) && <p className="muted">Market holiday</p>}
            </li>
          );
        })}
      </ol>

      <header className="sheet-head"><h2>Each issue</h2>
        {ahead.length > 1 && <a className="button quiet" href="/api/ipos/calendar"><CalendarPlus size={17} aria-hidden="true" />Add all to calendar</a>}</header>
      <div className="issues">
        {entries.map((e) => {
          const next = STEPS.find((s) => (e.steps[s.id]?.day ?? "") >= today);
          const outlets = [...new Set(STEPS.flatMap((s) => e.steps[s.id]?.source ?? []))];
          return (
            <article key={e.key} className="issue">
              <div className="issue-head">
                <div>
                  <h3 className="headline headline-md"><button type="button" onClick={() => open(e.story, list)}>{e.name}</button></h3>
                  <p className="issue-next">{next ? <>{next.id === "allotment" ? "Allotment" : PHRASE[next.id]} {when(e.steps[next.id]!.day, today)}</> : "Listed"}</p>
                </div>
                {next && <a className="button quiet" href={`/api/ipos/calendar?ipo=${e.key}`} aria-label={`Add ${e.name} dates to your calendar`}><CalendarPlus size={17} aria-hidden="true" /><span>Add to calendar</span></a>}
              </div>
              <Track entry={e} today={today} />
              <p className="meta">{e.priceBand && <span>Price band {e.priceBand}</span>}{e.size && <span>{e.size}</span>}<span>Dates from {outlets.join(", ")}</span></p>
            </article>
          );
        })}
      </div>
      <p className="muted calendar-note">Dates come from news reports, so smaller issues can be missing. An estimate is worked out from the closing date: allotment after one working day, listing on the third. Check with your broker before you apply.</p>
    </div>
  );
}
