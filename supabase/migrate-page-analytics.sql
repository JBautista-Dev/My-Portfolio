begin;

create table if not exists public.portfolio_daily_page_views (
  day date not null,
  path text not null,
  views bigint not null check (views > 0),
  primary key (day, path)
);

alter table public.portfolio_daily_page_views enable row level security;
revoke all on public.portfolio_daily_page_views from public, anon, authenticated;

create or replace function public.record_portfolio_page_view(page_path text) returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if page_path is null or char_length(page_path) > 106 then return; end if;
  if page_path not in ('/', '/about', '/blog') and not (
    left(page_path, 6) = '/blog/' and exists (
      select 1 from public.blog_posts
      where slug = substr(page_path, 7) and status = 'published' and published_at <= statement_timestamp()
    )
  ) then return; end if;

  insert into public.portfolio_daily_page_views as counters (day, path, views)
  values ((statement_timestamp() at time zone 'Asia/Manila')::date, page_path, 1)
  on conflict (day, path) do update set views = counters.views + 1;
end;
$$;

create or replace function public.portfolio_page_analytics(report_days integer) returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  today date := (statement_timestamp() at time zone 'Asia/Manila')::date;
  first_day date := today - case when report_days = 7 then 6 else 29 end;
begin
  if public.portfolio_admin_access() is distinct from 'admin' then return null; end if;

  return (
    with daily_views as (
      select day, sum(views) as views
      from public.portfolio_daily_page_views
      where day between first_day and today
      group by day
    ), days as (
      select first_day + n as day, coalesce(daily_views.views, 0) as views
      from pg_catalog.generate_series(0, today - first_day) as offsets(n)
      left join daily_views on daily_views.day = first_day + n
    ), public_pages(path, title) as (
      values ('/', 'Home'), ('/about', 'About'), ('/blog', 'Blog')
      union all
      select '/blog/' || slug, title from public.blog_posts
      where status = 'published' and published_at <= statement_timestamp()
    ), page_views as (
      select path, sum(views) as views
      from public.portfolio_daily_page_views
      where day between first_day and today
      group by path
    ), pages as (
      select coalesce(public_pages.path, page_views.path) as path, public_pages.title, coalesce(page_views.views, 0) as views
      from public_pages full join page_views using (path)
    )
    select pg_catalog.jsonb_build_object(
      'days', (select jsonb_agg(days order by day) from days),
      'pages', (select jsonb_agg(pages order by views desc, path) from pages)
    )
  );
end;
$$;

revoke all on function public.record_portfolio_page_view(text), public.portfolio_page_analytics(integer) from public, anon, authenticated;
grant execute on function public.record_portfolio_page_view(text) to anon;
grant execute on function public.portfolio_page_analytics(integer) to authenticated;

commit;
