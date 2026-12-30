import { beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { ORG, addUser, as, createDb, uid } from './helpers';

const U = {
  heA: uid(1), // Halal Executive, Buyer A
  heA2: uid(2), // second Halal Executive, Buyer A (approver separate from submitter)
  qaA: uid(3),
  rndA: uid(4),
  procA: uid(5), // Procurement: manages suppliers/ingredients, not products, not BOM
  adminA: uid(6),
  heB: uid(7), // Halal Executive, Buyer B
  supQa: uid(8), // Supplier QA in a supplier org
};
const S = {
  supA1: '00000000-0000-4000-8000-0000005a0001', // Buyer A supplier
  supB1: '00000000-0000-4000-8000-0000005b0001', // Buyer B supplier
};
const ING = {
  vanillaA: '00000000-0000-4000-8000-0000006a0001',
  blendA: '00000000-0000-4000-8000-0000006a0002',
  vanillaB: '00000000-0000-4000-8000-0000006b0001',
};
const PROD = { a1: '00000000-0000-4000-8000-0000007a0001', b1: '00000000-0000-4000-8000-0000007b0001' };
const BOMV = { a1: '00000000-0000-4000-8000-0000008a0001', b1: '00000000-0000-4000-8000-0000008b0001' };

let db: PGlite;
const q = <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => db.query<T>(sql, params);

beforeAll(async () => {
  db = await createDb();
  await addUser(db, U.heA, 'Aina', [{ org: ORG.buyerA, role: 'halal_executive' }]);
  await addUser(db, U.heA2, 'Aina2', [{ org: ORG.buyerA, role: 'halal_executive' }]);
  await addUser(db, U.qaA, 'Farah', [{ org: ORG.buyerA, role: 'quality_assurance' }]);
  await addUser(db, U.rndA, 'Irfan', [{ org: ORG.buyerA, role: 'rnd' }]);
  await addUser(db, U.procA, 'Nora', [{ org: ORG.buyerA, role: 'procurement' }]);
  await addUser(db, U.adminA, 'AdminA', [{ org: ORG.buyerA, role: 'organization_admin' }]);
  await addUser(db, U.heB, 'Hana', [{ org: ORG.buyerB, role: 'halal_executive' }]);
  await addUser(db, U.supQa, 'Hazim', [{ org: ORG.supplierA, role: 'supplier_qa' }]);
});

describe('seed reproduces the demo master data', () => {
  it('has the Ver 2.8 products, verified ingredients and approved BOMs', async () => {
    const r = await q<{ n: number }>(`select count(*)::int n from public.products where org_id = $1`, [ORG.buyerA]);
    expect(r.rows[0].n).toBe(3);
    const ing = await q<{ status: string }>(`select status from public.ingredients where org_id = $1`, [ORG.buyerA]);
    expect(ing.rows.every((x) => x.status === 'verified')).toBe(true);
    const bom = await q<{ status: string }>(`select status from public.product_bom_versions where org_id = $1`, [ORG.buyerA]);
    expect(bom.rows.every((x) => x.status === 'approved')).toBe(true);
  });
});

describe('tenant isolation on master data', () => {
  it('a member sees only their own organization master data', async () => {
    const rows = (await as(db, U.heA, () => q('select org_id from public.suppliers'))).rows as { org_id: string }[];
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.org_id === ORG.buyerA)).toBe(true);
  });

  it('another tenant record looks absent (no rows)', async () => {
    for (const [table, id] of [['suppliers', S.supB1], ['ingredients', ING.vanillaB], ['products', PROD.b1], ['product_bom_versions', BOMV.b1]]) {
      const r = await as(db, U.heA, () => q(`select * from public.${table} where id = $1`, [id]));
      expect(r.rows, table).toEqual([]);
    }
    const lines = await as(db, U.heA, () => q('select * from public.bom_lines where bom_version_id = $1', [BOMV.b1]));
    expect(lines.rows).toEqual([]);
  });

  it('cannot insert into another organization (forged org_id)', async () => {
    await expect(as(db, U.heA, () => q(`insert into public.suppliers (org_id, name) values ($1, 'Forged')`, [ORG.buyerB]))).rejects.toThrow(/row-level security/);
    await expect(as(db, U.heA, () => q(`insert into public.products (org_id, sku, name) values ($1, 'X', 'Forged')`, [ORG.buyerB]))).rejects.toThrow(/row-level security/);
  });

  it('a record cannot reference another tenant record (composite foreign keys, even as owner)', async () => {
    await expect(
      q(`insert into public.ingredients (org_id, name, supplier_id) values ($1, 'Cross', $2)`, [ORG.buyerA, S.supB1]),
    ).rejects.toThrow(/foreign key/);
    await expect(
      q(`insert into public.products (org_id, sku, name, facility_id) values ($1, 'F', 'F', '00000000-0000-4000-8000-00000000b101')`, [ORG.buyerA]),
    ).rejects.toThrow(/foreign key/);
  });

  it('workflow functions answer "not found" for another tenant object, same as for a missing one', async () => {
    const missing = '99999999-9999-4999-8999-999999999999';
    for (const id of [BOMV.b1, missing]) {
      await expect(as(db, U.heA, () => q('select public.bom_submit($1)', [id]))).rejects.toThrow(/not found/);
      await expect(as(db, U.heA, () => q('select public.bom_approve($1)', [id]))).rejects.toThrow(/not found/);
    }
    for (const id of [PROD.b1, missing]) {
      await expect(as(db, U.heA, () => q('select public.bom_create_version($1)', [id]))).rejects.toThrow(/not found/);
    }
    for (const id of [ING.vanillaB, missing]) {
      await expect(as(db, U.heA, () => q('select public.ingredient_add_version($1)', [id]))).rejects.toThrow(/not found/);
      await expect(as(db, U.heA, () => q(`select public.ingredient_review($1, 1, 'verified')`, [id]))).rejects.toThrow(/not found/);
    }
  });

  it('a user from another organization cannot call the functions on Buyer A objects', async () => {
    await expect(as(db, U.heB, () => q('select public.bom_create_version($1)', [PROD.a1]))).rejects.toThrow(/not found/);
    await expect(as(db, U.supQa, () => q('select public.bom_approve($1)', [BOMV.a1]))).rejects.toThrow(/not found/);
  });
});

