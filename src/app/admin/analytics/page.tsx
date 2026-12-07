import Link from "next/link";
import { requireBlogAdmin } from "@/lib/admin-auth";
import type { PortfolioAnalytics } from "@/lib/portfolio-analytics";
import { buttonClass } from "../controls";

const numberFormat = new Intl.NumberFormat("en-PH");
const dateFormat = new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", timeZone: "UTC" });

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
        <h1 className="text-[22px] font-semibold tracking-[-0.01em]">Analytics</h1>
        <nav aria-label="Date range" className="flex flex-wrap gap-2">
          {[7, 30].map((days) => (
            <Link key={days} href={`/admin/analytics?days=${days}`} prefetch={false} scroll={false}
              aria-current={days === range ? "page" : undefined} className={`${buttonClass} aria-[current=page]:bg-surface-soft aria-[current=page]:text-accent-text`}>
              Last {days} days
            </Link>
          ))}
        </nav>
      </div>

      {data ? (
        <div className="mt-8 grid gap-6">
          <dl className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-[6px] border border-border-soft bg-panel-a px-5 py-4">
              <dt className="text-sm text-muted">Page views</dt>
              <dd className="mt-1 text-3xl font-semibold tabular-nums">{numberFormat.format(totalViews)}</dd>
            </div>
            <div className="rounded-[6px] border border-border-soft bg-panel-a px-5 py-4">
              <dt className="text-sm text-muted">Pages viewed</dt>
              <dd className="mt-1 text-3xl font-semibold tabular-nums">{numberFormat.format(pagesViewed)}</dd>
            </div>
          </dl>

          <section aria-labelledby="daily-views-heading" className="rounded-[6px] border border-border-soft bg-panel-a p-5 sm:p-7">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="daily-views-heading" className="text-xl font-semibold">Daily page views</h2>
              <p className="text-sm text-muted">Philippine time</p>
            </div>
            {totalViews > 0 ? (
              <>
                <div aria-hidden="true" className="mt-5 flex h-32 gap-px border-b border-border sm:h-40 sm:gap-1">
                  {data.days.map(({ day, views }) => (
                    <div key={day} className="flex min-w-0 flex-1 items-end" title={`${formatDate(day)} · ${numberFormat.format(views)} views`}>
                      <div className="w-full rounded-t-sm bg-accent" style={{ height: `${views / maxViews * 100}%` }} />
                    </div>
                  ))}
                </div>
                <div aria-hidden="true" className="mt-2 flex justify-between text-xs text-muted">
                  <span>{formatDate(data.days[0].day)}</span><span>{formatDate(data.days[data.days.length - 1].day)}</span>
                </div>
                <details className="mt-4 text-sm">
                  <summary className="cursor-pointer text-muted">Daily totals</summary>
                  <dl className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3">
                    {data.days.map(({ day, views }) => (
                      <div key={day} className="flex justify-between gap-2 border-b border-border-soft py-1">
                        <dt><time dateTime={day}>{formatDate(day)}</time></dt>
                        <dd className="font-mono tabular-nums">{numberFormat.format(views)}</dd>
                      </div>
                    ))}
                  </dl>
                </details>
              </>
            ) : <p className="mt-4 text-sm text-muted">No views recorded in this period.</p>}
          </section>

          <section aria-labelledby="page-views-heading" className="overflow-hidden rounded-[6px] border border-border-soft bg-panel-a">
            <h2 id="page-views-heading" className="px-5 py-4 text-xl font-semibold sm:px-7">Views by page</h2>
            <table className="w-full table-fixed text-sm" aria-labelledby="page-views-heading">
              <thead className="border-y border-border text-muted">
                <tr>
                  <th scope="col" className="px-5 py-2.5 text-left font-medium sm:px-7">Page</th>
                  <th scope="col" className="w-24 px-5 py-2.5 text-right font-medium sm:w-32 sm:px-7">Views</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.pages.map(({ path, title, views }) => (
                  <tr key={path}>
                    <th scope="row" className="px-5 py-3 text-left font-normal [overflow-wrap:anywhere] sm:px-7">
                      {title && <Link href={path} prefetch={false} className="block font-medium hover:text-accent-text hover:underline">{title}</Link>}
                      <span className="font-mono text-xs text-muted">{path}</span>
                    </th>
                    <td className="px-5 py-3 text-right font-mono tabular-nums sm:px-7">{numberFormat.format(views)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      ) : (
        <p role="status" className="mt-8 rounded-[6px] border border-border-soft bg-panel-a p-5 text-muted">
          {error?.code === "PGRST202" ? "Run supabase/migrate-page-analytics.sql in Supabase to enable analytics." : "Analytics could not be loaded. Try refreshing the page."}
        </p>
      )}
    </>
  );
}
