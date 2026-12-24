-- MARKET INMOBILIARIO
-- Esquema inicial aislado. Los datos personales de compradores nunca son públicos.
-- Las propiedades no se exponen mediante SELECT anónimo: se entregarán después de registrar la solicitud.

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table if not exists public.market_advisors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  display_name text not null,
  region text,
  specialties text[] not null default '{}',
  profile_url text,
  catalog_path text not null unique,
  is_connected boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.market_user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'advisor')),
  advisor_id uuid references public.market_advisors(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint market_user_roles_advisor_link check (
    (role = 'admin' and advisor_id is null) or
    (role = 'advisor' and advisor_id is not null)
  )
);

create table if not exists public.market_properties (
  id uuid primary key default gen_random_uuid(),
  advisor_id uuid not null references public.market_advisors(id) on delete restrict,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  property_type text not null,
  operation text not null,
  city text not null,
  state text not null,
  zone text,
  price_amount numeric(14,2) check (price_amount is null or price_amount >= 0),
  currency text not null default 'MXN',
  bedrooms smallint check (bedrooms is null or bedrooms >= 0),
  bathrooms smallint check (bathrooms is null or bathrooms >= 0),
  levels smallint check (levels is null or levels >= 0),
  accepted_credits text[] not null default '{}',
  description text,
  features text[] not null default '{}',
  image_paths text[] not null default '{}',
  source_path text,
  status text not null default 'draft'
    check (status in ('draft', 'published', 'paused', 'sold', 'rented')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (advisor_id, slug)
);

create table if not exists public.market_buyer_requests (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (length(trim(full_name)) between 2 and 160),
  phone text not null check (length(trim(phone)) between 7 and 40),
  email text not null check (length(trim(email)) between 5 and 254),
  property_types text[] not null
    check (cardinality(property_types) between 1 and 2),
  location text not null check (length(trim(location)) between 2 and 240),
  objective text not null check (length(trim(objective)) between 2 and 120),
  bedrooms smallint check (bedrooms is null or bedrooms >= 0),
  bathrooms smallint check (bathrooms is null or bathrooms >= 0),
  levels smallint check (levels is null or levels >= 0),
  needs text,
  budget_text text,
  credit_type text,
  purchase_stage text,
  notifications_consent boolean not null default false,
  status text not null default 'new'
    check (status in ('new', 'contacted', 'qualified', 'closed', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.market_matches (
  id uuid primary key default gen_random_uuid(),
  buyer_request_id uuid not null references public.market_buyer_requests(id) on delete cascade,
  property_id uuid not null references public.market_properties(id) on delete cascade,
  match_type text not null check (match_type in ('exact', 'similar')),
  score numeric(5,2) check (score is null or score between 0 and 100),
  reasons text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (buyer_request_id, property_id)
);

create index if not exists market_properties_search_idx
  on public.market_properties (status, property_type, operation, city, state);
create index if not exists market_properties_price_idx
  on public.market_properties (price_amount)
  where status = 'published';
create index if not exists market_properties_advisor_idx
  on public.market_properties (advisor_id, status);
create index if not exists market_buyer_requests_created_idx
  on public.market_buyer_requests (created_at desc);
create index if not exists market_matches_request_idx
  on public.market_matches (buyer_request_id, match_type, score desc);
create index if not exists market_matches_property_idx
  on public.market_matches (property_id);
create index if not exists market_user_roles_advisor_idx
  on public.market_user_roles (advisor_id)
  where advisor_id is not null;

create or replace function private.market_is_admin()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1
    from public.market_user_roles r
    where r.user_id = auth.uid()
      and r.role = 'admin'
  );
$$;

create or replace function private.market_owns_advisor(p_advisor_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1
    from public.market_advisors a
    where a.id = p_advisor_id
      and a.user_id = auth.uid()
  );
$$;

create or replace function private.market_set_updated_at()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

revoke all on function private.market_is_admin() from public, anon;
revoke all on function private.market_owns_advisor(uuid) from public, anon;
grant execute on function private.market_is_admin() to authenticated;
grant execute on function private.market_owns_advisor(uuid) to authenticated;

drop trigger if exists market_advisors_set_updated_at on public.market_advisors;
create trigger market_advisors_set_updated_at
before update on public.market_advisors
for each row execute function private.market_set_updated_at();

drop trigger if exists market_properties_set_updated_at on public.market_properties;
create trigger market_properties_set_updated_at
before update on public.market_properties
for each row execute function private.market_set_updated_at();

drop trigger if exists market_buyer_requests_set_updated_at on public.market_buyer_requests;
create trigger market_buyer_requests_set_updated_at
before update on public.market_buyer_requests
for each row execute function private.market_set_updated_at();

alter table public.market_advisors enable row level security;
alter table public.market_user_roles enable row level security;
alter table public.market_properties enable row level security;
alter table public.market_buyer_requests enable row level security;
alter table public.market_matches enable row level security;

drop policy if exists market_advisors_public_read on public.market_advisors;
create policy market_advisors_public_read
on public.market_advisors for select to anon
using (is_connected = true);

drop policy if exists market_advisors_authenticated_read on public.market_advisors;
create policy market_advisors_authenticated_read
on public.market_advisors for select to authenticated
using (
  is_connected = true
  or user_id = (select auth.uid())
  or private.market_is_admin()
);

drop policy if exists market_advisors_owner_update on public.market_advisors;
drop policy if exists market_advisors_admin_all on public.market_advisors;
create policy market_advisors_update_owner_or_admin
on public.market_advisors for update to authenticated
using (user_id = (select auth.uid()) or private.market_is_admin())
with check (user_id = (select auth.uid()) or private.market_is_admin());

drop policy if exists market_advisors_admin_insert on public.market_advisors;
create policy market_advisors_admin_insert
on public.market_advisors for insert to authenticated
with check (private.market_is_admin());

drop policy if exists market_advisors_admin_delete on public.market_advisors;
create policy market_advisors_admin_delete
on public.market_advisors for delete to authenticated
using (private.market_is_admin());

drop policy if exists market_user_roles_read_self_or_admin on public.market_user_roles;
create policy market_user_roles_read_self_or_admin
on public.market_user_roles for select to authenticated
using (user_id = (select auth.uid()) or private.market_is_admin());

drop policy if exists market_properties_read_owner_or_admin on public.market_properties;
create policy market_properties_read_owner_or_admin
on public.market_properties for select to authenticated
using (private.market_is_admin() or private.market_owns_advisor(advisor_id));

drop policy if exists market_properties_insert_owner_or_admin on public.market_properties;
create policy market_properties_insert_owner_or_admin
on public.market_properties for insert to authenticated
with check (private.market_is_admin() or private.market_owns_advisor(advisor_id));

drop policy if exists market_properties_update_owner_or_admin on public.market_properties;
create policy market_properties_update_owner_or_admin
on public.market_properties for update to authenticated
using (private.market_is_admin() or private.market_owns_advisor(advisor_id))
with check (private.market_is_admin() or private.market_owns_advisor(advisor_id));

drop policy if exists market_properties_delete_owner_or_admin on public.market_properties;
create policy market_properties_delete_owner_or_admin
on public.market_properties for delete to authenticated
using (private.market_is_admin() or private.market_owns_advisor(advisor_id));

drop policy if exists market_buyer_requests_admin_only on public.market_buyer_requests;
create policy market_buyer_requests_admin_only
on public.market_buyer_requests for all to authenticated
using (private.market_is_admin())
with check (private.market_is_admin());

drop policy if exists market_matches_admin_only on public.market_matches;
create policy market_matches_admin_only
on public.market_matches for all to authenticated
using (private.market_is_admin())
with check (private.market_is_admin());

revoke all on public.market_advisors from public, anon, authenticated;
revoke all on public.market_user_roles from public, anon, authenticated;
revoke all on public.market_properties from public, anon, authenticated;
revoke all on public.market_buyer_requests from public, anon, authenticated;
revoke all on public.market_matches from public, anon, authenticated;

grant select (id, slug, display_name, region, specialties, profile_url, catalog_path, is_connected, created_at, updated_at)
  on public.market_advisors to anon, authenticated;
grant update (display_name, region, profile_url)
  on public.market_advisors to authenticated;
grant insert, delete on public.market_advisors to authenticated;
grant select on public.market_user_roles to authenticated;
grant select, insert, update, delete on public.market_properties to authenticated;
grant select, update, delete on public.market_buyer_requests to authenticated;
grant select, insert, update, delete on public.market_matches to authenticated;

create or replace view public.market_advisor_directory
with (security_invoker = true)
as
select id, slug, display_name, region, specialties, profile_url, catalog_path
from public.market_advisors
where is_connected = true;

grant select on public.market_advisor_directory to anon, authenticated;

insert into public.market_advisors
  (slug, display_name, region, specialties, profile_url, catalog_path, is_connected)
values
  (
    'rodrigo-maldonado',
    'Rodrigo Maldonado',
    'Puerto Vallarta · Riviera Nayarit · Tepic',
    array['Inversión inmobiliaria', 'Preventas', 'Terrenos comerciales'],
    'https://ventasrodrigomaldonado-ux.github.io/RODRIGO-MALDONADO-PERFIL/',
    'asesores/rodrigo-maldonado/index.json',
    true
  )
on conflict (slug) do nothing;


-- Solicitud pública de compradores: solo la Edge Function usa este RPC.
-- Guarda un hash de IP (nunca la IP en claro) y limita a 5 solicitudes cada 15 minutos.
create table if not exists private.market_submission_limits (
  ip_hash text primary key,
  window_started_at timestamptz not null default now(),
  attempts integer not null default 0,
  updated_at timestamptz not null default now()
);

revoke all on private.market_submission_limits from public, anon, authenticated;

create or replace function public.market_create_buyer_request(
  p_payload jsonb,
  p_ip_hash text
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public, private
as $$
declare
  v_attempts integer;
  v_window timestamptz;
  v_id uuid;
begin
  insert into private.market_submission_limits (ip_hash, window_started_at, attempts)
  values (p_ip_hash, now(), 1)
  on conflict (ip_hash) do update
    set window_started_at = case
          when private.market_submission_limits.window_started_at < now() - interval '15 minutes'
          then now()
          else private.market_submission_limits.window_started_at
        end,
        attempts = case
          when private.market_submission_limits.window_started_at < now() - interval '15 minutes'
          then 1
          else private.market_submission_limits.attempts + 1
        end,
        updated_at = now()
  returning attempts, window_started_at into v_attempts, v_window;

  if v_attempts > 5 then
    raise exception 'submission_rate_limited' using errcode = 'P0001';
  end if;

  insert into public.market_buyer_requests (
    full_name, phone, email, property_types, location, objective,
    bedrooms, bathrooms, levels, needs, budget_text, credit_type,
    purchase_stage, notifications_consent
  )
  values (
    p_payload->>'full_name',
    p_payload->>'phone',
    p_payload->>'email',
    array(select jsonb_array_elements_text(p_payload->'property_types')),
    p_payload->>'location',
    p_payload->>'objective',
    nullif(p_payload->>'bedrooms', '')::smallint,
    nullif(p_payload->>'bathrooms', '')::smallint,
    nullif(p_payload->>'levels', '')::smallint,
    nullif(p_payload->>'needs', ''),
    nullif(p_payload->>'budget_text', ''),
    nullif(p_payload->>'credit_type', ''),
    nullif(p_payload->>'purchase_stage', ''),
    coalesce((p_payload->>'notifications_consent')::boolean, false)
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.market_create_buyer_request(jsonb, text) from public, anon, authenticated;
grant execute on function public.market_create_buyer_request(jsonb, text) to service_role;