describe('role permissions on master data', () => {
  it('Procurement can add suppliers and ingredients but not products or BOM', async () => {
    const s = await as(db, U.procA, () => q(`insert into public.suppliers (org_id, name, country) values ($1, 'Proc Supplier', 'Malaysia') returning id`, [ORG.buyerA]));
    expect(s.rows.length).toBe(1);
    await as(db, U.procA, () => q(`insert into public.ingredients (org_id, name) values ($1, 'Proc Ingredient')`, [ORG.buyerA]));
    await expect(as(db, U.procA, () => q(`insert into public.products (org_id, sku, name) values ($1, 'P-1', 'Nope')`, [ORG.buyerA]))).rejects.toThrow(/row-level security/);
    const bom = await as(db, U.procA, () => q('select * from public.product_bom_versions'));
    expect(bom.rows).toEqual([]); // buyer-private BOM
    const lines = await as(db, U.procA, () => q('select * from public.bom_lines'));
    expect(lines.rows).toEqual([]);
  });

  it('R&D can add products and read BOM but cannot add suppliers or verify ingredients', async () => {
    await as(db, U.rndA, () => q(`insert into public.products (org_id, sku, name) values ($1, 'R-1', 'R&D Product')`, [ORG.buyerA]));
    const bom = await as(db, U.rndA, () => q('select id from public.product_bom_versions'));
    expect(bom.rows.length).toBeGreaterThan(0);
    await expect(as(db, U.rndA, () => q(`insert into public.suppliers (org_id, name) values ($1, 'R&D Supplier')`, [ORG.buyerA]))).rejects.toThrow(/row-level security/);
    await expect(as(db, U.rndA, () => q(`select public.ingredient_review($1, 1, 'verified')`, [ING.vanillaA]))).rejects.toThrow(/permission denied/);
  });

  it('the supplier organization role has no access to buyer master data', async () => {
    const r = await as(db, U.supQa, () => q('select id from public.ingredients'));
    expect(r.rows).toEqual([]);
  });

  it('exact duplicate names (case and spacing) are refused; archived names can be reused', async () => {
    await expect(as(db, U.heA, () => q(`insert into public.suppliers (org_id, name) values ($1, '  evergreen   INGREDIENTS ')`, [ORG.buyerA]))).rejects.toThrow(/duplicate key/);
    await as(db, U.heA, () => q(`update public.suppliers set archived_at = now() where id = $1`, ['00000000-0000-4000-8000-0000005a0004']));
    await as(db, U.heA, () => q(`insert into public.suppliers (org_id, name) values ($1, 'Demo Flavours Asia')`, [ORG.buyerA]));
  });

  it('clients cannot delete master data', async () => {
    await expect(as(db, U.adminA, () => q('delete from public.suppliers'))).rejects.toThrow(/permission denied/);
    await expect(as(db, U.adminA, () => q('delete from public.ingredients'))).rejects.toThrow(/permission denied/);
    await expect(as(db, U.adminA, () => q('delete from public.products'))).rejects.toThrow(/permission denied/);
  });
});

