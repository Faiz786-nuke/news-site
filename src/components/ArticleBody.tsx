"use client";

import { useEffect, useState } from "react";
import type { Article, Block } from "@/lib/article";
import type { Story } from "@/lib/types";

export type Reading = Article | "loading" | "failed";

/** Fetches the publisher's page when a story opens. */
export function useArticle(story: Story | null): Reading {
  const [got, setGot] = useState<{ id: string; article: Reading } | null>(null);
  const id = story?.id;
  const link = story?.link;
  const title = story?.title;
  useEffect(() => {
    if (!id || !link || !title) return;
    const stop = new AbortController();
    fetch(`/api/article?${new URLSearchParams({ url: link, title })}`, { signal: stop.signal })
      .then((r) => (r.ok ? (r.json() as Promise<Article>) : Promise.reject(new Error(String(r.status)))))
      .then((article) => setGot({ id, article }))
      .catch((e: Error) => { if (e.name !== "AbortError") setGot({ id, article: "failed" }); });
    return () => stop.abort();
  }, [id, link, title]);
  return got && got.id === id ? got.article : "loading";
}

function Figure({ src, alt }: { src: string; alt: string }) {
  const [gone, setGone] = useState(false);
  if (gone) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setGone(true)} />;
}

function Piece({ block: b }: { block: Block }) {
  switch (b.type) {
    case "p": return <p>{b.text}</p>;
    case "h": return <h3>{b.text}</h3>;
    case "quote": return <blockquote>{b.text}</blockquote>;
    case "code": return <pre tabIndex={0}><code>{b.text}</code></pre>;
    case "image": return <Figure src={b.src} alt={b.alt} />;
    case "list": {
      const items = b.items.map((t, i) => <li key={i}>{t}</li>);
      return b.ordered ? <ol>{items}</ol> : <ul>{items}</ul>;
    }
    case "table": return (
      <div className="article-table" tabIndex={0} role="region" aria-label="Table">
        <table><tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => (i === 0 ? <th key={j} scope="col">{c}</th> : <td key={j}>{c}</td>))}</tr>)}</tbody></table>
      </div>
    );
  }
}

const file = (url: string) => url.split("?")[0].split("/").pop();

export function ArticleBody({ story, reading }: { story: Story; reading: Reading }) {
  if (reading === "loading") {
    return (
      <>
        {story.summary && <p className="summary large">{story.summary}</p>}
        <div className="article-wait" role="status"><span>Bringing in the article from {story.source}</span><i /><i /><i /><i /></div>
      </>
    );
  }
  if (reading !== "failed" && reading.state === "full") {
    // The lead photo is already at the top.
    const lead = story.image && file(story.image);
    const blocks = reading.blocks.filter((b, i) => !(b.type === "image" && (file(b.src) === lead || (i < 2 && story.image))));
    return (
      <div className="article">
        {blocks.map((b, i) => <Piece key={i} block={b} />)}
        <p className="article-credit">
          This article is the work of <a href={story.link} target="_blank" rel="noopener noreferrer">{story.source}</a>{reading.byline && <>, by {reading.byline.replace(/^by\s+/i, "")}</>}.
        </p>
      </div>
    );
  }
  const why = reading === "failed" ? `${story.source} did not answer. The full article may still open on its own site.`
    : reading.state === "subscribers" ? `${story.source} keeps this article for its subscribers, so only the summary is shown here.`
      : reading.state === "refused" ? `${story.source} does not let other sites open its articles, so only the summary is shown here.`
        : `This page has too little text to show here. It may be a video or a live page.`;
  return (
    <>
      {story.summary && <p className="summary large">{story.summary}</p>}
      <p className="article-note" role="status">{why}</p>
    </>
  );
}

/** What the page reads aloud. */
export const spoken = (story: Story, reading: Reading): string[] => [
  story.title,
  ...(typeof reading === "object" && reading.state === "full"
    ? reading.blocks.flatMap((b) => (b.type === "list" ? b.items : b.type === "p" || b.type === "h" || b.type === "quote" ? [b.text] : []))
    : story.summary ? [story.summary] : []),
];
