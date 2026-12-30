-- MERANTI slice 2: master data (suppliers, manufacturers, ingredients with versions, products, versioned BOM).
-- Sources: TSD 0.4 s4 (data model), s5.1 OS08-OS10, s6 (RLS), s9.7 (approval bound to version), s11 (state guards);
-- legacy rules in docs/DATA_MODEL.md and docs/PERMISSION_MATRIX.md (`bom.private`).
-- Design rules applied here:
--   * every table has org_id + RLS; rows that belong to two entities use composite keys (id, org_id),
--     so a row can never point at another tenant's record;
--   * clients never write status or approval columns: those change only through the functions below
--     (column-level privileges), and triggers guard state transitions for every caller including the owner;
--   * no hard deletes (archive instead); approved BOM versions are immutable;
--   * formulation ratios (bom_lines.share_pct) are Restricted data: read only with `bom.private`;
--   * no halal eligibility rule is encoded. Records carry declarations; deciding is a human, validated by Aina.

-- ---------------------------------------------------------------------------
-- Additional permission actions (matrix still PROPOSED, see docs/PERMISSION_MATRIX.md)
-- ---------------------------------------------------------------------------
insert into public.role_permissions (role, action, org_kind) values
  ('halal_executive',    'supplier.manage', null), ('quality_assurance', 'supplier.manage', null),
  ('procurement',        'supplier.manage', null), ('organization_admin', 'supplier.manage', null),
  ('halal_executive',    'ingredient.manage', null), ('quality_assurance', 'ingredient.manage', null),
  ('procurement',        'ingredient.manage', null), ('rnd', 'ingredient.manage', null),
  ('organization_admin', 'ingredient.manage', null),
  ('halal_executive',    'ingredient.verify', null), ('quality_assurance', 'ingredient.verify', null),
  ('halal_executive',    'product.manage', null), ('quality_assurance', 'product.manage', null),
  ('rnd',                'product.manage', null), ('organization_admin', 'product.manage', null),
  ('halal_executive',    'bom.edit', null), ('quality_assurance', 'bom.edit', null), ('rnd', 'bom.edit', null),
  ('halal_executive',    'bom.approve', null);

-- ---------------------------------------------------------------------------
-- Shared helpers
-- ---------------------------------------------------------------------------
create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- Internal audit writer. Not granted to any client role; called by triggers and SECURITY DEFINER functions.
create function public._audit(p_org uuid, p_action text, p_resource text, p_resource_id text, p_payload jsonb)
returns void language sql security definer set search_path = '' as $$
  insert into public.audit_events (org_id, actor_id, action, resource, resource_id, payload)
  values (p_org, auth.uid(), p_action, p_resource, p_resource_id, coalesce(p_payload, '{}'::jsonb));
$$;
revoke all on function public._audit(uuid, text, text, text, jsonb) from public, anon, authenticated;

-- Row-change audit for master tables. Records the operation and the NAMES of changed columns, never the values.
create function public.audit_row_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare changed jsonb;
begin
  if tg_op = 'INSERT' then
    perform public._audit(new.org_id, tg_table_name || '.create', tg_table_name, coalesce(to_jsonb(new) ->> 'id', new.org_id::text), '{}'::jsonb);
  else
    select coalesce(jsonb_agg(n.key order by n.key), '[]'::jsonb) into changed
    from jsonb_each(to_jsonb(new)) n
    where n.key <> 'updated_at' and to_jsonb(old) -> n.key is distinct from n.value;
    if changed <> '[]'::jsonb then
      perform public._audit(new.org_id, tg_table_name || '.update', tg_table_name, coalesce(to_jsonb(new) ->> 'id', new.org_id::text), jsonb_build_object('columns', changed));
    end if;
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Suppliers and manufacturers (separate identities, TSD OS08/OS09)
-- ---------------------------------------------------------------------------
create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete restrict,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  name_key text generated always as (lower(regexp_replace(btrim(name), '\s+', ' ', 'g'))) stored,
  country text check (char_length(country) <= 100),
  contact_email text check (char_length(contact_email) <= 200),
  status text not null default 'active' check (status in ('active', 'review', 'inactive')),
  archived_at timestamptz,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, org_id)
);
-- An exact (case/space-insensitive) duplicate is refused; near-duplicates are for human review, never silent merge.
create unique index suppliers_name_uniq on public.suppliers (org_id, name_key) where archived_at is null;

