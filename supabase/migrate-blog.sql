begin;

create table public.blog_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100),
  title text not null check (char_length(btrim(title)) between 1 and 140),
  excerpt text not null default '' check (char_length(excerpt) <= 320),
  body text not null default '' check (char_length(body) <= 30000),
  status text not null default 'draft',
  scheduled_at timestamptz,
  published_at timestamptz,
  updated_at timestamptz not null default clock_timestamp(),
  constraint blog_posts_publication_state check (
    (status = 'draft' and scheduled_at is null and published_at is null)
    or (
      btrim(excerpt) <> '' and btrim(body) <> '' and (
        (status = 'scheduled' and scheduled_at is not null and published_at is null)
        or (status = 'published' and scheduled_at is null and published_at is not null)
      )
    )
  )
);

create index blog_posts_due on public.blog_posts (scheduled_at) where status = 'scheduled';
create index blog_posts_published on public.blog_posts (published_at desc) where status = 'published';

create function public.touch_blog_post() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = clock_timestamp();
  return new;
end;
$$;

create trigger touch_blog_post before update on public.blog_posts
for each row execute function public.touch_blog_post();

alter table public.blog_admins enable row level security;
alter table public.blog_posts enable row level security;

revoke all on public.blog_admins, public.blog_posts from public, anon, authenticated;
grant select on public.blog_admins to authenticated;
grant select on public.blog_posts to anon, authenticated;
grant insert, update on public.blog_posts to authenticated;

create policy "Read own blog admin membership" on public.blog_admins
for select to authenticated using (user_id = (select auth.uid()));

create policy "Visitors read published posts" on public.blog_posts
for select to anon, authenticated using (status = 'published' and published_at <= now());

create policy "Blog admins read posts" on public.blog_posts
for select to authenticated using (exists (select 1 from public.blog_admins));

create policy "Blog admins create posts" on public.blog_posts
for insert to authenticated with check (exists (select 1 from public.blog_admins));

create policy "Blog admins update posts" on public.blog_posts
for update to authenticated
using (exists (select 1 from public.blog_admins))
with check (exists (select 1 from public.blog_admins));

commit;
