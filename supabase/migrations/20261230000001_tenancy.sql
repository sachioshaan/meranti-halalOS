-- MERANTI slice 1: tenancy, identity, default-deny permissions, append-only audit.
-- Source rules: TSD 0.4 s6 (tenant isolation, ADR-004/013), s4.6 (audit), work plan S3, S4, S9.
-- Run by a human against the DEV Supabase project (never auto-applied by an agent).
-- Nothing here weakens RLS. Cross-tenant sharing (Connect) is NOT done through these policies; it will go
-- through a separate policy function over published versions (ADR-013, ADR-015) in a later migration.

-- ---------------------------------------------------------------------------
-- Reference data: roles and the permission matrix (default deny)
-- ---------------------------------------------------------------------------
create table public.roles (
  code text primary key,
  name text not null,
  -- organization kinds in which this role may be held
  org_kinds text[] not null
);

create table public.role_permissions (
  role text not null references public.roles (code) on delete cascade,
  action text not null,
  -- object state the permission applies to; '*' means any state
  state text not null default '*',
  -- organization kind the permission applies to; null means any kind
  org_kind text check (org_kind in ('buyer', 'supplier', 'distributor', 'oem', 'brand', 'platform'))
);
-- org_kind is nullable, so uniqueness uses an expression index instead of a primary key
create unique index role_permissions_uniq
  on public.role_permissions (role, action, state, coalesce(org_kind, ''));

-- ---------------------------------------------------------------------------
-- Tenancy
-- ---------------------------------------------------------------------------
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  kind text not null check (kind in ('buyer', 'supplier', 'distributor', 'oem', 'brand', 'platform')),
  status text not null default 'active' check (status in ('active', 'suspended')),
  created_at timestamptz not null default now()
);

create table public.facilities (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete restrict,
  code text not null,
  name text not null,
  kind text not null check (kind in ('plant', 'outlet', 'kitchen', 'warehouse', 'fleet', 'slaughter_site', 'office')),
  created_at timestamptz not null default now(),
  unique (org_id, code),
  unique (id, org_id) -- enables composite foreign keys so a row cannot point at another tenant's facility
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  locale text not null default 'en' check (locale in ('en', 'ms', 'ja')),
  created_at timestamptz not null default now()
);

create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  org_id uuid not null references public.organizations (id) on delete restrict,
  facility_id uuid,
  role text not null references public.roles (code),
  status text not null default 'active' check (status in ('active', 'inactive', 'invited')),
  created_at timestamptz not null default now(),
  foreign key (facility_id, org_id) references public.facilities (id, org_id)
);
create unique index memberships_uniq
  on public.memberships (user_id, org_id, role, coalesce(facility_id, '00000000-0000-0000-0000-000000000000'::uuid));
create index memberships_user_idx on public.memberships (user_id) where status = 'active';
create index memberships_org_idx on public.memberships (org_id);
create index facilities_org_idx on public.facilities (org_id);

-- A role may only be held in an organization of a permitted kind (for example Supplier QA never in a buyer).
create function public.memberships_check_role_kind() returns trigger
language plpgsql set search_path = '' as $$
declare k text; allowed text[];
begin
  select o.kind into k from public.organizations o where o.id = new.org_id;
  select r.org_kinds into allowed from public.roles r where r.code = new.role;
  if k is null or allowed is null or not (k = any (allowed)) then
    raise exception 'role % is not allowed in an organization of kind %', new.role, k using errcode = '23514';
  end if;
  return new;
end $$;
create trigger memberships_role_kind before insert or update of role, org_id on public.memberships
  for each row execute function public.memberships_check_role_kind();

-- ---------------------------------------------------------------------------
-- Append-only audit trail
-- ---------------------------------------------------------------------------
create table public.audit_events (
  id bigint generated always as identity primary key,
  org_id uuid not null references public.organizations (id) on delete restrict,
  actor_id uuid,
  action text not null,
  resource text not null,
  resource_id text,
  request_id text,
  -- identifiers and state names only. Never prompts, credentials, formulation ratios or personal documents.
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_events_org_idx on public.audit_events (org_id, created_at desc);

create function public.audit_events_immutable() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'audit_events is append-only' using errcode = '42501';
end $$;
create trigger audit_events_no_update before update or delete on public.audit_events
  for each row execute function public.audit_events_immutable();
create trigger audit_events_no_truncate before truncate on public.audit_events
  for each statement execute function public.audit_events_immutable();

-- ---------------------------------------------------------------------------
-- Authorization functions (single deterministic seam; no model in the decision path)
-- SECURITY DEFINER with an empty search_path; they read membership tables as the owner.
-- ---------------------------------------------------------------------------
create function public.is_member(p_org uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.memberships m
    join public.organizations o on o.id = m.org_id
    where m.user_id = auth.uid()
      and m.org_id = p_org
      and m.status = 'active'
      and o.status = 'active'
  );
$$;

-- Allowed only if an ACTIVE membership in p_org holds a role that has a matching permission row.
-- No matching row means deny. State '*' rows apply to any state.
create function public.has_permission(p_org uuid, p_action text, p_state text default '*') returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.memberships m
    join public.organizations o on o.id = m.org_id
    join public.role_permissions rp on rp.role = m.role
    where m.user_id = auth.uid()
      and m.org_id = p_org
      and m.status = 'active'
      and o.status = 'active'
      and rp.action = p_action
      and rp.state in ('*', p_state)
      and (rp.org_kind is null or rp.org_kind = o.kind)
  );
