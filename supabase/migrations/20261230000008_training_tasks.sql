-- MERANTI slice 4b: training records (OS14), the training readiness item, and task rules for findings, CAPA and training.
-- Sources: legacy Ver 2.6 (training: internal or external, provider and expiry recorded; expired training is no longer valid),
-- restore-core readiness rule (a valid or verified training record must exist), TSD 0.4 s11.6 (TASK-001/002/003/006/007).
-- Rules added here: TASK-001 finding confirmed without CAPA; TASK-002 CAPA due within 7 days; TASK-003 CAPA overdue (escalates to
-- Halal Executive); TASK-006 evidence or effectiveness verification awaiting review; TASK-007 root cause or plan awaiting approval;
-- TASK-N03 (proposed) CAPA needs a plan; TASK-N04 (proposed) training expired, expiring or without evidence.
-- A missing expiry is "unknown", never complete. Editing a verified training record removes its verification.

insert into public.role_permissions (role, action, org_kind) values
  ('halal_executive', 'training.manage', null), ('quality_assurance', 'training.manage', null),
  ('food_premises_pic', 'training.manage', null), ('organization_admin', 'training.manage', null),
  ('halal_executive', 'training.verify', null), ('quality_assurance', 'training.verify', null);

-- Premises organizations (food premises) have no Halal Executive or QA in the legacy seed: the premises PIC prepares,
-- Restaurant HQ reviews. Without these rows nobody there could verify training or review certificates.
-- PROPOSED; to be confirmed with Aina (see docs/DECISIONS.md D-12).
insert into public.role_permissions (role, action, org_kind) values
  ('restaurant_hq', 'training.verify', null),
  ('restaurant_hq', 'cert.review', 'buyer'),
  ('food_premises_pic', 'cert.manage', null);

create table public.training_records (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete restrict,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  kind text not null default 'internal' check (kind in ('internal', 'external')),
  provider text check (char_length(provider) <= 200),
  trainee_label text not null check (char_length(btrim(trainee_label)) between 1 and 200),
  trained_on date,
  expires_on date,
  evidence_ref text check (char_length(evidence_ref) <= 500),
  verified_by uuid references public.profiles (id) on delete set null,
  verified_at timestamptz,
  archived_at timestamptz,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, org_id),
  check (trained_on is null or expires_on is null or expires_on >= trained_on)
);
create index training_records_org_idx on public.training_records (org_id);
create trigger training_touch before update on public.training_records for each row execute function public.touch_updated_at();
create trigger training_audit after insert or update on public.training_records for each row execute function public.audit_row_change();

-- Editing the content of a verified record removes the verification (a person must verify what is now on record).
create function public.training_reset_verification() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.verified_at is not null and new.verified_at is not distinct from old.verified_at
     and (new.title, new.kind, new.provider, new.trainee_label, new.trained_on, new.expires_on, new.evidence_ref)
         is distinct from (old.title, old.kind, old.provider, old.trainee_label, old.trained_on, old.expires_on, old.evidence_ref) then
    new.verified_by := null; new.verified_at := null;
  end if;
  return new;
end $$;
create trigger training_reset_verification before update on public.training_records for each row execute function public.training_reset_verification();

create view public.training_status with (security_invoker = true) as
select t.id as training_id, t.org_id, t.expires_on,
  case
    when t.expires_on is not null and t.expires_on < current_date then 'expired'
    when t.expires_on is null then 'expiry_unknown'
    when t.evidence_ref is null then 'evidence_missing'
    when t.verified_at is not null then 'verified'
    else 'pending_verification'
  end as status,
  (t.expires_on is not null and t.expires_on >= current_date
     and t.expires_on <= current_date + (coalesce(s.expiring_soon_days, 60) || ' days')::interval) as expiring_soon
from public.training_records t
left join public.organization_settings s on s.org_id = t.org_id
where t.archived_at is null;

