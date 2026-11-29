create table public.qr_codes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  slug text not null unique default left(replace(gen_random_uuid()::text, '-', ''), 16),
  name text not null check (btrim(name) <> ''),
  destination_url text not null check (destination_url ~* '^https?://[^[:space:]/?#]+[^[:space:]]*$'),
  artwork_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint qr_codes_slug_format check (slug ~ '^[0-9a-f]{16}$'),
  constraint qr_codes_artwork_path check (
    artwork_path like (owner_id::text || '/' || id::text || '/_%')
  )
);

create index qr_codes_owner_created_idx on public.qr_codes (owner_id, created_at desc);

create function public.set_qr_code_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke execute on function public.set_qr_code_updated_at() from public, anon, authenticated;

create trigger qr_codes_set_updated_at
before update on public.qr_codes
for each row execute function public.set_qr_code_updated_at();

create table public.qr_scans (
  id bigint generated always as identity primary key,
  qr_code_id uuid not null references public.qr_codes (id) on delete cascade,
  scanned_at timestamptz not null default now(),
  visitor_key text not null check (visitor_key ~ '^[0-9a-f]{64}$')
);

create index qr_scans_code_scanned_at_idx on public.qr_scans (qr_code_id, scanned_at desc);

alter table public.qr_codes enable row level security;
alter table public.qr_scans enable row level security;

revoke all on public.qr_codes, public.qr_scans from public, anon, authenticated;
grant select on public.qr_codes, public.qr_scans to authenticated;
grant insert (name, destination_url) on public.qr_codes to authenticated;
grant update (name, destination_url, artwork_path) on public.qr_codes to authenticated;
grant select on public.qr_codes to service_role;
grant insert on public.qr_scans to service_role;
grant usage on sequence public.qr_scans_id_seq to service_role;

create policy "Owners can read their QR codes"
on public.qr_codes for select to authenticated
using ((select auth.uid()) = owner_id);

create policy "Owners can create their QR codes"
on public.qr_codes for insert to authenticated
with check ((select auth.uid()) = owner_id);

create policy "Owners can update their QR codes"
on public.qr_codes for update to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);

create policy "Owners can read their QR scans"
on public.qr_scans for select to authenticated
using (exists (
  select 1 from public.qr_codes as code
  where code.id = qr_scans.qr_code_id and code.owner_id = (select auth.uid())
));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('qr-artwork', 'qr-artwork', false, 20971520, array['image/png', 'image/jpeg', 'image/webp']);

create policy "Owners can manage their QR artwork"
on storage.objects for all to authenticated
using (bucket_id = 'qr-artwork' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'qr-artwork' and (storage.foldername(name))[1] = (select auth.uid())::text);