$$;

-- Facility scope: an organization-wide membership (facility_id null) sees every facility,
-- a facility-scoped membership sees only its own facility.
create function public.can_see_facility(p_org uuid, p_facility uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.memberships m
    join public.organizations o on o.id = m.org_id
    where m.user_id = auth.uid()
      and m.org_id = p_org
      and m.status = 'active'
      and o.status = 'active'
      and (m.facility_id is null or m.facility_id = p_facility)
  );
$$;

-- True when the caller and p_user have an active membership in a common active organization.
create function public.shares_org_with(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.memberships mine
    join public.memberships theirs on theirs.org_id = mine.org_id
    join public.organizations o on o.id = mine.org_id
    where mine.user_id = auth.uid() and mine.status = 'active'
      and theirs.user_id = p_user and theirs.status = 'active'
      and o.status = 'active'
  );
$$;

-- The only way a client writes an audit event. A caller outside the organization gets the same
-- "not found" error as for a missing organization, so existence is not revealed.
create function public.record_audit(
  p_org uuid, p_action text, p_resource text, p_resource_id text default null,
  p_payload jsonb default '{}'::jsonb, p_request_id text default null
) returns bigint
language plpgsql security definer set search_path = '' as $$
declare new_id bigint;
begin
  if auth.uid() is null or not public.is_member(p_org) then
    raise exception 'not found' using errcode = 'P0002';
  end if;
  insert into public.audit_events (org_id, actor_id, action, resource, resource_id, request_id, payload)
  values (p_org, auth.uid(), p_action, p_resource, p_resource_id, p_request_id, coalesce(p_payload, '{}'::jsonb))
  returning id into new_id;
  return new_id;
end $$;

-- Create a profile row when an auth user is created.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Privileges: start from nothing, grant the minimum. Supabase default privileges grant
-- broad access to anon/authenticated on new tables, so revoke explicitly.
-- ---------------------------------------------------------------------------
revoke all on public.roles, public.role_permissions, public.organizations, public.facilities,
  public.profiles, public.memberships, public.audit_events from public, anon, authenticated;

grant select on public.roles, public.role_permissions to authenticated;
grant select, update on public.organizations to authenticated;
grant select, insert, update, delete on public.facilities to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.memberships to authenticated;
grant select on public.audit_events to authenticated;

revoke all on function public.is_member(uuid), public.has_permission(uuid, text, text),
  public.can_see_facility(uuid, uuid), public.shares_org_with(uuid),
  public.record_audit(uuid, text, text, text, jsonb, text) from public, anon;
grant execute on function public.is_member(uuid), public.has_permission(uuid, text, text),
  public.can_see_facility(uuid, uuid), public.shares_org_with(uuid),
  public.record_audit(uuid, text, text, text, jsonb, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security. Every tenant table has org_id and RLS enabled (checked by a test).
-- ---------------------------------------------------------------------------
alter table public.roles enable row level security;
alter table public.role_permissions enable row level security;
alter table public.organizations enable row level security;
alter table public.facilities enable row level security;
alter table public.profiles enable row level security;
alter table public.memberships enable row level security;
alter table public.audit_events enable row level security;

create policy roles_read on public.roles for select to authenticated using (true);
create policy role_permissions_read on public.role_permissions for select to authenticated using (true);

create policy organizations_select on public.organizations for select to authenticated
  using (public.is_member(id));
create policy organizations_update on public.organizations for update to authenticated
  using (public.has_permission(id, 'org.edit'))
  with check (public.has_permission(id, 'org.edit'));

create policy facilities_select on public.facilities for select to authenticated
  using (public.can_see_facility(org_id, id));
create policy facilities_insert on public.facilities for insert to authenticated
  with check (public.has_permission(org_id, 'facility.manage'));
create policy facilities_update on public.facilities for update to authenticated
  using (public.has_permission(org_id, 'facility.manage'))
  with check (public.has_permission(org_id, 'facility.manage'));
create policy facilities_delete on public.facilities for delete to authenticated
  using (public.has_permission(org_id, 'facility.manage'));

create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.shares_org_with(id));
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy memberships_select on public.memberships for select to authenticated
  using (user_id = auth.uid() or public.has_permission(org_id, 'membership.administer'));
create policy memberships_insert on public.memberships for insert to authenticated
  with check (public.has_permission(org_id, 'membership.administer'));
create policy memberships_update on public.memberships for update to authenticated
  using (public.has_permission(org_id, 'membership.administer'))
  with check (public.has_permission(org_id, 'membership.administer'));
create policy memberships_delete on public.memberships for delete to authenticated
  using (public.has_permission(org_id, 'membership.administer'));

create policy audit_events_select on public.audit_events for select to authenticated
  using (public.has_permission(org_id, 'audit.view'));
-- No insert/update/delete policy: clients write only through record_audit().