create function public.training_verify(p_training uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.training_records%rowtype;
begin
  select * into t from public.training_records where id = p_training and archived_at is null for update;
  if t.id is null or not public.is_member(t.org_id) then raise exception 'not found' using errcode = 'P0002'; end if;
  if not public.has_permission(t.org_id, 'training.verify') then raise exception 'permission denied' using errcode = '42501'; end if;
  if t.evidence_ref is null then raise exception 'training evidence is required before verification' using errcode = '23514'; end if;
  if t.expires_on is null then raise exception 'an expiry date is required before verification' using errcode = '23514'; end if;
  if t.expires_on < current_date then raise exception 'expired training cannot be verified' using errcode = '23514'; end if;
  update public.training_records set verified_by = auth.uid(), verified_at = now() where id = p_training;
  perform public._audit(t.org_id, 'training.verify', 'training_records', p_training::text, '{}'::jsonb);
end $$;

revoke all on public.training_records, public.training_status from public, anon, authenticated;
grant select on public.training_records, public.training_status to authenticated;
grant insert (org_id, title, kind, provider, trainee_label, trained_on, expires_on, evidence_ref) on public.training_records to authenticated;
grant update (title, kind, provider, trainee_label, trained_on, expires_on, evidence_ref, archived_at) on public.training_records to authenticated;
revoke all on function public.training_verify(uuid) from public, anon;
grant execute on function public.training_verify(uuid) to authenticated;
alter table public.training_records enable row level security;
create policy training_select on public.training_records for select to authenticated using (public.is_member(org_id));
create policy training_insert on public.training_records for insert to authenticated with check (public.has_permission(org_id, 'training.manage'));
create policy training_update on public.training_records for update to authenticated
  using (public.has_permission(org_id, 'training.manage')) with check (public.has_permission(org_id, 'training.manage'));

-- ---------------------------------------------------------------------------
-- Readiness now includes the training item (replaces the function from migration 5; same signature)
-- ---------------------------------------------------------------------------
create or replace function public._application_readiness(p_app uuid)
returns table (item text, state text, detail text)
language plpgsql stable security definer set search_path = '' as $$
declare a public.applications%rowtype; areas text[]; f public.facilities%rowtype;
  n int; bad int; unk int; exp int; nobom int; total int; unrev int; stale int; tv int; tp int; te int; tu int;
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

  -- training: a verified, unexpired record must exist in the organization (legacy rule; the training module now exists)
  select count(*) filter (where s.status = 'verified'),
         count(*) filter (where s.status in ('pending_verification', 'evidence_missing')),
         count(*) filter (where s.status = 'expired'),
         count(*) filter (where s.status = 'expiry_unknown')
    into tv, tp, te, tu from public.training_status s where s.org_id = a.org_id;
  item := 'training'; detail := tv::text;
  state := case when not ('training' = any (areas)) then 'not_applicable' when tv > 0 then 'ready' when tp > 0 then 'unverified'
                when te > 0 then 'expired' when tu > 0 then 'unknown' else 'missing' end;
  return next;
end $$;

-- ---------------------------------------------------------------------------
-- Tasks: new subject types, new rules, visibility that follows the subject
-- ---------------------------------------------------------------------------
alter table public.tasks drop constraint tasks_subject_type_check;
alter table public.tasks add constraint tasks_subject_type_check check (subject_type in ('application', 'certificate', 'ingredient', 'finding', 'capa', 'training'));

create or replace function public._tasks_desired(p_org uuid)
returns table (rule_id text, subject_type text, subject_id uuid, dedupe_key text, title_key text, params jsonb,
               priority text, owner_role text, owner_user uuid, due_on date)
language sql stable security definer set search_path = '' as $$
  select 'TASK-004', 'application', a.id, 'TASK-004:app:' || a.id, 'tasks.completeApplication',
         jsonb_build_object('name', a.name, 'count', public._application_blockers(a.id)),
         'normal', null::text, a.responsible_id, null::date
    from public.applications a
   where a.org_id = p_org and a.archived_at is null and a.internal_stage in ('draft', 'preparing', 'changes_requested', 'rejected')
     and public._application_blockers(a.id) > 0
  union all
  select 'TASK-008', 'certificate', c.id, 'TASK-008:cert:' || c.id,
         case when s.status = 'expired' then 'tasks.certExpired' else 'tasks.certExpiring' end,
         jsonb_build_object('number', coalesce(c.cert_number, ''), 'expires_on', s.expires_on),
         case when s.status = 'expired' then 'high' else 'normal' end, 'halal_executive', null::uuid, s.expires_on
    from public.certificates c join public.certificate_status s on s.certificate_id = c.id
   where c.org_id = p_org and (s.status = 'expired' or s.expiring_soon)
  union all
  select 'TASK-N01', 'ingredient', i.id, 'TASK-N01:ing:' || i.id, 'tasks.reviewIngredient',
         jsonb_build_object('name', i.name), 'normal', 'quality_assurance', null::uuid, null::date
    from public.ingredients i where i.org_id = p_org and i.archived_at is null and i.status = 'needs_review'
  union all
  select 'TASK-N02', 'certificate', c.id, 'TASK-N02:cert:' || c.id, 'tasks.reviewCertificate',
         jsonb_build_object('number', coalesce(c.cert_number, '')), 'normal', 'quality_assurance', null::uuid, null::date
    from public.certificates c join public.certificate_status s on s.certificate_id = c.id
   where c.org_id = p_org and s.status = 'assessment_required'
  union all
  -- TASK-001: a confirmed finding has no CAPA yet
  select 'TASK-001', 'finding', f.id, 'TASK-001:finding:' || f.id, 'tasks.createCapa',
         jsonb_build_object('title', f.title), case when f.severity = 'critical' then 'high' else 'normal' end,
         'quality_assurance', null::uuid, null::date
    from public.findings f
   where f.org_id = p_org and f.status = 'confirmed'
     and not exists (select 1 from public.capas c where c.finding_id = f.id and c.status <> 'cancelled')
  union all
  -- TASK-002: CAPA due within 7 days (not yet overdue)
  select 'TASK-002', 'capa', c.id, 'TASK-002:capa:' || c.id, 'tasks.capaDueSoon',
         jsonb_build_object('title', c.title, 'due_on', c.due_on), 'high', null::text, c.owner_id, c.due_on
    from public.capas c
   where c.org_id = p_org and c.status not in ('closed', 'cancelled') and c.due_on is not null
     and c.due_on >= current_date and c.due_on <= current_date + 7
  union all
  -- TASK-003: CAPA overdue; surfaces to the owner and escalates to the Halal Executive
  select 'TASK-003', 'capa', c.id, 'TASK-003:capa:' || c.id, 'tasks.capaOverdue',
         jsonb_build_object('title', c.title, 'due_on', c.due_on), 'high', 'halal_executive', c.owner_id, c.due_on
    from public.capas c
   where c.org_id = p_org and c.status not in ('closed', 'cancelled') and c.due_on is not null and c.due_on < current_date
  union all
  -- TASK-006: evidence awaiting review, effectiveness awaiting verification, verified CAPA awaiting closure
  select 'TASK-006', 'capa', c.id, 'TASK-006:capa:' || c.id || ':' || c.status ||
           case when c.status = 'effectiveness_verification' and c.effectiveness_verified_by is not null then ':verified' else '' end,
         case when c.status = 'evidence_review' then 'tasks.reviewCapaEvidence'
              when c.effectiveness_verified_by is null then 'tasks.verifyEffectiveness' else 'tasks.closeCapa' end,
         jsonb_build_object('title', c.title), 'normal',
         case when c.status = 'effectiveness_verification' and c.effectiveness_verified_by is not null then 'halal_executive' else 'quality_assurance' end,
         null::uuid, c.due_on
    from public.capas c where c.org_id = p_org and c.status in ('evidence_review', 'effectiveness_verification')
  union all
  -- TASK-007: root cause review or plan approval awaiting a decision
  select 'TASK-007', 'capa', c.id, 'TASK-007:capa:' || c.id || ':' || c.status,
         case when c.status = 'root_cause_review' then 'tasks.reviewRootCause' else 'tasks.approveCapaPlan' end,
         jsonb_build_object('title', c.title), 'normal',
         case when c.status = 'root_cause_review' then 'quality_assurance' else 'halal_executive' end, null::uuid, c.due_on
    from public.capas c where c.org_id = p_org and c.status in ('root_cause_review', 'plan_pending_approval')
  union all
  -- TASK-N03 (proposed): CAPA needs a plan, or a returned plan needs revising
  select 'TASK-N03', 'capa', c.id, 'TASK-N03:capa:' || c.id || ':' || c.status,
         case when c.status = 'confirmed' then 'tasks.proposeCapaPlan' else 'tasks.reviseCapaPlan' end,
         jsonb_build_object('title', c.title), case when c.severity = 'critical' then 'high' else 'normal' end,
         'quality_assurance', c.owner_id, c.due_on
    from public.capas c where c.org_id = p_org and c.status in ('confirmed', 'returned_for_correction')
  union all
  -- TASK-N04 (proposed): training expired, expiring soon, or without evidence
  select 'TASK-N04', 'training', t.id, 'TASK-N04:training:' || t.id,
         case when s.status = 'expired' then 'tasks.trainingExpired' when s.status = 'evidence_missing' then 'tasks.trainingEvidence'
              when s.status = 'expiry_unknown' then 'tasks.trainingExpiryUnknown' else 'tasks.trainingExpiring' end,
         jsonb_build_object('title', t.title), case when s.status = 'expired' then 'high' else 'normal' end,
         'halal_executive', null::uuid, t.expires_on
    from public.training_records t join public.training_status s on s.training_id = t.id
   where t.org_id = p_org and (s.status in ('expired', 'evidence_missing', 'expiry_unknown') or s.expiring_soon);
$$;
revoke all on function public._tasks_desired(uuid) from public, anon, authenticated;

create or replace function public.tasks_refresh(p_org uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_created int := 0; v_updated int := 0; v_resolved int := 0;
begin
  if not public.is_member(p_org) then raise exception 'not found' using errcode = 'P0002'; end if;
  if not public.has_permission(p_org, 'task.manage') then raise exception 'permission denied' using errcode = '42501'; end if;

  update public.tasks t set status = 'done', outcome = 'resolved_by_rule', closed_at = now()
   where t.org_id = p_org and t.status = 'open'
     and t.rule_id in ('TASK-001', 'TASK-002', 'TASK-003', 'TASK-004', 'TASK-006', 'TASK-007', 'TASK-008', 'TASK-N01', 'TASK-N02', 'TASK-N03', 'TASK-N04')
     and not exists (select 1 from public._tasks_desired(p_org) d where d.dedupe_key = t.dedupe_key);
  get diagnostics v_resolved = row_count;

  update public.tasks t set priority = d.priority, params = d.params, title_key = d.title_key, due_on = d.due_on,
                            owner_role = d.owner_role, owner_user = d.owner_user
    from public._tasks_desired(p_org) d
   where t.org_id = p_org and t.status = 'open' and t.dedupe_key = d.dedupe_key
     and (t.priority, t.params, t.title_key, t.due_on, t.owner_role, t.owner_user)
         is distinct from (d.priority, d.params, d.title_key, d.due_on, d.owner_role, d.owner_user);
  get diagnostics v_updated = row_count;

  insert into public.tasks (org_id, rule_id, subject_type, subject_id, dedupe_key, title_key, params, priority, owner_role, owner_user, due_on)
  select p_org, d.rule_id, d.subject_type, d.subject_id, d.dedupe_key, d.title_key, d.params, d.priority, d.owner_role, d.owner_user, d.due_on
    from public._tasks_desired(p_org) d
   where not exists (select 1 from public.tasks x where x.org_id = p_org and x.dedupe_key = d.dedupe_key and x.status = 'open')
     and not exists (select 1 from public.tasks x where x.org_id = p_org and x.dedupe_key = d.dedupe_key
                       and x.outcome = 'dismissed' and x.closed_at > now() - interval '7 days');
  get diagnostics v_created = row_count;

  if v_created + v_updated + v_resolved > 0 then
    perform public._audit(p_org, 'tasks.refresh', 'tasks', null, jsonb_build_object('created', v_created, 'updated', v_updated, 'resolved', v_resolved));
  end if;
  return jsonb_build_object('created', v_created, 'updated', v_updated, 'resolved', v_resolved);
end $$;

drop policy tasks_select on public.tasks;
create policy tasks_select on public.tasks for select to authenticated
  using (public.is_member(org_id) and (
    case subject_type
      when 'application' then public.can_see_application(subject_id)
      when 'capa' then public.can_see_capa(subject_id)
      when 'finding' then exists (select 1 from public.findings f where f.id = subject_id and public.can_see_audit(f.audit_id))
      else true
    end));
