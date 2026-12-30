-- MERANTI slice 3a: certificates (versioned evidence), human review bound to a version, organization settings,
-- scheme readiness areas (data, VALIDATION REQUIRED).
-- Sources: TSD 0.4 s11.4 (certificate and evidence validity), s9.7 (approval bound to version);
-- legacy docs/EVIDENCE_STATE_MACHINE.md ("Unknown never counts as complete", expiry window setting, Ver 2.6 xaNoExpiry).
-- Rules: a certificate for a manufacturer or supplier does not imply coverage of a product or processing aid;
-- issuer recognition and scope are always "verification required"; a person records the review; nothing is auto-resolved.

insert into public.role_permissions (role, action, org_kind) values
  ('halal_executive', 'cert.manage', null), ('quality_assurance', 'cert.manage', null),
  ('procurement', 'cert.manage', null), ('organization_admin', 'cert.manage', null);

-- ---------------------------------------------------------------------------
-- Facilities: schemes and status (legacy facility register)
-- ---------------------------------------------------------------------------
alter table public.facilities
  add column schemes text[] not null default '{}',
  add column status text not null default 'active' check (status in ('active', 'inactive')),
  add constraint facilities_schemes_valid check (schemes <@ array['SC01','SC02','SC03','SC04','SC05','SC06','SC07','SC08','SC09']::text[]);
grant update (name, kind, schemes, status) on public.facilities to authenticated;

-- ---------------------------------------------------------------------------
-- Organization settings (one row per organization)
-- ---------------------------------------------------------------------------
create table public.organization_settings (
  org_id uuid primary key references public.organizations (id) on delete cascade,
  expiring_soon_days int not null default 60 check (expiring_soon_days in (30, 60, 90)),
  -- Ver 2.6 `noSelf`: when true the person who submitted an application cannot approve it.
  no_self_approval boolean not null default true,
  updated_at timestamptz not null default now()
);
create function public.org_settings_default() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.organization_settings (org_id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger organizations_default_settings after insert on public.organizations
  for each row execute function public.org_settings_default();
insert into public.organization_settings (org_id) select id from public.organizations on conflict do nothing;
create trigger org_settings_touch before update on public.organization_settings for each row execute function public.touch_updated_at();
create trigger org_settings_audit after update on public.organization_settings for each row execute function public.audit_row_change();

-- ---------------------------------------------------------------------------
-- Scheme readiness areas: which record areas an application of each scheme is checked on.
-- Proposed demo template from docs/restore-core-halal-os/05_SCHEME_REGISTRY_AND_VALIDATION_GAPS.md.
-- Every row is VALIDATION REQUIRED until Aina signs off against current JAKIM sources.
-- ---------------------------------------------------------------------------
create table public.scheme_readiness_areas (
  scheme text not null check (scheme ~ '^SC0[1-9]$'),
  area text not null check (area in ('products', 'ingredients', 'evidence', 'training')),
  validation_status text not null default 'VALIDATION_REQUIRED' check (validation_status in ('VALIDATION_REQUIRED', 'VALIDATED')),
  primary key (scheme, area)
);
insert into public.scheme_readiness_areas (scheme, area) values
  ('SC01','products'),('SC01','ingredients'),('SC01','evidence'),
  ('SC02','products'),('SC02','evidence'),('SC02','training'),
  ('SC03','products'),('SC03','ingredients'),('SC03','evidence'),
  ('SC04','products'),('SC04','ingredients'),('SC04','evidence'),
  ('SC05','products'),('SC05','ingredients'),('SC05','evidence'),
  ('SC06','evidence'),
  ('SC07','evidence'),('SC07','training'),
  ('SC08','products'),('SC08','ingredients'),('SC08','evidence'),
  ('SC09','products'),('SC09','ingredients'),('SC09','evidence');

-- ---------------------------------------------------------------------------
-- Certificates
-- ---------------------------------------------------------------------------
create table public.certificates (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete restrict,
  subject_type text not null check (subject_type in ('supplier', 'manufacturer', 'own_facility')),
  supplier_id uuid,
  manufacturer_id uuid,
  facility_id uuid,
  scheme text check (scheme ~ '^SC0[1-9]$'),
  issuer text check (char_length(issuer) <= 200),          -- as declared; recognition is never assumed
  cert_number text check (char_length(cert_number) <= 200), -- as declared
  archived_at timestamptz,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, org_id),
  foreign key (supplier_id, org_id) references public.suppliers (id, org_id),
  foreign key (manufacturer_id, org_id) references public.manufacturers (id, org_id),
  foreign key (facility_id, org_id) references public.facilities (id, org_id),
  -- exactly the reference that matches the subject type
  check (
    (subject_type = 'supplier' and supplier_id is not null and manufacturer_id is null and facility_id is null) or
    (subject_type = 'manufacturer' and manufacturer_id is not null and supplier_id is null and facility_id is null) or
    (subject_type = 'own_facility' and facility_id is not null and supplier_id is null and manufacturer_id is null)
  )
);
create index certificates_org_idx on public.certificates (org_id);

