// Vercel Web Analytics for the admin page. Server-only: the token must never reach the browser.
// The free (Hobby) plan only serves the latest 31 days, so a monthly snapshot builds longer history.

export type Totals = { visitors: number; pageviews: number };
export type Row = { key: string; visitors: number; pageviews: number };
export type MonthStat = { month: string; visitors: number; pageviews: number };
export type AnalyticsSummary = {
  allTime: Totals;
  last30: Totals;
  thisMonth: Totals;
  byDay: Row[];
  pages: Row[];
  referrers: Row[];
  countries: Row[];
  devices: Row[];
};

const API = "https://api.vercel.com/v1/query/web-analytics";
// Vercel project "ras" (not a secret; the token is).
export const RAS_PROJECT_ID = "prj_N7webYDmHeRyL51iqQ2gVUrhTkkr";
const DAY = 86_400_000;

// Month-to-date window (UTC). Always within the free plan's 31-day limit, so a daily
// snapshot of the current month is never refused; the last day's run is the month's total.
export function monthToDate(now: Date): { month: string; since: number; until: number } {
  const since = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1);
  const month = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  return { month, since, until: now.getTime() };
}

export function upsertMonth(
  history: MonthStat[],
  stat: MonthStat,
): MonthStat[] {
  return [stat, ...history.filter((m) => m.month !== stat.month)]
    .sort((a, b) => b.month.localeCompare(a.month))
    .slice(0, 24);
}

type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;

async function query(
  fetchFn: FetchFn,
  token: string,
  path: string,
  params: Record<string, string | number>,
) {
  const url = new URL(`${API}/${path}`);
  for (const [k, v] of Object.entries(params))
    url.searchParams.set(k, String(v));
  const res = await fetchFn(url.toString(), {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`vercel analytics ${res.status}`);
  return (await res.json()).data;
}

const toRows = (
  data: Record<string, unknown>[] | undefined,
  key: string,
): Row[] =>
  (data ?? []).map((d) => ({
    key:
      key === "timestamp"
        ? String(d.timestamp).slice(0, 10)
        : String(d[key] ?? ""),
    visitors: Number(d.visitors ?? 0),
    pageviews: Number(d.pageviews ?? 0),
  }));

export async function fetchAnalytics(
  token: string | undefined,
  projectId: string,
  now: Date,
  fetchFn: FetchFn = fetch,
): Promise<AnalyticsSummary | null> {
  if (!token) return null;
  const until = now.getTime();
  const since = until - 30 * DAY;
  const monthStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1);
  const base = { projectId };
  const window = { ...base, since, until };
  try {
    const [
      allTime,
      last30,
      thisMonth,
      byDay,
      pages,
      referrers,
      countries,
      devices,
    ] = await Promise.all([
      query(fetchFn, token, "visits/count", base),
      query(fetchFn, token, "visits/count", window),
      query(fetchFn, token, "visits/count", {
        ...base,
        since: monthStart,
        until,
      }),
      query(fetchFn, token, "visits/aggregate", { ...window, by: "day" }),
      query(fetchFn, token, "visits/aggregate", {
        ...window,
        by: "requestPath",
        limit: 10,
      }),
      query(fetchFn, token, "visits/aggregate", {
        ...window,
        by: "referrerHostname",
        limit: 8,
      }),
      query(fetchFn, token, "visits/aggregate", {
        ...window,
        by: "country",
        limit: 8,
      }),
      query(fetchFn, token, "visits/aggregate", {
        ...window,
        by: "deviceType",
      }),
    ]);
    return {
      allTime,
      last30,
      thisMonth,
      byDay: toRows(byDay, "timestamp"),
      pages: toRows(pages, "requestPath"),
      referrers: toRows(referrers, "referrerHostname"),
      countries: toRows(countries, "country"),
      devices: toRows(devices, "deviceType"),
    };
  } catch {
    return null;
  }
}
