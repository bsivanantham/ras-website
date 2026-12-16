import { auth, currentUser, clerkClient } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { fetchAnalytics, RAS_PROJECT_ID, type Row } from "@/lib/analytics";
import { getAnalyticsHistory } from "@/lib/kv";

export const dynamic = "force-dynamic";

const countryName = new Intl.DisplayNames(["en"], { type: "region" });
const label = {
  page: (k: string) => k || "(other)",
  referrer: (k: string) => k || "Direct — WhatsApp, shared links, typed",
  country: (k: string) =>
    k && k !== "Others" ? (countryName.of(k) ?? k) : "Other countries",
  device: (k: string) => (k ? k[0].toUpperCase() + k.slice(1) : "Other"),
};
const monthName = (m: string) =>
  new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

async function membersSignedUp(): Promise<number | null> {
  try {
    return await (await clerkClient()).users.getCount();
  } catch {
    return null;
  }
}

function Kpi({
  value,
  text,
}: Readonly<{ value: number | string; text: string }>) {
  return (
    <div className="bg-white rounded-2xl p-4 border border-[#0D3572]/10">
      <p className="text-2xl sm:text-3xl font-bold text-[#0D3572]">{value}</p>
      <p className="text-xs text-gray-500 mt-1">{text}</p>
    </div>
  );
}

function Table({
  title,
  rows,
  name,
}: Readonly<{ title: string; rows: Row[]; name: (k: string) => string }>) {
  return (
    <div className="bg-white rounded-2xl p-4 border border-[#0D3572]/10">
      <h3 className="text-sm font-bold text-[#0D3572] mb-2">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-xs text-gray-400">No data yet.</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-gray-500">
              <th className="text-left font-medium py-1">&nbsp;</th>
              <th className="text-right font-medium py-1 w-20">Visitors</th>
              <th className="text-right font-medium py-1 w-20">Views</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="border-t border-gray-100">
                <td className="py-1.5 pr-2 break-all">{name(r.key)}</td>
                <td className="py-1.5 text-right">{r.visitors}</td>
                <td className="py-1.5 text-right">{r.pageviews}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default async function AdminAnalyticsPage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");
  const user = await currentUser();
  if (!isAdmin(user)) redirect("/member");

  const [a, history, members] = await Promise.all([
    fetchAnalytics(
      process.env.VERCEL_ANALYTICS_TOKEN,
      RAS_PROJECT_ID,
      new Date(),
    ),
    getAnalyticsHistory(),
    membersSignedUp(),
  ]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-[#0D3572]">Website Analytics</h1>
        <p className="text-sm text-gray-500">
          Live from Vercel Web Analytics. Only super admins can see this page.
        </p>
      </div>

      {!a ? (
        <div className="bg-white rounded-2xl p-6 border border-amber-200 text-sm text-gray-700">
          Analytics can&apos;t be loaded right now. Check that{" "}
          <code>VERCEL_ANALYTICS_TOKEN</code> is set in the Vercel project and
          hasn&apos;t expired. Meanwhile the same numbers are on vercel.com →
          ras → Analytics.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Kpi value={a.last30.visitors} text="Visitors · last 30 days" />
            <Kpi value={a.last30.pageviews} text="Page views · last 30 days" />
            <Kpi
              value={a.allTime.visitors}
              text={`Visitors since 16 May 2026 · ${a.allTime.pageviews} page views`}
            />
            <Kpi value={members ?? "—"} text="Member accounts signed up" />
          </div>

          <div className="bg-white rounded-2xl p-4 border border-[#0D3572]/10">
            <h3 className="text-sm font-bold text-[#0D3572] mb-3">
              Page views per day · last 30 days
            </h3>
            <div
              className="flex items-end gap-[3px] h-32"
              role="img"
              aria-label="Page views per day, last 30 days"
            >
              {a.byDay.map((d) => {
                const max = Math.max(1, ...a.byDay.map((x) => x.pageviews));
                return (
                  <div
                    key={d.key}
                    title={`${d.key}: ${d.visitors} visitors, ${d.pageviews} page views`}
                    className="flex-1 bg-[#0D3572] hover:bg-[#C9A227] rounded-t min-h-[2px]"
                    style={{
                      height: `${Math.max(2, (d.pageviews / max) * 100)}%`,
                    }}
                  />
                );
              })}
            </div>
            <p className="text-xs text-gray-400 mt-2">
              Hover a bar for the day. The free Vercel plan keeps 31 days; the
              monthly history below keeps the rest.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Table title="Top pages" rows={a.pages} name={label.page} />
            <Table
              title="Where visitors came from"
              rows={a.referrers}
              name={label.referrer}
            />
            <Table title="Countries" rows={a.countries} name={label.country} />
            <Table title="Devices" rows={a.devices} name={label.device} />
          </div>
        </>
      )}

      <div className="bg-white rounded-2xl p-4 border border-[#0D3572]/10">
        <h3 className="text-sm font-bold text-[#0D3572] mb-2">
          Monthly history
        </h3>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-gray-500">
              <th className="text-left font-medium py-1">Month</th>
              <th className="text-right font-medium py-1 w-20">Visitors</th>
              <th className="text-right font-medium py-1 w-20">Views</th>
            </tr>
          </thead>
          <tbody>
            {a && (
              <tr className="border-t border-gray-100">
                <td className="py-1.5">
                  {monthName(new Date().toISOString().slice(0, 7))} (so far)
                </td>
                <td className="py-1.5 text-right">{a.thisMonth.visitors}</td>
                <td className="py-1.5 text-right">{a.thisMonth.pageviews}</td>
              </tr>
            )}
            {(history ?? []).filter((m) => m.month !== new Date().toISOString().slice(0, 7)).map((m) => (
              <tr key={m.month} className="border-t border-gray-100">
                <td className="py-1.5">{monthName(m.month)}</td>
                <td className="py-1.5 text-right">{m.visitors}</td>
                <td className="py-1.5 text-right">{m.pageviews}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-xs text-gray-400 mt-2">
          Each month is saved automatically on the 1st, so the history grows to
          12 months and beyond.
        </p>
      </div>
    </div>
  );
}
