alter table public.qr_codes add column deleting boolean not null default false;

alter policy "Owners can update their QR codes" on public.qr_codes
using ((select auth.uid()) = owner_id and not deleting)
with check ((select auth.uid()) = owner_id and not deleting);

-- Lock the QR while a storage write is authorized, so it cannot start deleting mid-write.
create function public.can_write_qr_artwork(p_name text)
returns boolean
language sql
set search_path = ''
as $$
  select exists (
    select 1 from public.qr_codes as code
    where code.owner_id = (select auth.uid())
      and (storage.foldername(p_name))[2] = code.id::text
      and not code.deleting
    for share
  );
$$;

revoke all on function public.can_write_qr_artwork(text) from public, anon;
grant execute on function public.can_write_qr_artwork(text) to authenticated;

alter policy "Owners can manage their QR artwork" on storage.objects
with check (
  bucket_id = 'qr-artwork'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and public.can_write_qr_artwork(name)
);

create function public.begin_qr_deletion(p_qr_id uuid, p_confirmation text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_confirmation is distinct from 'DELETE' then
    raise invalid_parameter_value using message = 'Type DELETE to confirm.';
  end if;

  update public.qr_codes set deleting = true
  where id = p_qr_id and owner_id = (select auth.uid());
  return found;
end;
$$;

create function public.finish_qr_deletion(p_qr_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner uuid := auth.uid();
begin
  perform 1 from public.qr_codes
  where id = p_qr_id and owner_id = owner and deleting
  for update;
  if not found then
    return;
  end if;

  if exists (
    select 1 from storage.objects
    where bucket_id = 'qr-artwork' and name like (owner::text || '/' || p_qr_id::text || '/%')
  ) then
    raise check_violation using message = 'QR files must be removed before deleting the record.';
  end if;

  delete from public.qr_codes where id = p_qr_id and owner_id = owner;
end;
$$;

revoke all on function public.begin_qr_deletion(uuid, text), public.finish_qr_deletion(uuid) from public, anon;
grant execute on function public.begin_qr_deletion(uuid, text), public.finish_qr_deletion(uuid) to authenticated;

create or replace function public.resolve_qr_destination(p_slug text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select code.destination_url from public.qr_codes as code
  where code.slug = p_slug and not code.deleting;
$$;

create or replace function public.resolve_and_record_qr_scan(p_slug text, p_visitor_key text, p_secret text)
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
  from public.qr_codes as code where code.slug = p_slug and not code.deleting
  for share;

  if found then
    insert into public.qr_scans (qr_code_id, visitor_key) values (scanned_code_id, p_visitor_key);
  end if;
  return destination;
end;
$$;
