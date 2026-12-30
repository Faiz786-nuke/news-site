"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Refresher } from "./context";
import { ago } from "./format";
import { askFresh, foundWords } from "./refresh";

type State = "idle" | "busy" | "done" | "failed";

/** The ring is full once the news is this old. */
const OLD = 15 * 60_000;
/** Long enough to see that something happened, even when the answer is instant. */
const LEAST = 650;
const SAY_FOR = 3200;
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Gets new stories. Its ring fills as the ones on screen get older. */
export function RefreshButton({ refresher }: { refresher: Refresher | null }) {
  const router = useRouter();
  const [state, setState] = useState<State>("idle");
  const [said, setSaid] = useState("");
  const [now, setNow] = useState<number | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    setNow(Date.now());
    const tick = setInterval(() => setNow(Date.now()), 20_000);
    return () => clearInterval(tick);
  }, [refresher]);
  useEffect(() => {
    if (state !== "done" && state !== "failed") return;
    const t = setTimeout(() => { setState("idle"); setSaid(""); }, SAY_FOR);
    return () => clearTimeout(t);
  }, [state]);

  const run = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setState("busy");
    setSaid("Checking every outlet");
    try {
      const work = refresher ? refresher.run() : askFresh("view=today").then(({ added }) => foundWords(added));
      const [words] = await Promise.all([work, pause(LEAST)]);
      setSaid(words);
      setState("done");
      // Pages visited or fetched ahead still hold the older stories. A missing page has none, and would reload itself.
      if (refresher) router.refresh();
    } catch {
      setSaid("That did not load. Try again");
      setState("failed");
    }
    setNow(Date.now());
    busy.current = false;
  }, [refresher, router]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "n" || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.target as HTMLElement).closest?.("input, textarea, [contenteditable]") || document.querySelector('[role="dialog"], [role="menu"]')) return;
      void run();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [run]);

  const age = refresher && now ? Math.max(0, now - refresher.at) : 0;
  const shown = state === "done" ? 1 : Math.min(1, age / OLD);
  const updated = refresher && now ? `Updated ${ago(refresher.at, now).toLowerCase()}` : "";
  return (
    <div className="refresh" data-state={state}>
      <button type="button" onClick={run} aria-disabled={state === "busy"} aria-label="Get new stories" title={`Get new stories (N)${updated && `. ${updated}`}`}>
        <span className="refresh-wave" aria-hidden="true" /><span className="refresh-wave" aria-hidden="true" />
        <svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true">
          <circle className="refresh-track" cx="22" cy="22" r="19" />
          <circle className="refresh-age" cx="22" cy="22" r="19" pathLength="100" data-empty={shown < 0.01 || undefined} style={{ strokeDashoffset: 100 - shown * 100 }} />
          <g className="refresh-arrows"><path d="M14.5 22a7.5 7.5 0 0 1 12.9-5.2l2.1 2.1M29.5 14v4.9h-4.9M29.5 22a7.5 7.5 0 0 1-12.9 5.2l-2.1-2.1M14.5 30v-4.9h4.9" /></g>
          <path className="refresh-tick" pathLength="100" d="m15.5 22.5 4.6 4.6 8.6-9.4" />
        </svg>
      </button>
      <p className="refresh-said" role="status" data-open={said ? "" : undefined}>{said}</p>
    </div>
  );
}
