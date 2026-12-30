"use client";

import { Bookmark, Search, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { stockPath } from "@/lib/stocks";
import { wishName, type Taste, type Wish } from "@/lib/taste";
import type { ChannelId, NewsPayload, Story } from "@/lib/types";
import { ShellContext, type Refresher, type ShellValue, type UrlState, type Watched } from "./context";
import { PAGES } from "./icons";
import { ModeSwitch } from "./ModeSwitch";
import { RefreshButton } from "./RefreshButton";
import { Reader, SavedPanel, SearchPanel } from "./Panels";
import { useStored } from "./stored";

const READ_LIMIT = 1000;
const NO_IDS: string[] = [];
const NO_STORIES: Story[] = [];
const NO_STOCKS: Watched[] = [];
const NO_TASTE: Taste = {};
const NOTICE_MS = 8000;

/** Reads the address on its own, so the rest of the page can still be sent as finished HTML. */
function UrlWatch({ onChange }: { onChange: (url: UrlState) => void }) {
  const search = useSearchParams();
  useEffect(() => {
    onChange({ topic: search.get("topic") ?? undefined, page: search.get("page") ?? undefined, market: search.get("market") ?? undefined, story: search.get("story") ?? undefined });
  }, [search, onChange]);
  return null;
}

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [url, setUrlState] = useState<UrlState>({});
  const [pageStories, setPageStories] = useState<Story[]>(NO_STORIES);
  const [opened, setOpened] = useState<{ story: Story; list: Story[] } | null>(null);
  const [refresher, onRefresh] = useState<Refresher | null>(null);
  const [panel, setPanel] = useState<"search" | "saved" | null>(null);
  const [read, setRead] = useStored("read", NO_IDS);
  const [learned, setLearned] = useStored("learned", NO_IDS);
  const [saved, setSaved] = useStored("saved", NO_STORIES);
  const [watch, setWatch] = useStored("watch", NO_STOCKS);

  const setUrl = useCallback<ShellValue["setUrl"]>((change, how = "push") => {
    const next = new URL(location.href);
    for (const [key, value] of Object.entries(change)) {
      if (value) next.searchParams.set(key, value);
      else next.searchParams.delete(key);
    }
    if (next.href === location.href) return;
    window.history[how === "push" ? "pushState" : "replaceState"](null, "", next);
  }, []);

  /* ---------- reader: the address decides which story is open ---------- */

  const story = useMemo(() => {
    if (!url.story) return null;
    if (opened?.story.id === url.story) return opened.story;
    return [...(opened?.list ?? []), ...pageStories, ...saved].find((s) => s.id === url.story) ?? null;
  }, [url.story, opened, pageStories, saved]);

  // True while closing should step back through history rather than edit the address.
  const pushed = useRef(false);
  useEffect(() => { if (!url.story) pushed.current = false; }, [url.story]);

  const open = useCallback((s: Story, list: Story[]) => {
    setPanel(null);
    setOpened({ story: s, list });
    pushed.current = true;
    setUrl({ story: s.id });
  }, [setUrl]);
  const go = useCallback((s: Story) => {
    setOpened((o) => ({ story: s, list: o?.list ?? pageStories }));
    setUrl({ story: s.id }, "replace");
  }, [setUrl, pageStories]);
  const close = useCallback(() => {
    if (pushed.current) window.history.back();
    else setUrl({ story: null }, "replace");
  }, [setUrl]);

  const storyId = story?.id;
  useEffect(() => {
    if (storyId) setRead((ids) => (ids.includes(storyId) ? ids : [storyId, ...ids].slice(0, READ_LIMIT)));
  }, [storyId, setRead]);

  /* ---------- shared actions ---------- */

  const pickMarket = useCallback((c: ChannelId) => {
    if (path !== "/geopolitics" || url.story) router.push(`/geopolitics?market=${c}`);
    else setUrl({ market: url.market === c ? null : c, page: null });
  }, [path, router, setUrl, url.market, url.story]);
  const toggleLearned = useCallback(
    (id: string) => setLearned((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [id, ...ids])), [setLearned]);
  const toggleSaved = useCallback(
    (s: Story) => setSaved((all) => (all.some((x) => x.id === s.id) ? all.filter((x) => x.id !== s.id) : [s, ...all])), [setSaved]);

  const toggleWatch = useCallback(
    (w: Watched) => setWatch((all) => (all.some((x) => x.symbol === w.symbol) ? all.filter((x) => x.symbol !== w.symbol) : [...all, w])), [setWatch]);
  /* ---------- your choices, with a moment to take one back ---------- */

  const [taste, setTaste] = useStored("taste", NO_TASTE);
  const [notice, setNotice] = useState<{ text: string; before: Taste } | null>(null);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(t);
  }, [notice]);
  const wish = useCallback((key: string, w: Wish | null, say = true) => {
    setTaste((old) => {
      if (say) setNotice({ before: old, text: w === "hide" ? `Hiding ${wishName(key)}` : w === "more" ? `More of ${wishName(key)} from now on` : `${wishName(key)} is back to normal` });
      const next = { ...old };
      if (w) next[key] = w;
      else delete next[key];
      return next;
    });
  }, [setTaste]);
  const clearTaste = useCallback(() => {
    setTaste((old) => { setNotice({ before: old, text: "All choices cleared" }); return NO_TASTE; });
  }, [setTaste]);
  const savedSet = useMemo(() => new Set(saved.map((s) => s.id)), [saved]);

  const openSearch = useCallback(() => setPanel("search"), []);

  const readSet = useMemo(() => new Set(read), [read]);
  const value = useMemo<ShellValue>(
    () => ({ onRefresh, url, setUrl, learned, toggleLearned, watch, toggleWatch, openSearch, open, pickMarket, taste, wish, clearTaste, toggleSaved,
      isSaved: (id) => savedSet.has(id), register: setPageStories, isRead: (id) => readSet.has(id) }),
    [url, setUrl, learned, toggleLearned, watch, toggleWatch, openSearch, open, pickMarket, taste, wish, clearTaste, toggleSaved, savedSet, readSet],
  );

  /* ---------- search covers every desk, fetched when first needed ---------- */

  const [everything, setEverything] = useState<{ at: number; stories: Story[] } | null>(null);
  useEffect(() => {
    if (panel !== "search" || (everything && Date.now() - everything.at < 300_000)) return;
    let current = true;
    fetch("/api/news/all")
      .then((r) => (r.ok ? (r.json() as Promise<NewsPayload>) : Promise.reject(new Error(String(r.status)))))
      .then((n) => { if (current) setEverything({ at: Date.now(), stories: n.stories }); })
      .catch(() => { /* search still covers this page */ });
    return () => { current = false; };
  }, [panel, everything]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest?.("input, textarea, [contenteditable]");
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setPanel("search");
      }
      // On a page, J and K walk the headlines. An open panel keeps its own keys.
      const step = { j: 1, k: -1 }[e.key.toLowerCase()];
      if (!step || typing || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('[role="dialog"], [role="menu"]')) return;
      const headlines = [...document.querySelectorAll<HTMLElement>("main .headline button")];
      const at = headlines.indexOf(document.activeElement as HTMLElement);
      const next = headlines[at < 0 ? 0 : at + step];
      next?.focus({ preventScroll: true });
      next?.scrollIntoView({ block: "center" });
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  // A stock's own page and the portfolio belong to the stock market desk.
  const here = (p: string) => (path === p ? "page" as const : p === "/stock-market" && (path.startsWith("/stocks/") || path === "/portfolio") ? "true" as const : undefined);

  return (
    <ShellContext.Provider value={value}>
      <Suspense fallback={null}><UrlWatch onChange={setUrlState} /></Suspense>
      <a className="skip" href="#main">Skip to stories</a>
      <header className="masthead">
        <div className="wrap">
          <Link href="/" className="wordmark" aria-label="NewsPortal, today">
            <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><rect width="32" height="32" rx="9" /><path d="M7 21.5 13 14l5 4.5L25 9" /><circle cx="25" cy="9" r="2.6" /></svg>
            <span className="wordmark-text">News<span>Portal</span></span>
          </Link>
          <nav className="top-nav" aria-label="Pages">
            {PAGES.map((p) => (
              <Link key={p.id} href={p.path} aria-current={here(p.path)} data-desk={p.id}>
                <p.icon className="duo" size={20} strokeWidth={1.8} aria-hidden="true" /><span className="full">{p.name}</span><span className="short">{p.short}</span>
              </Link>
            ))}
          </nav>
          <div className="tools">
            <button type="button" className="search-open" onClick={openSearch} aria-label="Search news and stocks" title="Search (/)">
              <Search size={19} aria-hidden="true" /><span>Search news and stocks</span><kbd>/</kbd>
            </button>
            <RefreshButton refresher={refresher} />
            <button type="button" className="icon-button" onClick={() => setPanel("saved")} aria-label={`Saved stories, ${saved.length}`} title="Saved stories">
              <Bookmark size={20} aria-hidden="true" />{saved.length > 0 && <span className="badge">{saved.length}</span>}
            </button>
            <Link href="/your-news" className="icon-button your-link" aria-current={path === "/your-news" ? "page" : undefined} aria-label="Your news: choose what you see" title="Choose what you see"><SlidersHorizontal size={20} aria-hidden="true" /></Link>
            <ModeSwitch />
          </div>
        </div>
      </header>

      {children}

      <nav className="tab-bar" aria-label="Pages">
        {PAGES.map(({ id, path: p, short, name, icon: Icon }) => (
          <Link key={id} href={p} aria-current={here(p)} aria-label={name} data-desk={id}>
            <span className="tab-icon"><Icon className="duo" size={22} strokeWidth={1.8} aria-hidden="true" /></span>{short}
          </Link>
        ))}
      </nav>

      <div className="notice-place" role="status">
        {notice && (
          <p className="notice">{notice.text}<button type="button" onClick={() => { const { before } = notice; setTaste(() => before); setNotice(null); }}>Undo</button></p>
        )}
      </div>

      <Reader story={story} list={opened?.list ?? pageStories} saved={!!story && saved.some((s) => s.id === story.id)}
        onClose={close} onGo={go} onSave={toggleSaved} />
      <SavedPanel open={panel === "saved"} stories={saved} onClose={() => setPanel(null)} onRemove={toggleSaved} />
      <SearchPanel open={panel === "search"} stories={everything?.stories ?? pageStories} complete={!!everything}
        onClose={() => setPanel(null)} onOpen={(s, hits) => open(s, hits)} onStock={(symbol) => router.push(stockPath(symbol))} />
    </ShellContext.Provider>
  );
}
