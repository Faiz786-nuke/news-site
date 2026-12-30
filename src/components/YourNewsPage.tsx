"use client";

import { EyeOff, Plus, SlidersHorizontal, ThumbsUp, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { DESKS } from "@/lib/desks";
import { wishName, wordKey, type Wish } from "@/lib/taste";
import { TOPICS } from "@/lib/topics";
import { outletsOf, type NewsPayload } from "@/lib/types";
import { useShell } from "./context";
import { plural } from "./format";
import { DESK_ICON } from "./icons";
import { PageFrame } from "./PageFrame";
import { askFresh, foundWords, useRefresh } from "./refresh";

const WISHES: { wish: Wish | null; name: string }[] = [{ wish: "more", name: "More" }, { wish: null, name: "Normal" }, { wish: "hide", name: "Hide" }];
const FEW = 12;

function WishRow({ k, note }: { k: string; note?: string }) {
  const { taste, wish } = useShell();
  const name = wishName(k);
  return (
    <li className="wish" data-wish={taste[k]}>
      <span>{name}{note && <small>{note}</small>}</span>
      <div className="segments" role="group" aria-label={name}>
        {WISHES.map((w) => (
          <button key={w.name} type="button" aria-pressed={(taste[k] ?? null) === w.wish} onClick={() => wish(k, w.wish, false)}>{w.name}</button>
        ))}
      </div>
    </li>
  );
}

type Frame = Pick<NewsPayload, "outletCount" | "failedSources" | "generatedAt">;

export function YourNewsPage({ outlets: sent, news: first }: { outlets: { name: string; count: number }[]; news: Frame }) {
  const [{ outlets, news }, setLoaded] = useState({ outlets: sent, news: first });
  useRefresh(news.generatedAt, async () => {
    const { news: next, added } = await askFresh("view=all");
    setLoaded({ outlets: outletsOf(next.stories), news: next });
    return foundWords(added);
  });
  const { taste, wish, clearTaste } = useShell();
  const [word, setWord] = useState("");
  const [find, setFind] = useState("");
  const [all, setAll] = useState(false);
  const chosen = Object.keys(taste);
  const add = (w: Wish) => {
    if (word.trim().length < 2) return;
    wish(wordKey(word), w, false);
    setWord("");
  };
  const submit = (e: FormEvent) => { e.preventDefault(); add("hide"); };

  // An outlet you chose stays listed even on a day it has no stories.
  const known = new Set(outlets.map((o) => o.name));
  const listed = [...chosen.filter((k) => k.startsWith("outlet:")).map(wishName).filter((n) => !known.has(n)).map((name) => ({ name, count: 0 })), ...outlets];
  const matching = listed.filter((o) => o.name.toLowerCase().includes(find.trim().toLowerCase()));
  const shown = all || find ? matching : matching.filter((o, i) => i < FEW || taste[`outlet:${o.name}`]);

  return (
    <PageFrame news={news}>
      <div className="your-news">
        <header className="intro">
          <h1><SlidersHorizontal className="duo" size={36} strokeWidth={1.6} aria-hidden="true" />Your news</h1>
          <p>Choose what you see more of and what stays out. It is kept on this device only.</p>
        </header>

        <section aria-labelledby="chosen-title" className="wish-card">
          <div className="wish-head"><h2 id="chosen-title">Your choices</h2>
            {chosen.length > 0 && <button type="button" className="button quiet" onClick={clearTaste}>Clear all</button>}</div>
          {chosen.length === 0
            ? <p className="muted">None yet, so you see everything in its usual order. You can also choose from the menu on any story.</p>
            : <ul className="chosen">{chosen.map((k) => (
              <li key={k}>
                <button type="button" className="chip" data-wish={taste[k]} onClick={() => wish(k, null, false)} aria-label={`Remove: ${taste[k] === "hide" ? "hiding" : "more"} ${wishName(k)}`}>
                  {taste[k] === "hide" ? <EyeOff size={15} aria-hidden="true" /> : <ThumbsUp size={15} aria-hidden="true" />}{taste[k] === "hide" ? "Hiding" : "More"} {wishName(k)}<X size={15} aria-hidden="true" />
                </button>
              </li>
            ))}</ul>}
          <form className="word-form" onSubmit={submit}>
            <label htmlFor="word">Add a word or name</label>
            <div>
              <input id="word" value={word} onChange={(e) => setWord(e.target.value)} maxLength={40} placeholder="cricket, Tesla, F&O" autoComplete="off" />
              <button type="submit" className="button primary" disabled={word.trim().length < 2}><EyeOff size={17} aria-hidden="true" />Hide it</button>
              <button type="button" className="button quiet" disabled={word.trim().length < 2} onClick={() => add("more")}><Plus size={17} aria-hidden="true" />See more</button>
            </div>
            <p className="muted">Matches whole words in headlines and summaries. Search still finds hidden stories.</p>
          </form>
        </section>

        <h2 className="doors-title">Topics</h2>
        <div className="wish-grid">
          {DESKS.map((d) => {
            const Icon = DESK_ICON[d.id];
            return (
              <section key={d.id} className="wish-card" data-desk={d.id} aria-labelledby={`wish-${d.id}`}>
                <h3 id={`wish-${d.id}`}><Icon className="duo" size={22} strokeWidth={1.7} aria-hidden="true" />{d.name}</h3>
                <ul>{TOPICS[d.id].map((t) => <WishRow key={t.id} k={`topic:${d.id}:${t.id}`} />)}</ul>
              </section>
            );
          })}
        </div>

        <h2 className="doors-title">Outlets</h2>
        <section className="wish-card">
          <div className="outlet-find"><label htmlFor="find-outlet">Find an outlet</label>
            <input id="find-outlet" type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder={`${listed.length} outlets`} autoComplete="off" /></div>
          {shown.length === 0 ? <p className="muted">No outlet called &ldquo;{find}&rdquo; has stories today.</p>
            : <ul className="outlet-list">{shown.map((o) => <WishRow key={o.name} k={`outlet:${o.name}`} note={o.count ? plural(o.count, "story", "stories") : "none today"} />)}</ul>}
          {!all && !find && matching.length > shown.length && <button type="button" className="button quiet" onClick={() => setAll(true)}>Show all {matching.length} outlets</button>}
        </section>
      </div>
    </PageFrame>
  );
}
