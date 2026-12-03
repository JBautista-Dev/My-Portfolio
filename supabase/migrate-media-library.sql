begin;

-- Run after migrate-project-media.sql and migrate-admin-setup.sql.
drop policy if exists "Portfolio admins list images" on storage.objects;
create policy "Portfolio admins list images" on storage.objects
for select to authenticated
using (bucket_id = 'portfolio-media' and (select public.portfolio_admin_access()) = 'admin');

commit;
