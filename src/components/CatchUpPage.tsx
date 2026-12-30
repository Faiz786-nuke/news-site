"use client";

import { ArrowRight, BookmarkPlus, BookOpen, Check, RotateCcw, SkipForward } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as Pointer } from "react";
import { catchUpFrom, deal, unseen } from "@/lib/catch-up";
import { deskById } from "@/lib/desks";
import { tune } from "@/lib/taste";
import type { NewsPayload, Story } from "@/lib/types";
import { PageContext, useShell } from "./context";
import { PressureRings } from "./contours";
import { ago, plural } from "./format";
import { DESK_ICON } from "./icons";
import { askFresh, foundWords, useRefresh } from "./refresh";
import { Photo } from "./StoryParts";
import { useStored } from "./stored";

type Choice = "save" | "skip";
interface Deck { made: number; since: number; stories: Story[]; choices: Choice[] }
const NO_DECK: Deck | null = null;
const NO_IDS: string[] = [];
/** A deck left half done is picked up again within this time. */
const KEEP = 6 * 3_600_000;
const FAR = 110;
const FLIGHT = 240;

function Card({ story, now, peek = false }: { story: Story; now: number; peek?: boolean }) {
  const desk = deskById(story.desk);
  const Icon = DESK_ICON[story.desk];
  return (
    <>
      <Photo story={story} eager />
      <div className="deal-words">
        <p className="deal-desk"><Icon className="duo" size={20} strokeWidth={1.8} aria-hidden="true" />{desk.name}{story.impact > 0 && !peek && <PressureRings level={story.impact} />}</p>
        <h2 className="headline headline-lg" id={peek ? undefined : "deal-title"}>{story.title}</h2>
        {story.summary && <p className="summary">{story.summary}</p>}
        <p className="meta"><span>{story.source}</span><span>{ago(story.publishedAt, now)}</span>{story.alsoReportedBy.length > 0 && <span>{story.alsoReportedBy.length + 1} outlets</span>}</p>
      </div>
    </>
  );
}

