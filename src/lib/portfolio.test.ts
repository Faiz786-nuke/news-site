import assert from "node:assert/strict";
import { test } from "node:test";
import { loginAddress, readAnswer, SignInEnded } from "./angel-one.ts";
import { endSession, isPrivate, nextMidnight, readToken, startSession, tokenOf } from "./broker-session.ts";
import { addUp, readHoldings, symbolsFor } from "./portfolio.ts";

const row = (more: object) => ({ tradingsymbol: "TATASTEEL-EQ", exchange: "NSE", quantity: 2, t1quantity: 0, averageprice: 111.87, ltp: 130.15, close: 129.6, ...more });

test("holdings are read, worked out and put largest first", () => {
  const [first, second] = readHoldings({ holdings: [row({}), row({ tradingsymbol: "SBIN-EQ", quantity: "8", averageprice: "573.1", ltp: "579.05", close: "570.5" })] });
  assert.equal(first.ticker, "SBIN");
  assert.equal(second.code, "TATASTEEL-EQ");
  assert.ok(Math.abs(second.profit! - 36.56) < 0.001);
  assert.ok(Math.abs(second.today! - 1.1) < 0.001);
});

test("rows that cannot be read are left out", () => {
  assert.equal(readHoldings({ holdings: [row({ quantity: 0 }), row({ ltp: null }), row({ tradingsymbol: undefined })] }).length, 0);
  assert.deepEqual(readHoldings(null), []);
  assert.deepEqual(readHoldings({ holdings: null }), []);
});

test("shares with no buying price count in value but not in profit", () => {
  const totals = addUp(readHoldings({ holdings: [row({ quantity: 10, averageprice: 100, ltp: 110, close: 100 }), row({ quantity: 1, averageprice: 0, ltp: 500, close: 500 })] }));
  assert.deepEqual(totals, { value: 1600, invested: 1000, profit: 100, profitPercent: 10, today: 100, todayPercent: (100 / 1500) * 100, noCost: 1 });
  assert.equal(addUp([]).profitPercent, null);
});

test("a hyphen that is part of the name survives", () => {
  assert.deepEqual(symbolsFor("BAJAJ-AUTO-EQ", "NSE"), ["BAJAJ-AUTO.NS", "BAJAJ-AUTO-EQ.NS"]);
  assert.deepEqual(symbolsFor("M&M", "BSE"), ["M&M.BO"]);
});

test("Angel One's refusals are caught even though it answers 200", () => {
  assert.throws(() => readAnswer({ success: false, message: "Invalid Token", errorCode: "AG8001", data: "" }), SignInEnded);
  assert.throws(() => readAnswer({ status: false, errorcode: "AB2001" }), (e) => !(e instanceof SignInEnded));
  assert.throws(() => readAnswer("<html>"));
  assert.equal(readAnswer({ status: false, errorcode: "AB1015" }), null);
  assert.deepEqual(readAnswer({ status: true, errorcode: "", data: { holdings: [] } }), { holdings: [] });
});

test("a sign-in ends at midnight in India", () => {
  assert.equal(new Date(nextMidnight(Date.parse("2026-12-30T10:00:00Z"))).toISOString(), "2026-12-30T18:30:00.000Z");
  assert.equal(new Date(nextMidnight(Date.parse("2026-12-30T18:30:00Z"))).toISOString(), "2026-12-31T18:30:00.000Z");
  const now = Date.parse("2026-12-30T18:00:00Z");
  const { id, seconds } = startSession("access", now);
  assert.equal(seconds, 1800);
  assert.equal(tokenOf(id, now + 1_799_000), "access");
  assert.equal(tokenOf(id, now + 1_800_000), null);
  assert.equal(tokenOf(id, now), null, "it is forgotten, not just refused");
});

test("disconnecting forgets the access, and a guessed id finds nothing", () => {
  const { id } = startSession("access");
  assert.equal(tokenOf("someone-else"), null);
  endSession(id);
  assert.equal(tokenOf(id), null);
});

test("access is accepted only in a plausible shape", () => {
  assert.equal(readToken("Bearer eyJhbGciOi.eyJzdWIiOi.c2lnbmF0dXJl"), "eyJhbGciOi.eyJzdWIiOi.c2lnbmF0dXJl");
  for (const bad of [null, "", "short", "has a space in the middle of it", "line\nbreak-line-break-line"]) assert.equal(readToken(bad), null);
});

test("connecting is refused over a plain network address", () => {
  for (const ok of ["http://localhost:3000", "http://127.0.0.1:3000", "http://[::1]:3000", "https://news.example"]) assert.ok(isPrivate(ok), ok);
  for (const bad of ["http://192.168.1.5:3000", "http://localhost.evil.example", "http://news.example", "nonsense"]) assert.ok(!isPrivate(bad), bad);
});

test("the sign-in address carries the key, the way back and the check", () => {
  const url = new URL(loginAddress("key&1", "http://localhost:3000/api/portfolio/callback", "abc"));
  assert.equal(url.host, "smartapi.angelone.in");
  assert.deepEqual(Object.fromEntries(url.searchParams), { api_key: "key&1", redirect_url: "http://localhost:3000/api/portfolio/callback", state: "abc" });
});
