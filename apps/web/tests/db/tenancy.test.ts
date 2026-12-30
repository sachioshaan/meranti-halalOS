import { beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { FAC, ORG, addUser, as, createDb, uid } from './helpers';

// Users used across tests
const U = {
  heA: uid(1), // Halal Executive, Buyer A
  qaA: uid(2), // Quality Assurance, Buyer A
  adminA: uid(3), // Organization Admin, Buyer A
  heB: uid(4), // Halal Executive, Buyer B
  supQa: uid(5), // Supplier QA, Supplier A
  operator: uid(6), // Platform demo operator
  inactive: uid(7), // Halal Executive in Buyer A, membership inactive
  scopedQa: uid(8), // QA in Buyer A, scoped to Plant 1 only
  nobody: uid(9), // signed in, no membership
  procA: uid(10), // Procurement, Buyer A
};

let db: PGlite;

beforeAll(async () => {
  db = await createDb();
  await addUser(db, U.heA, 'Aina', [{ org: ORG.buyerA, role: 'halal_executive' }]);
  await addUser(db, U.qaA, 'Farah', [{ org: ORG.buyerA, role: 'quality_assurance' }]);
  await addUser(db, U.adminA, 'AdminA', [{ org: ORG.buyerA, role: 'organization_admin' }]);
  await addUser(db, U.heB, 'Hana', [{ org: ORG.buyerB, role: 'halal_executive' }]);
  await addUser(db, U.supQa, 'Hazim', [{ org: ORG.supplierA, role: 'supplier_qa' }]);
  await addUser(db, U.operator, 'Sachio', [{ org: ORG.platform, role: 'platform_operator' }]);
  await addUser(db, U.inactive, 'Gone', [{ org: ORG.buyerA, role: 'halal_executive', status: 'inactive' }]);
  await addUser(db, U.scopedQa, 'Scoped', [{ org: ORG.buyerA, role: 'quality_assurance', facility: FAC.buyerAPlant }]);
  await addUser(db, U.nobody, 'Nobody');
  await addUser(db, U.procA, 'Nora', [{ org: ORG.buyerA, role: 'procurement' }]);
});

const ids = (rows: unknown[]) => (rows as { id: string }[]).map((r) => r.id).sort();

describe('schema guarantees', () => {
  it('migrations apply on a clean database and seed loads', async () => {
    const { rows } = await db.query<{ n: number }>('select count(*)::int n from public.organizations');
    expect(rows[0].n).toBe(8);
  });

  it('every table with an org_id column has RLS enabled and at least one policy', async () => {
    const { rows } = await db.query<{ t: string; rls: boolean; pol: number }>(`
      select c.relname t, c.relrowsecurity rls,
             (select count(*)::int from pg_policy p where p.polrelid = c.oid) pol
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace and n.nspname = 'public'
      where c.relkind = 'r'
        and exists (select 1 from pg_attribute a where a.attrelid = c.oid and a.attname = 'org_id' and not a.attisdropped)
    `);
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) {
      expect(r.rls, `RLS on ${r.t}`).toBe(true);
      expect(r.pol, `policies on ${r.t}`).toBeGreaterThan(0);
    }
  });

  it('every public table has RLS enabled', async () => {
    const { rows } = await db.query<{ t: string }>(`
      select c.relname t from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity`);
    expect(rows.map((r) => r.t)).toEqual([]);
  });

  it('anon has no table privileges on public tables', async () => {
    const { rows } = await db.query<{ t: string }>(`
      select c.relname t from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r'
        and has_table_privilege('anon', c.oid, 'select,insert,update,delete')`);
    expect(rows.map((r) => r.t)).toEqual([]);
  });

  it('a role cannot be held in an organization of the wrong kind', async () => {
    await expect(
      db.query('insert into public.memberships (user_id, org_id, role) values ($1,$2,$3)', [U.nobody, ORG.buyerA, 'supplier_qa']),
    ).rejects.toThrow(/not allowed in an organization of kind/);
  });

  it('a membership cannot point at a facility of another organization (composite key)', async () => {
    await expect(
      db.query('insert into public.memberships (user_id, org_id, role, facility_id) values ($1,$2,$3,$4)', [
        U.nobody, ORG.buyerA, 'quality_assurance', FAC.buyerBPlant,
      ]),
    ).rejects.toThrow();
  });
});

