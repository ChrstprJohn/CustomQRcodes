alter table public.qr_codes alter column slug drop default;

create function public.assign_qr_slug_from_id()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.slug := left(replace(new.id::text, '-', ''), 16);
  return new;
end;
$$;

revoke execute on function public.assign_qr_slug_from_id() from public, anon, authenticated;

create trigger qr_codes_assign_slug
before insert on public.qr_codes
for each row when (new.slug is null)
execute function public.assign_qr_slug_from_id();
