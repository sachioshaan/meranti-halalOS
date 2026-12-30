-- MERANTI slice 3b: applications (New / Renewal / Amendment), product and evidence links bound to versions,
-- approval steps and decisions, readiness, internal stage vs official status, append-only history.
-- Sources: legacy docs/restore-core-halal-os/04_APPLICATION_WORKFLOW_AND_STATES.md and 06_COMPANY_APPROVAL_SETTINGS.md,
-- docs/ver2.6-existing-completion/05_DATA_MODEL_AND_STATE_MACHINE.md; TSD 0.4 s11.1 (internal vs official state), s9.7.
-- Rules applied:
--   * Internal preparation is separate from the official decision. MERANTI never submits to JAKIM/MYeHALAL; a person records
--     a filing and its reference, which is stored UNVERIFIED (work plan X1, X4). Internal approval is not certification.
--   * Any change to application content or linked evidence returns an in-review/approved application to "preparing" and
--     bumps its version. A decision is bound to the version it was made on.
--   * Readiness is an explainable checklist, not a halal verdict. Unknown never counts as complete.
--   * Scheme-specific fields and declarations are NOT modelled yet (scheme registry slice); training readiness waits for
--     the training module. Both are listed as gaps in docs/TRACEABILITY.csv.

insert into public.role_permissions (role, action, org_kind) values
  ('halal_executive', 'application.edit', null), ('quality_assurance', 'application.edit', null), ('rnd', 'application.edit', null),
  ('food_premises_pic', 'application.edit', null), ('oem_factory_qa', 'application.edit', null), ('brand_owner_qa', 'application.edit', null),
  ('halal_executive', 'application.file', null), ('restaurant_hq', 'application.file', null),
  ('halal_executive', 'task.manage', null), ('quality_assurance', 'task.manage', null), ('procurement', 'task.manage', null),
  ('rnd', 'task.manage', null), ('organization_admin', 'task.manage', null);

-- ---------------------------------------------------------------------------
-- Approval template (one per organization, steps run in order)
-- ---------------------------------------------------------------------------
create table public.approval_steps (
  org_id uuid not null references public.organizations (id) on delete cascade,
  position int not null check (position >= 1),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  roles text[] not null check (cardinality(roles) >= 1),
  quorum int not null default 1 check (quorum >= 1),
  primary key (org_id, position)
);
create function public.approval_steps_check() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from unnest(new.roles) r where not exists (select 1 from public.roles x where x.code = r)) then
    raise exception 'unknown role in approval step' using errcode = '23514';
  end if;
  if new.quorum > cardinality(new.roles) then
    raise exception 'quorum cannot exceed the number of distinct roles in the step' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger approval_steps_check before insert or update on public.approval_steps for each row execute function public.approval_steps_check();
create function public.approval_steps_audit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public._audit(coalesce(new.org_id, old.org_id), 'approval_steps.' || lower(tg_op), 'approval_steps', coalesce(new.position, old.position)::text, '{}'::jsonb);
  return coalesce(new, old);
end $$;
create trigger approval_steps_audit after insert or update or delete on public.approval_steps for each row execute function public.approval_steps_audit();

-- ---------------------------------------------------------------------------
-- Applications
-- ---------------------------------------------------------------------------
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete restrict,
  name text not null check (char_length(btrim(name)) between 1 and 200),
  app_type text not null check (app_type in ('new', 'renewal', 'amendment')),
  scheme text check (scheme ~ '^SC0[1-9]$'),
  facility_id uuid,
  responsible_id uuid references public.profiles (id) on delete set null,
  previous_application_id uuid,
  base_expiry date,
  -- Internal workflow stage. Not the official status.
  internal_stage text not null default 'draft'
    check (internal_stage in ('draft', 'preparing', 'in_review', 'changes_requested', 'rejected', 'approved', 'filed')),
  version int not null default 1,
  submitted_by uuid references public.profiles (id) on delete set null,
  submitted_at timestamptz,
  template_snapshot jsonb,
  -- Official side: a manual record by a person. External references are stored unverified.
  external_status text not null default 'not_filed' check (external_status in ('not_filed', 'filed')),
  external_ref text check (char_length(external_ref) <= 200),
  external_ref_verified boolean not null default false,
  filed_at timestamptz,
  filed_by uuid references public.profiles (id) on delete set null,
  archived_at timestamptz,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, org_id),
  foreign key (facility_id, org_id) references public.facilities (id, org_id),
  foreign key (previous_application_id, org_id) references public.applications (id, org_id),
  check ((internal_stage = 'filed') = (external_status = 'filed'))
);
create index applications_org_idx on public.applications (org_id);

