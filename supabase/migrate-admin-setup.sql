begin;

alter table public.blog_admins
  add column if not exists activated_at timestamptz,
  add column if not exists setup_code_hash bytea check (octet_length(setup_code_hash) = 32);

revoke select on public.blog_admins from authenticated;
grant select (user_id) on public.blog_admins to authenticated;

-- All existing content and storage policies read membership through this policy.
alter policy "Read own blog admin membership" on public.blog_admins
using (user_id = (select auth.uid()) and activated_at is not null);

create or replace function public.portfolio_admin_access() returns text
language sql stable security definer
set search_path = ''
as $$
  select coalesce((
    select case
      when activated_at is not null then 'admin'
      when setup_code_hash is not null then 'setup-required'
      else 'setup-unconfigured'
    end
    from public.blog_admins
    where user_id = (select auth.uid())
  ), 'denied');
$$;

create or replace function public.activate_portfolio_admin(setup_code text) returns boolean
language plpgsql security definer
set search_path = ''
as $$
begin
  if setup_code is null or octet_length(setup_code) <> 32 or setup_code !~ '^[0-9a-fA-F]{32}$' then
    return false;
  end if;

  update public.blog_admins
  set activated_at = clock_timestamp(), setup_code_hash = null
  where user_id = (select auth.uid())
    and activated_at is null
    and setup_code_hash = pg_catalog.sha256(pg_catalog.convert_to(pg_catalog.lower(setup_code), 'UTF8'));

  return found;
end;
$$;

revoke all on function public.portfolio_admin_access(), public.activate_portfolio_admin(text) from public, anon;
grant execute on function public.portfolio_admin_access(), public.activate_portfolio_admin(text) to authenticated;

commit;
