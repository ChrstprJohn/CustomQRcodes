create schema brandqr_private;
revoke all on schema brandqr_private from public, anon, authenticated;

create table brandqr_private.scan_credentials (
  secret_hash text primary key check (secret_hash ~ '^[a-f0-9]{64}$')
);
revoke all on brandqr_private.scan_credentials from public, anon, authenticated;

create function public.resolve_and_record_qr_scan(p_slug text, p_visitor_key text, p_secret text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  scanned_code_id uuid;
  destination text;
begin
  if p_secret is null or p_secret !~ '^[a-f0-9]{64}$' or not exists (
    select 1 from brandqr_private.scan_credentials as credential
    where credential.secret_hash = encode(sha256(convert_to(p_secret, 'UTF8')), 'hex')
  ) then
    raise insufficient_privilege using message = 'Scan recording requires server authorization.';
  end if;

  select code.id, code.destination_url into scanned_code_id, destination
  from public.qr_codes as code where code.slug = p_slug;

  if found then
    insert into public.qr_scans (qr_code_id, visitor_key) values (scanned_code_id, p_visitor_key);
  end if;
  return destination;
end;
$$;

revoke all on function public.resolve_and_record_qr_scan(text, text, text) from public, anon, authenticated;
grant execute on function public.resolve_and_record_qr_scan(text, text, text) to anon;

create function public.get_qr_scan_counts(p_qr_id uuid)
returns table (total_scans bigint, unique_scanners bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select count(*), count(distinct scan.visitor_key)
  from public.qr_scans as scan
  where scan.qr_code_id = p_qr_id;
$$;

revoke all on function public.get_qr_scan_counts(uuid) from public, anon, authenticated;
grant execute on function public.get_qr_scan_counts(uuid) to authenticated;
