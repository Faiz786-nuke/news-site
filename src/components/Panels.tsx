"use client";

import { Combobox, ComboboxInput, ComboboxOption, ComboboxOptions, Dialog, DialogBackdrop, DialogPanel, DialogTitle } from "@headlessui/react";
import { AArrowDown, AArrowUp, Bookmark, BookmarkCheck, ChartLine, Check, ChevronLeft, ChevronRight, ExternalLink, Link2, Search, Square, Volume2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { DESKS, STAGES } from "@/lib/desks";
import { BIG_NAMES, type StockHit } from "@/lib/stocks";
import type { Story } from "@/lib/types";
import { ArticleBody, spoken, useArticle } from "./ArticleBody";
import { PressureRings } from "./contours";
import { ago } from "./format";
import { PageContext } from "./context";
import { Chips, Headline, Meta, Photo } from "./StoryParts";
import { useStored } from "./stored";
import { TuneMenu } from "./TuneMenu";
import { useSpeech } from "./use-speech";

const SIZES = [17, 19, 21, 24];

export function Reader({ story, list, saved, onClose, onGo, onSave }: {
  story: Story | null; list: Story[]; saved: boolean;
  onClose: () => void; onGo: (s: Story) => void; onSave: (s: Story) => void;
}) {
  // Only ever drawn after a click, so the clock is safe to read here.
  const now = Date.now();
  // Keep the last story on screen while the panel slides away.
  const [last, setLast] = useState(story);
  if (story && story !== last) setLast(story);
  const s = story ?? last;

  const at = s ? list.findIndex((x) => x.id === s.id) : -1;
  const prev = at > 0 ? list[at - 1] : undefined;
  const next = at >= 0 ? list[at + 1] : undefined;
  const [copied, setCopied] = useState<string | null>(null);
  const reading = useArticle(story);
  const speech = useSpeech(story?.id);
  const [size, setSize] = useStored("textsize", 1);
  const [progress, setProgress] = useState(0);
  useEffect(() => setProgress(0), [story?.id]);

  useEffect(() => {
    if (!story) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === "j" && next) onGo(next);
      if (key === "k" && prev) onGo(prev);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [story, next, prev, onGo]);

  // A clearly sideways swipe moves between stories; anything else is scrolling.
  const touch = useRef<{ x: number; y: number } | null>(null);
  const swipe = {
    onTouchStart: (e: React.TouchEvent) => { touch.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; },
    onTouchEnd: (e: React.TouchEvent) => {
      if (!touch.current) return;
      const dx = e.changedTouches[0].clientX - touch.current.x;
      const dy = e.changedTouches[0].clientY - touch.current.y;
      touch.current = null;
      if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 2) return;
      const to = dx < 0 ? next : prev;
      if (to) onGo(to);
    },
  };

  if (!s) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(s.link);
      setCopied(s.id);
    } catch {
      setCopied(null);
    }
  };
  const stage = STAGES.find((x) => x.id === s.ipo?.stage)?.name;
  const facts = ([["Stage", stage], ["Price band", s.ipo?.priceBand], ["Issue size", s.ipo?.size], ["Subscribed", s.ipo?.subscribed], ["Raised", s.raised]] as const).filter(([, v]) => v);

  return (
    <PageContext.Provider value={{ now, list, market: null }}>
    <Dialog open={!!story} onClose={onClose} className="dialog">
      <DialogBackdrop transition className="backdrop" />
      <DialogPanel transition className="panel reader">
        <div className="panel-bar">
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close story"><X size={20} /></button>
          <div className="reading-tools">
            {speech.able && (
              <button type="button" className="icon-button" aria-pressed={speech.speaking} onClick={() => (speech.speaking ? speech.stop() : speech.start(spoken(s, reading)))}
                aria-label={speech.speaking ? "Stop reading aloud" : "Read aloud"} title="Read aloud">{speech.speaking ? <Square size={17} fill="currentColor" /> : <Volume2 size={20} />}</button>
            )}
            <button type="button" className="icon-button" disabled={size <= 0} onClick={() => setSize((n) => Math.max(0, n - 1))} aria-label="Smaller text" title="Smaller text"><AArrowDown size={21} /></button>
            <button type="button" className="icon-button" disabled={size >= SIZES.length - 1} onClick={() => setSize((n) => Math.min(SIZES.length - 1, n + 1))} aria-label="Larger text" title="Larger text"><AArrowUp size={21} /></button>
            <TuneMenu story={s} className="tune-bar" />
          </div>
          {at >= 0 && (
            <div className="pager">
              <span>{at + 1} of {list.length}</span>
              <button type="button" className="icon-button" disabled={!prev} onClick={() => prev && onGo(prev)} aria-label="Previous story" title="Previous (K)"><ChevronLeft size={20} /></button>
              <button type="button" className="icon-button" disabled={!next} onClick={() => next && onGo(next)} aria-label="Next story" title="Next (J)"><ChevronRight size={20} /></button>
            </div>
          )}
        </div>
        <div className="read-line" aria-hidden="true"><span style={{ transform: `scaleX(${progress})` }} /></div>
        {/* Shown beside the words when a phone is held sideways. */}
        <div className="side-photo" aria-hidden="true"><Photo story={s} eager /></div>
        <div className="panel-scroll" key={s.id} tabIndex={-1} style={{ "--reading": `${SIZES[size] ?? SIZES[1]}px` } as React.CSSProperties} {...swipe}
          onScroll={(e) => { const el = e.currentTarget; setProgress(el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight)); }}>
          <Photo story={s} eager />
          <div className="panel-body">
            {s.impact > 0 && <PressureRings level={s.impact} />}
            <DialogTitle className="headline headline-lg">{s.title}</DialogTitle>
            <p className="meta"><span>{s.source}</span><span>{ago(s.publishedAt, now)}</span>
              {typeof reading === "object" && reading.minutes && <span>{reading.minutes} min read</span>}</p>
            {facts.length > 0 && (
              <dl className="facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            )}
            <ArticleBody story={s} reading={reading} />
            {s.channels.length > 0 && <div className="panel-part"><h3>Markets it could move</h3><Chips story={s} max={9} /></div>}
            {s.reasons.length > 0 && (
              <div className="panel-part"><h3>Why it ranks here</h3><ul className="reasons">{s.reasons.map((r) => <li key={r}>{r}</li>)}</ul></div>
            )}
            {s.alsoReportedBy.length > 0 && (
              <div className="panel-part"><h3>Also reported by</h3>
                <ul className="outlets">{s.alsoReportedBy.map((o) => <li key={o.link}><a href={o.link} target="_blank" rel="noopener noreferrer">{o.source}</a></li>)}</ul>
              </div>
            )}
          </div>
        </div>
        <div className="panel-actions">
          <a className="button primary" href={s.link} target="_blank" rel="noopener noreferrer">Read at {s.source}<ExternalLink size={16} aria-hidden="true" /></a>
          <button type="button" className="button quiet" aria-pressed={saved} onClick={() => onSave(s)}>
            {saved ? <BookmarkCheck size={18} aria-hidden="true" /> : <Bookmark size={18} aria-hidden="true" />}{saved ? "Saved" : "Save"}
          </button>
          <button type="button" className="button quiet copy-link" onClick={copy} aria-label={copied === s.id ? "Link copied" : "Copy link"} aria-live="polite">
            {copied === s.id ? <Check size={18} aria-hidden="true" /> : <Link2 size={18} aria-hidden="true" />}<span>{copied === s.id ? "Copied" : "Copy link"}</span>
          </button>
        </div>
      </DialogPanel>
    </Dialog>
    </PageContext.Provider>
  );
}