describe('status and approval columns are not writable by clients', () => {
  it('cannot insert an ingredient as already verified', async () => {
    await expect(
      as(db, U.heA, () => q(`insert into public.ingredients (org_id, name, status) values ($1, 'Sneaky', 'verified')`, [ORG.buyerA])),
    ).rejects.toThrow(/permission denied/);
  });

  it('cannot set status, verified_* or version columns directly', async () => {
    await expect(as(db, U.heA, () => q(`update public.ingredients set status = 'verified' where id = $1`, [ING.blendA]))).rejects.toThrow(/permission denied/);
    await expect(as(db, U.heA, () => q(`update public.ingredients set verified_by = $1 where id = $2`, [U.heA, ING.blendA]))).rejects.toThrow(/permission denied/);
    await expect(as(db, U.heA, () => q(`update public.product_bom_versions set status = 'approved'`))).rejects.toThrow(/permission denied/);
    await expect(as(db, U.heA, () => q(`insert into public.product_bom_versions (org_id, product_id, version) values ($1,$2,9)`, [ORG.buyerA, PROD.a1]))).rejects.toThrow(/permission denied/);
    await expect(as(db, U.heA, () => q(`insert into public.ingredient_versions (org_id, ingredient_id, version) values ($1,$2,9)`, [ORG.buyerA, ING.vanillaA]))).rejects.toThrow(/permission denied/);
  });

  it('cannot move a record to another organization or spoof created_by', async () => {
    await expect(as(db, U.heA, () => q(`update public.suppliers set org_id = $1 where id = $2`, [ORG.buyerB, S.supA1]))).rejects.toThrow(/permission denied/);
    await expect(as(db, U.heA, () => q(`insert into public.suppliers (org_id, name, created_by) values ($1,'Spoof',$2)`, [ORG.buyerA, U.heB]))).rejects.toThrow(/permission denied/);
    const s = await as(db, U.heA, () => q(`insert into public.suppliers (org_id, name) values ($1,'Stamped') returning created_by`, [ORG.buyerA]));
    expect((s.rows[0] as { created_by: string }).created_by).toBe(U.heA);
  });
});