/** Seven new stories, one at a time, and then it ends. */
export function CatchUpPage({ initial }: { initial: NewsPayload }) {
  const { taste, isRead, open, isSaved, toggleSaved, register, url } = useShell();
  const [caught, setCaught] = useStored("caught", 0);
  const [seen, setSeen] = useStored("dealt", NO_IDS);
  const [deck, setDeck] = useStored<Deck | null>("deck", NO_DECK);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    // A finished deck is cleared on the next visit, so only newer stories come up.
    setDeck((d) => (d && d.choices.length >= d.stories.length ? null : d));
    setNow(Date.now());
  }, [setDeck]);

  // The address can go stale in a cache, so ask for the latest once.
  const [stories, setStories] = useState(initial.stories);
  const [loadedAt, setLoadedAt] = useState(initial.generatedAt);
  const [checked, setChecked] = useState(false);
  useRefresh(loadedAt, async () => {
    const { news } = await askFresh("view=catch-up");
    const have = new Set(stories.map((s) => s.id));
    const more = tune(news.stories, taste).filter((s) => !have.has(s.id)).length;
    setStories(news.stories);
    setLoadedAt(news.generatedAt);
    setNow(Date.now());
    // The cards being dealt stay as they are.
    return more && deck && deck.choices.length < deck.stories.length ? `${plural(more, "new story", "new stories")}, after these cards` : foundWords(more);
  });
  useEffect(() => {
    let current = true;
    fetch("/api/news/catch-up").then((r) => (r.ok ? (r.json() as Promise<NewsPayload>) : null))
      .then((n) => { if (current && n?.stories.length) { setStories(n.stories); setLoadedAt(n.generatedAt); } })
      .catch(() => { /* the ones sent with the page will do */ })
      .finally(() => { if (current) setChecked(true); });
    return () => { current = false; };
  }, []);

  const live = deck && now && now - deck.made < KEEP ? deck : null;
  // "More" reaches back to where this deck began.
  const since = live ? live.since : now ? catchUpFrom(caught, now) : 0;
  const waiting = useMemo(() => {
    if (!now) return [];
    const done = new Set(seen);
    return unseen(tune(stories, taste), since, done).filter((s) => !isRead(s.id));
  }, [now, seen, stories, taste, since, isRead]);

  const at = live?.choices.length ?? 0;
  const story = live?.stories[at];
  const ended = !!live && !story;

  const start = useCallback(() => {
    const cards = deal(waiting);
    if (cards.length) setDeck(() => ({ made: Date.now(), since, stories: cards, choices: [] }));
  }, [waiting, since, setDeck]);
  // The first deck deals itself. After that the reader asks for more.
  useEffect(() => { if (checked && now && !live && waiting.length) start(); }, [checked, now, live, waiting, start]);
  useEffect(() => register(live?.stories ?? stories), [live, stories, register]);

  /* ---------- choosing ---------- */

  const [drag, setDrag] = useState(0);
  const [leaving, setLeaving] = useState<Choice | null>(null);
  const from = useRef<{ x: number; y: number; id: number } | null>(null);
  const busy = useRef(false);

  const choose = useCallback((choice: Choice) => {
    if (!story || !live || busy.current) return;
    busy.current = true;
    setLeaving(choice);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => {
      if (choice === "save" && !isSaved(story.id)) toggleSaved(story);
      setSeen((ids) => [story.id, ...ids.filter((x) => x !== story.id)].slice(0, 400));
      setDeck((d) => (d ? { ...d, choices: [...d.choices, choice] } : d));
      if (at + 1 >= live.stories.length) setCaught(() => live.made);
      setLeaving(null);
      setDrag(0);
      busy.current = false;
    }, still ? 0 : FLIGHT);
  }, [story, live, at, isSaved, toggleSaved, setSeen, setDeck, setCaught]);

  const undo = useCallback(() => {
    if (!live || at === 0 || busy.current) return;
    const last = live.stories[at - 1];
    if (live.choices[at - 1] === "save" && isSaved(last.id)) toggleSaved(last);
    setSeen((ids) => ids.filter((x) => x !== last.id));
    setDeck((d) => (d ? { ...d, choices: d.choices.slice(0, -1) } : d));
  }, [live, at, isSaved, toggleSaved, setSeen, setDeck]);

  const read = useCallback(() => { if (story && live) open(story, live.stories); }, [story, live, open]);

  const reading = !!url.story;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (reading || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('[role="dialog"], [role="menu"]')) return;
      if (e.key === "ArrowRight") choose("save");
      else if (e.key === "ArrowLeft") choose("skip");
      else if (e.key.toLowerCase() === "r") read();
      else if (e.key.toLowerCase() === "z") undo();
      else return;
      e.preventDefault();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [choose, read, undo, reading]);

  const down = (e: Pointer) => {
    if (busy.current || e.button !== 0) return;
    from.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
  };
  const move = (e: Pointer<HTMLElement>) => {
    if (!from.current || busy.current) return;
    const dx = e.clientX - from.current.x;
    if (!drag && Math.abs(dx) < 8) return;
    if (!drag) e.currentTarget.setPointerCapture(e.pointerId);
    setDrag(dx);
  };
  const up = () => {
    from.current = null;
    if (Math.abs(drag) > FAR) choose(drag > 0 ? "save" : "skip");
    else setDrag(0);
  };

  /* ---------- drawing ---------- */

  const context = useMemo(() => ({ now: now ?? initial.generatedAt, list: live?.stories ?? [], market: null }), [now, initial.generatedAt, live]);
  const clock = context.now;
  const x = leaving ? (leaving === "save" ? 1 : -1) * 900 : drag;
  const pull = Math.max(-1, Math.min(1, x / FAR));
  const next = live?.stories[at + 1];
  const kept = live?.stories.filter((_, i) => live.choices[i] === "save") ?? [];

  return (
    <PageContext.Provider value={context}>
      <main id="main" className="wrap catch-up">
        <header className="deal-head">
          <h1>Catch up</h1>
          {live && !ended && (
            <>
              <p role="status">Story {at + 1} of {live.stories.length}<span className="sr-only">: {story?.title}</span></p>
              <ol className="deal-progress" aria-hidden="true">{live.stories.map((s, i) => <li key={s.id} data-done={i < at || undefined} data-now={i === at || undefined} />)}</ol>
            </>
          )}
        </header>

        {story ? (
          <>
            <div className="deck">
              {next && <article key={next.id} className="deal under" aria-hidden="true" data-desk={next.desk} style={{ "--near": Math.min(1, Math.abs(pull)) } as React.CSSProperties}><Card story={next} now={clock} peek /></article>}
              <article key={story.id} className="deal top" data-desk={story.desk} data-held={(drag !== 0 && !leaving) || undefined} aria-labelledby="deal-title"
                style={{ transform: x ? `translateX(${x}px) rotate(${x / 40}deg)` : undefined }}
                onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { from.current = null; setDrag(0); }}>
                <Card story={story} now={clock} />
                <span className="stamp save" style={{ opacity: Math.max(0, pull) }} aria-hidden="true">Save</span>
                <span className="stamp skip-it" style={{ opacity: Math.max(0, -pull) }} aria-hidden="true">Skip</span>
              </article>
            </div>
            <div className="deal-actions">
              <button type="button" className="icon-button" onClick={undo} disabled={at === 0} aria-label="Undo the last choice" title="Undo (Z)"><RotateCcw size={20} /></button>
              <button type="button" className="button quiet" onClick={() => choose("skip")} title="Left arrow"><SkipForward size={18} aria-hidden="true" />{isRead(story.id) ? "Done" : "Skip"}</button>
              <button type="button" className="button primary" onClick={read} title="Read (R)"><BookOpen size={18} aria-hidden="true" />Read</button>
              <button type="button" className="button quiet" onClick={() => choose("save")} title="Right arrow"><BookmarkPlus size={18} aria-hidden="true" />Save</button>
            </div>
            <p className="deal-hint"><span className="by-touch">Swipe right to save, left to skip.</span><span className="by-key"><kbd>←</kbd> Skip <kbd>R</kbd> Read <kbd>→</kbd> Save <kbd>Z</kbd> Undo</span></p>
          </>
        ) : ended || (checked && now) ? (
          <section className="deal-end" aria-labelledby="end-title">
            <span className="end-mark" aria-hidden="true"><Check size={34} strokeWidth={2.6} /></span>
            <h2 id="end-title" role="status">You&rsquo;re up to date</h2>
            <p>{ended ? `${plural(live.stories.length, "story", "stories")} seen, ${kept.length || "none"} saved.` : caught ? `Nothing new since you last caught up, ${ago(caught, clock).toLowerCase()}.` : "You have already seen everything from the last day."}</p>
            {kept.length > 0 && (
              <ul className="end-saved">{kept.map((s) => (
                <li key={s.id}><button type="button" onClick={() => open(s, kept)}><Photo story={s} /><span className="headline headline-sm">{s.title}</span></button></li>
              ))}</ul>
            )}
            <div className="deal-actions">
              <Link className="button primary" href="/">Back to today<ArrowRight size={17} aria-hidden="true" /></Link>
              {waiting.length > 0 && <button type="button" className="button quiet" onClick={start}>{Math.min(7, waiting.length)} more</button>}
              {ended && <button type="button" className="button quiet" onClick={undo}><RotateCcw size={17} aria-hidden="true" />Undo last</button>}
            </div>
          </section>
        ) : <div className="deck" role="status"><div className="deal waiting-card"><span className="sr-only">Choosing your stories</span></div></div>}
      </main>
    </PageContext.Provider>
  );
}
