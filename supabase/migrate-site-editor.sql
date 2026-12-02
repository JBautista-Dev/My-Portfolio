begin;

grant insert, update on public.site_content to authenticated;

drop policy if exists "Portfolio admins create site content" on public.site_content;
create policy "Portfolio admins create site content" on public.site_content
for insert to authenticated with check (
  key ~ '^(header|hero|about|projects|work|contact|footer|blog|seo)\.[a-z][a-z0-9_]*$'
  and key not in ('header.blog_menu_enabled', 'blog.redirect_home_when_hidden')
  and exists (select 1 from public.blog_admins)
);

drop policy if exists "Portfolio admins update site content" on public.site_content;
create policy "Portfolio admins update site content" on public.site_content
for update to authenticated
using (
  key ~ '^(header|hero|about|projects|work|contact|footer|blog|seo)\.[a-z][a-z0-9_]*$'
  and key not in ('header.blog_menu_enabled', 'blog.redirect_home_when_hidden')
  and exists (select 1 from public.blog_admins)
)
with check (
  key ~ '^(header|hero|about|projects|work|contact|footer|blog|seo)\.[a-z][a-z0-9_]*$'
  and key not in ('header.blog_menu_enabled', 'blog.redirect_home_when_hidden')
  and exists (select 1 from public.blog_admins)
);

create or replace function public.save_site_collection(collection text, expected jsonb, entries jsonb)
returns boolean
language plpgsql security definer
set search_path = ''
as $$
declare
  editable_columns text[];
  columns_sql text;
  values_sql text;
  current_entries jsonb;
begin
  if not exists (
    select 1 from public.blog_admins where user_id = (select auth.uid()) and activated_at is not null
  ) then
    raise insufficient_privilege;
  end if;

  editable_columns := case collection
    when 'skills' then array['name', 'category']
    when 'marquee_items' then array['label']
    when 'nav_links' then array['label', 'href']
    when 'social_links' then array['label', 'href']
  end;
  if editable_columns is null or jsonb_typeof(entries) is distinct from 'array' then
    raise invalid_parameter_value;
  end if;
  if jsonb_array_length(entries) > 200 then raise invalid_parameter_value; end if;

  -- Serialize competing saves and check the displayed snapshot before writing.
  execute format('lock table public.%I in share row exclusive mode', collection);
  execute format(
    'select coalesce(jsonb_agg(to_jsonb(item) - ''sort_order'' order by item.sort_order, item.id), ''[]''::jsonb) from public.%I as item',
    collection
  ) into current_entries;
  if current_entries is distinct from expected then return false; end if;

  if exists (
    select 1 from jsonb_array_elements(entries) entry
    where entry->>'id' is not null and not exists (
      select 1 from jsonb_array_elements(current_entries) current_entry
      where current_entry->>'id' = entry->>'id'
    )
  ) or exists (
    select 1 from jsonb_array_elements(entries) entry where entry->>'id' is not null
    group by entry->>'id' having count(*) > 1
  ) then
    raise invalid_parameter_value;
  end if;

  select string_agg(format('%I', col), ', '), string_agg(format('(submitted.item).%I', col), ', ')
  into columns_sql, values_sql
  from unnest(editable_columns) col;

  execute format(
    'delete from public.%I where id not in (
       select (entry->>''id'')::bigint from jsonb_array_elements($1) entry where entry->>''id'' is not null
     )', collection
  ) using entries;

  execute format(
    'with submitted as (
       select jsonb_populate_record(null::public.%1$I, entry) as item, position::int as position
       from jsonb_array_elements($1) with ordinality as input(entry, position)
     )
     update public.%1$I target set (%2$s, sort_order) = (%3$s, submitted.position)
     from submitted where target.id = (submitted.item).id',
    collection, columns_sql, values_sql
  ) using entries;

  execute format(
    'with submitted as (
       select jsonb_populate_record(null::public.%1$I, entry) as item, position::int as position
       from jsonb_array_elements($1) with ordinality as input(entry, position)
     )
     insert into public.%1$I (%2$s, sort_order)
     select %3$s, submitted.position from submitted where (submitted.item).id is null order by submitted.position',
    collection, columns_sql, values_sql
  ) using entries;

  insert into public.site_content (key, value, section, label)
  values ('cms.' || collection, 'true', 'cms', 'List managed in the admin dashboard')
  on conflict (key) do update set value = excluded.value;
  return true;
end;
$$;

revoke all on function public.save_site_collection(text, jsonb, jsonb) from public, anon;
grant execute on function public.save_site_collection(text, jsonb, jsonb) to authenticated;

commit;
