// Creates the demo's fictional personas as real Supabase Auth users plus their memberships.
// DEV ONLY. Run it yourself against the dev project; it needs the service-role key from YOUR shell environment.
//
//   MERANTI_ENV=dev NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... DEMO_PERSONA_PASSWORD=... \
//     npm run seed:personas -- --yes-dev
//
// Prerequisite: the migrations and supabase/seed.sql (organizations, facilities) have been applied.
// The password is never stored in the repo. The service-role key is used here only, never in the app.
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const password = process.env.DEMO_PERSONA_PASSWORD;
if (process.env.MERANTI_ENV !== 'dev' || !process.argv.includes('--yes-dev')) {
  console.error('Refusing to run: set MERANTI_ENV=dev and pass --yes-dev. This script is for the DEV project only.');
  process.exit(1);
}
if (!url || !key || !password || password.length < 12) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY or DEMO_PERSONA_PASSWORD (min 12 characters).');
  process.exit(1);
}

const ORG = {
  'BUY-A': '00000000-0000-4000-8000-0000000000a1', 'BUY-B': '00000000-0000-4000-8000-0000000000b1',
  'SUP-A': '00000000-0000-4000-8000-0000000000c1', 'DIST-A': '00000000-0000-4000-8000-0000000000d1',
  'OEM-A': '00000000-0000-4000-8000-0000000000e1', 'BRAND-A': '00000000-0000-4000-8000-0000000000f1',
  'PREM-A': '00000000-0000-4000-8000-0000000000a9',
  PLATFORM: '00000000-0000-4000-8000-000000000001',
};
// Fictional people from the legacy demo (docs/PERMISSION_MATRIX.md). Synthetic only.
const PERSONAS = [
  ['aina', 'Aina Abdullah', 'BUY-A', 'halal_executive'], ['farah', 'Farah Ismail', 'BUY-A', 'quality_assurance'],
  ['nora', 'Nora Tan', 'BUY-A', 'procurement'], ['irfan', 'Irfan Rahim', 'BUY-A', 'rnd'],
  ['siti', 'Siti Aminah', 'BUY-A', 'food_premises_pic'], ['rahim', 'Rahim Idris', 'BUY-A', 'restaurant_hq'],
  ['hana', 'Hana Yusuf', 'BUY-B', 'halal_executive'], ['zul', 'Zul Karim', 'BUY-B', 'quality_assurance'],
  ['hazim', 'Hazim Noor', 'SUP-A', 'supplier_qa'], ['lia', 'Lia Wong', 'SUP-A', 'supplier_sales'],
  ['adil', 'Adil Malik', 'DIST-A', 'distributor_operations'], ['danial', 'Danial Azmi', 'DIST-A', 'distributor_qa'],
  ['maya', 'Maya Omar', 'OEM-A', 'oem_factory_qa'], ['bela', 'Bela Hassan', 'BRAND-A', 'brand_owner_qa'],
  ['sachio', 'Sachio Lim', 'PLATFORM', 'platform_operator'],
  ['admin.a', 'Buyer A Admin', 'BUY-A', 'organization_admin'],
  // Kampung Kitchen (food premises): same people hold a second membership, so the organization switcher has two entries.
  ['siti', 'Siti Aminah', 'PREM-A', 'food_premises_pic'], ['rahim', 'Rahim Idris', 'PREM-A', 'restaurant_hq'],
];

const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const { data: existing, error: listErr } = await admin.auth.admin.listUsers({ perPage: 1000 });
if (listErr) throw listErr;
const byEmail = new Map(existing.users.map((u) => [u.email, u.id]));

for (const [handle, name, org, role] of PERSONAS) {
  const email = `${handle}@demo.meranti.test`;
  let id = byEmail.get(email);
  if (!id) {
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { display_name: name } });
    if (error) throw error;
    id = data.user.id;
  }
  // memberships_uniq is an expression index, so check first and insert only when missing (safe to re-run).
  const { data: found, error: findErr } = await admin.from('memberships').select('id').eq('user_id', id).eq('org_id', ORG[org]).eq('role', role);
  if (findErr) throw findErr;
  if (!found?.length) {
    const { error: insErr } = await admin.from('memberships').insert({ user_id: id, org_id: ORG[org], role, status: 'active' });
    if (insErr) throw insErr;
  }
  console.log(`ok ${email} -> ${org} / ${role}`);
}
// Legacy CAPA owners (CAPA-101 and CAPA-103: Farah, CAPA-102: Aina). Users did not exist when supabase/seed.sql ran.
const idOf = (h) => byEmail.get(`${h}@demo.meranti.test`) ?? (existing.users.find((u) => u.email === `${h}@demo.meranti.test`)?.id);
const { data: all } = await admin.auth.admin.listUsers({ perPage: 1000 });
const idByHandle = (h) => all.users.find((u) => u.email === `${h}@demo.meranti.test`)?.id;
for (const [label, handle] of [['AUD-021 · Finding 01', 'farah'], ['AUD-021 · Finding 02', 'aina'], ['AUD-020 · Finding 03', 'farah']]) {
  const owner = idByHandle(handle) ?? idOf(handle);
  if (owner) {
    const { error } = await admin.from('capas').update({ owner_id: owner }).eq('source_label', label);
    if (error) throw error;
  }
}
console.log('Done. Sign in with any persona email and the DEMO_PERSONA_PASSWORD you chose.');