describe('ingredient versions and review bound to a version', () => {
  let ing: string;
  it('add version -> needs_review; only latest version can be reviewed; reviewer needs ingredient.verify', async () => {
    const created = await as(db, U.procA, () => q(`insert into public.ingredients (org_id, name, category) values ($1,'Review Me','Flavouring') returning id, status`, [ORG.buyerA]));
    ing = (created.rows[0] as { id: string }).id;
    expect((created.rows[0] as { status: string }).status).toBe('draft');
    await expect(as(db, U.heA, () => q(`select public.ingredient_review($1,1,'verified')`, [ing]))).rejects.toThrow(/no specification version/);

    const v1 = await as(db, U.procA, () => q(`select public.ingredient_add_version($1,'Malaysia','plant','DEMO-REF',null,'spec') v`, [ing]));
    expect((v1.rows[0] as { v: number }).v).toBe(1);
    const st = await q<{ status: string }>('select status from public.ingredients where id = $1', [ing]);
    expect(st.rows[0].status).toBe('needs_review');

    await expect(as(db, U.procA, () => q(`select public.ingredient_review($1,1,'verified')`, [ing]))).rejects.toThrow(/permission denied/);
    await expect(as(db, U.qaA, () => q(`select public.ingredient_review($1,7,'verified')`, [ing]))).rejects.toThrow(/latest version/);
    await expect(as(db, U.qaA, () => q(`select public.ingredient_review($1,1,'maybe')`, [ing]))).rejects.toThrow(/decision/);
    await as(db, U.qaA, () => q(`select public.ingredient_review($1,1,'verified','ok')`, [ing]));
    const ok = await q<{ status: string; verified_version: number; verified_by: string }>('select status, verified_version, verified_by from public.ingredients where id = $1', [ing]);
    expect(ok.rows[0]).toEqual({ status: 'verified', verified_version: 1, verified_by: U.qaA });
  });

  it('a new version invalidates the earlier verification', async () => {
    await as(db, U.procA, () => q(`select public.ingredient_add_version($1,'Indonesia','plant','DEMO-REF-2',null,'changed origin')`, [ing]));
    const r = await q<{ status: string; verified_version: number | null }>('select status, verified_version from public.ingredients where id = $1', [ing]);
    expect(r.rows[0]).toEqual({ status: 'needs_review', verified_version: null });
    await expect(as(db, U.qaA, () => q(`select public.ingredient_review($1,1,'verified')`, [ing]))).rejects.toThrow(/latest version/);
  });

  it('changing identity fields of a verified ingredient sends it back to review', async () => {
    const r = await q<{ status: string }>(`select status from public.ingredients where id = $1`, [ING.vanillaA]);
    expect(r.rows[0].status).toBe('verified');
    await as(db, U.procA, () => q(`update public.ingredients set supplier_id = $1 where id = $2`, ['00000000-0000-4000-8000-0000005a0002', ING.vanillaA]));
    const after = await q<{ status: string; verified_version: number | null }>(`select status, verified_version from public.ingredients where id = $1`, [ING.vanillaA]);
    expect(after.rows[0]).toEqual({ status: 'needs_review', verified_version: null });
    // restore for later tests
    await as(db, U.qaA, () => q(`select public.ingredient_review($1,1,'verified')`, [ING.vanillaA]));
  });

  it('specification versions are immutable, even for the owner', async () => {
    await expect(q(`update public.ingredient_versions set notes = 'x'`)).rejects.toThrow(/cannot be changed/);
    await expect(q(`delete from public.ingredient_versions`)).rejects.toThrow(/cannot be changed/);
  });
});