describe('tenant isolation (reads)', () => {
  it('a member sees only their own organization', async () => {
    const rows = await as(db, U.heA, async () => (await db.query('select id from public.organizations')).rows);
    expect(ids(rows)).toEqual([ORG.buyerA]);
  });

  it('another tenant resource looks like it does not exist (no rows, no error)', async () => {
    const r = await as(db, U.heA, () => db.query('select * from public.organizations where id = $1', [ORG.buyerB]));
    expect(r.rows).toEqual([]);
    const f = await as(db, U.heA, () => db.query('select * from public.facilities where id = $1', [FAC.buyerBPlant]));
    expect(f.rows).toEqual([]);
  });

  it('a signed-in user without membership sees nothing', async () => {
    const r = await as(db, U.nobody, () => db.query('select id from public.organizations'));
    expect(r.rows).toEqual([]);
  });

  it('an inactive membership is denied everywhere', async () => {
    const orgs = await as(db, U.inactive, () => db.query('select id from public.organizations'));
    expect(orgs.rows).toEqual([]);
    const facs = await as(db, U.inactive, () => db.query('select id from public.facilities'));
    expect(facs.rows).toEqual([]);
    const perm = await as(db, U.inactive, () => db.query('select public.has_permission($1, $2) ok', [ORG.buyerA, 'org.edit']));
    expect((perm.rows[0] as { ok: boolean }).ok).toBe(false);
  });

  it('anon cannot read tenant tables', async () => {
    await expect(as(db, null, () => db.query('select * from public.organizations'))).rejects.toThrow(/permission denied/);
  });

  it('profiles are visible only for yourself and members of a shared organization', async () => {
    const rows = await as(db, U.heA, async () => (await db.query('select id from public.profiles')).rows);
    const seen = ids(rows);
    expect(seen).toContain(U.heA);
    expect(seen).toContain(U.qaA); // same organization
    expect(seen).not.toContain(U.heB); // other tenant
    expect(seen).not.toContain(U.supQa);
  });

  it('a facility-scoped membership sees only its facility; an organization-wide one sees all', async () => {
    const scoped = await as(db, U.scopedQa, async () => (await db.query('select id from public.facilities')).rows);
    expect(ids(scoped)).toEqual([FAC.buyerAPlant]);
    const wide = await as(db, U.qaA, async () => (await db.query('select id from public.facilities')).rows);
    expect(ids(wide)).toEqual([FAC.buyerAOutlet, FAC.buyerAPlant].sort());
  });
});

describe('tenant isolation (writes, forged organization)', () => {
  it('cannot insert a facility into another organization', async () => {
    await expect(
      as(db, U.adminA, () =>
        db.query(`insert into public.facilities (org_id, code, name, kind) values ($1,'X','Forged','plant')`, [ORG.buyerB]),
      ),
    ).rejects.toThrow(/row-level security/);
  });

  it('cannot update or delete another organization (zero rows affected)', async () => {
    const u = await as(db, U.adminA, () => db.query(`update public.organizations set name = 'Hacked' where id = $1`, [ORG.buyerB]));
    expect(u.affectedRows).toBe(0);
    const d = await as(db, U.adminA, () => db.query('delete from public.facilities where id = $1', [FAC.buyerBPlant]));
    expect(d.affectedRows).toBe(0);
    const { rows } = await db.query<{ name: string }>('select name from public.organizations where id = $1', [ORG.buyerB]);
    expect(rows[0].name).toBe('Harbor Foods');
  });

  it('cannot move a row into another organization by updating org_id', async () => {
    await expect(
      as(db, U.adminA, () =>
        db.query(`update public.facilities set org_id = $1 where id = $2`, [ORG.buyerB, FAC.buyerAOutlet]),
      ),
    ).rejects.toThrow();
  });

  it('cannot grant yourself a membership in another organization', async () => {
    await expect(
      as(db, U.adminA, () =>
        db.query(`insert into public.memberships (user_id, org_id, role) values ($1,$2,'halal_executive')`, [U.adminA, ORG.buyerB]),
      ),
      // The BEFORE trigger runs ahead of the RLS check and cannot see the other tenant's organization, so it may
      // reject first (with kind NULL, revealing nothing). Either way the insert is denied.
    ).rejects.toThrow(/row-level security|not allowed in an organization of kind <NULL>/);
    const { rows } = await db.query('select 1 from public.memberships where user_id = $1 and org_id = $2', [U.adminA, ORG.buyerB]);
    expect(rows).toEqual([]);
  });

  it('a role without membership.administer cannot create memberships (no self-escalation)', async () => {
    await expect(
      as(db, U.qaA, () =>
        db.query(`insert into public.memberships (user_id, org_id, role) values ($1,$2,'organization_admin')`, [U.qaA, ORG.buyerA]),
      ),
    ).rejects.toThrow(/row-level security/);
    const u = await as(db, U.qaA, () => db.query(`update public.memberships set role = 'organization_admin' where user_id = $1`, [U.qaA]));
    expect(u.affectedRows).toBe(0);
  });

  it('an organization admin can manage facilities and memberships of their own organization', async () => {
    const ins = await as(db, U.adminA, () =>
      db.query(`insert into public.facilities (org_id, code, name, kind) values ($1,'WH-1','Warehouse 1','warehouse') returning id`, [ORG.buyerA]),
    );
    expect(ins.rows.length).toBe(1);
    const mem = await as(db, U.adminA, () => db.query('select id from public.memberships where org_id = $1', [ORG.buyerA]));
    expect(mem.rows.length).toBeGreaterThan(1);
  });

  it('members without membership.administer only see their own membership rows', async () => {
    const rows = await as(db, U.qaA, async () => (await db.query('select user_id from public.memberships')).rows);
    expect((rows as { user_id: string }[]).every((r) => r.user_id === U.qaA)).toBe(true);
  });

  it('a user cannot edit another user profile or change their own id', async () => {
    const other = await as(db, U.heA, () => db.query(`update public.profiles set display_name = 'x' where id = $1`, [U.qaA]));
    expect(other.affectedRows).toBe(0);
    await expect(
      as(db, U.heA, () => db.query(`update public.profiles set id = $1 where id = $2`, [uid(99), U.heA])),
    ).rejects.toThrow();
  });
});

