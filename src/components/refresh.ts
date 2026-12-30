"use client";

import { useEffect, useRef } from "react";
import type { StockView } from "@/lib/stock-page";
import type { NewsPayload } from "@/lib/types";
import { useShell } from "./context";
import { plural } from "./format";

/** Has the server ask every outlet again. `added` counts new stories on all pages together. */
export async function askFresh(query: string): Promise<{ news: NewsPayload; added: number; stock: StockView | null }> {
  const res = await fetch(`/api/refresh?${query}`, { method: "POST" });
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

export const foundWords = (here: number, everywhere = 0) =>
  here ? plural(here, "new story", "new stories")
    : everywhere ? `Nothing new here, ${everywhere} on other pages`
    : "You have the latest";

/** Gives the refresh button in the top bar this page's way of getting newer content. */
export function useRefresh(at: number, run: () => Promise<string>) {
  const { onRefresh } = useShell();
  const latest = useRef(run);
  useEffect(() => { latest.current = run; });
  useEffect(() => {
    onRefresh({ at, run: () => latest.current() });
  }, [at, onRefresh]);
  useEffect(() => () => onRefresh(null), [onRefresh]);
}
