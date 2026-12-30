/**
 * Who is connected to Angel One. The access Angel One gives could also place orders,
 * so it stays in this server's memory: never in the page, a file or the browser.
 */
import { randomUUID } from "node:crypto";

export const SESSION_COOKIE = "portfolio";
export const STATE_COOKIE = "portfolio-state";

interface Session { token: string; endsAt: number }

// Next loads each route on its own and reloads them while you edit, so the list lives outside the module.
const shared = globalThis as typeof globalThis & { brokerSessions?: Map<string, Session> };
const sessions = (shared.brokerSessions ??= new Map());

const DAY = 86_400_000;
const IST = 19_800_000;

/** Angel One ends every sign-in at midnight in India. */
export const nextMidnight = (now: number) => Math.floor((now + IST) / DAY) * DAY + DAY - IST;

/** The access as it arrives in the address, or null if it is not one. */
export function readToken(raw: string | null): string | null {
  const token = raw?.trim().replace(/^Bearer\s+/i, "") ?? "";
  return /^[\w.~+/=-]{20,8000}$/.test(token) ? token : null;
}

export function startSession(token: string, now = Date.now()): { id: string; seconds: number } {
  for (const [id, s] of sessions) if (s.endsAt <= now) sessions.delete(id);
  const id = randomUUID();
  const endsAt = nextMidnight(now);
  sessions.set(id, { token, endsAt });
  return { id, seconds: Math.floor((endsAt - now) / 1000) };
}

export function tokenOf(id: string | undefined, now = Date.now()): string | null {
  const session = id ? sessions.get(id) : undefined;
  if (!session) return null;
  if (session.endsAt > now) return session.token;
  sessions.delete(id!);
  return null;
}

export const endSession = (id: string | undefined) => { if (id) sessions.delete(id); };

/** Where the site is open in the browser, such as http://localhost:3000. */
export function siteOrigin(headers: Headers): string {
  const host = headers.get("host") ?? "localhost";
  return `${headers.get("x-forwarded-proto")?.split(",")[0].trim() || "http"}://${host}`;
}

/** Access must not cross a network unencrypted, so plain http is for this computer only. */
export function isPrivate(origin: string): boolean {
  if (!URL.canParse(origin)) return false;
  const { protocol, hostname } = new URL(origin);
  return protocol === "https:" || ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
}