// The expected matrix is written out here independently of the migration, taken from docs/PERMISSION_MATRIX.md.
const EXPECTED: Record<string, { roles: string[]; kind: string | null }> = {
  'org.edit': { roles: ['organization_admin', 'halal_executive'], kind: null },
  'membership.administer': { roles: ['organization_admin'], kind: null },
  'facility.manage': { roles: ['organization_admin', 'halal_executive'], kind: null },
  'audit.view': { roles: ['organization_admin', 'halal_executive', 'quality_assurance'], kind: null },
  'import.stage': { roles: ['halal_executive', 'quality_assurance', 'procurement', 'organization_admin'], kind: null },
  'import.review': { roles: ['halal_executive', 'quality_assurance'], kind: 'buyer' },
  'record.publish': { roles: ['halal_executive'], kind: 'buyer' },
  'evidence.approve': { roles: ['quality_assurance', 'halal_executive', 'supplier_qa'], kind: null },
  'request.create': { roles: ['halal_executive', 'procurement'], kind: 'buyer' },
  'grant.issue': { roles: ['supplier_qa'], kind: 'supplier' },
  'bom.private': { roles: ['halal_executive', 'quality_assurance', 'rnd'], kind: 'buyer' },
  'qa.verify': { roles: ['quality_assurance'], kind: 'buyer' },
  'he.approve': { roles: ['halal_executive'], kind: 'buyer' },
  'connect.intake': { roles: ['halal_executive', 'quality_assurance'], kind: 'buyer' },
  'agent.use': { roles: ['halal_executive', 'quality_assurance', 'procurement', 'rnd', 'organization_admin', 'supplier_qa'], kind: null },
  'relationship.invite': { roles: ['supplier_qa', 'supplier_sales'], kind: 'supplier' },
  'relationship.decide': { roles: ['halal_executive', 'procurement'], kind: 'buyer' },
  'relationship.revoke': { roles: ['halal_executive', 'procurement', 'supplier_qa'], kind: null },
  'cert.review': { roles: ['halal_executive', 'quality_assurance', 'restaurant_hq'], kind: 'buyer' },
  'capa.update': { roles: ['quality_assurance', 'halal_executive'], kind: 'buyer' },
  'supplier.manage': { roles: ['halal_executive', 'quality_assurance', 'procurement', 'organization_admin'], kind: null },
  'ingredient.manage': { roles: ['halal_executive', 'quality_assurance', 'procurement', 'rnd', 'organization_admin'], kind: null },
  'ingredient.verify': { roles: ['halal_executive', 'quality_assurance'], kind: null },
  'product.manage': { roles: ['halal_executive', 'quality_assurance', 'rnd', 'organization_admin'], kind: null },
  'bom.edit': { roles: ['halal_executive', 'quality_assurance', 'rnd'], kind: null },
  'bom.approve': { roles: ['halal_executive'], kind: null },
  'cert.manage': { roles: ['halal_executive', 'quality_assurance', 'procurement', 'organization_admin', 'food_premises_pic'], kind: null },
  'application.edit': { roles: ['halal_executive', 'quality_assurance', 'rnd', 'food_premises_pic', 'oem_factory_qa', 'brand_owner_qa'], kind: null },
  'application.file': { roles: ['halal_executive', 'restaurant_hq'], kind: null },
  'audit.manage': { roles: ['halal_executive', 'quality_assurance'], kind: null },
  'finding.review': { roles: ['halal_executive', 'quality_assurance'], kind: null },
  'capa.review': { roles: ['halal_executive', 'quality_assurance'], kind: null },
  'capa.approve_plan': { roles: ['halal_executive'], kind: null },
  'capa.close': { roles: ['halal_executive'], kind: null },
  'training.manage': { roles: ['halal_executive', 'quality_assurance', 'food_premises_pic', 'organization_admin'], kind: null },
  'training.verify': { roles: ['halal_executive', 'quality_assurance', 'restaurant_hq'], kind: null },
  'task.manage': { roles: ['halal_executive', 'quality_assurance', 'procurement', 'rnd', 'organization_admin'], kind: null },
};
const ROLE_HOME: Record<string, string> = {
  organization_admin: ORG.buyerA, halal_executive: ORG.buyerA, quality_assurance: ORG.buyerA, procurement: ORG.buyerA,
  rnd: ORG.buyerA, food_premises_pic: ORG.buyerA, restaurant_hq: ORG.buyerA,
  supplier_qa: ORG.supplierA, supplier_sales: ORG.supplierA,
  distributor_operations: ORG.distA, distributor_qa: ORG.distA,
  oem_factory_qa: ORG.oemA, brand_owner_qa: ORG.brandA, platform_operator: ORG.platform,
};
const KIND_OF: Record<string, string> = {
  [ORG.buyerA]: 'buyer', [ORG.supplierA]: 'supplier', [ORG.distA]: 'distributor',
  [ORG.oemA]: 'oem', [ORG.brandA]: 'brand', [ORG.platform]: 'platform',
};

