begin;

delete from public.site_content where key = 'contact.email';

update public.site_content
set value = '#contact'
where key = 'header.cta_href' and lower(btrim(value)) like 'mailto:%';

commit;
