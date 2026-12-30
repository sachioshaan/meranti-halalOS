-- MERANTI slice 3c: rule-based tasks (My Work).
-- Source: TSD 0.4 s11.6. Deterministic, traceable rules, not model-driven creation. Each task records its rule and version,
-- the record it concerns and who should act. Generation is tenant-scoped and audit-logged. Dedupe on trigger + subject + rule:
-- an existing open task is updated (priority, parameters), never copied. Tasks whose condition no longer holds are closed
-- by the rule with outcome "resolved_by_rule". A task a person dismissed is not recreated for 7 days.
--
-- Rules in this slice:
--   TASK-004  application has readiness blockers (TSD rule 004)
--   TASK-008  certificate expired or expiring soon (TSD rule 008)
--   TASK-N01  ingredient awaiting review (proposed here, same family as TASK-005 "document awaiting review")
--   TASK-N02  certificate awaiting assessment (proposed here)
-- TASK-001/002/003/006/007 (CAPA) arrive with the audit/CAPA slice.

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete restrict,
  rule_id text not null,
  rule_version int not null default 1,
  subject_type text not null check (subject_type in ('application', 'certificate', 'ingredient')),
  subject_id uuid not null,
  dedupe_key text not null,
  title_key text not null,
  params jsonb not null default '{}'::jsonb,
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  owner_role text references public.roles (code),
  owner_user uuid references public.profiles (id) on delete set null,
  due_on date,
  status text not null default 'open' check (status in ('open', 'done', 'dismissed')),
  outcome text check (outcome in ('completed', 'dismissed', 'resolved_by_rule')),
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  closed_by uuid references public.profiles (id) on delete set null,
  unique (id, org_id),
  check ((status = 'open') = (outcome is null))
);
create unique index tasks_open_dedupe on public.tasks (org_id, dedupe_key) where status = 'open';
create index tasks_org_open_idx on public.tasks (org_id) where status = 'open';

create function public._tasks_desired(p_org uuid)
returns table (rule_id text, subject_type text, subject_id uuid, dedupe_key text, title_key text, params jsonb,
               priority text, owner_role text, owner_user uuid, due_on date)
language sql stable security definer set search_path = '' as $$
  -- TASK-004: application still has readiness blockers
  select 'TASK-004', 'application', a.id, 'TASK-004:app:' || a.id, 'tasks.completeApplication',
         jsonb_build_object('name', a.name, 'count', public._application_blockers(a.id)),
         'normal', null::text, a.responsible_id, null::date
    from public.applications a
   where a.org_id = p_org and a.archived_at is null
     and a.internal_stage in ('draft', 'preparing', 'changes_requested', 'rejected')
     and public._application_blockers(a.id) > 0
  union all
  -- TASK-008: certificate expired or expiring soon
  select 'TASK-008', 'certificate', c.id, 'TASK-008:cert:' || c.id,
         case when s.status = 'expired' then 'tasks.certExpired' else 'tasks.certExpiring' end,
         jsonb_build_object('number', coalesce(c.cert_number, ''), 'expires_on', s.expires_on),
         case when s.status = 'expired' then 'high' else 'normal' end, 'halal_executive', null::uuid, s.expires_on
    from public.certificates c join public.certificate_status s on s.certificate_id = c.id
   where c.org_id = p_org and (s.status = 'expired' or s.expiring_soon)
  union all
  -- TASK-N01: ingredient awaiting review
  select 'TASK-N01', 'ingredient', i.id, 'TASK-N01:ing:' || i.id, 'tasks.reviewIngredient',
         jsonb_build_object('name', i.name), 'normal', 'quality_assurance', null::uuid, null::date
    from public.ingredients i
   where i.org_id = p_org and i.archived_at is null and i.status = 'needs_review'
  union all
  -- TASK-N02: certificate awaiting assessment
  select 'TASK-N02', 'certificate', c.id, 'TASK-N02:cert:' || c.id, 'tasks.reviewCertificate',
         jsonb_build_object('number', coalesce(c.cert_number, '')), 'normal', 'quality_assurance', null::uuid, null::date
    from public.certificates c join public.certificate_status s on s.certificate_id = c.id
   where c.org_id = p_org and s.status = 'assessment_required';
$$;
revoke all on function public._tasks_desired(uuid) from public, anon, authenticated;

-- Idempotent refresh: running it twice in a row changes nothing the second time.
create function public.tasks_refresh(p_org uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_created int := 0; v_updated int := 0; v_resolved int := 0;
begin
  if not public.is_member(p_org) then raise exception 'not found' using errcode = 'P0002'; end if;
  if not public.has_permission(p_org, 'task.manage') then raise exception 'permission denied' using errcode = '42501'; end if;

  update public.tasks t set status = 'done', outcome = 'resolved_by_rule', closed_at = now()
   where t.org_id = p_org and t.status = 'open' and t.rule_id in ('TASK-004', 'TASK-008', 'TASK-N01', 'TASK-N02')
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
    perform public._audit(p_org, 'tasks.refresh', 'tasks', null,
      jsonb_build_object('created', v_created, 'updated', v_updated, 'resolved', v_resolved));
  end if;
  return jsonb_build_object('created', v_created, 'updated', v_updated, 'resolved', v_resolved);
end $$;

-- Close a task. Allowed for task managers, the named owner, or a holder of the owner role.
create function public.task_close(p_task uuid, p_outcome text) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.tasks%rowtype;
begin
  select * into t from public.tasks where id = p_task for update;
  if t.id is null or not public.is_member(t.org_id) then raise exception 'not found' using errcode = 'P0002'; end if;
  if p_outcome not in ('completed', 'dismissed') then raise exception 'invalid outcome' using errcode = '22023'; end if;
  if t.status <> 'open' then raise exception 'the task is already closed' using errcode = '23514'; end if;
  if not (public.has_permission(t.org_id, 'task.manage') or t.owner_user is not distinct from auth.uid()
          or exists (select 1 from public.memberships m where m.user_id = auth.uid() and m.org_id = t.org_id
                       and m.status = 'active' and m.role = t.owner_role)) then
    raise exception 'permission denied' using errcode = '42501';
  end if;
  update public.tasks set status = case when p_outcome = 'completed' then 'done' else 'dismissed' end,
         outcome = p_outcome, closed_at = now(), closed_by = auth.uid() where id = p_task;
  perform public._audit(t.org_id, 'task.' || p_outcome, 'tasks', p_task::text, jsonb_build_object('rule', t.rule_id));
end $$;

revoke all on public.tasks from public, anon, authenticated;
grant select on public.tasks to authenticated;
revoke all on function public.tasks_refresh(uuid), public.task_close(uuid, text) from public, anon;
grant execute on function public.tasks_refresh(uuid), public.task_close(uuid, text) to authenticated;

alter table public.tasks enable row level security;
-- Application tasks follow the application's facility visibility.
create policy tasks_select on public.tasks for select to authenticated
  using (public.is_member(org_id) and (subject_type <> 'application' or public.can_see_application(subject_id)));

-- Active members of an organization (name and role) for pickers such as "responsible person".
-- Visible to any active member of that organization; others get "not found".
create function public.org_member_directory(p_org uuid) returns table (user_id uuid, display_name text, role text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_member(p_org) then raise exception 'not found' using errcode = 'P0002'; end if;
  return query
    select m.user_id, p.display_name, m.role
      from public.memberships m join public.profiles p on p.id = m.user_id
     where m.org_id = p_org and m.status = 'active'
     order by p.display_name, m.role;
end $$;
revoke all on function public.org_member_directory(uuid) from public, anon;
grant execute on function public.org_member_directory(uuid) to authenticated;
