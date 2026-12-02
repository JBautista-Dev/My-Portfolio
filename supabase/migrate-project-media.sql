begin;

-- Run after migrate-blog.sql. The same admin accounts manage both sections.
alter table public.projects
  add column thumbnail text,
  add column updated_at timestamptz not null default clock_timestamp(),
  add column creation_id uuid unique;

create function public.touch_project() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = clock_timestamp();
  return new;
end;
$$;

create trigger touch_project before update on public.projects
for each row execute function public.touch_project();

grant select on public.projects to anon, authenticated;
grant insert, update on public.projects to authenticated;
grant usage on sequence public.projects_id_seq to authenticated;

create policy "Portfolio admins read projects" on public.projects
for select to authenticated using (exists (select 1 from public.blog_admins));

create policy "Portfolio admins create projects" on public.projects
for insert to authenticated with check (exists (select 1 from public.blog_admins));

create policy "Portfolio admins update projects" on public.projects
for update to authenticated
using (exists (select 1 from public.blog_admins))
with check (exists (select 1 from public.blog_admins));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio-media', 'portfolio-media', true, 4194304, array['image/jpeg', 'image/png', 'image/webp']);

create policy "Portfolio admins upload images" on storage.objects
for insert to authenticated
with check (bucket_id = 'portfolio-media' and exists (select 1 from public.blog_admins));

commit;
