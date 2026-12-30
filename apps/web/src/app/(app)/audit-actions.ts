'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { getSessionContext } from '@/lib/session';
import { errorCode } from '@/lib/errors';

type Db = NonNullable<Awaited<ReturnType<typeof createClient>>>;
type Err = { message?: string; code?: string } | null;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const SEVERITIES = ['critical', 'major', 'minor', 'observation'];

async function ctx(): Promise<{ db: Db; org: string }> {
  const s = await getSessionContext();
  const db = await createClient();
  if (!s?.active || !db) redirect('/sign-in');
  return { db, org: s.active.org_id };
}
const text = (f: FormData, k: string, max = 200) => {
  const v = String(f.get(k) ?? '').trim();
  return v === '' ? null : v.slice(0, max);
};
const uuid = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? '');
  return UUID.test(v) ? v : null;
};
const date = (f: FormData, k: string) => {
  const v = text(f, k, 10);
  return v && DATE.test(v) ? v : null;
};
function done(path: string, err: Err): never {
  if (err) redirect(`${path}?e=${errorCode(err)}`);
  revalidatePath(path);
  redirect(path);
}
async function refreshTasks(db: Db, org: string) {
  try { await db.rpc('tasks_refresh', { p_org: org }); } catch { /* the user may lack task.manage; tasks refresh later */ }
}

// ---- Audits and findings ----
export async function createAudit(f: FormData) {
  const { db, org } = await ctx();
  const reference = text(f, 'reference', 80);
  const when = date(f, 'audited_on');
  const type = String(f.get('audit_type') ?? 'internal');
  if (!reference || !when) done('/audits', { code: '22023' });
  const { error } = await db.from('audit_reports').insert({ org_id: org, reference, audit_type: type, audited_on: when, facility_id: uuid(f, 'facility_id'), auditor: text(f, 'auditor') });
  done('/audits', error);
}
export async function addFinding(f: FormData) {
  const { db, org } = await ctx();
  const audit = uuid(f, 'audit_id');
  const title = text(f, 'title');
  if (!audit || !title) done('/audits', { code: '22023' });
  const sev = String(f.get('severity') ?? 'minor');
  const { error } = await db.rpc('finding_add', { p_audit: audit, p_title: title, p_detail: text(f, 'detail', 4000), p_severity: SEVERITIES.includes(sev) ? sev : 'minor' });
  if (!error) await refreshTasks(db, org);
  done(`/audits/${audit}`, error);
}
export async function reviewFinding(f: FormData) {
  const { db, org } = await ctx();
  const audit = uuid(f, 'audit_id');
  const finding = uuid(f, 'finding_id');
  if (!audit || !finding) done('/audits', { code: '22023' });
  const { error } = await db.rpc('finding_review', { p_finding: finding, p_decision: String(f.get('decision') ?? ''), p_note: text(f, 'note', 1000) });
  if (!error) await refreshTasks(db, org);
  done(`/audits/${audit}`, error);
}
export async function createCapa(f: FormData) {
  const { db, org } = await ctx();
  const audit = uuid(f, 'audit_id');
  const finding = uuid(f, 'finding_id');
  if (!audit || !finding) done('/audits', { code: '22023' });
  const { data, error } = await db.rpc('capa_create_from_finding', { p_finding: finding });
  if (error) done(`/audits/${audit}`, error);
  await refreshTasks(db, org);
  done(`/capas/${data}`, null);
}

// ---- CAPA ----
async function capaRpc(f: FormData, fn: string, args: (id: string) => Record<string, unknown>) {
  const { db, org } = await ctx();
  const id = uuid(f, 'id');
  if (!id) done('/capas', { code: '22023' });
  const { error } = await db.rpc(fn, args(id));
  if (!error) await refreshTasks(db, org);
  done(`/capas/${id}`, error);
}
export const proposePlan = async (f: FormData) =>
  capaRpc(f, 'capa_propose_plan', (id) => ({ p_capa: id, p_root_cause: text(f, 'root_cause', 4000), p_action_plan: text(f, 'action_plan', 4000), p_owner: uuid(f, 'owner_id'), p_due: date(f, 'due_on'), p_exception: text(f, 'exception', 500) }));
export const decideCapa = async (f: FormData) => capaRpc(f, 'capa_decide', (id) => ({ p_capa: id, p_decision: String(f.get('decision') ?? ''), p_note: text(f, 'note', 1000) }));
export const startCapa = async (f: FormData) => capaRpc(f, 'capa_start', (id) => ({ p_capa: id }));
export const submitCapaEvidence = async (f: FormData) => capaRpc(f, 'capa_submit_evidence', (id) => ({ p_capa: id, p_evidence_note: text(f, 'evidence_note', 4000) }));
export const verifyCapa = async (f: FormData) =>
  capaRpc(f, 'capa_verify_effectiveness', (id) => ({ p_capa: id, p_passed: f.get('result') === 'passed', p_note: text(f, 'note', 2000) }));
export const closeCapa = async (f: FormData) => capaRpc(f, 'capa_close', (id) => ({ p_capa: id }));
export const reopenCapa = async (f: FormData) => capaRpc(f, 'capa_reopen', (id) => ({ p_capa: id, p_note: text(f, 'note', 1000) }));
export const cancelCapa = async (f: FormData) => capaRpc(f, 'capa_cancel', (id) => ({ p_capa: id, p_note: text(f, 'note', 1000) }));
export const editCapaContent = async (f: FormData) =>
  capaRpc(f, 'capa_edit_content', (id) => ({ p_capa: id, p_root_cause: text(f, 'root_cause', 4000), p_action_plan: text(f, 'action_plan', 4000), p_evidence_note: text(f, 'evidence_note', 4000) }));
export async function updateCapaFields(f: FormData) {
  const { db, org } = await ctx();
  const id = uuid(f, 'id');
  if (!id) done('/capas', { code: '22023' });
  const sev = String(f.get('severity') ?? '');
  const patch: Record<string, unknown> = { owner_id: uuid(f, 'owner_id'), due_on: date(f, 'due_on') };
  if (['critical', 'major', 'minor'].includes(sev)) patch.severity = sev;
  const { error } = await db.from('capas').update(patch).eq('id', id);
  if (!error) await refreshTasks(db, org);
  done(`/capas/${id}`, error);
}

// ---- Training ----
export async function createTraining(f: FormData) {
  const { db, org } = await ctx();
  const title = text(f, 'title');
  const trainee = text(f, 'trainee_label');
  if (!title || !trainee) done('/training', { code: '22023' });
  const { error } = await db.from('training_records').insert({
    org_id: org, title, trainee_label: trainee, kind: f.get('kind') === 'external' ? 'external' : 'internal', provider: text(f, 'provider'),
    trained_on: date(f, 'trained_on'), expires_on: date(f, 'expires_on'), evidence_ref: text(f, 'evidence_ref', 500),
  });
  if (!error) await refreshTasks(db, org);
  done('/training', error);
}
export async function verifyTraining(f: FormData) {
  const { db, org } = await ctx();
  const id = uuid(f, 'id');
  if (!id) done('/training', { code: '22023' });
  const { error } = await db.rpc('training_verify', { p_training: id });
  if (!error) await refreshTasks(db, org);
  done('/training', error);
}