describe('permission matrix (default deny, role x action)', () => {
  it('every role has a test home and every seeded role is covered', async () => {
    const { rows } = await db.query<{ code: string }>('select code from public.roles');
    expect(rows.map((r) => r.code).sort()).toEqual(Object.keys(ROLE_HOME).sort());
  });

  it('allows exactly the roles listed per action, and denies every other role', async () => {
    const roles = Object.keys(ROLE_HOME);
    let n = 100;
    for (const role of roles) {
      const id = uid(n++);
      await addUser(db, id, `matrix-${role}`, [{ org: ROLE_HOME[role], role }]);
      for (const [action, spec] of Object.entries(EXPECTED)) {
        const kindOk = spec.kind === null || spec.kind === KIND_OF[ROLE_HOME[role]];
        const expected = spec.roles.includes(role) && kindOk;
        const r = await as(db, id, () => db.query('select public.has_permission($1,$2) ok', [ROLE_HOME[role], action]));
        expect((r.rows[0] as { ok: boolean }).ok, `${role} -> ${action}`).toBe(expected);
      }
    }
  });

  it('an action that is not in the matrix is denied for everyone', async () => {
    const r = await as(db, U.adminA, () => db.query(`select public.has_permission($1,'does.not.exist') ok`, [ORG.buyerA]));
    expect((r.rows[0] as { ok: boolean }).ok).toBe(false);
  });

  it('the platform demo operator has no business actions', async () => {
    const { rows } = await db.query('select * from public.role_permissions where role = $1', ['platform_operator']);
    expect(rows).toEqual([]);
  });

  it('permissions never cross organizations (HE of Buyer B has nothing in Buyer A)', async () => {
    const r = await as(db, U.heB, () => db.query(`select public.has_permission($1,'he.approve') ok`, [ORG.buyerA]));
    expect((r.rows[0] as { ok: boolean }).ok).toBe(false);
    const own = await as(db, U.heB, () => db.query(`select public.has_permission($1,'he.approve') ok`, [ORG.buyerB]));
    expect((own.rows[0] as { ok: boolean }).ok).toBe(true);
  });

  it('an organization-kind restriction is applied (same role, different kind)', async () => {
    await db.query(`insert into public.role_permissions (role, action, org_kind) values ('organization_admin','test.buyer.only','buyer')`);
    const supAdmin = uid(500);
    await addUser(db, supAdmin, 'supadmin', [{ org: ORG.supplierA, role: 'organization_admin' }]);
    const buyerOk = await as(db, U.adminA, () => db.query(`select public.has_permission($1,'test.buyer.only') ok`, [ORG.buyerA]));
    const supplierNo = await as(db, supAdmin, () => db.query(`select public.has_permission($1,'test.buyer.only') ok`, [ORG.supplierA]));
    expect((buyerOk.rows[0] as { ok: boolean }).ok).toBe(true);
    expect((supplierNo.rows[0] as { ok: boolean }).ok).toBe(false);
  });

  it('clients cannot change the permission matrix', async () => {
    await expect(
      as(db, U.adminA, () => db.query(`insert into public.role_permissions (role, action) values ('qa','x')`)),
    ).rejects.toThrow(/permission denied/);
  });
});

