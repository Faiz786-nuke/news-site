"use client";

import { createContext, useContext } from "react";
import type { Taste, Wish } from "@/lib/taste";
import type { ChannelId, Story } from "@/lib/types";

/** What the address bar holds, so back, reload and sharing all work. */
export interface UrlState { topic?: string; market?: string; story?: string; page?: string }

export interface Watched { symbol: string; name: string }

/** How the page on screen gets newer content. `run` resolves to a few words on what came. */
export interface Refresher { at: number; run: () => Promise<string> }

export interface ShellValue {
  /** Tells the refresh button in the top bar what to do on this page. */
  onRefresh: (refresher: Refresher | null) => void;
  url: UrlState;
  setUrl: (change: { [K in keyof UrlState]: UrlState[K] | null }, how?: "push" | "replace") => void;
  isRead: (id: string) => boolean;
  learned: string[];
  toggleLearned: (id: string) => void;
  /** Stocks this reader follows, kept on this device */
  watch: Watched[];
  toggleWatch: (stock: Watched) => void;
  /** What this reader wants more or less of */
  taste: Taste;
  /** `say` offers an undo, for choices made away from the page that lists them. */
  wish: (key: string, wish: Wish | null, say?: boolean) => void;
  clearTaste: () => void;
  isSaved: (id: string) => boolean;
  toggleSaved: (story: Story) => void;
  openSearch: () => void;
  open: (story: Story, list: Story[]) => void;
  pickMarket: (c: ChannelId) => void;
  /** Lets the page's stories be opened from an address. */
  register: (stories: Story[]) => void;
}

export interface PageValue {
  now: number;
  list: Story[];
  market: ChannelId | null;
  /** Stories that came with the last refresh */
  added?: ReadonlySet<string>;
}

export const ShellContext = createContext<ShellValue | null>(null);
export const PageContext = createContext<PageValue | null>(null);

export function useShell(): ShellValue {
  const value = useContext(ShellContext);
  if (!value) throw new Error("useShell needs a Shell");
  return value;
}

export function usePage(): PageValue {
  const value = useContext(PageContext);
  if (!value) throw new Error("usePage needs a page");
  return value;
}
