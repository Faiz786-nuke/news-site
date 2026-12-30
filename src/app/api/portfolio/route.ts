import { cookies } from "next/headers";
import { SignInEnded } from "@/lib/angel-one";
import { endSession, SESSION_COOKIE, tokenOf } from "@/lib/broker-session";
import { loadPortfolio } from "@/lib/portfolio";

export const maxDuration = 30;

const PRIVATE = { "Cache-Control": "private, no-store" };

export async function GET() {
  const id = (await cookies()).get(SESSION_COOKIE)?.value;
  const token = tokenOf(id);
  if (!token) return Response.json({ error: "Not connected" }, { status: 401, headers: PRIVATE });
  try {
    return Response.json(await loadPortfolio(token), { headers: PRIVATE });
  } catch (error) {
    if (error instanceof SignInEnded) {
      endSession(id);
      return Response.json({ error: "The sign-in has ended" }, { status: 401, headers: PRIVATE });
    }
    // The message holds Angel One's error code at most, never the access itself.
    console.error("Portfolio:", error instanceof Error ? error.message : "unknown error");
    return Response.json({ error: "Angel One did not answer" }, { status: 502, headers: PRIVATE });
  }
}