create table public.manufacturers (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete restrict,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  name_key text generated always as (lower(regexp_replace(btrim(name), '\s+', ' ', 'g'))) stored,
  country text check (char_length(country) <= 100),
  archived_at timestamptz,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, org_id)
);
create unique index manufacturers_name_uniq on public.manufacturers (org_id, name_key) where archived_at is null;

-- ---------------------------------------------------------------------------
-- Ingredients (buyer-owned identity) and immutable specification versions
-- ---------------------------------------------------------------------------
create table public.ingredients (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete restrict,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  name_key text generated always as (lower(regexp_replace(btrim(name), '\s+', ' ', 'g'))) stored,
  category text check (char_length(category) <= 100),
  supplier_id uuid,
  manufacturer_id uuid,
  status text not null default 'draft' check (status in ('draft', 'needs_review', 'verified', 'rejected')),
  verified_version int,
  verified_by uuid references public.profiles (id) on delete set null,
  verified_at timestamptz,
  review_note text check (char_length(review_note) <= 1000),
  archived_at timestamptz,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, org_id),
  foreign key (supplier_id, org_id) references public.suppliers (id, org_id),
  foreign key (manufacturer_id, org_id) references public.manufacturers (id, org_id),
  check ((status = 'verified') = (verified_version is not null))
);
create unique index ingredients_name_uniq on public.ingredients (org_id, name_key) where archived_at is null;
create index ingredients_org_idx on public.ingredients (org_id);

create table public.ingredient_versions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete restrict,
  ingredient_id uuid not null,
  version int not null check (version >= 1),
  origin_country text check (char_length(origin_country) <= 100),
  source_type text not null default 'unknown' check (source_type in ('plant', 'animal', 'synthetic', 'microbial', 'mineral', 'unknown')),
  halal_cert_ref text check (char_length(halal_cert_ref) <= 200),
  halal_cert_expiry date,
  notes text check (char_length(notes) <= 2000),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (ingredient_id, version),
  unique (id, org_id),
  foreign key (ingredient_id, org_id) references public.ingredients (id, org_id)
);
create index ingredient_versions_org_idx on public.ingredient_versions (org_id);

-- ---------------------------------------------------------------------------
-- Products and versioned BOM
-- ---------------------------------------------------------------------------
create table public.products (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete restrict,
  sku text not null check (char_length(btrim(sku)) between 1 and 80),
  name text not null check (char_length(btrim(name)) between 1 and 200),
  scheme text check (scheme ~ '^SC0[1-9]$'),
  facility_id uuid,
  status text not null default 'active' check (status in ('active', 'discontinued')),
  archived_at timestamptz,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, org_id),
  unique (org_id, sku),
  foreign key (facility_id, org_id) references public.facilities (id, org_id)
);
create index products_org_idx on public.products (org_id);

create table public.product_bom_versions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete restrict,
  product_id uuid not null,
  version int not null check (version >= 1),
  status text not null default 'draft' check (status in ('draft', 'submitted', 'approved', 'superseded')),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  submitted_by uuid references public.profiles (id) on delete set null,
  submitted_at timestamptz,
  approved_by uuid references public.profiles (id) on delete set null,
  approved_at timestamptz,
  return_note text check (char_length(return_note) <= 1000),
  created_at timestamptz not null default now(),
  unique (product_id, version),
  unique (id, org_id),
  foreign key (product_id, org_id) references public.products (id, org_id)
);
-- At most one open (draft or submitted) version per product.
create unique index bom_one_open_version on public.product_bom_versions (product_id) where status in ('draft', 'submitted');
create index bom_versions_org_idx on public.product_bom_versions (org_id);

create table public.bom_lines (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete restrict,
  bom_version_id uuid not null,
  ingredient_id uuid not null,
  share_pct numeric(7, 4) check (share_pct > 0 and share_pct <= 100),   -- Restricted data (formulation ratio)
  note text check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  unique (bom_version_id, ingredient_id),
  foreign key (bom_version_id, org_id) references public.product_bom_versions (id, org_id),
  foreign key (ingredient_id, org_id) references public.ingredients (id, org_id)
);
create index bom_lines_org_idx on public.bom_lines (org_id);
create index bom_lines_ingredient_idx on public.bom_lines (ingredient_id);

