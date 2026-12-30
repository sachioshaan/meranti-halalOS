-- MERANTI slice 4a: audit reports, findings and CAPA (OS12, OS13).
-- Sources: TSD 0.4 s11.2 (finding states), s11.3 (CAPA states), s8 (agent rules: an agent cannot close a CAPA without
-- effectiveness verification), Bible 1.0 chapter 07 Figure 08; legacy capa rules (Ver 2.6: changing content after verification
-- removes the verification; closed CAPA cannot be reassigned; closure needs evidence and a Halal Executive).
-- Principles:
--   * "Work done", "evidence accepted" and "effectiveness verified" are three separate facts, each recorded with who and when,
--     and all are distinct from any official authority action.
--   * Severity classes are operational design proposals, not official regulatory classifications.
--   * A finding is confirmed by a person before any CAPA is generated.
--   * Closure needs verified effectiveness and an authorised role; a request that lacks it is refused (no exceptions for callers).
--   * Roles that approve a step cannot be the person who proposed it or who did the work (separation of duties).
--   * The REOPENED state of the TSD is handled as a transition back to in_progress with history; no separate state.

insert into public.role_permissions (role, action, org_kind) values
  ('halal_executive', 'audit.manage', null), ('quality_assurance', 'audit.manage', null),
  ('halal_executive', 'finding.review', null), ('quality_assurance', 'finding.review', null),
  ('halal_executive', 'capa.review', null), ('quality_assurance', 'capa.review', null),
  ('halal_executive', 'capa.approve_plan', null),
  ('halal_executive', 'capa.close', null);

-- ---------------------------------------------------------------------------
-- Audit reports and findings
-- ---------------------------------------------------------------------------
create table public.audit_reports (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete restrict,
  reference text not null check (char_length(btrim(reference)) between 1 and 80),
  audit_type text not null default 'internal' check (audit_type in ('internal', 'certification_body', 'authority', 'supplier')),
  audited_on date not null,
  facility_id uuid,
  auditor text check (char_length(auditor) <= 200),
  notes text check (char_length(notes) <= 2000),
  archived_at timestamptz,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, org_id),
  unique (org_id, reference),
  foreign key (facility_id, org_id) references public.facilities (id, org_id)
);
create index audit_reports_org_idx on public.audit_reports (org_id);

create table public.findings (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete restrict,
  audit_id uuid not null,
  seq int not null check (seq >= 1),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  detail text check (char_length(detail) <= 4000),
  severity text not null default 'minor' check (severity in ('critical', 'major', 'minor', 'observation')),
  status text not null default 'pending_review'
    check (status in ('extracted', 'pending_review', 'confirmed', 'action_required', 'resolved', 'rejected', 'needs_clarification', 'reopened')),
  review_note text check (char_length(review_note) <= 1000),
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, org_id),
  unique (audit_id, seq),
  foreign key (audit_id, org_id) references public.audit_reports (id, org_id)
);
create index findings_org_idx on public.findings (org_id);

create trigger audit_reports_touch before update on public.audit_reports for each row execute function public.touch_updated_at();
create trigger findings_touch before update on public.findings for each row execute function public.touch_updated_at();
create trigger audit_reports_audit after insert or update on public.audit_reports for each row execute function public.audit_row_change();
create trigger findings_audit after insert or update on public.findings for each row execute function public.audit_row_change();

-- A confirmed finding whose content changes must be confirmed again.
create function public.findings_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status is distinct from old.status and not (
       (old.status in ('extracted', 'pending_review', 'needs_clarification') and new.status in ('pending_review', 'confirmed', 'rejected', 'needs_clarification'))
    or (old.status = 'confirmed' and new.status in ('pending_review', 'action_required', 'rejected'))
    or (old.status = 'action_required' and new.status in ('resolved', 'confirmed', 'pending_review'))
    or (old.status = 'resolved' and new.status = 'reopened')
    or (old.status = 'reopened' and new.status in ('resolved', 'action_required', 'confirmed'))
    or (old.status = 'rejected' and new.status = 'pending_review')
  ) then
    raise exception 'illegal finding status change % -> %', old.status, new.status using errcode = '23514';
  end if;
  if new.status = old.status and old.status = 'confirmed'
     and (new.title, new.detail, new.severity) is distinct from (old.title, old.detail, old.severity) then
    new.status := 'pending_review'; new.reviewed_by := null; new.reviewed_at := null;
  end if;
  return new;
