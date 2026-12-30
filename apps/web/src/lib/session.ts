import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';

export const ORG_COOKIE = 'meranti_org';

export type OrgRef = { id: string; code: string; name: string; kind: string };
export type MembershipRow = { id: string; org_id: string; role: string; facility_id: string | null; organizations: OrgRef | null };
export type SessionContext = {
  userId: string;
  email: string | null;
  displayName: string;
  memberships: MembershipRow[];
  active: MembershipRow | null;
};

/**
 * Loads the signed-in user, their active memberships and the selected organization.
 * Everything is read with the user's own JWT, so RLS decides what is visible.
 * The org cookie is only a preference; it is checked against the memberships returned by the database.
 */
export const getSessionContext = cache(async (): Promise<SessionContext | null> => {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;

  const [{ data: profile }, { data: mems }] = await Promise.all([
    supabase.from('profiles').select('display_name').eq('id', auth.user.id).maybeSingle(),
    supabase
      .from('memberships')
      .select('id, org_id, role, facility_id, organizations(id, code, name, kind)')
      .eq('user_id', auth.user.id)
      .eq('status', 'active')
      .order('created_at'),
  ]);

  const memberships = ((mems ?? []) as unknown as MembershipRow[]).filter((m) => m.organizations);
  const wanted = (await cookies()).get(ORG_COOKIE)?.value;
  const active = memberships.find((m) => m.org_id === wanted) ?? memberships[0] ?? null;
  return {
    userId: auth.user.id,
    email: auth.user.email ?? null,
    displayName: profile?.display_name || auth.user.email || '',
    memberships,
    active,
  };
});
