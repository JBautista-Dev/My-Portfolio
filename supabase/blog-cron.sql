-- Enable the Cron integration in Supabase before running this file.
select cron.schedule(
  'publish-due-blog-posts',
  '* * * * *',
  $$
    update public.blog_posts
    set status = 'published', published_at = scheduled_at, scheduled_at = null
    where status = 'scheduled' and scheduled_at <= now();
  $$
);
