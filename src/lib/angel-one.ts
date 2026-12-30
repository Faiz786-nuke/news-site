/** Reads holdings from Angel One's SmartAPI. Nothing here can place, change or cancel an order. */
import { networkInterfaces } from "node:os";

const LOGIN = "https://smartapi.angelone.in/publisher-login";
const API = "https://apiconnect.angelone.in/rest/secure/angelbroking";

export const angelKey = () => process.env.ANGEL_ONE_API_KEY?.trim() || null;

export function loginAddress(key: string, back: string, state: string): string {
  return `${LOGIN}?${new URLSearchParams({ api_key: key, redirect_url: back, state })}`;
}

/** The sign-in has ended, so the person has to connect again. */
export class SignInEnded extends Error {}

const ENDED = new Set(["AG8001", "AG8002", "AG8003", "AB8050", "AB8051", "AB1010", "AB1011"]);
const NO_HOLDINGS = "AB1015";

/** Angel One answers 200 even when it refuses, so the code in the body decides. */
export function readAnswer(body: unknown): unknown {
  const b = (body ?? {}) as { status?: unknown; success?: unknown; errorcode?: string; errorCode?: string; data?: unknown };
  const code = b.errorcode || b.errorCode || "";
  if (ENDED.has(code)) throw new SignInEnded(code);
  if (code === NO_HOLDINGS) return null;
  if (code || !(b.status === true || b.success === true)) throw new Error(`Angel One refused: ${code || "no reason given"}`);
  return b.data ?? null;
}

/** Angel One requires each request to say which computer it comes from. */
function computer() {
  const own = Object.values(networkInterfaces()).flat().find((n) => n && !n.internal && n.family === "IPv4");
  const local = own?.address ?? "127.0.0.1";
  return {
    "X-ClientLocalIP": local,
    "X-ClientPublicIP": process.env.ANGEL_ONE_PUBLIC_IP?.trim() || local,
    "X-MACAddress": own?.mac ?? "00:00:00:00:00:00",
  };
}

async function ask(path: string, token: string, body?: object): Promise<unknown> {
  const key = angelKey();
  if (!key) throw new Error("No Angel One key");
  const res = await fetch(`${API}/${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${token}`, "X-PrivateKey": key, "X-UserType": "USER", "X-SourceID": "WEB",
      Accept: "application/json", "Content-Type": "application/json", ...computer(),
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
    redirect: "error",
  });
  if (res.status === 401) throw new SignInEnded("401");
  if (!res.ok) throw new Error(`Angel One answered ${res.status}`);
  return readAnswer(await res.json());
}

export const askHoldings = (token: string) => ask("portfolio/v1/getAllHolding", token);

/** Ends the sign-in at Angel One too, which needs the client code. */
export async function signOut(token: string): Promise<void> {
  const profile = (await ask("user/v1/getProfile", token)) as { clientcode?: string } | null;
  if (profile?.clientcode) await ask("user/v1/logout", token, { clientcode: profile.clientcode });
}
