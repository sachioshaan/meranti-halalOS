import 'server-only';
import { createClient } from '@/lib/supabase/server';

export type Supplier = { id: string; name: string; country: string | null; contact_email: string | null; status: string };
export type Ingredient = {
  id: string; name: string; category: string | null; supplier_id: string | null; status: string;
  verified_version: number | null; review_note: string | null;
};
export type IngredientVersion = {
  id: string; version: number; origin_country: string | null; source_type: string;
  halal_cert_ref: string | null; halal_cert_expiry: string | null; notes: string | null; created_at: string;
};
export type Product = { id: string; sku: string; name: string; scheme: string | null; facility_id: string | null; status: string };
export type BomVersion = { id: string; version: number; status: string; return_note: string | null; submitted_by: string | null };
export type BomLine = { id: string; bom_version_id: string; ingredient_id: string; share_pct: number | null; note: string | null };

/** Ask the database whether the signed-in user holds an action in the organization. UI hiding only; RLS is the control. */
export async function permissions(org: string, actions: string[]): Promise<Record<string, boolean>> {
  const supabase = await createClient();
  const out: Record<string, boolean> = {};
  if (!supabase) return Object.fromEntries(actions.map((a) => [a, false]));
  await Promise.all(
    actions.map(async (a) => {
      const { data } = await supabase.rpc('has_permission', { p_org: org, p_action: a });
      out[a] = data === true;
    }),
  );
  return out;
}

export type Member = { user_id: string; display_name: string; role: string };
export async function directory(org: string): Promise<Member[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data } = await supabase.rpc('org_member_directory', { p_org: org });
  return (data ?? []) as Member[];
}