describe('audit events (append-only)', () => {
  it('a member can record an event through record_audit and sees it only with audit.view', async () => {
    const id = await as(db, U.heA, async () =>
      (await db.query('select public.record_audit($1,$2,$3,$4,$5) id', [ORG.buyerA, 'org.update', 'organization', ORG.buyerA, '{"field":"name"}'])).rows[0],
    );
    expect(Number((id as { id: number }).id)).toBeGreaterThan(0);
    const seen = await as(db, U.heA, () => db.query(`select actor_id, action from public.audit_events where action = 'org.update'`));
    expect(seen.rows).toEqual([{ actor_id: U.heA, action: 'org.update' }]);
    const hidden = await as(db, U.procA, () => db.query('select * from public.audit_events'));
    expect(hidden.rows).toEqual([]);
  });

  it('a non-member gets "not found" and nothing is written', async () => {
    await expect(
      as(db, U.heB, () => db.query('select public.record_audit($1,$2,$3) id', [ORG.buyerA, 'x', 'y'])),
    ).rejects.toThrow(/not found/);
    await expect(
      as(db, U.inactive, () => db.query('select public.record_audit($1,$2,$3) id', [ORG.buyerA, 'x', 'y'])),
    ).rejects.toThrow(/not found/);
    await expect(
      as(db, null, () => db.query('select public.record_audit($1,$2,$3) id', [ORG.buyerA, 'x', 'y'])),
    ).rejects.toThrow(/permission denied/);
  });

  it('clients cannot insert, update or delete audit rows directly', async () => {
    await expect(
      as(db, U.adminA, () => db.query(`insert into public.audit_events (org_id, action, resource) values ($1,'a','b')`, [ORG.buyerA])),
    ).rejects.toThrow(/permission denied/);
    await expect(
      as(db, U.adminA, () => db.query(`update public.audit_events set action = 'z'`)),
    ).rejects.toThrow(/permission denied/);
  });

  it('even the table owner cannot update, delete or truncate audit rows', async () => {
    await expect(db.query(`update public.audit_events set action = 'z'`)).rejects.toThrow(/append-only/);
    await expect(db.query('delete from public.audit_events')).rejects.toThrow(/append-only/);
    await expect(db.exec('truncate public.audit_events')).rejects.toThrow(/append-only/);
  });

  it('events from another tenant are never visible', async () => {
    await as(db, U.heB, () => db.query('select public.record_audit($1,$2,$3) id', [ORG.buyerB, 'b.event', 'organization']));
    const seen = await as(db, U.adminA, async () => (await db.query('select org_id from public.audit_events')).rows);
    expect((seen as { org_id: string }[]).every((r) => r.org_id === ORG.buyerA)).toBe(true);
  });
});

describe('direct function calls', () => {
  it('authorization helpers answer false/deny for outsiders and are not callable by anon', async () => {
    const m = await as(db, U.nobody, () => db.query('select public.is_member($1) ok', [ORG.buyerA]));
    expect((m.rows[0] as { ok: boolean }).ok).toBe(false);
    await expect(as(db, null, () => db.query('select public.has_permission($1,$2)', [ORG.buyerA, 'org.edit']))).rejects.toThrow(/permission denied/);
  });

  it('a suspended organization denies its members', async () => {
    await db.query(`update public.organizations set status = 'suspended' where id = $1`, [ORG.distA]);
    const u = uid(600);
    await addUser(db, u, 'dist', [{ org: ORG.distA, role: 'distributor_qa' }]);
    const r = await as(db, u, () => db.query('select id from public.organizations'));
    expect(r.rows).toEqual([]);
    await db.query(`update public.organizations set status = 'active' where id = $1`, [ORG.distA]);
  });
});
