import type { MarketQuote } from "@/lib/types";
import { CHANNELS } from "@/lib/desks";

const IST = "Asia/Kolkata";

export function ago(then: number, now: number): string {
  const min = Math.max(0, Math.round((now - then) / 60_000));
  if (min < 1) return "Just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  return new Date(then).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: IST });
}

export const longDate = (t: number) =>
  new Date(t).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: IST });

export function price(q: MarketQuote): string {
  const unit = CHANNELS.find((c) => c.id === q.id)?.unit;
  const big = q.price >= 1000;
  const n = q.price.toLocaleString(unit === "usd" ? "en-US" : "en-IN", {
    minimumFractionDigits: big ? 0 : 2, maximumFractionDigits: big ? 0 : 2,
  });
  return unit === "usd" ? `$${n}` : unit === "inr" ? `₹${n}` : unit === "pct" ? `${n}%` : n;
}

export function change(q: MarketQuote): string {
  const unit = CHANNELS.find((c) => c.id === q.id)?.unit;
  const sign = q.change > 0 ? "+" : q.change < 0 ? "\u2212" : "";
  return `${sign}${Math.abs(q.change).toFixed(2)}${unit === "pct" ? " pts" : "%"}`;
}

export const joinNames = (names: string[]) =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function signed(n: number, unit = "%"): string {
  return `${n > 0 ? "+" : n < 0 ? "\u2212" : ""}${Math.abs(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}${unit}`;
}

const SIGN: Record<string, string> = { INR: "\u20b9", USD: "$" };

/** An amount in its own currency. An index has none, so it is a plain number. */
export function money(n: number, currency: string, digits = 2): string {
  const text = n.toLocaleString(currency === "USD" ? "en-US" : "en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return currency && !SIGN[currency] ? `${text} ${currency}` : `${SIGN[currency] ?? ""}${text}`;
}

export const rupees = (n: number) => money(n, "INR", n >= 1000 ? 0 : 2);

/** A chart date with as much detail as the range calls for. */
export function moment(seconds: number, detail: "time" | "day-time" | "day" | "month"): string {
  const options: Intl.DateTimeFormatOptions = {
    time: { hour: "numeric", minute: "2-digit" } as const,
    "day-time": { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" } as const,
    day: { day: "numeric", month: "short", year: "numeric" } as const,
    month: { month: "short", year: "numeric" } as const,
  }[detail];
  return new Date(seconds * 1000).toLocaleString("en-IN", { ...options, timeZone: IST });
}