create table public.certificate_versions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete restrict,
  certificate_id uuid not null,
  version int not null check (version >= 1),
  issued_on date,
  expires_on date,
  -- A person confirmed this version states no expiry. Without it, a missing expiry is "unknown", never "complete".
  no_expiry_confirmed boolean not null default false,
  scope_text text check (char_length(scope_text) <= 2000),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (certificate_id, version),
  unique (id, org_id),
  foreign key (certificate_id, org_id) references public.certificates (id, org_id),
  check (not (no_expiry_confirmed and expires_on is not null)),
  check (issued_on is null or expires_on is null or expires_on >= issued_on)
);
create index certificate_versions_org_idx on public.certificate_versions (org_id);

create table public.certificate_reviews (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete restrict,
  certificate_version_id uuid not null,
  outcome text not null check (outcome in ('verified_internal', 'insufficient', 'rejected')),
  note text check (char_length(note) <= 1000),
  reviewer_id uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (certificate_version_id, org_id) references public.certificate_versions (id, org_id)
);
create index certificate_reviews_org_idx on public.certificate_reviews (org_id);

create trigger certificates_touch before update on public.certificates for each row execute function public.touch_updated_at();
create trigger certificates_audit after insert or update on public.certificates for each row execute function public.audit_row_change();
create trigger certificate_versions_immutable before update or delete on public.certificate_versions for each row execute function public.immutable_row();
create trigger certificate_reviews_immutable before update or delete on public.certificate_reviews for each row execute function public.immutable_row();

-- ---------------------------------------------------------------------------
-- Functions
-- ---------------------------------------------------------------------------
create function public.certificate_add_version(
  p_certificate uuid, p_issued_on date default null, p_expires_on date default null,
  p_no_expiry_confirmed boolean default false, p_scope_text text default null
) returns int
language plpgsql security definer set search_path = '' as $$
declare v_org uuid; v_next int;
begin
  select org_id into v_org from public.certificates where id = p_certificate and archived_at is null for update;
  if v_org is null or not public.is_member(v_org) then raise exception 'not found' using errcode = 'P0002'; end if;
  if not public.has_permission(v_org, 'cert.manage') then raise exception 'permission denied' using errcode = '42501'; end if;
  select coalesce(max(version), 0) + 1 into v_next from public.certificate_versions where certificate_id = p_certificate;
  insert into public.certificate_versions (org_id, certificate_id, version, issued_on, expires_on, no_expiry_confirmed, scope_text)
  values (v_org, p_certificate, v_next, p_issued_on, p_expires_on, coalesce(p_no_expiry_confirmed, false), p_scope_text);
  perform public._audit(v_org, 'certificate.add_version', 'certificates', p_certificate::text, jsonb_build_object('version', v_next));
  return v_next;
end $$;

