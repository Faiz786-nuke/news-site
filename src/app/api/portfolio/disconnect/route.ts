import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { signOut } from "@/lib/angel-one";
import { endSession, SESSION_COOKIE, siteOrigin, tokenOf } from "@/lib/broker-session";

export async function POST(request: Request) {
  const id = (await cookies()).get(SESSION_COOKIE)?.value;
  const token = tokenOf(id);
  endSession(id);
  // Forgotten here either way. If Angel One does not answer, the access still ends at midnight.
  const ended = !token || (await signOut(token).then(() => true, () => false));
  const res = NextResponse.redirect(`${siteOrigin(request.headers)}/portfolio?${ended ? "done=1" : "problem=signout"}`, 303);
  res.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
