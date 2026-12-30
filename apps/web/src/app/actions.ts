'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { LOCALE_COOKIE, isLocale } from '@/lib/i18n';
import { ORG_COOKIE } from '@/lib/session';

export type SignInState = { error: 'invalid' | 'notConfigured' } | null;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function signIn(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const supabase = await createClient();
  if (!supabase) return { error: 'notConfigured' };
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  if (!email || !password) return { error: 'invalid' };

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: 'invalid' }; // one generic message for every failure

  // Record the sign-in in the append-only audit trail for the user's first active organization.
  try {
    const { data: m } = await supabase.from('memberships').select('org_id').eq('status', 'active').order('created_at').limit(1);
    if (m?.[0]) await supabase.rpc('record_audit', { p_org: m[0].org_id, p_action: 'auth.sign_in', p_resource: 'session' });
  } catch {
    // The audit trail must not block sign-in, but a failure here is a defect to investigate in the logs.
  }
  redirect('/dashboard');
}

export async function signOut() {
  const supabase = await createClient();
  await supabase?.auth.signOut();
  (await cookies()).delete(ORG_COOKIE);
  redirect('/sign-in');
}

export async function setLocale(formData: FormData) {
  const locale = formData.get('locale');
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' });
  const supabase = await createClient();
  if (supabase) {
    const { data } = await supabase.auth.getUser();
    if (data.user) await supabase.from('profiles').update({ locale }).eq('id', data.user.id);
  }
  revalidatePath('/', 'layout');
}

export async function setOrg(formData: FormData) {
  const org = String(formData.get('org') ?? '');
  if (!UUID.test(org)) return;
  (await cookies()).set(ORG_COOKIE, org, { path: '/', httpOnly: true, sameSite: 'lax', maxAge: 60 * 60 * 24 * 30 });
  revalidatePath('/', 'layout');
}
