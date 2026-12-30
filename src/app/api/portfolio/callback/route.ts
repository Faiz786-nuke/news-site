import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { endSession, isPrivate, readToken, SESSION_COOKIE, siteOrigin, startSession, STATE_COOKIE } from "@/lib/broker-session";

/** Angel One sends the person back here, with their access in the address. It is taken out at once. */
export async function GET(request: Request) {
  const origin = siteOrigin(request.headers);
  const query = new URL(request.url).searchParams;
  const jar = await cookies();
  const expected = jar.get(STATE_COOKIE)?.value;
  const token = readToken(query.get("auth_token"));
  const problem = !isPrivate(origin) ? "network" : !expected || query.get("state") !== expected ? "start" : !token ? "declined" : null;

  const res = NextResponse.redirect(`${origin}/portfolio${problem ? `?problem=${problem}` : ""}`, 303);
  res.headers.set("Cache-Control", "no-store");
  res.headers.set("Referrer-Policy", "no-referrer");
  res.cookies.set(STATE_COOKIE, "", { path: "/api/portfolio", maxAge: 0 });
  if (!problem && token) {
    endSession(jar.get(SESSION_COOKIE)?.value);
    const { id, seconds } = startSession(token);
    res.cookies.set(SESSION_COOKIE, id, { httpOnly: true, sameSite: "lax", secure: origin.startsWith("https:"), path: "/", maxAge: seconds });
  }
  return res;
}