-- A review is a human decision on one specific version (only the latest can be reviewed).
create function public.certificate_review(p_version uuid, p_outcome text, p_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_org uuid; v_cert uuid; v_ver int; v_latest int;
begin
  select org_id, certificate_id, version into v_org, v_cert, v_ver from public.certificate_versions where id = p_version;
  if v_org is null or not public.is_member(v_org) then raise exception 'not found' using errcode = 'P0002'; end if;
  if not public.has_permission(v_org, 'cert.review') then raise exception 'permission denied' using errcode = '42501'; end if;
  if p_outcome not in ('verified_internal', 'insufficient', 'rejected') then raise exception 'invalid outcome' using errcode = '22023'; end if;
  select max(version) into v_latest from public.certificate_versions where certificate_id = v_cert;
  if v_ver <> v_latest then raise exception 'review must target the latest version (%)', v_latest using errcode = '23514'; end if;
  insert into public.certificate_reviews (org_id, certificate_version_id, outcome, note) values (v_org, p_version, p_outcome, p_note);
  perform public._audit(v_org, 'certificate.review', 'certificates', v_cert::text, jsonb_build_object('version', v_ver, 'outcome', p_outcome));
end $$;

-- Derived status per certificate (latest version). "Unknown" and "expired" are never reported as complete.
create view public.certificate_status with (security_invoker = true) as
select
  c.id as certificate_id,
  c.org_id,
  v.id as version_id,
  v.version,
  v.expires_on,
  v.no_expiry_confirmed,
  r.outcome as review_outcome,
  case
    when v.id is null then 'no_version'
    when v.expires_on is not null and v.expires_on < current_date then 'expired'
    when v.expires_on is null and not v.no_expiry_confirmed then 'expiry_unknown'
    when r.outcome = 'verified_internal' then 'verified'
    when r.outcome in ('insufficient', 'rejected') then r.outcome
    else 'assessment_required'
  end as status,
  (v.expires_on is not null and v.expires_on >= current_date
     and v.expires_on <= current_date + (coalesce(s.expiring_soon_days, 60) || ' days')::interval) as expiring_soon
from public.certificates c
left join lateral (
  select * from public.certificate_versions cv where cv.certificate_id = c.id order by cv.version desc limit 1
) v on true
left join lateral (
  select outcome from public.certificate_reviews cr where cr.certificate_version_id = v.id order by cr.created_at desc, cr.id desc limit 1
) r on true
left join public.organization_settings s on s.org_id = c.org_id
where c.archived_at is null;

-- ---------------------------------------------------------------------------
-- Privileges and RLS
-- ---------------------------------------------------------------------------
revoke all on public.organization_settings, public.scheme_readiness_areas, public.certificates,
  public.certificate_versions, public.certificate_reviews, public.certificate_status from public, anon, authenticated;
grant select on public.organization_settings, public.scheme_readiness_areas, public.certificates,
  public.certificate_versions, public.certificate_reviews, public.certificate_status to authenticated;
grant update (expiring_soon_days, no_self_approval) on public.organization_settings to authenticated;
grant insert (org_id, subject_type, supplier_id, manufacturer_id, facility_id, scheme, issuer, cert_number) on public.certificates to authenticated;
grant update (scheme, issuer, cert_number, archived_at) on public.certificates to authenticated;

revoke all on function public.certificate_add_version(uuid, date, date, boolean, text), public.certificate_review(uuid, text, text) from public, anon;
grant execute on function public.certificate_add_version(uuid, date, date, boolean, text), public.certificate_review(uuid, text, text) to authenticated;

alter table public.organization_settings enable row level security;
alter table public.scheme_readiness_areas enable row level security;
alter table public.certificates enable row level security;
alter table public.certificate_versions enable row level security;
alter table public.certificate_reviews enable row level security;

create policy settings_select on public.organization_settings for select to authenticated using (public.is_member(org_id));
create policy settings_update on public.organization_settings for update to authenticated
  using (public.has_permission(org_id, 'org.edit')) with check (public.has_permission(org_id, 'org.edit'));
create policy scheme_areas_read on public.scheme_readiness_areas for select to authenticated using (true);

create policy certificates_select on public.certificates for select to authenticated using (public.is_member(org_id));
create policy certificates_insert on public.certificates for insert to authenticated with check (public.has_permission(org_id, 'cert.manage'));
create policy certificates_update on public.certificates for update to authenticated
  using (public.has_permission(org_id, 'cert.manage')) with check (public.has_permission(org_id, 'cert.manage'));
create policy certificate_versions_select on public.certificate_versions for select to authenticated using (public.is_member(org_id));
create policy certificate_reviews_select on public.certificate_reviews for select to authenticated using (public.is_member(org_id));
