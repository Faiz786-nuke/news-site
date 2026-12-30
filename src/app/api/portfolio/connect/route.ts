import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { angelKey, loginAddress } from "@/lib/angel-one";
import { isPrivate, siteOrigin, STATE_COOKIE } from "@/lib/broker-session";

export const dynamic = "force-dynamic";

/** Sends the person to Angel One's own sign-in page. */
export async function GET(request: Request) {
  const origin = siteOrigin(request.headers);
  const key = angelKey();
  if (!key) return NextResponse.redirect(`${origin}/portfolio`, 303);
  if (!isPrivate(origin)) return NextResponse.redirect(`${origin}/portfolio?problem=network`, 303);
  // Comes back with them, which proves the sign-in began here.
  const state = randomUUID();
  const res = NextResponse.redirect(loginAddress(key, `${origin}/api/portfolio/callback`, state), 303);
  res.cookies.set(STATE_COOKIE, state, { httpOnly: true, sameSite: "lax", secure: origin.startsWith("https:"), path: "/api/portfolio", maxAge: 900 });
  res.headers.set("Cache-Control", "no-store");
  return res;
}