describe('BOM versions: state machine and immutability', () => {
  let draft: string;

  it('create a version from the latest approved one (copy and edit)', async () => {
    draft = ((await as(db, U.rndA, () => q('select public.bom_create_version($1) id', [PROD.a1]))).rows[0] as { id: string }).id;
    const info = await q<{ version: number; status: string }>('select version, status from public.product_bom_versions where id = $1', [draft]);
    expect(info.rows[0]).toEqual({ version: 2, status: 'draft' });
    const lines = await q<{ n: number }>('select count(*)::int n from public.bom_lines where bom_version_id = $1', [draft]);
    expect(lines.rows[0].n).toBe(1);
  });

  it('only one open version per product', async () => {
    await expect(as(db, U.rndA, () => q('select public.bom_create_version($1)', [PROD.a1]))).rejects.toThrow(/open BOM version/);
  });

  it('procurement cannot create or edit a BOM', async () => {
    await expect(as(db, U.procA, () => q('select public.bom_create_version($1)', [PROD.a1]))).rejects.toThrow(/permission denied/);
    await expect(as(db, U.procA, () => q(`insert into public.bom_lines (org_id, bom_version_id, ingredient_id, share_pct) values ($1,$2,$3,1)`, [ORG.buyerA, draft, ING.blendA]))).rejects.toThrow(/row-level security/);
  });

  it('draft lines can be edited; a line cannot point at another tenant ingredient', async () => {
    await as(db, U.rndA, () => q(`insert into public.bom_lines (org_id, bom_version_id, ingredient_id, share_pct, note) values ($1,$2,$3,1.25,'added')`, [ORG.buyerA, draft, ING.blendA]));
    await expect(as(db, U.rndA, () => q(`insert into public.bom_lines (org_id, bom_version_id, ingredient_id, share_pct) values ($1,$2,$3,1)`, [ORG.buyerA, draft, ING.vanillaB]))).rejects.toThrow(/foreign key|row-level security/);
    await expect(as(db, U.rndA, () => q(`insert into public.bom_lines (org_id, bom_version_id, ingredient_id, share_pct) values ($1,$2,$3,150)`, [ORG.buyerA, draft, ING.blendA]))).rejects.toThrow();
  });

  it('an empty draft cannot be submitted; approving a draft is refused', async () => {
    const emptyProd = ((await as(db, U.rndA, () => q(`insert into public.products (org_id, sku, name) values ($1,'E-1','Empty') returning id`, [ORG.buyerA]))).rows[0] as { id: string }).id;
    const emptyV = ((await as(db, U.rndA, () => q('select public.bom_create_version($1) id', [emptyProd]))).rows[0] as { id: string }).id;
    await expect(as(db, U.rndA, () => q('select public.bom_submit($1)', [emptyV]))).rejects.toThrow(/at least one line/);
    await expect(as(db, U.heA, () => q('select public.bom_approve($1)', [draft]))).rejects.toThrow(/only a submitted BOM/);
  });

  it('submit, then the submitter cannot approve their own submission', async () => {
    await as(db, U.heA, () => q('select public.bom_submit($1)', [draft]));
    await expect(as(db, U.heA, () => q('select public.bom_approve($1)', [draft]))).rejects.toThrow(/different person/);
    await expect(as(db, U.rndA, () => q('select public.bom_approve($1)', [draft]))).rejects.toThrow(/permission denied/);
  });

  it('submitted lines are frozen for clients and for the owner', async () => {
    await expect(as(db, U.rndA, () => q(`update public.bom_lines set share_pct = 9 where bom_version_id = $1`, [draft]))).rejects.toThrow(/draft/);
    await expect(as(db, U.rndA, () => q(`delete from public.bom_lines where bom_version_id = $1`, [draft]))).rejects.toThrow(/draft/);
    await expect(q(`update public.bom_lines set share_pct = 9 where bom_version_id = $1`, [draft])).rejects.toThrow(/draft/);
  });

  it('approval is blocked while an ingredient on the BOM is not verified, then succeeds', async () => {
    // Put an ingredient on the draft path: return, add an unverified ingredient, resubmit.
    await as(db, U.heA2, () => q(`select public.bom_return($1,'add the new ingredient')`, [draft]));
    const unverified = ((await as(db, U.rndA, () => q(`insert into public.ingredients (org_id, name) values ($1,'Pending Ingredient') returning id`, [ORG.buyerA]))).rows[0] as { id: string }).id;
    await as(db, U.rndA, () => q(`insert into public.bom_lines (org_id, bom_version_id, ingredient_id, share_pct) values ($1,$2,$3,0.5)`, [ORG.buyerA, draft, unverified]));
    await as(db, U.heA, () => q('select public.bom_submit($1)', [draft]));
    await expect(as(db, U.heA2, () => q('select public.bom_approve($1)', [draft]))).rejects.toThrow(/not verified/);

    await as(db, U.heA2, () => q(`select public.bom_return($1)`, [draft]));
    await as(db, U.rndA, () => q(`delete from public.bom_lines where bom_version_id = $1 and ingredient_id = $2`, [draft, unverified]));
    await as(db, U.heA, () => q('select public.bom_submit($1)', [draft]));
    await as(db, U.heA2, () => q('select public.bom_approve($1)', [draft]));
    const st = await q<{ version: number; status: string; approved_by: string }>(`select version, status, approved_by from public.product_bom_versions where product_id = $1 order by version`, [PROD.a1]);
    expect(st.rows.map((r) => [r.version, r.status])).toEqual([[1, 'superseded'], [2, 'approved']]);
    expect(st.rows[1].approved_by).toBe(U.heA2);
  });

  it('approved and superseded versions are immutable; illegal transitions are rejected for every caller', async () => {
    await expect(q(`update public.product_bom_versions set status = 'draft' where id = $1`, [BOMV.a1])).rejects.toThrow(/illegal BOM status change/);
    await expect(q(`update public.product_bom_versions set version = 77 where id = $1`, [BOMV.a1])).rejects.toThrow(/immutable/);
    await expect(q('delete from public.product_bom_versions')).rejects.toThrow(/cannot be deleted/);
    await expect(q(`update public.bom_lines set share_pct = 1 where bom_version_id = $1`, [BOMV.a1])).rejects.toThrow(/draft/);
  });

  it('BOM data is readable only with bom.private', async () => {
    for (const [user, expectRows] of [[U.heA, true], [U.qaA, true], [U.rndA, true], [U.procA, false], [U.adminA, false]] as const) {
      const r = await as(db, user, () => q('select id from public.bom_lines'));
      expect(r.rows.length > 0, String(user)).toBe(expectRows);
    }
  });
});

