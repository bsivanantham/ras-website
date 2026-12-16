import { test } from "node:test";
import assert from "node:assert/strict";
import { monthToDate, upsertMonth, fetchAnalytics } from "./analytics.ts";

test("monthToDate covers the 1st of the month (UTC) until now", () => {
  const now = new Date("2026-12-16T23:10:00Z");
  const r = monthToDate(now);
  assert.equal(r.month, "2026-12");
  assert.equal(r.since, Date.UTC(2026, 11, 1));
  assert.equal(r.until, now.getTime());
});

test("monthToDate on the last day of a 31-day month stays inside Vercel's 31-day window", () => {
  const now = new Date("2026-12-31T23:59:00Z");
  const r = monthToDate(now);
  assert.equal(r.month, "2026-12");
  assert.ok(r.until - r.since <= 31 * 86_400_000);
});

test("upsertMonth replaces the same month and keeps newest first, max 24", () => {
  const h = [{ month: "2026-10", visitors: 5, pageviews: 9 }];
  const out = upsertMonth(upsertMonth(h, { month: "2026-11", visitors: 1, pageviews: 2 }), { month: "2026-11", visitors: 7, pageviews: 8 });
  assert.deepEqual(out, [{ month: "2026-11", visitors: 7, pageviews: 8 }, { month: "2026-10", visitors: 5, pageviews: 9 }]);
  const many = Array.from({ length: 30 }, (_, i) => ({ month: `20${10 + i}-01`, visitors: i, pageviews: i }));
  assert.equal(many.reduce((acc, m) => upsertMonth(acc, m), [] as typeof many).length, 24);
});

test("fetchAnalytics returns null without a token and never calls fetch", async () => {
  let called = false;
  const r = await fetchAnalytics(undefined, "prj_x", new Date(), async () => { called = true; return new Response("{}"); });
  assert.equal(r, null);
  assert.equal(called, false);
});

test("fetchAnalytics combines the Vercel responses and sends the bearer token", async () => {
  const seen: string[] = [];
  const fake = async (url: string | URL | Request, init?: RequestInit) => {
    const u = new URL(String(url));
    seen.push(String((init?.headers as Record<string, string>).Authorization));
    const by = u.searchParams.get("by");
    const data = u.pathname.endsWith("/count")
      ? { visitors: 10, pageviews: 20 }
      : [{ [by ?? "x"]: "/", timestamp: "2026-12-01T00:00:00Z", visitors: 3, pageviews: 4 }];
    return new Response(JSON.stringify({ data }));
  };
  const r = await fetchAnalytics("tok", "prj_x", new Date("2026-12-16T00:00:00Z"), fake);
  assert.ok(r);
  assert.deepEqual(r.last30, { visitors: 10, pageviews: 20 });
  assert.equal(r.pages[0].key, "/");
  assert.equal(r.byDay[0].key, "2026-12-01");
  assert.ok(seen.every((h) => h === "Bearer tok"));
});

test("fetchAnalytics returns null when Vercel answers with an error", async () => {
  const r = await fetchAnalytics("tok", "prj_x", new Date(), async () => new Response(JSON.stringify({ error: { message: "nope" } }), { status: 403 }));
  assert.equal(r, null);
});
