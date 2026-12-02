begin;

insert into public.site_content (key, value, section, label)
values
  ('header.blog_menu_enabled', 'false', 'header', 'Show Blog in the public menu'),
  ('blog.redirect_home_when_hidden', 'false', 'blog', 'Redirect hidden blog to home')
on conflict (key) do nothing;

grant update (value) on public.site_content to authenticated;

drop policy if exists "Portfolio admins update the blog menu setting" on public.site_content;
drop policy if exists "Portfolio admins update blog visibility" on public.site_content;
create policy "Portfolio admins update blog visibility" on public.site_content
for update to authenticated
using (
  key in ('header.blog_menu_enabled', 'blog.redirect_home_when_hidden')
  and exists (select 1 from public.blog_admins)
)
with check (
  key in ('header.blog_menu_enabled', 'blog.redirect_home_when_hidden')
  and value in ('true', 'false')
  and exists (select 1 from public.blog_admins)
);

commit;
