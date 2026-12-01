grant insert (id) on public.qr_codes to authenticated;

create function public.resolve_qr_destination(p_slug text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select code.destination_url from public.qr_codes as code where code.slug = p_slug;
$$;

revoke all on function public.resolve_qr_destination(text) from public, anon, authenticated;
grant execute on function public.resolve_qr_destination(text) to anon;
