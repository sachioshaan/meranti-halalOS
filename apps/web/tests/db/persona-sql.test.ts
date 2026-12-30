import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { createDb, uid } from './helpers';

describe('supabase/seed-personas.sql (memberships without the service-role key)', () => {
  it('creates memberships for existing users only, skips the rest, and is safe to run twice', async () => {
    const db = await createDb();
    const sql = fs.readFileSync(path.resolve(__dirname, '../../../../supabase/seed-personas.sql'), 'utf8');
    for (const [n, h] of [[1, 'aina'], [2, 'farah'], [3, 'siti'], [4, 'hana']] as const) {
      await db.query('insert into auth.users (id, email) values ($1, $2)', [uid(n), `${h}@demo.meranti.test`]);
    }
    await db.exec(sql);
    await db.exec(sql);
    const m = (await db.query<{ email: string; code: string; role: string }>(
      `select u.email, o.code, m.role from public.memberships m join auth.users u on u.id = m.user_id join public.organizations o on o.id = m.org_id order by 1, 2`)).rows;
    expect(m).toEqual([
      { email: 'aina@demo.meranti.test', code: 'BUY-A', role: 'halal_executive' },
      { email: 'farah@demo.meranti.test', code: 'BUY-A', role: 'quality_assurance' },
      { email: 'hana@demo.meranti.test', code: 'BUY-B', role: 'halal_executive' },
      { email: 'siti@demo.meranti.test', code: 'BUY-A', role: 'food_premises_pic' },
      { email: 'siti@demo.meranti.test', code: 'PREM-A', role: 'food_premises_pic' },
    ]);
    const names = (await db.query<{ display_name: string }>(`select display_name from public.profiles where id = $1`, [uid(1)])).rows[0];
    expect(names.display_name).toBe('Aina Abdullah');
    const owners = (await db.query<{ source_label: string; owner: string | null }>(
      `select c.source_label, u.email as owner from public.capas c left join auth.users u on u.id = c.owner_id order by 1`)).rows;
    expect(owners).toEqual([
      { source_label: 'AUD-020 · Finding 03', owner: 'farah@demo.meranti.test' },
      { source_label: 'AUD-021 · Finding 01', owner: 'farah@demo.meranti.test' },
      { source_label: 'AUD-021 · Finding 02', owner: 'aina@demo.meranti.test' },
    ]);
  });
});
