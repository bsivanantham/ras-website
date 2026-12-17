import { NextRequest, NextResponse } from "next/server";
import { getAnalyticsHistory, setAnalyticsHistory } from "@/lib/kv";
import { monthToDate, upsertMonth, RAS_PROJECT_ID } from "@/lib/analytics";

// Runs daily (vercel.json) and saves the current month-to-date totals, because the free
// Vercel plan only keeps 31 days. Vercel sends `Authorization: Bearer $CRON_SECRET`.
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const token = process.env.VERCEL_ANALYTICS_TOKEN;
  if (!token) return NextResponse.json({ error: "VERCEL_ANALYTICS_TOKEN not set" }, { status: 500 });

  const { month, since, until } = monthToDate(new Date());
  const url = new URL("https://api.vercel.com/v1/query/web-analytics/visits/count");
  url.searchParams.set("projectId", RAS_PROJECT_ID);
  url.searchParams.set("since", String(since));
  url.searchParams.set("until", String(until));
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!res.ok) return NextResponse.json({ error: `Vercel analytics ${res.status}` }, { status: 502 });
  const { data } = (await res.json()) as { data: { visitors: number; pageviews: number } };

  const history = upsertMonth((await getAnalyticsHistory()) ?? [], { month, visitors: data.visitors, pageviews: data.pageviews });
  await setAnalyticsHistory(history);
  return NextResponse.json({ ok: true, month, ...data });
}