export function SavedPanel({ open, stories, onClose, onRemove }: { open: boolean; stories: Story[]; onClose: () => void; onRemove: (s: Story) => void }) {
  return (
    <PageContext.Provider value={{ now: Date.now(), list: stories, market: null }}>
    <Dialog open={open} onClose={onClose} className="dialog">
      <DialogBackdrop transition className="backdrop" />
      <DialogPanel transition className="panel">
        <div className="panel-bar">
          <DialogTitle className="headline headline-md">Saved stories</DialogTitle>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close saved stories"><X size={20} /></button>
        </div>
        <div className="panel-scroll">
          {stories.length === 0
            ? <p className="empty">Nothing saved yet. Open a story and choose Save to keep it on this device.</p>
            : stories.map((s) => (
              <article key={s.id} className="saved-row">
                <div><Headline story={s} className="headline-sm" /><Meta story={s} /></div>
                <button type="button" className="icon-button" onClick={() => onRemove(s)} aria-label={`Remove from saved: ${s.title}`}><X size={18} /></button>
              </article>
            ))}
        </div>
      </DialogPanel>
    </Dialog>
    </PageContext.Provider>
  );
}

const POPULAR: StockHit[] = BIG_NAMES.slice(0, 5).map((b) => ({ ...b, exchange: "NSE" }));

