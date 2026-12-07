import Link from "next/link";
import { requireBlogAdmin } from "@/lib/admin-auth";
import type { PortfolioAnalytics } from "@/lib/portfolio-analytics";
import { buttonClass } from "../controls";

const numberFormat = new Intl.NumberFormat("en-PH");
const dateFormat = new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", timeZone: "UTC" });

function linePath(days: { views: number }[], max: number) {
  const step = days.length > 1 ? 1000 / (days.length - 1) : 0;
  return days.map(({ views }, i) => `${i ? "L" : "M"}${(i * step).toFixed(1)} ${(200 - views / max * 190).toFixed(1)}`).join(" ");
}

function formatDate(day: string) {
  return dateFormat.format(new Date(`${day}T00:00:00Z`));
}

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const client = await requireBlogAdmin();
  const range = (await searchParams).days === "7" ? 7 : 30;
  const { data: report, error } = await client.rpc("portfolio_page_analytics", { report_days: range });
  if (error && error.code !== "PGRST202") console.error("Could not load portfolio analytics:", error.code);

  const data: PortfolioAnalytics | null = Array.isArray(report?.days) && Array.isArray(report?.pages) ? report : null;
  const totalViews = data?.days.reduce((sum, day) => sum + day.views, 0) ?? 0;
  const pagesViewed = data?.pages.filter((page) => page.views > 0).length ?? 0;
  const maxViews = Math.max(1, ...(data?.days.map((day) => day.views) ?? []));

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-dim">/admin/analytics</p>
          <h1 className="text-[22px] font-semibold tracking-[-0.01em]">Analytics</h1>
        </div>
        <nav aria-label="Date range" className="flex overflow-hidden rounded-[5px] border border-border-strong">
          {[7, 30].map((days) => (
            <Link key={days} href={`/admin/analytics?days=${days}`} prefetch={false} scroll={false}
              aria-current={days === range ? "page" : undefined} className="inline-flex min-h-11 items-center px-3 text-[13px] text-muted transition-colors not-first:border-l not-first:border-border-strong hover:text-text aria-[current=page]:bg-surface-soft aria-[current=page]:font-semibold aria-[current=page]:text-text sm:min-h-8">
              Last {days} days
            </Link>
          ))}
        </nav>
      </div>

      {data ? (
        <div className="mt-8 grid gap-6">
          <section aria-labelledby="daily-views-heading" className="rounded-[6px] border border-border bg-panel-a p-5">
            <dl className="flex flex-wrap gap-x-10 gap-y-3">
              <div>
                <dt className="font-mono text-xs text-dim">page views</dt>
                <dd className="text-[32px] leading-tight font-semibold tracking-[-0.02em] tabular-nums">{numberFormat.format(totalViews)}</dd>
              </div>
              <div>
                <dt className="font-mono text-xs text-dim">pages viewed</dt>
                <dd className="text-[32px] leading-tight font-semibold tracking-[-0.02em] tabular-nums">{numberFormat.format(pagesViewed)}</dd>
              </div>
              <p className="self-end font-mono text-xs text-dim sm:ml-auto">last {range} days · Philippine time</p>
            </dl>
            <h2 id="daily-views-heading" className="sr-only">Daily page views</h2>
            {totalViews > 0 ? (
              <>
                <svg aria-hidden="true" viewBox="0 0 1000 200" preserveAspectRatio="none" className="mt-5 block h-40 w-full overflow-visible border-b border-border-strong sm:h-52">
                  {[0, 1, 2].map((i) => <line key={i} x1="0" x2="1000" y1={i * 66 + 2} y2={i * 66 + 2} stroke="var(--border)" vectorEffect="non-scaling-stroke" />)}
                  <path d={`${linePath(data.days, maxViews)} L1000 200 L0 200 Z`} fill="var(--accent)" fillOpacity="0.08" />
                  <path d={linePath(data.days, maxViews)} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                </svg>
                <div aria-hidden="true" className="mt-2 flex justify-between font-mono text-xs text-dim">
                  <span>{formatDate(data.days[0].day)}</span><span>{formatDate(data.days[data.days.length - 1].day)}</span>
                </div>
                <details className="mt-4 text-sm">
                  <summary className="inline-flex min-h-11 cursor-pointer items-center text-muted sm:min-h-8">Show daily totals</summary>
                  <dl className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3">
                    {data.days.map(({ day, views }) => (
                      <div key={day} className="flex justify-between gap-2 border-b border-border py-1">
                        <dt><time dateTime={day}>{formatDate(day)}</time></dt>
                        <dd className="font-mono tabular-nums">{numberFormat.format(views)}</dd>
                      </div>
                    ))}
                  </dl>
                </details>
              </>
            ) : (
              <div className="mt-6 flex flex-col items-start gap-3 border-t border-border pt-6">
                <p className="text-muted">No views recorded in this period.</p>
                {range === 7 && <Link href="/admin/analytics?days=30" prefetch={false} scroll={false} className={buttonClass}>View last 30 days</Link>}
              </div>
            )}
          </section>

          <section aria-labelledby="page-views-heading" className="overflow-hidden rounded-[6px] border border-border bg-panel-a">
            <h2 id="page-views-heading" className="px-4 py-2.5 text-sm font-semibold">Views by page</h2>
            <table className="w-full table-fixed text-sm" aria-labelledby="page-views-heading">
              <thead className="border-y border-border font-mono text-xs text-dim">
                <tr>
                  <th scope="col" className="px-4 py-2 text-left font-normal">Page</th>
                  <th scope="col" className="w-24 px-4 py-2 text-right font-normal sm:w-32">Views</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.pages.map(({ path, title, views }) => (
                  <tr key={path}>
                    <th scope="row" className="px-4 py-2 text-left font-normal [overflow-wrap:anywhere]">
                      {title && <Link href={path} prefetch={false} className="block font-medium hover:text-accent-text hover:underline">{title}</Link>}
                      <span className="font-mono text-xs text-muted">{path}</span>
                    </th>
                    <td className="px-4 py-2 text-right font-mono tabular-nums">{numberFormat.format(views)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      ) : (
        <p role="status" className="mt-8 rounded-[6px] border border-border bg-panel-a p-5 text-muted">
          {error?.code === "PGRST202" ? "Run supabase/migrate-page-analytics.sql in Supabase to enable analytics." : "Analytics could not be loaded. Try refreshing the page."}
        </p>
      )}
    </>
  );
}
