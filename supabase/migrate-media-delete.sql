begin;

-- Run after migrate-media-library.sql and migrate-admin-setup.sql.
drop policy if exists "Portfolio admins delete images" on storage.objects;
create policy "Portfolio admins delete images" on storage.objects
for delete to authenticated
using (
  bucket_id = 'portfolio-media'
  and name ~ '^([a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}|sha256-[a-f0-9]{64})[.](jpg|png|webp)$'
  and (select public.portfolio_admin_access()) = 'admin'
);

commit;