-- ---------------------------------------------------------------------------
-- Triggers: updated_at, audit, state guards
-- ---------------------------------------------------------------------------
create trigger suppliers_touch before update on public.suppliers for each row execute function public.touch_updated_at();
create trigger manufacturers_touch before update on public.manufacturers for each row execute function public.touch_updated_at();
create trigger ingredients_touch before update on public.ingredients for each row execute function public.touch_updated_at();
create trigger products_touch before update on public.products for each row execute function public.touch_updated_at();

create trigger suppliers_audit after insert or update on public.suppliers for each row execute function public.audit_row_change();
create trigger manufacturers_audit after insert or update on public.manufacturers for each row execute function public.audit_row_change();
create trigger ingredients_audit after insert or update on public.ingredients for each row execute function public.audit_row_change();
create trigger products_audit after insert or update on public.products for each row execute function public.audit_row_change();

-- Ingredient versions are immutable once written.
create function public.immutable_row() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception '% rows cannot be changed or deleted; add a new version', tg_table_name using errcode = '42501';
end $$;
create trigger ingredient_versions_immutable before update or delete on public.ingredient_versions
  for each row execute function public.immutable_row();

-- A verified ingredient whose identity fields change goes back to review (approval is bound to what was reviewed).
create function public.ingredients_reset_review() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.status = 'verified' and new.status = 'verified'
     and (new.name is distinct from old.name or new.supplier_id is distinct from old.supplier_id
          or new.manufacturer_id is distinct from old.manufacturer_id or new.category is distinct from old.category) then
    new.status := 'needs_review';
    new.verified_version := null;
    new.verified_by := null;
    new.verified_at := null;
  end if;
  return new;
end $$;
create trigger ingredients_reset_review before update on public.ingredients
  for each row execute function public.ingredients_reset_review();

-- BOM version status: only legal transitions, for every caller (including the table owner).
create function public.bom_versions_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'BOM versions cannot be deleted' using errcode = '42501';
  end if;
  if new.status is distinct from old.status and not (
       (old.status = 'draft' and new.status = 'submitted')
    or (old.status = 'submitted' and new.status in ('approved', 'draft'))
    or (old.status = 'approved' and new.status = 'superseded')
  ) then
    raise exception 'illegal BOM status change % -> %', old.status, new.status using errcode = '23514';
  end if;
  if old.status in ('approved', 'superseded') and (new.product_id, new.version, new.org_id) is distinct from (old.product_id, old.version, old.org_id) then
    raise exception 'approved BOM versions are immutable' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger bom_versions_guard before update or delete on public.product_bom_versions
  for each row execute function public.bom_versions_guard();

-- BOM lines can change only while their version is a draft (defence in depth next to RLS).
-- SECURITY DEFINER so the draft check does not depend on the caller's read rights on product_bom_versions.
create function public.bom_lines_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_status text;
begin
  select status into v_status from public.product_bom_versions
   where id = case when tg_op = 'INSERT' then new.bom_version_id else old.bom_version_id end;
  if v_status is distinct from 'draft' then
    raise exception 'BOM lines can only change while the version is a draft' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' and (new.bom_version_id <> old.bom_version_id or new.org_id <> old.org_id) then
    raise exception 'a BOM line cannot move to another version' using errcode = '42501';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger bom_lines_guard before insert or update or delete on public.bom_lines
  for each row execute function public.bom_lines_guard();
create trigger bom_lines_audit after insert or update on public.bom_lines
  for each row execute function public.audit_row_change();

