import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '../../../../supabase');

export const ORG = {
  buyerA: '00000000-0000-4000-8000-0000000000a1',
  buyerB: '00000000-0000-4000-8000-0000000000b1',
  supplierA: '00000000-0000-4000-8000-0000000000c1',
  distA: '00000000-0000-4000-8000-0000000000d1',
  oemA: '00000000-0000-4000-8000-0000000000e1',
  brandA: '00000000-0000-4000-8000-0000000000f1',
  premA: '00000000-0000-4000-8000-0000000000a9',
  platform: '00000000-0000-4000-8000-000000000001',
} as const;

export const FAC = {
  buyerAPlant: '00000000-0000-4000-8000-00000000a101',
  buyerAOutlet: '00000000-0000-4000-8000-00000000a102',
  buyerBPlant: '00000000-0000-4000-8000-00000000b101',
  premOutlet: '00000000-0000-4000-8000-00000000a901',
} as const;

export function uid(n: number) {
  return `11111111-0000-4000-8000-${String(n).padStart(12, '0')}`;
}

export async function createDb() {
  const db = new PGlite();
  await db.exec(fs.readFileSync(path.join(__dirname, 'supabase-shim.sql'), 'utf8'));
  const dir = path.join(root, 'migrations');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) {
    await db.exec(fs.readFileSync(path.join(dir, f), 'utf8'));
  }
  await db.exec(fs.readFileSync(path.join(root, 'seed.sql'), 'utf8'));
  return db;
}

/** Create an auth user (and, via the trigger, a profile) and optionally a membership. Runs as the owner. */
export async function addUser(
  db: PGlite,
  id: string,
  name: string,
  memberships: { org: string; role: string; status?: string; facility?: string | null }[] = [],
) {
  await db.query('insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)', [
    id,
    `${name}@example.test`,
    JSON.stringify({ display_name: name }),
  ]);
  for (const m of memberships) {
    await db.query(
      'insert into public.memberships (user_id, org_id, role, status, facility_id) values ($1,$2,$3,$4,$5)',
      [id, m.org, m.role, m.status ?? 'active', m.facility ?? null],
    );
  }
}

/** Run fn as a signed-in user (role authenticated) or as anon (userId null). Always resets the role. */
export async function as<T>(db: PGlite, userId: string | null, fn: () => Promise<T>, role = userId ? 'authenticated' : 'anon') {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [userId ?? '']);
  await db.exec(`set role ${role}`);
  try {
    return await fn();
  } finally {
    await db.exec('reset role');
    await db.query(`select set_config('request.jwt.claim.sub', '', false)`);
  }
}
