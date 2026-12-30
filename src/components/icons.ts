import { BellRing, BrainCircuit, ChartCandlestick, Earth, Newspaper, Rocket, type LucideIcon } from "lucide-react";
import { DESKS } from "@/lib/desks";
import type { DeskId } from "@/lib/types";

/** The bell is the one rung when a company lists. */
export const DESK_ICON: Record<DeskId, LucideIcon> = {
  geo: Earth, ipo: BellRing, founders: Rocket, ai: BrainCircuit, stocks: ChartCandlestick,
};

export const PAGES = [
  { id: "today", path: "/", name: "Today", short: "Today", icon: Newspaper },
  ...DESKS.map((d) => ({ ...d, icon: DESK_ICON[d.id] })),
];