end $$;
create trigger findings_guard before update on public.findings for each row execute function public.findings_guard();

create function public.can_see_audit(p_audit uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.audit_reports a where a.id = p_audit
    and ((a.facility_id is null and public.is_member(a.org_id)) or (a.facility_id is not null and public.can_see_facility(a.org_id, a.facility_id))));
$$;

-- ---------------------------------------------------------------------------
-- CAPA
-- ---------------------------------------------------------------------------
create table public.capas (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete restrict,
  finding_id uuid,
  source_label text check (char_length(source_label) <= 200),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  severity text not null default 'minor' check (severity in ('critical', 'major', 'minor')),
  status text not null default 'confirmed' check (status in (
    'confirmed', 'root_cause_review', 'plan_pending_approval', 'open', 'in_progress', 'evidence_review',
    'effectiveness_verification', 'closed', 'returned_for_correction', 'cancelled')),
  owner_id uuid references public.profiles (id) on delete set null,
  due_on date,
  due_exception text check (char_length(due_exception) <= 500),   -- approved exception when no due date is recorded
  root_cause text check (char_length(root_cause) <= 4000),
  action_plan text check (char_length(action_plan) <= 4000),
  evidence_note text check (char_length(evidence_note) <= 4000),
  effectiveness_note text check (char_length(effectiveness_note) <= 2000),
  return_note text check (char_length(return_note) <= 1000),
  proposed_by uuid references public.profiles (id) on delete set null,
  root_cause_reviewed_by uuid references public.profiles (id) on delete set null,
  plan_approved_by uuid references public.profiles (id) on delete set null,
  plan_approved_at timestamptz,
  evidence_accepted_by uuid references public.profiles (id) on delete set null,
  evidence_accepted_at timestamptz,
  effectiveness_verified_by uuid references public.profiles (id) on delete set null,
  effectiveness_verified_at timestamptz,
  closed_by uuid references public.profiles (id) on delete set null,
  closed_at timestamptz,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, org_id),
  foreign key (finding_id, org_id) references public.findings (id, org_id),
  check ((status = 'closed') = (closed_at is not null))
);
create index capas_org_idx on public.capas (org_id);
-- at most one live CAPA per finding
create unique index capas_one_live_per_finding on public.capas (finding_id) where finding_id is not null and status not in ('cancelled');

create table public.capa_events (
  id bigint generated always as identity primary key,
  org_id uuid not null,
  capa_id uuid not null,
  event text not null,
  detail text check (char_length(detail) <= 500),
  actor_id uuid,
  created_at timestamptz not null default now(),
  foreign key (capa_id, org_id) references public.capas (id, org_id)
);
create index capa_events_capa_idx on public.capa_events (capa_id, id);
create trigger capa_events_immutable before update or delete on public.capa_events for each row execute function public.immutable_row();
create trigger capas_touch before update on public.capas for each row execute function public.touch_updated_at();
create trigger capas_audit after insert or update on public.capas for each row execute function public.audit_row_change();

create function public._capa_event(p_capa uuid, p_event text, p_detail text default null) returns void
language sql security definer set search_path = '' as $$
  insert into public.capa_events (org_id, capa_id, event, detail, actor_id)
  select c.org_id, c.id, p_event, p_detail, auth.uid() from public.capas c where c.id = p_capa;
$$;
revoke all on function public._capa_event(uuid, text, text) from public, anon, authenticated;

create function public.can_see_capa(p_capa uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.capas c
    left join public.findings f on f.id = c.finding_id
    where c.id = p_capa
      and public.is_member(c.org_id)
      and (f.id is null or public.can_see_audit(f.audit_id))
  );
$$;

