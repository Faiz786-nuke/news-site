"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { tune } from "@/lib/taste";
import type { NewsPayload, Story } from "@/lib/types";
import { useShell } from "./context";
import type { Arrivals } from "./JustIn";
import { askFresh, foundWords, useRefresh } from "./refresh";

const REFRESH_MS = 300_000;
const NONE: ReadonlySet<string> = new Set();
/** A refresh lists at least this many stories while there are any left to offer. */
const ENOUGH = 6;
/** What a page shows first, which needs no second mention. */
const AT_THE_TOP = 11;

const foundSince = (stories: Story[], then: number) => stories.filter((s) => (s.seenAt ?? s.publishedAt) > then);

/** A page's stories, kept current without moving them under the reader. */
export function useNews(initial: NewsPayload) {
  const { register, taste, isRead } = useShell();
  const [news, setNews] = useState(initial);
  const [waiting, setWaiting] = useState<NewsPayload | null>(null);
  const [now, setNow] = useState(initial.generatedAt);
  const [added, setAdded] = useState(NONE);
  const [arrivals, setArrivals] = useState<Arrivals | null>(null);
  const showing = useRef({ news, taste, isRead });
  showing.current = { news, taste, isRead };
  const here = useRef(true);
  useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);
  /** Stories already listed after a refresh, so that each press brings others. */
  const offered = useRef(new Set<string>());

  /** Puts newer stories on the page and lists what came. A list with little in it is filled up on request. */
  const swap = useCallback((next: NewsPayload, fill: boolean) => {
    const { news: old, taste: wishes, isRead: read } = showing.current;
    const pool = [...tune(next.latest ?? next.stories, wishes)].sort((a, b) => b.publishedAt - a.publishedAt);
    const fresh = foundSince(pool, old.generatedAt);
    const top = new Set([...fresh, ...tune(next.stories, wishes).slice(0, AT_THE_TOP)].map((s) => s.id));
    const more = !fill ? [] : pool
      .filter((s) => !top.has(s.id) && !read(s.id) && !offered.current.has(s.id))
      .slice(0, Math.max(0, ENOUGH - fresh.length));
    [...fresh, ...more].forEach((s) => offered.current.add(s.id));
    setNews(next);
    setWaiting(null);
    setNow(Date.now());
    if (fresh.length) setAdded(new Set(fresh.map((s) => s.id)));
    setArrivals(fresh.length + more.length ? { at: Date.now(), since: old.generatedAt, fresh, more } : null);
    // The answer can arrive after the reader has gone to another page.
    if (fresh.length + more.length && here.current) scrollTo({ top: 0 });
    return { fresh: fresh.length, more: more.length };
  }, []);

  useEffect(() => register(news.latest ? [...news.stories, ...news.latest] : news.stories), [news, register]);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(`/api/news/${initial.view}`);
      if (!res.ok) throw new Error(String(res.status));
      const next = (await res.json()) as NewsPayload;
      setNow(Date.now());
      // Prices can change in place. Stories wait until asked for.
      setNews((old) => ({ ...old, quotes: next.quotes.length ? next.quotes : old.quotes }));
      if (next.stories.length) setWaiting(next);
    } catch {
      // Keep what is on screen; the next check tries again.
    }
  }, [initial.view]);

  useEffect(() => {
    setNow(Date.now());
    let checked = Date.now();
    const tick = setInterval(() => {
      setNow(Date.now());
      if (document.hidden || Date.now() - checked < REFRESH_MS) return;
      checked = Date.now();
      void refresh();
    }, 60_000);
    return () => clearInterval(tick);
  }, [refresh]);

  const fresh = useMemo(
    () => (waiting ? foundSince(tune(waiting.latest ?? waiting.stories, taste), news.generatedAt).length : 0),
    [waiting, news, taste],
  );
  const yours = useMemo(() => ({ ...news, stories: tune(news.stories, taste) }), [news, taste]);

  const showFresh = () => { if (waiting) swap(waiting, false); };
  const get = useCallback(async () => {
    const { news: next, added: elsewhere } = await askFresh(`view=${initial.view}`);
    const { fresh: count, more } = swap(next, true);
    return count || elsewhere || !more ? foundWords(count, elsewhere) : `Nothing newer yet. Here ${more === 1 ? "is" : "are"} ${more} more`;
  }, [initial.view, swap]);
  useRefresh(news.generatedAt, get);
  return { news: yours, hidden: news.stories.length - yours.stories.length, now, fresh, added, arrivals, closeArrivals: () => setArrivals(null), showFresh, retry: () => void get().catch(() => { /* the page still offers to try again */ }) };
}
