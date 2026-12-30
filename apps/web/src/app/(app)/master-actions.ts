'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { getSessionContext } from '@/lib/session';
import { errorCode } from '@/lib/errors';

type Db = NonNullable<Awaited<ReturnType<typeof createClient>>>;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
function done(path: string, err: { message?: string; code?: string } | null, revalidate = path): never {
  if (err) redirect(`${path}?e=${errorCode(err)}`);
  revalidatePath(revalidate);
  redirect(path);
}

export async function createSupplier(f: FormData) {
  const { db, org } = await ctx();
  const name = text(f, 'name');
  if (!name) done('/suppliers', { code: '22023' });
  const { error } = await db.from('suppliers').insert({ org_id: org, name, country: text(f, 'country', 100), contact_email: text(f, 'contact_email') });
  done('/suppliers', error);
}
export async function archiveSupplier(f: FormData) {
  const { db } = await ctx();
  const id = uuid(f, 'id');
  if (!id) done('/suppliers', { code: '22023' });
  const { error } = await db.from('suppliers').update({ archived_at: new Date().toISOString() }).eq('id', id);
  done('/suppliers', error);
}

export async function createIngredient(f: FormData) {
  const { db, org } = await ctx();
  const name = text(f, 'name');
  if (!name) done('/ingredients', { code: '22023' });
  const { error } = await db.from('ingredients').insert({ org_id: org, name, category: text(f, 'category', 100), supplier_id: uuid(f, 'supplier_id') });
  done('/ingredients', error);
}
export async function addIngredientVersion(f: FormData) {
  const { db } = await ctx();
  const id = uuid(f, 'id');
  if (!id) done('/ingredients', { code: '22023' });
  const path = `/ingredients/${id}`;
  const expiry = text(f, 'halal_cert_expiry', 10);
  const { error } = await db.rpc('ingredient_add_version', {
    p_ingredient: id, p_origin_country: text(f, 'origin_country', 100), p_source_type: text(f, 'source_type', 20) ?? 'unknown',
    p_halal_cert_ref: text(f, 'halal_cert_ref'), p_halal_cert_expiry: expiry && /^\d{4}-\d{2}-\d{2}$/.test(expiry) ? expiry : null,
    p_notes: text(f, 'notes', 2000),
  });
  done(path, error);
}
export async function reviewIngredient(f: FormData) {
  const { db } = await ctx();
  const id = uuid(f, 'id');
  const version = Number(f.get('version'));
  const decision = String(f.get('decision') ?? '');
  if (!id || !Number.isInteger(version)) done('/ingredients', { code: '22023' });
  const { error } = await db.rpc('ingredient_review', { p_ingredient: id, p_version: version, p_decision: decision, p_note: text(f, 'note', 1000) });
  done(`/ingredients/${id}`, error);
}

export async function createProduct(f: FormData) {
  const { db, org } = await ctx();
  const sku = text(f, 'sku', 80);
  const name = text(f, 'name');
  const scheme = text(f, 'scheme', 4);
  if (!sku || !name) done('/products', { code: '22023' });
  const { error } = await db.from('products').insert({ org_id: org, sku, name, scheme: scheme && /^SC0[1-9]$/.test(scheme) ? scheme : null });
  done('/products', error);
}

async function bomStep(f: FormData, fn: 'bom_create_version' | 'bom_submit' | 'bom_approve' | 'bom_return') {
  const { db } = await ctx();
  const product = uuid(f, 'product');
  if (!product) done('/products', { code: '22023' });
  const path = `/products/${product}`;
  const arg = uuid(f, 'id');
  const { error } =
    fn === 'bom_create_version' ? await db.rpc(fn, { p_product: product })
    : fn === 'bom_return' ? await db.rpc(fn, { p_version: arg, p_note: text(f, 'note', 1000) })
    : await db.rpc(fn, { p_version: arg });
  done(path, error);
}
export const createBomVersion = async (f: FormData) => bomStep(f, 'bom_create_version');
export const submitBom = async (f: FormData) => bomStep(f, 'bom_submit');
export const approveBom = async (f: FormData) => bomStep(f, 'bom_approve');
export const returnBom = async (f: FormData) => bomStep(f, 'bom_return');

export async function addBomLine(f: FormData) {
  const { db, org } = await ctx();
  const product = uuid(f, 'product');
  const version = uuid(f, 'id');
  const ingredient = uuid(f, 'ingredient_id');
  const share = Number(f.get('share_pct'));
  if (!product || !version || !ingredient || !(share > 0 && share <= 100)) done(`/products/${product ?? ''}`, { code: '22023' });
  const { error } = await db.from('bom_lines').insert({ org_id: org, bom_version_id: version, ingredient_id: ingredient, share_pct: share, note: text(f, 'note', 500) });
  done(`/products/${product}`, error);
}
export async function removeBomLine(f: FormData) {
  const { db } = await ctx();
  const product = uuid(f, 'product');
  const line = uuid(f, 'line');
  if (!product || !line) done('/products', { code: '22023' });
  const { error } = await db.from('bom_lines').delete().eq('id', line);
  done(`/products/${product}`, error);
}