/** Stocks whose name matches, asked for once typing pauses. */
function useStockHits(query: string): StockHit[] {
  const [found, setFound] = useState<{ q: string; hits: StockHit[] }>({ q: "", hits: [] });
  const q = query.trim();
  useEffect(() => {
    if (q.length < 2) return;
    const stop = new AbortController();
    const wait = setTimeout(() => {
      fetch(`/api/stocks/search?q=${encodeURIComponent(q)}`, { signal: stop.signal })
        .then((r) => (r.ok ? (r.json() as Promise<StockHit[]>) : []))
        .then((hits) => setFound({ q, hits: hits.slice(0, 5) }))
        .catch(() => { /* news results still show */ });
    }, 220);
    return () => { clearTimeout(wait); stop.abort(); };
  }, [q]);
  return q.length < 2 ? (q ? [] : POPULAR) : q.toLowerCase().startsWith(found.q.toLowerCase()) && found.q ? found.hits : [];
}

export function SearchPanel({ open, stories, complete, onClose, onOpen, onStock }: {
  onStock: (symbol: string) => void;
  open: boolean; stories: Story[]; complete: boolean; onClose: () => void; onOpen: (s: Story, hits: Story[]) => void;
}) {
  const now = Date.now();
  const [query, setQuery] = useState("");
  const hits = useMemo(() => {
    const parts = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return [];
    return stories.filter((s) => {
      const text = `${s.title} ${s.summary} ${s.source}`.toLowerCase();
      return parts.every((p) => text.includes(p));
    }).slice(0, 30);
  }, [query, stories]);
  const stocks = useStockHits(query);
  const close = () => { onClose(); setQuery(""); };
  const choose = (v: Story | StockHit | null) => {
    if (!v) return;
    close();
    if ("symbol" in v) onStock(v.symbol);
    else onOpen(v, hits);
  };

  return (
    <Dialog open={open} onClose={close} className="dialog">
      <DialogBackdrop transition className="backdrop" />
      <DialogPanel transition className="search-panel">
        <Combobox<Story | StockHit | null> value={null} onChange={choose}>
          <div className="search-field">
            <Search size={20} aria-hidden="true" />
            <ComboboxInput autoFocus aria-label="Search news and stocks" placeholder="Stock, company, country or topic" value={query} onChange={(e) => setQuery(e.target.value)} />
            <button type="button" className="icon-button" onClick={close} aria-label="Close search"><X size={20} /></button>
          </div>
          <ComboboxOptions static className="search-results">
            {stocks.length > 0 && <p className="search-group" role="presentation">{query.trim() ? "Stocks" : "Popular stocks"}</p>}
            {stocks.map((h) => (
              <ComboboxOption key={h.symbol} value={h} className="search-hit stock-hit">
                <ChartLine size={18} aria-hidden="true" /><span className="headline headline-sm">{h.name}</span><span className="meta"><span>{h.symbol.replace(/\.(?:NS|BO)$/, "")}</span><span>{h.exchange}</span></span>
              </ComboboxOption>
            ))}
            {hits.length > 0 && <p className="search-group" role="presentation">News</p>}
            {hits.map((s) => (
              <ComboboxOption key={s.id} value={s} className="search-hit">
                <span className="headline headline-sm">{s.title}</span>
                <span className="meta"><span>{DESKS.find((d) => d.id === s.desk)?.name}</span><span>{s.source}</span><span>{ago(s.publishedAt, now)}</span></span>
              </ComboboxOption>
            ))}
          </ComboboxOptions>
        </Combobox>
        {hits.length === 0 && (
          <p className="empty">{query.trim() ? `No story mentions “${query.trim()}”.${stocks.length ? "" : " Try a shorter word."}` : complete ? `Type to search ${stories.length} stories and every NSE and BSE stock.` : "Type to search. Stories from the other desks are loading."}</p>
        )}
      </DialogPanel>
    </Dialog>
  );
}
