begin;

alter table public.projects
  add column if not exists image_fit text not null default 'cover',
  add column if not exists image_position text not null default 'center',
  drop constraint if exists projects_image_fit_check,
  drop constraint if exists projects_image_position_check;

alter table public.projects
  add constraint projects_image_fit_check check (image_fit in ('cover', 'contain', 'fill', 'scale-down', 'none')),
  add constraint projects_image_position_check check (image_position in ('center', 'top', 'bottom', 'left', 'right'));

commit;