describe('audit trail for master data', () => {
  it('row changes and workflow steps are recorded without values', async () => {
    const r = await q<{ action: string; payload: Record<string, unknown> }>(
      `select action, payload from public.audit_events where org_id = $1 and actor_id = $2 and action in ('suppliers.create','ingredients.update','bom.approve','bom.submit') order by id`,
      [ORG.buyerA, U.heA],
    );
    const actions = r.rows.map((x) => x.action);
    expect(actions).toContain('suppliers.create');
    expect(actions).toContain('bom.submit');
    const upd = await q<{ payload: { columns?: string[] } }>(`select payload from public.audit_events where action = 'ingredients.update' and payload ? 'columns' limit 1`);
    expect(Array.isArray(upd.rows[0].payload.columns)).toBe(true);
    // payloads hold names/ids only: no free-text values (names, notes, ratios)
    const leak = await q(`select 1 from public.audit_events where payload::text ilike any (array['%Review Me%','%Vanilla%','%1.25%','%spec%'])`);
    expect(leak.rows).toEqual([]);
  });

  it('master-data audit events are visible only to audit.view holders of the same tenant', async () => {
    const hidden = await as(db, U.rndA, () => q(`select 1 from public.audit_events`));
    expect(hidden.rows).toEqual([]);
    const seen = await as(db, U.heB, async () => (await q('select distinct org_id from public.audit_events')).rows);
    expect((seen as { org_id: string }[]).every((x) => x.org_id === ORG.buyerB)).toBe(true);
  });
});
