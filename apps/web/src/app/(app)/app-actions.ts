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
/** Keep My Work current after a change that can open or close tasks. Failures here never block the user's action. */
async function refreshTasks(db: Db, org: string) {
  try { await db.rpc('tasks_refresh', { p_org: org }); } catch { /* the user may lack task.manage; tasks refresh later */ }
}

// ---- Certificates ----
export async function createCertificate(f: FormData) {
  const { db, org } = await ctx();
  const subject = String(f.get('subject_type') ?? '');
  const row: Record<string, unknown> = { org_id: org, subject_type: subject, issuer: text(f, 'issuer'), cert_number: text(f, 'cert_number'), scheme: text(f, 'scheme', 4) };
  if (subject === 'supplier') row.supplier_id = uuid(f, 'supplier_id');
  else if (subject === 'own_facility') row.facility_id = uuid(f, 'facility_id');
  else done('/certificates', { code: '22023' });
  if (row.scheme && !/^SC0[1-9]$/.test(String(row.scheme))) row.scheme = null;
  const { error } = await db.from('certificates').insert(row);
  if (!error) await refreshTasks(db, org);
  done('/certificates', error);
}
export async function addCertificateVersion(f: FormData) {
  const { db, org } = await ctx();
  const id = uuid(f, 'id');
  if (!id) done('/certificates', { code: '22023' });
  const { error } = await db.rpc('certificate_add_version', {
    p_certificate: id, p_issued_on: date(f, 'issued_on'), p_expires_on: date(f, 'expires_on'),
    p_no_expiry_confirmed: f.get('no_expiry') === 'on', p_scope_text: text(f, 'scope_text', 2000),
  });
  if (!error) await refreshTasks(db, org);
  done(`/certificates/${id}`, error);
}
export async function reviewCertificate(f: FormData) {
  const { db, org } = await ctx();
  const id = uuid(f, 'id');
  const version = uuid(f, 'version_id');
  if (!id || !version) done('/certificates', { code: '22023' });
  const { error } = await db.rpc('certificate_review', { p_version: version, p_outcome: String(f.get('outcome') ?? ''), p_note: text(f, 'note', 1000) });
  if (!error) await refreshTasks(db, org);
  done(`/certificates/${id}`, error);
}

// ---- Applications ----
export async function createApplication(f: FormData) {
  const { db, org } = await ctx();
  const name = text(f, 'name');
  const type = String(f.get('app_type') ?? '');
  const scheme = text(f, 'scheme', 4);
  if (!name || !['new', 'renewal', 'amendment'].includes(type)) done('/applications', { code: '22023' });
  const { data, error } = await db.from('applications').insert({
    org_id: org, name, app_type: type, scheme: scheme && /^SC0[1-9]$/.test(scheme) ? scheme : null,
    facility_id: uuid(f, 'facility_id'), responsible_id: uuid(f, 'responsible_id'),
  }).select('id').single();
  if (error) done('/applications', error);
  await refreshTasks(db, org);
  done(`/applications/${data!.id}`, null);
}
export async function updateApplication(f: FormData) {
  const { db, org } = await ctx();
  const id = uuid(f, 'id');
  const name = text(f, 'name');
  if (!id || !name) done('/applications', { code: '22023' });
  const scheme = text(f, 'scheme', 4);
  const { error } = await db.from('applications').update({
    name, scheme: scheme && /^SC0[1-9]$/.test(scheme) ? scheme : null, facility_id: uuid(f, 'facility_id'),
    responsible_id: uuid(f, 'responsible_id'), base_expiry: date(f, 'base_expiry'),
  }).eq('id', id);
  if (!error) await refreshTasks(db, org);
  done(`/applications/${id}`, error);
}
export async function linkProduct(f: FormData) {
  const { db, org } = await ctx();
  const id = uuid(f, 'id');
  const product = uuid(f, 'product_id');
  if (!id || !product) done('/applications', { code: '22023' });
  const { error } = await db.from('application_products').insert({ org_id: org, application_id: id, product_id: product });
  if (!error) await refreshTasks(db, org);
  done(`/applications/${id}`, error);
}
export async function unlinkProduct(f: FormData) {
  const { db, org } = await ctx();
  const id = uuid(f, 'id');
  const product = uuid(f, 'product_id');
  if (!id || !product) done('/applications', { code: '22023' });
  const { error } = await db.from('application_products').delete().eq('application_id', id).eq('product_id', product);
  if (!error) await refreshTasks(db, org);
  done(`/applications/${id}`, error);
}
async function appRpc(f: FormData, fn: string, args: (id: string) => Record<string, unknown>) {
  const { db, org } = await ctx();
  const id = uuid(f, 'id');
  if (!id) done('/applications', { code: '22023' });
  const { error } = await db.rpc(fn, args(id));
  if (!error) await refreshTasks(db, org);
  done(`/applications/${id}`, error);
}
export const linkEvidence = async (f: FormData) => appRpc(f, 'application_link_evidence', (id) => ({ p_app: id, p_cert: uuid(f, 'certificate_id') }));
export const unlinkEvidence = async (f: FormData) => appRpc(f, 'application_unlink_evidence', (id) => ({ p_app: id, p_cert: uuid(f, 'certificate_id') }));
export const submitApplication = async (f: FormData) => appRpc(f, 'application_submit', (id) => ({ p_app: id }));
export const decideApplication = async (f: FormData) =>
  appRpc(f, 'application_decide', (id) => ({ p_app: id, p_version: Number(f.get('version')), p_decision: String(f.get('decision') ?? ''), p_comment: text(f, 'comment', 1000) }));
export const recordFiling = async (f: FormData) => appRpc(f, 'application_record_filing', (id) => ({ p_app: id, p_reference: String(f.get('reference') ?? '') }));

// ---- Tasks ----
export async function refreshMyWork() {
  const { db, org } = await ctx();
  const { error } = await db.rpc('tasks_refresh', { p_org: org });
  done('/dashboard', error);
}
export async function closeTask(f: FormData) {
  const { db } = await ctx();
  const id = uuid(f, 'id');
  if (!id) done('/dashboard', { code: '22023' });
  const { error } = await db.rpc('task_close', { p_task: id, p_outcome: String(f.get('outcome') ?? '') });
  done('/dashboard', error);
}