-- ---------------------------------------------------------------------------
-- Workflow functions (SECURITY DEFINER). "Not found" is returned for objects outside the caller's organizations.
-- ---------------------------------------------------------------------------
create function public.ingredient_add_version(
  p_ingredient uuid, p_origin_country text default null, p_source_type text default 'unknown',
  p_halal_cert_ref text default null, p_halal_cert_expiry date default null, p_notes text default null
) returns int
language plpgsql security definer set search_path = '' as $$
declare v_org uuid; v_next int;
begin
  select org_id into v_org from public.ingredients where id = p_ingredient and archived_at is null for update;
  if v_org is null or not public.is_member(v_org) then raise exception 'not found' using errcode = 'P0002'; end if;
  if not public.has_permission(v_org, 'ingredient.manage') then raise exception 'permission denied' using errcode = '42501'; end if;
  select coalesce(max(version), 0) + 1 into v_next from public.ingredient_versions where ingredient_id = p_ingredient;
  insert into public.ingredient_versions (org_id, ingredient_id, version, origin_country, source_type, halal_cert_ref, halal_cert_expiry, notes)
  values (v_org, p_ingredient, v_next, p_origin_country, coalesce(p_source_type, 'unknown'), p_halal_cert_ref, p_halal_cert_expiry, p_notes);
  -- A new version always needs a new review; any earlier verification no longer applies.
  update public.ingredients
     set status = 'needs_review', verified_version = null, verified_by = null, verified_at = null
   where id = p_ingredient;
  perform public._audit(v_org, 'ingredient.add_version', 'ingredients', p_ingredient::text, jsonb_build_object('version', v_next));
  return v_next;
end $$;

-- Review decision bound to a specific version. Only the latest version can be decided.
create function public.ingredient_review(p_ingredient uuid, p_version int, p_decision text, p_note text default null)
returns void
language plpgsql security definer set search_path = '' as $$
declare v_org uuid; v_latest int; v_status text;
begin
  select org_id, status into v_org, v_status from public.ingredients where id = p_ingredient and archived_at is null for update;
  if v_org is null or not public.is_member(v_org) then raise exception 'not found' using errcode = 'P0002'; end if;
  if not public.has_permission(v_org, 'ingredient.verify') then raise exception 'permission denied' using errcode = '42501'; end if;
  if p_decision not in ('verified', 'rejected') then raise exception 'decision must be verified or rejected' using errcode = '22023'; end if;
  select max(version) into v_latest from public.ingredient_versions where ingredient_id = p_ingredient;
  if v_latest is null then raise exception 'ingredient has no specification version to review' using errcode = '23514'; end if;
  if p_version is distinct from v_latest then raise exception 'review must target the latest version (%)', v_latest using errcode = '23514'; end if;
  if v_status <> 'needs_review' then raise exception 'ingredient is not awaiting review' using errcode = '23514'; end if;
  update public.ingredients
     set status = p_decision,
         verified_version = case when p_decision = 'verified' then p_version end,
         verified_by = case when p_decision = 'verified' then auth.uid() end,
         verified_at = case when p_decision = 'verified' then now() end,
         review_note = p_note
   where id = p_ingredient;
  perform public._audit(v_org, 'ingredient.' || p_decision, 'ingredients', p_ingredient::text, jsonb_build_object('version', p_version));
end $$;

