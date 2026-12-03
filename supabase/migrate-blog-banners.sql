begin;

alter table public.blog_posts
  add column if not exists banner_url text check (char_length(banner_url) between 1 and 2048),
  add column if not exists banner_alt text not null default '' check (char_length(banner_alt) <= 200);

commit;