-- Guard: legal transitions for every caller; closed and cancelled records are not reassigned; content changes after
-- evidence acceptance remove the acceptance and the effectiveness verification (Ver 2.6 rule).
create function public.capas_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then raise exception 'CAPA records cannot be deleted' using errcode = '42501'; end if;
  if tg_op = 'INSERT' then
    if new.owner_id is not null and not exists (select 1 from public.memberships m where m.user_id = new.owner_id and m.org_id = new.org_id and m.status = 'active') then
      raise exception 'the owner must be an active member of the organization' using errcode = '23514';
    end if;
    return new;
  end if;

  if old.status in ('closed', 'cancelled') and new.status = old.status
     and (new.owner_id, new.due_on, new.severity, new.title, new.root_cause, new.action_plan, new.evidence_note)
         is distinct from (old.owner_id, old.due_on, old.severity, old.title, old.root_cause, old.action_plan, old.evidence_note) then
    raise exception 'a closed or cancelled CAPA cannot be changed' using errcode = '42501';
  end if;
  if new.owner_id is distinct from old.owner_id and new.owner_id is not null and not exists (
      select 1 from public.memberships m where m.user_id = new.owner_id and m.org_id = new.org_id and m.status = 'active') then
    raise exception 'the owner must be an active member of the organization' using errcode = '23514';
  end if;

  if new.status is distinct from old.status and not (
       (old.status in ('confirmed', 'returned_for_correction') and new.status in ('root_cause_review', 'cancelled'))
    or (old.status = 'root_cause_review' and new.status in ('plan_pending_approval', 'returned_for_correction', 'cancelled'))
    or (old.status = 'plan_pending_approval' and new.status in ('open', 'returned_for_correction', 'cancelled'))
    or (old.status = 'open' and new.status in ('in_progress', 'cancelled'))
    or (old.status = 'in_progress' and new.status in ('evidence_review', 'cancelled'))
    or (old.status = 'evidence_review' and new.status in ('effectiveness_verification', 'in_progress', 'cancelled'))
    or (old.status = 'effectiveness_verification' and new.status in ('closed', 'in_progress', 'cancelled'))
    or (old.status = 'closed' and new.status = 'in_progress')
  ) then
    raise exception 'illegal CAPA status change % -> %', old.status, new.status using errcode = '23514';
  end if;

  if new.status = 'closed' and (new.effectiveness_verified_by is null or new.evidence_accepted_by is null) then
    raise exception 'effectiveness verification and accepted evidence are required before closure' using errcode = '23514';
  end if;

  -- content edited without a stage change
  if new.status = old.status then
    if old.status in ('evidence_review', 'effectiveness_verification')
       and (new.root_cause, new.action_plan, new.evidence_note) is distinct from (old.root_cause, old.action_plan, old.evidence_note) then
      new.status := 'evidence_review';
      new.evidence_accepted_by := null; new.evidence_accepted_at := null;
      new.effectiveness_verified_by := null; new.effectiveness_verified_at := null; new.effectiveness_note := null;
    elsif old.status in ('root_cause_review', 'plan_pending_approval')
       and (new.root_cause, new.action_plan) is distinct from (old.root_cause, old.action_plan) then
      new.status := 'root_cause_review';
      new.root_cause_reviewed_by := null; new.plan_approved_by := null; new.plan_approved_at := null;
    end if;
  end if;
  return new;
end $$;
create trigger capas_guard before insert or update or delete on public.capas for each row execute function public.capas_guard();

-- ---------------------------------------------------------------------------
-- Functions: audits, findings
-- ---------------------------------------------------------------------------
create function public.finding_add(p_audit uuid, p_title text, p_detail text default null, p_severity text default 'minor') returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_org uuid; v_seq int; v_id uuid;
begin
  select org_id into v_org from public.audit_reports where id = p_audit and archived_at is null for update;
  if v_org is null or not public.can_see_audit(p_audit) then raise exception 'not found' using errcode = 'P0002'; end if;
  if not public.has_permission(v_org, 'audit.manage') then raise exception 'permission denied' using errcode = '42501'; end if;
  select coalesce(max(seq), 0) + 1 into v_seq from public.findings where audit_id = p_audit;
  insert into public.findings (org_id, audit_id, seq, title, detail, severity) values (v_org, p_audit, v_seq, p_title, p_detail, coalesce(p_severity, 'minor'))
  returning id into v_id;
  return v_id;
end $$;