create function public.bom_create_version(p_product uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_org uuid; v_next int; v_new uuid; v_from uuid;
begin
  select org_id into v_org from public.products where id = p_product and archived_at is null for update;
  if v_org is null or not public.is_member(v_org) then raise exception 'not found' using errcode = 'P0002'; end if;
  if not public.has_permission(v_org, 'bom.edit') then raise exception 'permission denied' using errcode = '42501'; end if;
  if exists (select 1 from public.product_bom_versions where product_id = p_product and status in ('draft', 'submitted')) then
    raise exception 'an open BOM version already exists for this product' using errcode = '23505';
  end if;
  select coalesce(max(version), 0) + 1 into v_next from public.product_bom_versions where product_id = p_product;
  insert into public.product_bom_versions (org_id, product_id, version) values (v_org, p_product, v_next) returning id into v_new;
  -- Start from the latest approved version, so a change is a copy-and-edit, never an in-place edit.
  select id into v_from from public.product_bom_versions where product_id = p_product and status = 'approved' order by version desc limit 1;
  if v_from is not null then
    insert into public.bom_lines (org_id, bom_version_id, ingredient_id, share_pct, note)
    select org_id, v_new, ingredient_id, share_pct, note from public.bom_lines where bom_version_id = v_from;
  end if;
  perform public._audit(v_org, 'bom.create_version', 'product_bom_versions', v_new::text, jsonb_build_object('version', v_next));
  return v_new;
end $$;

create function public.bom_submit(p_version uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_org uuid; v_status text;
begin
  select org_id, status into v_org, v_status from public.product_bom_versions where id = p_version for update;
  if v_org is null or not public.is_member(v_org) then raise exception 'not found' using errcode = 'P0002'; end if;
  if not public.has_permission(v_org, 'bom.edit') then raise exception 'permission denied' using errcode = '42501'; end if;
  if v_status <> 'draft' then raise exception 'only a draft can be submitted' using errcode = '23514'; end if;
  if not exists (select 1 from public.bom_lines where bom_version_id = p_version) then
    raise exception 'a BOM needs at least one line before it is submitted' using errcode = '23514';
  end if;
  update public.product_bom_versions set status = 'submitted', submitted_by = auth.uid(), submitted_at = now(), return_note = null where id = p_version;
  perform public._audit(v_org, 'bom.submit', 'product_bom_versions', p_version::text, '{}'::jsonb);
end $$;

-- Approval: needs bom.approve, a different person from the submitter, and every ingredient verified and active.
create function public.bom_approve(p_version uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_org uuid; v_status text; v_submitter uuid; v_product uuid; v_blocked int;
begin
  select org_id, status, submitted_by, product_id into v_org, v_status, v_submitter, v_product
    from public.product_bom_versions where id = p_version for update;
  if v_org is null or not public.is_member(v_org) then raise exception 'not found' using errcode = 'P0002'; end if;
  if not public.has_permission(v_org, 'bom.approve') then raise exception 'permission denied' using errcode = '42501'; end if;
  if v_status <> 'submitted' then raise exception 'only a submitted BOM can be approved' using errcode = '23514'; end if;
  if v_submitter is not distinct from auth.uid() then
    raise exception 'the approver must be a different person from the submitter' using errcode = '42501';
  end if;
  select count(*) into v_blocked
    from public.bom_lines l join public.ingredients i on i.id = l.ingredient_id
   where l.bom_version_id = p_version and (i.status <> 'verified' or i.archived_at is not null);
  if v_blocked > 0 then
    raise exception '% ingredient(s) are not verified or are archived; resolve them before approval', v_blocked using errcode = '23514';
  end if;
  update public.product_bom_versions set status = 'superseded' where product_id = v_product and status = 'approved';
  update public.product_bom_versions set status = 'approved', approved_by = auth.uid(), approved_at = now() where id = p_version;
  perform public._audit(v_org, 'bom.approve', 'product_bom_versions', p_version::text, '{}'::jsonb);
end $$;

create function public.bom_return(p_version uuid, p_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_org uuid; v_status text; v_submitter uuid;
begin
  select org_id, status, submitted_by into v_org, v_status, v_submitter from public.product_bom_versions where id = p_version for update;
  if v_org is null or not public.is_member(v_org) then raise exception 'not found' using errcode = 'P0002'; end if;
  if not (public.has_permission(v_org, 'bom.approve') or v_submitter is not distinct from auth.uid()) then
    raise exception 'permission denied' using errcode = '42501';
  end if;
  if v_status <> 'submitted' then raise exception 'only a submitted BOM can be returned' using errcode = '23514'; end if;
  update public.product_bom_versions set status = 'draft', return_note = p_note, submitted_by = null, submitted_at = null where id = p_version;
  perform public._audit(v_org, 'bom.return', 'product_bom_versions', p_version::text, '{}'::jsonb);
end $$;

revoke all on function
  public.ingredient_add_version(uuid, text, text, text, date, text), public.ingredient_review(uuid, int, text, text),
  public.bom_create_version(uuid), public.bom_submit(uuid), public.bom_approve(uuid), public.bom_return(uuid, text)
  from public, anon;
grant execute on function
  public.ingredient_add_version(uuid, text, text, text, date, text), public.ingredient_review(uuid, int, text, text),
  public.bom_create_version(uuid), public.bom_submit(uuid), public.bom_approve(uuid), public.bom_return(uuid, text)
  to authenticated;

-- ---------------------------------------------------------------------------
-- Privileges: columns the client may write are listed explicitly. Status and approval columns are not among them.
-- ---------------------------------------------------------------------------
revoke all on public.suppliers, public.manufacturers, public.ingredients, public.ingredient_versions,
  public.products, public.product_bom_versions, public.bom_lines from public, anon, authenticated;

grant select on public.suppliers, public.manufacturers, public.ingredients, public.ingredient_versions,
  public.products, public.product_bom_versions, public.bom_lines to authenticated;

grant insert (org_id, name, country, contact_email) on public.suppliers to authenticated;
grant update (name, country, contact_email, status, archived_at) on public.suppliers to authenticated;
grant insert (org_id, name, country) on public.manufacturers to authenticated;
grant update (name, country, archived_at) on public.manufacturers to authenticated;
grant insert (org_id, name, category, supplier_id, manufacturer_id) on public.ingredients to authenticated;
grant update (name, category, supplier_id, manufacturer_id, archived_at) on public.ingredients to authenticated;
grant insert (org_id, sku, name, scheme, facility_id) on public.products to authenticated;
grant update (name, scheme, facility_id, status, archived_at) on public.products to authenticated;
grant insert (org_id, bom_version_id, ingredient_id, share_pct, note) on public.bom_lines to authenticated;
grant update (ingredient_id, share_pct, note) on public.bom_lines to authenticated;
grant delete on public.bom_lines to authenticated;   -- drafts only; guarded by trigger and policy

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.suppliers enable row level security;
alter table public.manufacturers enable row level security;
alter table public.ingredients enable row level security;
alter table public.ingredient_versions enable row level security;
alter table public.products enable row level security;
alter table public.product_bom_versions enable row level security;
alter table public.bom_lines enable row level security;

create policy suppliers_select on public.suppliers for select to authenticated using (public.is_member(org_id));
create policy suppliers_insert on public.suppliers for insert to authenticated with check (public.has_permission(org_id, 'supplier.manage'));
create policy suppliers_update on public.suppliers for update to authenticated
  using (public.has_permission(org_id, 'supplier.manage')) with check (public.has_permission(org_id, 'supplier.manage'));

create policy manufacturers_select on public.manufacturers for select to authenticated using (public.is_member(org_id));
create policy manufacturers_insert on public.manufacturers for insert to authenticated with check (public.has_permission(org_id, 'supplier.manage'));
create policy manufacturers_update on public.manufacturers for update to authenticated
  using (public.has_permission(org_id, 'supplier.manage')) with check (public.has_permission(org_id, 'supplier.manage'));

create policy ingredients_select on public.ingredients for select to authenticated using (public.is_member(org_id));
create policy ingredients_insert on public.ingredients for insert to authenticated with check (public.has_permission(org_id, 'ingredient.manage'));
create policy ingredients_update on public.ingredients for update to authenticated
  using (public.has_permission(org_id, 'ingredient.manage')) with check (public.has_permission(org_id, 'ingredient.manage'));

create policy ingredient_versions_select on public.ingredient_versions for select to authenticated using (public.is_member(org_id));

create policy products_select on public.products for select to authenticated using (public.is_member(org_id));
create policy products_insert on public.products for insert to authenticated with check (public.has_permission(org_id, 'product.manage'));
create policy products_update on public.products for update to authenticated
  using (public.has_permission(org_id, 'product.manage')) with check (public.has_permission(org_id, 'product.manage'));

-- BOM data is buyer-private: readable only with bom.private (Halal Executive, QA, R&D).
create policy bom_versions_select on public.product_bom_versions for select to authenticated using (public.has_permission(org_id, 'bom.private'));
create policy bom_lines_select on public.bom_lines for select to authenticated using (public.has_permission(org_id, 'bom.private'));
create policy bom_lines_insert on public.bom_lines for insert to authenticated with check (public.has_permission(org_id, 'bom.edit'));
create policy bom_lines_update on public.bom_lines for update to authenticated
  using (public.has_permission(org_id, 'bom.edit')) with check (public.has_permission(org_id, 'bom.edit'));
create policy bom_lines_delete on public.bom_lines for delete to authenticated using (public.has_permission(org_id, 'bom.edit'));
-- No client DML policy on product_bom_versions or ingredient_versions: they change only through the functions above.