create table public.application_products (
  org_id uuid not null,
  application_id uuid not null,
  product_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (application_id, product_id),
  foreign key (application_id, org_id) references public.applications (id, org_id),
  foreign key (product_id, org_id) references public.products (id, org_id)
);
create index application_products_org_idx on public.application_products (org_id);

-- Evidence links bind to the certificate VERSION that was linked. A newer version makes the link stale.
create table public.application_evidence (
  org_id uuid not null,
  application_id uuid not null,
  certificate_id uuid not null,
  linked_version_id uuid not null,
  linked_by uuid default auth.uid() references public.profiles (id) on delete set null,
  linked_at timestamptz not null default now(),
  primary key (application_id, certificate_id),
  foreign key (application_id, org_id) references public.applications (id, org_id),
  foreign key (certificate_id, org_id) references public.certificates (id, org_id),
  foreign key (linked_version_id, org_id) references public.certificate_versions (id, org_id)
);
create index application_evidence_org_idx on public.application_evidence (org_id);

create table public.application_events (
  id bigint generated always as identity primary key,
  org_id uuid not null,
  application_id uuid not null,
  event text not null,
  detail text check (char_length(detail) <= 500),
  version int,
  actor_id uuid,
  created_at timestamptz not null default now(),
  foreign key (application_id, org_id) references public.applications (id, org_id)
);
create index application_events_app_idx on public.application_events (application_id, id);

create table public.application_approvals (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  application_id uuid not null,
  application_version int not null,
  step_position int not null,
  decider_id uuid not null default auth.uid() references public.profiles (id) on delete restrict,
  role text not null,
  decision text not null check (decision in ('approved', 'changes_requested', 'rejected')),
  comment text check (char_length(comment) <= 1000),
  created_at timestamptz not null default now(),
  unique (application_id, application_version, step_position, decider_id),
  foreign key (application_id, org_id) references public.applications (id, org_id)
);
create index application_approvals_app_idx on public.application_approvals (application_id);

create trigger application_events_immutable before update or delete on public.application_events for each row execute function public.immutable_row();
create trigger application_approvals_immutable before update or delete on public.application_approvals for each row execute function public.immutable_row();
create trigger applications_touch before update on public.applications for each row execute function public.touch_updated_at();
create trigger applications_audit after insert or update on public.applications for each row execute function public.audit_row_change();

-- ---------------------------------------------------------------------------
-- Internal helpers
-- ---------------------------------------------------------------------------
create function public._app_event(p_app uuid, p_event text, p_detail text default null) returns void
language sql security definer set search_path = '' as $$
  insert into public.application_events (org_id, application_id, event, detail, version, actor_id)
  select a.org_id, a.id, p_event, p_detail, a.version, auth.uid() from public.applications a where a.id = p_app;
$$;
revoke all on function public._app_event(uuid, text, text) from public, anon, authenticated;