create function public.finding_review(p_finding uuid, p_decision text, p_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare f public.findings%rowtype; v_new text;
begin
  select * into f from public.findings where id = p_finding for update;
  if f.id is null or not public.can_see_audit(f.audit_id) then raise exception 'not found' using errcode = 'P0002'; end if;
  if not public.has_permission(f.org_id, 'finding.review') then raise exception 'permission denied' using errcode = '42501'; end if;
  if p_decision not in ('confirm', 'reject', 'clarify') then raise exception 'invalid decision' using errcode = '22023'; end if;
  if p_decision <> 'confirm' and coalesce(btrim(p_note), '') = '' then raise exception 'a note is required' using errcode = '22023'; end if;
  if f.status not in ('extracted', 'pending_review', 'needs_clarification') then raise exception 'the finding is not awaiting review' using errcode = '23514'; end if;
  v_new := case p_decision when 'confirm' then 'confirmed' when 'reject' then 'rejected' else 'needs_clarification' end;
  update public.findings set status = v_new, review_note = p_note, reviewed_by = auth.uid(), reviewed_at = now() where id = p_finding;
  perform public._audit(f.org_id, 'finding.' || p_decision, 'findings', p_finding::text, '{}'::jsonb);
end $$;

-- ---------------------------------------------------------------------------
-- Functions: CAPA lifecycle
-- ---------------------------------------------------------------------------
create function public.capa_create_from_finding(p_finding uuid, p_title text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare f public.findings%rowtype; a public.audit_reports%rowtype; v_id uuid;
begin
  select * into f from public.findings where id = p_finding for update;
  if f.id is null or not public.can_see_audit(f.audit_id) then raise exception 'not found' using errcode = 'P0002'; end if;
  if not public.has_permission(f.org_id, 'capa.update') then raise exception 'permission denied' using errcode = '42501'; end if;
  if f.status <> 'confirmed' then raise exception 'the finding must be confirmed by a person before a CAPA is created' using errcode = '23514'; end if;
  if exists (select 1 from public.capas where finding_id = p_finding and status <> 'cancelled') then
    raise exception 'a CAPA already exists for this finding' using errcode = '23505';
  end if;
  select * into a from public.audit_reports where id = f.audit_id;
  insert into public.capas (org_id, finding_id, source_label, title, severity)
  values (f.org_id, p_finding, a.reference || ' · Finding ' || lpad(f.seq::text, 2, '0'), coalesce(nullif(btrim(p_title), ''), f.title),
          case f.severity when 'observation' then 'minor' else f.severity end)
  returning id into v_id;
  update public.findings set status = 'action_required' where id = p_finding;
  perform public._capa_event(v_id, 'CREATED', null);
  return v_id;
end $$;

create function public.capa_propose_plan(p_capa uuid, p_root_cause text, p_action_plan text, p_owner uuid, p_due date default null, p_exception text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.capas%rowtype;
begin
  select * into c from public.capas where id = p_capa for update;
  if c.id is null or not public.can_see_capa(p_capa) then raise exception 'not found' using errcode = 'P0002'; end if;
  if not public.has_permission(c.org_id, 'capa.update') then raise exception 'permission denied' using errcode = '42501'; end if;
  if c.status not in ('confirmed', 'returned_for_correction') then raise exception 'a plan can only be proposed for a confirmed or returned CAPA' using errcode = '23514'; end if;
  if coalesce(btrim(p_root_cause), '') = '' or coalesce(btrim(p_action_plan), '') = '' then raise exception 'root cause and action plan are required' using errcode = '22023'; end if;
  if p_owner is null then raise exception 'an owner is required' using errcode = '22023'; end if;
  if p_due is null and coalesce(btrim(p_exception), '') = '' then raise exception 'a due date or an approved exception is required' using errcode = '22023'; end if;
  update public.capas set root_cause = p_root_cause, action_plan = p_action_plan, owner_id = p_owner, due_on = p_due,
         due_exception = nullif(btrim(p_exception), ''), status = 'root_cause_review', proposed_by = auth.uid(), return_note = null,
         root_cause_reviewed_by = null, plan_approved_by = null, plan_approved_at = null where id = p_capa;
  perform public._capa_event(p_capa, 'PLAN_PROPOSED', null);
end $$;

-- One entry point for the three review steps. The stage decides which permission and which separation rule apply.
create function public.capa_decide(p_capa uuid, p_decision text, p_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.capas%rowtype; v_perm text;
begin
  select * into c from public.capas where id = p_capa for update;
  if c.id is null or not public.can_see_capa(p_capa) then raise exception 'not found' using errcode = 'P0002'; end if;
  if p_decision not in ('approved', 'returned') then raise exception 'invalid decision' using errcode = '22023'; end if;
  if c.status not in ('root_cause_review', 'plan_pending_approval', 'evidence_review') then raise exception 'the CAPA is not awaiting a decision' using errcode = '23514'; end if;
  v_perm := case c.status when 'plan_pending_approval' then 'capa.approve_plan' else 'capa.review' end;
  if not public.has_permission(c.org_id, v_perm) then raise exception 'permission denied' using errcode = '42501'; end if;
  if p_decision = 'returned' and coalesce(btrim(p_note), '') = '' then raise exception 'a note is required when returning' using errcode = '22023'; end if;
  if c.status in ('root_cause_review', 'plan_pending_approval') and c.proposed_by is not distinct from auth.uid() then
    raise exception 'the person who proposed the plan cannot decide it' using errcode = '42501';
  end if;
  if c.status = 'evidence_review' and c.owner_id is not distinct from auth.uid() then
    raise exception 'the owner cannot accept their own evidence' using errcode = '42501';
  end if;

  if c.status = 'root_cause_review' then
    update public.capas set status = case when p_decision = 'approved' then 'plan_pending_approval' else 'returned_for_correction' end,
           root_cause_reviewed_by = case when p_decision = 'approved' then auth.uid() end,
           return_note = case when p_decision = 'returned' then p_note end where id = p_capa;
  elsif c.status = 'plan_pending_approval' then
    update public.capas set status = case when p_decision = 'approved' then 'open' else 'returned_for_correction' end,
           plan_approved_by = case when p_decision = 'approved' then auth.uid() end,
           plan_approved_at = case when p_decision = 'approved' then now() end,
           return_note = case when p_decision = 'returned' then p_note end where id = p_capa;
  else
    update public.capas set status = case when p_decision = 'approved' then 'effectiveness_verification' else 'in_progress' end,
           evidence_accepted_by = case when p_decision = 'approved' then auth.uid() end,
           evidence_accepted_at = case when p_decision = 'approved' then now() end,
           return_note = case when p_decision = 'returned' then p_note end where id = p_capa;
  end if;
  perform public._capa_event(p_capa, upper(c.status) || '_' || upper(p_decision), null);
end $$;

create function public._capa_actor_is_owner_or_updater(c public.capas) returns boolean
language sql stable security definer set search_path = '' as $$
  select c.owner_id is not distinct from auth.uid() or public.has_permission(c.org_id, 'capa.update');
$$;

create function public.capa_start(p_capa uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.capas%rowtype;
begin
  select * into c from public.capas where id = p_capa for update;
  if c.id is null or not public.can_see_capa(p_capa) then raise exception 'not found' using errcode = 'P0002'; end if;
  if not public._capa_actor_is_owner_or_updater(c) then raise exception 'permission denied' using errcode = '42501'; end if;
  if c.status <> 'open' then raise exception 'only an approved, open CAPA can be started' using errcode = '23514'; end if;
  update public.capas set status = 'in_progress' where id = p_capa;
  perform public._capa_event(p_capa, 'STARTED', null);
end $$;

create function public.capa_submit_evidence(p_capa uuid, p_evidence_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.capas%rowtype;
begin
  select * into c from public.capas where id = p_capa for update;
  if c.id is null or not public.can_see_capa(p_capa) then raise exception 'not found' using errcode = 'P0002'; end if;
  if not public._capa_actor_is_owner_or_updater(c) then raise exception 'permission denied' using errcode = '42501'; end if;
  if c.status <> 'in_progress' then raise exception 'evidence can only be submitted for a CAPA in progress' using errcode = '23514'; end if;
  if coalesce(btrim(p_evidence_note), '') = '' then raise exception 'evidence is required' using errcode = '22023'; end if;
  update public.capas set status = 'evidence_review', evidence_note = p_evidence_note, return_note = null where id = p_capa;
  perform public._capa_event(p_capa, 'WORK_DONE_EVIDENCE_SUBMITTED', null);
end $$;

create function public.capa_edit_content(p_capa uuid, p_root_cause text, p_action_plan text, p_evidence_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.capas%rowtype;
begin
  select * into c from public.capas where id = p_capa for update;
  if c.id is null or not public.can_see_capa(p_capa) then raise exception 'not found' using errcode = 'P0002'; end if;
  if not public._capa_actor_is_owner_or_updater(c) then raise exception 'permission denied' using errcode = '42501'; end if;
  if c.status in ('closed', 'cancelled') then raise exception 'a closed or cancelled CAPA cannot be changed' using errcode = '42501'; end if;
  update public.capas set root_cause = p_root_cause, action_plan = p_action_plan, evidence_note = p_evidence_note where id = p_capa;
  perform public._capa_event(p_capa, 'CONTENT_EDITED', null);
end $$;

create function public.capa_verify_effectiveness(p_capa uuid, p_passed boolean, p_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.capas%rowtype;
begin
  select * into c from public.capas where id = p_capa for update;
  if c.id is null or not public.can_see_capa(p_capa) then raise exception 'not found' using errcode = 'P0002'; end if;
  if not public.has_permission(c.org_id, 'capa.review') then raise exception 'permission denied' using errcode = '42501'; end if;
  if c.status <> 'effectiveness_verification' then raise exception 'the CAPA is not awaiting effectiveness verification' using errcode = '23514'; end if;
  if c.owner_id is not distinct from auth.uid() then raise exception 'the owner cannot verify their own effectiveness' using errcode = '42501'; end if;
  if coalesce(btrim(p_note), '') = '' then raise exception 'a note is required' using errcode = '22023'; end if;
  if p_passed then
    update public.capas set effectiveness_verified_by = auth.uid(), effectiveness_verified_at = now(), effectiveness_note = p_note where id = p_capa;
    perform public._capa_event(p_capa, 'EFFECTIVENESS_VERIFIED', null);
  else
    update public.capas set status = 'in_progress', evidence_accepted_by = null, evidence_accepted_at = null, return_note = p_note where id = p_capa;
    perform public._capa_event(p_capa, 'EFFECTIVENESS_FAILED', null);
  end if;
end $$;

create function public.capa_close(p_capa uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.capas%rowtype;
begin
  select * into c from public.capas where id = p_capa for update;
  if c.id is null or not public.can_see_capa(p_capa) then raise exception 'not found' using errcode = 'P0002'; end if;
  if not public.has_permission(c.org_id, 'capa.close') then raise exception 'permission denied' using errcode = '42501'; end if;
  if c.status <> 'effectiveness_verification' or c.effectiveness_verified_by is null or c.evidence_accepted_by is null then
    raise exception 'effectiveness verification and accepted evidence are required before closure' using errcode = '23514';
  end if;
  update public.capas set status = 'closed', closed_by = auth.uid(), closed_at = now() where id = p_capa;
  update public.findings set status = 'resolved' where id = c.finding_id and status in ('action_required', 'reopened');
  perform public._capa_event(p_capa, 'CLOSED', null);
end $$;

create function public.capa_reopen(p_capa uuid, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.capas%rowtype;
begin
  select * into c from public.capas where id = p_capa for update;
  if c.id is null or not public.can_see_capa(p_capa) then raise exception 'not found' using errcode = 'P0002'; end if;
  if not public.has_permission(c.org_id, 'capa.close') then raise exception 'permission denied' using errcode = '42501'; end if;
  if c.status <> 'closed' then raise exception 'only a closed CAPA can be reopened' using errcode = '23514'; end if;
  if coalesce(btrim(p_note), '') = '' then raise exception 'a note is required' using errcode = '22023'; end if;
  update public.capas set status = 'in_progress', closed_by = null, closed_at = null, evidence_accepted_by = null, evidence_accepted_at = null,
         effectiveness_verified_by = null, effectiveness_verified_at = null, effectiveness_note = null, return_note = p_note where id = p_capa;
  update public.findings set status = 'reopened' where id = c.finding_id and status = 'resolved';
  perform public._capa_event(p_capa, 'REOPENED', null);
end $$;

create function public.capa_cancel(p_capa uuid, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.capas%rowtype;
begin
  select * into c from public.capas where id = p_capa for update;
  if c.id is null or not public.can_see_capa(p_capa) then raise exception 'not found' using errcode = 'P0002'; end if;
  if not public.has_permission(c.org_id, 'capa.close') then raise exception 'permission denied' using errcode = '42501'; end if;
  if c.status in ('closed', 'cancelled') then raise exception 'the CAPA is already finished' using errcode = '23514'; end if;
  if coalesce(btrim(p_note), '') = '' then raise exception 'a note is required' using errcode = '22023'; end if;
  update public.capas set status = 'cancelled', return_note = p_note where id = p_capa;
  update public.findings set status = 'confirmed' where id = c.finding_id and status in ('action_required', 'reopened');
  perform public._capa_event(p_capa, 'CANCELLED', null);
end $$;

revoke all on function
  public.can_see_audit(uuid), public.can_see_capa(uuid), public.finding_add(uuid, text, text, text), public.finding_review(uuid, text, text),
  public.capa_create_from_finding(uuid, text), public.capa_propose_plan(uuid, text, text, uuid, date, text), public.capa_decide(uuid, text, text),
  public.capa_start(uuid), public.capa_submit_evidence(uuid, text), public.capa_edit_content(uuid, text, text, text),
  public.capa_verify_effectiveness(uuid, boolean, text), public.capa_close(uuid), public.capa_reopen(uuid, text), public.capa_cancel(uuid, text),
  public._capa_actor_is_owner_or_updater(public.capas)
  from public, anon;
grant execute on function
  public.can_see_audit(uuid), public.can_see_capa(uuid), public.finding_add(uuid, text, text, text), public.finding_review(uuid, text, text),
  public.capa_create_from_finding(uuid, text), public.capa_propose_plan(uuid, text, text, uuid, date, text), public.capa_decide(uuid, text, text),
  public.capa_start(uuid), public.capa_submit_evidence(uuid, text), public.capa_edit_content(uuid, text, text, text),
  public.capa_verify_effectiveness(uuid, boolean, text), public.capa_close(uuid), public.capa_reopen(uuid, text), public.capa_cancel(uuid, text)
  to authenticated;

-- ---------------------------------------------------------------------------
-- Privileges and RLS
-- ---------------------------------------------------------------------------
revoke all on public.audit_reports, public.findings, public.capas, public.capa_events from public, anon, authenticated;
grant select on public.audit_reports, public.findings, public.capas, public.capa_events to authenticated;
grant insert (org_id, reference, audit_type, audited_on, facility_id, auditor, notes) on public.audit_reports to authenticated;
grant update (reference, audit_type, audited_on, facility_id, auditor, notes, archived_at) on public.audit_reports to authenticated;
grant update (title, detail, severity) on public.findings to authenticated;
-- CAPA: only severity, assignee, due date and title are directly editable (legacy r14 `capa.update`); the lifecycle goes through functions.
grant update (title, severity, owner_id, due_on) on public.capas to authenticated;

alter table public.audit_reports enable row level security;
alter table public.findings enable row level security;
alter table public.capas enable row level security;
alter table public.capa_events enable row level security;

-- Written inline (not via can_see_audit) so a newly inserted row is visible to its own INSERT ... RETURNING:
-- a function that reads the same table cannot see the row that is still being inserted.
create policy audit_reports_select on public.audit_reports for select to authenticated
  using ((facility_id is null and public.is_member(org_id)) or (facility_id is not null and public.can_see_facility(org_id, facility_id)));
create policy audit_reports_insert on public.audit_reports for insert to authenticated
  with check (public.has_permission(org_id, 'audit.manage') and (facility_id is null or public.can_see_facility(org_id, facility_id)));
create policy audit_reports_update on public.audit_reports for update to authenticated
  using (public.has_permission(org_id, 'audit.manage') and public.can_see_audit(id))
  with check (public.has_permission(org_id, 'audit.manage') and (facility_id is null or public.can_see_facility(org_id, facility_id)));

create policy findings_select on public.findings for select to authenticated using (public.can_see_audit(audit_id));
create policy findings_update on public.findings for update to authenticated
  using (public.has_permission(org_id, 'audit.manage') and public.can_see_audit(audit_id))
  with check (public.has_permission(org_id, 'audit.manage'));

create policy capas_select on public.capas for select to authenticated using (public.can_see_capa(id));
create policy capas_update on public.capas for update to authenticated
  using (public.has_permission(org_id, 'capa.update') and public.can_see_capa(id))
  with check (public.has_permission(org_id, 'capa.update'));
create policy capa_events_select on public.capa_events for select to authenticated using (public.can_see_capa(capa_id));