-- Any change to content or linked records returns a submitted/approved application to "preparing" and bumps its version.
create function public._application_touch(p_app uuid, p_event text, p_detail text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_stage text;
begin
  select internal_stage into v_stage from public.applications where id = p_app for update;
  if v_stage is null or v_stage = 'filed' then return; end if;   -- a filed record is closed
  update public.applications
     set version = version + 1,
         internal_stage = case when internal_stage in ('draft', 'in_review', 'approved', 'changes_requested', 'rejected') then 'preparing' else internal_stage end
   where id = p_app;
  perform public._app_event(p_app, p_event, p_detail);
end $$;
revoke all on function public._application_touch(uuid, text, text) from public, anon, authenticated;

create function public.can_see_application(p_app uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.applications a
    where a.id = p_app
      and ((a.facility_id is null and public.is_member(a.org_id))
        or (a.facility_id is not null and public.can_see_facility(a.org_id, a.facility_id)))
  );
$$;

-- ---------------------------------------------------------------------------
-- Application guard: legal stage moves, version bump on content change, closed record once filed
-- ---------------------------------------------------------------------------
create function public.applications_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare content_changed boolean;
begin
  if tg_op = 'DELETE' then raise exception 'applications cannot be deleted' using errcode = '42501'; end if;

  if tg_op = 'INSERT' then
    if new.responsible_id is not null and not exists (
      select 1 from public.memberships m where m.user_id = new.responsible_id and m.org_id = new.org_id and m.status = 'active') then
      raise exception 'the responsible person must be an active member of the organization' using errcode = '23514';
    end if;
    return new;
  end if;

  content_changed := (new.name, new.app_type, new.scheme, new.facility_id, new.responsible_id, new.previous_application_id, new.base_expiry)
    is distinct from (old.name, old.app_type, old.scheme, old.facility_id, old.responsible_id, old.previous_application_id, old.base_expiry);

  if old.internal_stage = 'filed' and (content_changed or new.internal_stage <> old.internal_stage) then
    raise exception 'a filed application is a closed record' using errcode = '42501';
  end if;
  if new.responsible_id is distinct from old.responsible_id and new.responsible_id is not null and not exists (
      select 1 from public.memberships m where m.user_id = new.responsible_id and m.org_id = new.org_id and m.status = 'active') then
    raise exception 'the responsible person must be an active member of the organization' using errcode = '23514';
  end if;

  if content_changed then
    if new.version = old.version then new.version := old.version + 1; end if;
    if new.internal_stage = old.internal_stage and old.internal_stage in ('draft', 'in_review', 'approved', 'changes_requested', 'rejected') then
      new.internal_stage := 'preparing';
    end if;
  end if;

  if new.internal_stage is distinct from old.internal_stage and not (
       (old.internal_stage = 'draft' and new.internal_stage in ('preparing', 'in_review'))
    or (old.internal_stage = 'preparing' and new.internal_stage = 'in_review')
    or (old.internal_stage in ('changes_requested', 'rejected') and new.internal_stage = 'preparing')
    or (old.internal_stage = 'in_review' and new.internal_stage in ('approved', 'changes_requested', 'rejected', 'preparing'))
    or (old.internal_stage = 'approved' and new.internal_stage in ('filed', 'preparing'))
  ) then
    raise exception 'illegal application stage change % -> %', old.internal_stage, new.internal_stage using errcode = '23514';
  end if;

  if new.internal_stage = 'preparing' and old.internal_stage in ('in_review', 'approved') then
    new.submitted_by := null; new.submitted_at := null; new.template_snapshot := null;
  end if;
  return new;
end $$;
create trigger applications_guard before insert or update or delete on public.applications for each row execute function public.applications_guard();

create function public.applications_events() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    perform public._app_event(new.id, 'CREATED', new.app_type);
  else
    -- content edits made directly (not through _application_touch) are recorded here, by column name only
    if (new.name, new.app_type, new.scheme, new.facility_id, new.responsible_id, new.previous_application_id, new.base_expiry)
       is distinct from (old.name, old.app_type, old.scheme, old.facility_id, old.responsible_id, old.previous_application_id, old.base_expiry) then
      perform public._app_event(new.id, 'EDITED', null);
    end if;
  end if;
  return new;
end $$;
create trigger applications_events after insert or update on public.applications for each row execute function public.applications_events();

-- Link tables: closed once filed; any change touches the application.
create function public.application_links_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_app uuid := coalesce(new.application_id, old.application_id); v_stage text;
begin
  select internal_stage into v_stage from public.applications where id = v_app;
  if v_stage = 'filed' then raise exception 'a filed application is a closed record' using errcode = '42501'; end if;
  return coalesce(new, old);
end $$;
create function public.application_products_after() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public._application_touch(coalesce(new.application_id, old.application_id),
    case when tg_op = 'INSERT' then 'PRODUCT_LINKED' else 'PRODUCT_UNLINKED' end, null);
  return coalesce(new, old);
end $$;
create trigger application_products_guard before insert or delete on public.application_products for each row execute function public.application_links_guard();
create trigger application_products_after after insert or delete on public.application_products for each row execute function public.application_products_after();

-- Content changes elsewhere that invalidate a review in progress or an approval.
create function public._touch_apps(p_apps uuid[], p_event text) returns void
language plpgsql security definer set search_path = '' as $$
declare a uuid;
begin
  foreach a in array coalesce(p_apps, '{}') loop
    if exists (select 1 from public.applications where id = a and internal_stage in ('in_review', 'approved')) then
      perform public._application_touch(a, p_event, null);
    end if;
  end loop;
end $$;
revoke all on function public._touch_apps(uuid[], text) from public, anon, authenticated;

create function public.certificate_versions_touch_apps() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public._touch_apps(array(select application_id from public.application_evidence where certificate_id = new.certificate_id), 'EVIDENCE_VERSION_CHANGED');
  return new;
end $$;
create trigger certificate_versions_touch_apps after insert on public.certificate_versions for each row execute function public.certificate_versions_touch_apps();

create function public.bom_approved_touch_apps() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'approved' and old.status is distinct from 'approved' then
    perform public._touch_apps(array(select application_id from public.application_products where product_id = new.product_id), 'BOM_CHANGED');
  end if;
  return new;
end $$;
create trigger bom_approved_touch_apps after update on public.product_bom_versions for each row execute function public.bom_approved_touch_apps();

create function public.ingredients_unverified_touch_apps() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.status = 'verified' and new.status <> 'verified' then
    perform public._touch_apps(array(
      select distinct ap.application_id
      from public.bom_lines l
      join public.product_bom_versions v on v.id = l.bom_version_id and v.status = 'approved'
      join public.application_products ap on ap.product_id = v.product_id
      where l.ingredient_id = new.id), 'INGREDIENT_REVERIFICATION_NEEDED');
  end if;
  return new;
end $$;
create trigger ingredients_unverified_touch_apps after update on public.ingredients for each row execute function public.ingredients_unverified_touch_apps();

-- ---------------------------------------------------------------------------
-- Readiness: explainable checklist. State is one of ready, missing, unknown, expired, unverified, not_applicable.
-- Detail is a short code or a count; never names, so it is safe for any member to read.
-- ---------------------------------------------------------------------------
create function public._application_readiness(p_app uuid)
returns table (item text, state text, detail text)
language plpgsql stable security definer set search_path = '' as $$
declare a public.applications%rowtype; areas text[]; f public.facilities%rowtype;
  n int; bad int; unk int; exp int; nobom int; total int; unrev int; stale int;
begin
  select * into a from public.applications where id = p_app;
  if a.id is null then return; end if;   -- internal: callers have already checked access
  select coalesce(array_agg(area), '{}') into areas from public.scheme_readiness_areas where scheme = a.scheme;

  item := 'scheme'; state := case when a.scheme is null then 'missing' else 'ready' end; detail := null; return next;

  select * into f from public.facilities where id = a.facility_id;
  item := 'facility';
  if a.facility_id is null then state := 'missing'; detail := null;
  elsif f.status <> 'active' then state := 'missing'; detail := 'inactive';
  else state := 'ready'; detail := null; end if;
  return next;

  item := 'responsible'; detail := null;
  if a.responsible_id is null then state := 'missing';
  elsif not exists (select 1 from public.memberships m where m.user_id = a.responsible_id and m.org_id = a.org_id and m.status = 'active') then
    state := 'missing'; detail := 'not_a_member';
  else state := 'ready'; end if;
  return next;

  -- products
  select count(*) into n from public.application_products ap join public.products p on p.id = ap.product_id and p.archived_at is null where ap.application_id = p_app;
  item := 'products'; detail := n::text;
  state := case when not ('products' = any (areas)) then 'not_applicable' when n = 0 then 'missing' else 'ready' end;
  return next;

  -- ingredients on the approved BOM of each linked product
  select count(*) into nobom from public.application_products ap
    where ap.application_id = p_app
      and not exists (select 1 from public.product_bom_versions v where v.product_id = ap.product_id and v.status = 'approved');
  select count(distinct l.ingredient_id), count(distinct l.ingredient_id) filter (where i.status <> 'verified' or i.archived_at is not null)
    into total, bad
    from public.application_products ap
    join public.product_bom_versions v on v.product_id = ap.product_id and v.status = 'approved'
    join public.bom_lines l on l.bom_version_id = v.id
    join public.ingredients i on i.id = l.ingredient_id
   where ap.application_id = p_app;
  item := 'ingredients';
  if not ('ingredients' = any (areas)) then state := 'not_applicable'; detail := null;
  elsif n = 0 or nobom > 0 or total = 0 then state := 'missing'; detail := case when nobom > 0 then 'no_approved_bom' else null end;
  elsif bad > 0 then state := 'unverified'; detail := bad::text;
  else state := 'ready'; detail := total::text; end if;
  return next;

  -- evidence
  select count(*), count(*) filter (where s.status = 'expired'), count(*) filter (where s.status = 'expiry_unknown'),
         count(*) filter (where s.status in ('assessment_required', 'insufficient', 'rejected', 'no_version')),
         count(*) filter (where s.version_id is distinct from ae.linked_version_id)
    into total, exp, unk, unrev, stale
    from public.application_evidence ae
    join public.certificate_status s on s.certificate_id = ae.certificate_id
   where ae.application_id = p_app;
  item := 'evidence'; detail := total::text;
  state := case when not ('evidence' = any (areas)) then 'not_applicable' when total = 0 then 'missing'
                when exp > 0 then 'expired' when unk > 0 then 'unknown' else 'ready' end;
  return next;

  item := 'evidence_reviewed'; detail := unrev::text;
  state := case when not ('evidence' = any (areas)) then 'not_applicable' when total = 0 then 'missing'
                when unrev > 0 then 'unverified' else 'ready' end;
  return next;

  item := 'evidence_current'; detail := stale::text;
  state := case when not ('evidence' = any (areas)) then 'not_applicable' when total = 0 then 'missing'
                when stale > 0 then 'unverified' else 'ready' end;
  return next;
end $$;

create function public._application_blockers(p_app uuid) returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public._application_readiness(p_app) where state not in ('ready', 'not_applicable');
$$;
revoke all on function public._application_readiness(uuid), public._application_blockers(uuid) from public, anon, authenticated;

-- Public wrappers: the caller must be able to see the application ("not found" otherwise).
create function public.application_readiness(p_app uuid)
returns table (item text, state text, detail text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.can_see_application(p_app) then raise exception 'not found' using errcode = 'P0002'; end if;
  return query select r.item, r.state, r.detail from public._application_readiness(p_app) r;
end $$;
create function public.application_blockers(p_app uuid) returns int
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.can_see_application(p_app) then raise exception 'not found' using errcode = 'P0002'; end if;
  return public._application_blockers(p_app);
end $$;

-- ---------------------------------------------------------------------------
-- Workflow functions
-- ---------------------------------------------------------------------------
create function public.application_link_evidence(p_app uuid, p_cert uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_org uuid; v_ver uuid;
begin
  select org_id into v_org from public.applications where id = p_app for update;
  if v_org is null or not public.can_see_application(p_app) then raise exception 'not found' using errcode = 'P0002'; end if;
  if not public.has_permission(v_org, 'application.edit') then raise exception 'permission denied' using errcode = '42501'; end if;
  select cv.id into v_ver from public.certificate_versions cv
    join public.certificates c on c.id = cv.certificate_id
   where c.id = p_cert and c.org_id = v_org and c.archived_at is null order by cv.version desc limit 1;
  if v_ver is null then raise exception 'not found' using errcode = 'P0002'; end if;
  if (select internal_stage from public.applications where id = p_app) = 'filed' then
    raise exception 'a filed application is a closed record' using errcode = '42501';
  end if;
  insert into public.application_evidence (org_id, application_id, certificate_id, linked_version_id)
  values (v_org, p_app, p_cert, v_ver)
  on conflict (application_id, certificate_id) do update set linked_version_id = excluded.linked_version_id, linked_by = auth.uid(), linked_at = now();
  perform public._application_touch(p_app, 'EVIDENCE_LINKED', null);
end $$;

create function public.application_unlink_evidence(p_app uuid, p_cert uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_org uuid;
begin
  select org_id into v_org from public.applications where id = p_app for update;
  if v_org is null or not public.can_see_application(p_app) then raise exception 'not found' using errcode = 'P0002'; end if;
  if not public.has_permission(v_org, 'application.edit') then raise exception 'permission denied' using errcode = '42501'; end if;
  if (select internal_stage from public.applications where id = p_app) = 'filed' then
    raise exception 'a filed application is a closed record' using errcode = '42501';
  end if;
  delete from public.application_evidence where application_id = p_app and certificate_id = p_cert;
  if found then perform public._application_touch(p_app, 'EVIDENCE_UNLINKED', null); end if;
end $$;

create function public.application_submit(p_app uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare a public.applications%rowtype; v_blockers int; v_steps jsonb; s record;
begin
  select * into a from public.applications where id = p_app for update;
  if a.id is null or not public.can_see_application(p_app) then raise exception 'not found' using errcode = 'P0002'; end if;
  if not public.has_permission(a.org_id, 'application.edit') then raise exception 'permission denied' using errcode = '42501'; end if;
  if a.internal_stage not in ('draft', 'preparing') then raise exception 'only an application in preparation can be submitted for review' using errcode = '23514'; end if;
  v_blockers := public._application_blockers(p_app);
  if v_blockers > 0 then raise exception '% readiness item(s) are not ready', v_blockers using errcode = '23514'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('position', position, 'name', name, 'roles', to_jsonb(roles), 'quorum', quorum) order by position), '[]'::jsonb)
    into v_steps from public.approval_steps where org_id = a.org_id;
  if v_steps = '[]'::jsonb then raise exception 'no approval template is configured for this organization' using errcode = '23514'; end if;
  -- every step must have enough distinct active members who can decide it
  for s in select position, roles, quorum from public.approval_steps where org_id = a.org_id loop
    if (select count(distinct m.role) from public.memberships m where m.org_id = a.org_id and m.status = 'active' and m.role = any (s.roles)) < s.quorum then
      raise exception 'approval step % has no active member who can decide it', s.position using errcode = '23514';
    end if;
  end loop;
  update public.applications set internal_stage = 'in_review', submitted_by = auth.uid(), submitted_at = now(), template_snapshot = v_steps where id = p_app;
  perform public._app_event(p_app, 'SUBMITTED', null);
end $$;

create function public.application_decide(p_app uuid, p_version int, p_decision text, p_comment text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare a public.applications%rowtype; step jsonb; cur jsonb := null; satisfied int; v_role text; v_no_self boolean; all_done boolean := true;
begin
  select * into a from public.applications where id = p_app for update;
  if a.id is null or not public.can_see_application(p_app) then raise exception 'not found' using errcode = 'P0002'; end if;
  if p_decision not in ('approved', 'changes_requested', 'rejected') then raise exception 'invalid decision' using errcode = '22023'; end if;
  if a.internal_stage <> 'in_review' then raise exception 'the application is not in review' using errcode = '23514'; end if;
  if p_version is distinct from a.version then raise exception 'the application changed since you opened it (version %)', a.version using errcode = '23514'; end if;
  if p_decision <> 'approved' and coalesce(btrim(p_comment), '') = '' then raise exception 'a comment is required' using errcode = '22023'; end if;

  -- the current step is the first one whose quorum is not yet met at this version
  for step in select value from jsonb_array_elements(a.template_snapshot) order by (value ->> 'position')::int loop
    select least(count(distinct decider_id), count(distinct role))::int into satisfied
      from public.application_approvals
     where application_id = p_app and application_version = a.version and step_position = (step ->> 'position')::int and decision = 'approved';
    if satisfied < (step ->> 'quorum')::int then cur := step; exit; end if;
  end loop;
  if cur is null then raise exception 'the application has no open approval step' using errcode = '23514'; end if;

  -- pick a role of the caller that the step accepts and that has not already decided it
  select m.role into v_role from public.memberships m
   where m.user_id = auth.uid() and m.org_id = a.org_id and m.status = 'active'
     and m.role = any (array(select jsonb_array_elements_text(cur -> 'roles')))
     and not exists (select 1 from public.application_approvals x where x.application_id = p_app and x.application_version = a.version
                       and x.step_position = (cur ->> 'position')::int and x.decision = 'approved' and x.role = m.role)
   order by m.role limit 1;
  if v_role is null then raise exception 'your role cannot decide the current step' using errcode = '42501'; end if;
  if exists (select 1 from public.application_approvals x where x.application_id = p_app and x.application_version = a.version
               and x.step_position = (cur ->> 'position')::int and x.decider_id = auth.uid()) then
    raise exception 'you have already decided this step' using errcode = '42501';
  end if;
  select coalesce(no_self_approval, true) into v_no_self from public.organization_settings where org_id = a.org_id;
  if p_decision = 'approved' and coalesce(v_no_self, true) and a.submitted_by is not distinct from auth.uid() then
    raise exception 'the submitter cannot approve their own application' using errcode = '42501';
  end if;

  insert into public.application_approvals (org_id, application_id, application_version, step_position, role, decision, comment)
  values (a.org_id, p_app, a.version, (cur ->> 'position')::int, v_role, p_decision, p_comment);

  if p_decision = 'changes_requested' then
    update public.applications set internal_stage = 'changes_requested' where id = p_app;
  elsif p_decision = 'rejected' then
    update public.applications set internal_stage = 'rejected' where id = p_app;
  else
    for step in select value from jsonb_array_elements(a.template_snapshot) loop
      select least(count(distinct decider_id), count(distinct role))::int into satisfied
        from public.application_approvals
       where application_id = p_app and application_version = a.version and step_position = (step ->> 'position')::int and decision = 'approved';
      if satisfied < (step ->> 'quorum')::int then all_done := false; end if;
    end loop;
    if all_done then update public.applications set internal_stage = 'approved' where id = p_app; end if;
  end if;
  perform public._app_event(p_app, 'DECISION_' || upper(p_decision), (cur ->> 'name'));
end $$;

-- A person records that they filed the application with the authority and the reference they were given.
-- MERANTI does not file anything and does not verify the reference (work plan X1, X4).
create function public.application_record_filing(p_app uuid, p_reference text) returns void
language plpgsql security definer set search_path = '' as $$
declare a public.applications%rowtype;
begin
  select * into a from public.applications where id = p_app for update;
  if a.id is null or not public.can_see_application(p_app) then raise exception 'not found' using errcode = 'P0002'; end if;
  if not public.has_permission(a.org_id, 'application.file') then raise exception 'permission denied' using errcode = '42501'; end if;
  if a.internal_stage <> 'approved' then raise exception 'only an approved application can be recorded as filed' using errcode = '23514'; end if;
  if coalesce(btrim(p_reference), '') = '' then raise exception 'a reference is required' using errcode = '22023'; end if;
  if public._application_blockers(p_app) > 0 then raise exception 'readiness changed since approval; re-review is required' using errcode = '23514'; end if;
  update public.applications
     set internal_stage = 'filed', external_status = 'filed', external_ref = left(btrim(p_reference), 200),
         external_ref_verified = false, filed_at = now(), filed_by = auth.uid()
   where id = p_app;
  perform public._app_event(p_app, 'FILING_RECORDED', 'reference stored unverified');
end $$;

revoke all on function
  public.can_see_application(uuid), public.application_readiness(uuid), public.application_blockers(uuid),
  public.application_link_evidence(uuid, uuid), public.application_unlink_evidence(uuid, uuid), public.application_submit(uuid),
  public.application_decide(uuid, int, text, text), public.application_record_filing(uuid, text)
  from public, anon;
grant execute on function
  public.can_see_application(uuid), public.application_readiness(uuid), public.application_blockers(uuid),
  public.application_link_evidence(uuid, uuid), public.application_unlink_evidence(uuid, uuid), public.application_submit(uuid),
  public.application_decide(uuid, int, text, text), public.application_record_filing(uuid, text)
  to authenticated;

-- ---------------------------------------------------------------------------
-- Privileges and RLS
-- ---------------------------------------------------------------------------
revoke all on public.approval_steps, public.applications, public.application_products, public.application_evidence,
  public.application_events, public.application_approvals from public, anon, authenticated;
grant select on public.approval_steps, public.applications, public.application_products, public.application_evidence,
  public.application_events, public.application_approvals to authenticated;
grant insert (org_id, position, name, roles, quorum) on public.approval_steps to authenticated;
grant update (name, roles, quorum) on public.approval_steps to authenticated;
grant delete on public.approval_steps to authenticated;
grant insert (org_id, name, app_type, scheme, facility_id, responsible_id, previous_application_id, base_expiry) on public.applications to authenticated;
grant update (name, scheme, facility_id, responsible_id, previous_application_id, base_expiry, archived_at) on public.applications to authenticated;
grant insert (org_id, application_id, product_id) on public.application_products to authenticated;
grant delete on public.application_products to authenticated;

alter table public.approval_steps enable row level security;
alter table public.applications enable row level security;
alter table public.application_products enable row level security;
alter table public.application_evidence enable row level security;
alter table public.application_events enable row level security;
alter table public.application_approvals enable row level security;

create policy approval_steps_select on public.approval_steps for select to authenticated using (public.is_member(org_id));
create policy approval_steps_insert on public.approval_steps for insert to authenticated with check (public.has_permission(org_id, 'org.edit'));
create policy approval_steps_update on public.approval_steps for update to authenticated
  using (public.has_permission(org_id, 'org.edit')) with check (public.has_permission(org_id, 'org.edit'));
create policy approval_steps_delete on public.approval_steps for delete to authenticated using (public.has_permission(org_id, 'org.edit'));

create policy applications_select on public.applications for select to authenticated
  using ((facility_id is null and public.is_member(org_id)) or (facility_id is not null and public.can_see_facility(org_id, facility_id)));
create policy applications_insert on public.applications for insert to authenticated
  with check (public.has_permission(org_id, 'application.edit') and (facility_id is null or public.can_see_facility(org_id, facility_id)));
create policy applications_update on public.applications for update to authenticated
  using (public.has_permission(org_id, 'application.edit') and public.can_see_application(id))
  with check (public.has_permission(org_id, 'application.edit') and (facility_id is null or public.can_see_facility(org_id, facility_id)));

create policy application_products_select on public.application_products for select to authenticated using (public.can_see_application(application_id));
create policy application_products_insert on public.application_products for insert to authenticated
  with check (public.has_permission(org_id, 'application.edit') and public.can_see_application(application_id));
create policy application_products_delete on public.application_products for delete to authenticated
  using (public.has_permission(org_id, 'application.edit') and public.can_see_application(application_id));
create policy application_evidence_select on public.application_evidence for select to authenticated using (public.can_see_application(application_id));
create policy application_events_select on public.application_events for select to authenticated using (public.can_see_application(application_id));
create policy application_approvals_select on public.application_approvals for select to authenticated using (public.can_see_application(application_id));
