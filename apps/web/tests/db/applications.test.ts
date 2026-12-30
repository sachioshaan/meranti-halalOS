import { beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { FAC, ORG, addUser, as, createDb, uid } from './helpers';

const U = {
  heA: uid(1), heA2: uid(2), qaA: uid(3), rndA: uid(4), procA: uid(5), adminA: uid(6),
  qaScoped: uid(7), // QA of Buyer A limited to FAC-A2 (the Klang kitchen)
  heB: uid(8), qaB: uid(9), supQa: uid(10),
  hqP: uid(11), picP: uid(12), // Kampung Kitchen
};
const A = {
  beverage: '00000000-0000-4000-8000-0000009a0001', // FAC-A1, SKU-A01 + SKU-A03
  dessert: '00000000-0000-4000-8000-0000009a0002', // FAC-A2
  renewal: '00000000-0000-4000-8000-0000009a0003', // SC02 renewal, FAC-A2, no products
  contract: '00000000-0000-4000-8000-0000009a0005', // SC08, FAC-A1
  harbor: '00000000-0000-4000-8000-0000009b0001', // Buyer B
};
const CERT = {
  vanillaA: '00000000-0000-4000-8000-000000c0a001',
  expiredA: '00000000-0000-4000-8000-000000c0a002',
  vanillaB: '00000000-0000-4000-8000-000000c0b001',
};
const SUP = { evergreenA: '00000000-0000-4000-8000-0000005a0001', evergreenB: '00000000-0000-4000-8000-0000005b0001' };
const PRODUCT = { a01: '00000000-0000-4000-8000-0000007a0001' };

let db: PGlite;
const q = <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => db.query<T>(sql, params);
const run = (user: string | null, sql: string, params: unknown[] = []) => as(db, user, () => q(sql, params));
const readiness = async (user: string, app: string) =>
  Object.fromEntries(
    ((await run(user, 'select item, state, detail from public.application_readiness($1)', [app])).rows as { item: string; state: string; detail: string | null }[]).map((r) => [r.item, r.state]),
  );
const stage = async (app: string) => (await q<{ internal_stage: string; version: number }>('select internal_stage, version from public.applications where id = $1', [app])).rows[0];
const latestVersion = async (cert: string) => (await q<{ id: string }>('select id from public.certificate_versions where certificate_id = $1 order by version desc limit 1', [cert])).rows[0].id;
const certStatus = async (cert: string) => (await q<{ status: string }>('select status from public.certificate_status where certificate_id = $1', [cert])).rows[0].status;

beforeAll(async () => {
  db = await createDb();
  await addUser(db, U.heA, 'Aina', [{ org: ORG.buyerA, role: 'halal_executive' }]);
  await addUser(db, U.heA2, 'Aina2', [{ org: ORG.buyerA, role: 'halal_executive' }]);
  await addUser(db, U.qaA, 'Farah', [{ org: ORG.buyerA, role: 'quality_assurance' }]);
  await addUser(db, U.rndA, 'Irfan', [{ org: ORG.buyerA, role: 'rnd' }]);
  await addUser(db, U.procA, 'Nora', [{ org: ORG.buyerA, role: 'procurement' }]);
  await addUser(db, U.adminA, 'AdminA', [{ org: ORG.buyerA, role: 'organization_admin' }]);
  await addUser(db, U.qaScoped, 'Scoped', [{ org: ORG.buyerA, role: 'quality_assurance', facility: FAC.buyerAOutlet }]);
  await addUser(db, U.heB, 'Hana', [{ org: ORG.buyerB, role: 'halal_executive' }]);
  await addUser(db, U.qaB, 'Zul', [{ org: ORG.buyerB, role: 'quality_assurance' }]);
  await addUser(db, U.supQa, 'Hazim', [{ org: ORG.supplierA, role: 'supplier_qa' }]);
  await addUser(db, U.hqP, 'Rahim', [{ org: ORG.premA, role: 'restaurant_hq' }]);
  await addUser(db, U.picP, 'Siti', [{ org: ORG.premA, role: 'food_premises_pic' }]);
});

describe('certificates: versions, review bound to a version, derived status', () => {
  it('seeded certificates start as assessment_required or expired (never silently verified)', async () => {
    expect(await certStatus(CERT.vanillaA)).toBe('assessment_required');
    expect(await certStatus(CERT.expiredA)).toBe('expired');
  });

  it('Procurement can add certificates and versions but cannot review; HE/QA can', async () => {
    const c = await run(U.procA, `insert into public.certificates (org_id, subject_type, supplier_id, issuer, cert_number) values ($1,'supplier',$2,'Fictional CB','DEMO-1') returning id`, [ORG.buyerA, SUP.evergreenA]);
    const id = (c.rows[0] as { id: string }).id;
    await run(U.procA, `select public.certificate_add_version($1, current_date - 10, current_date + 300, false, 'scope')`, [id]);
    const ver = await latestVersion(id);
    await expect(run(U.procA, `select public.certificate_review($1,'verified_internal')`, [ver])).rejects.toThrow(/permission denied/);
    await expect(run(U.rndA, `insert into public.certificates (org_id, subject_type, supplier_id) values ($1,'supplier',$2)`, [ORG.buyerA, SUP.evergreenA])).rejects.toThrow(/row-level security/);
    await run(U.qaA, `select public.certificate_review($1,'verified_internal','looks consistent')`, [ver]);
    expect(await certStatus(id)).toBe('verified');
  });

  it('a new version drops the earlier review; only the latest version can be reviewed', async () => {
    const oldVer = await latestVersion(CERT.vanillaA);
    await run(U.procA, `select public.certificate_add_version($1, current_date - 5, current_date + 400, false, 'renewed')`, [CERT.vanillaA]);
    await expect(run(U.qaA, `select public.certificate_review($1,'verified_internal')`, [oldVer])).rejects.toThrow(/latest version/);
    expect(await certStatus(CERT.vanillaA)).toBe('assessment_required');
    await run(U.qaA, `select public.certificate_review($1,'insufficient','scope unclear')`, [await latestVersion(CERT.vanillaA)]);
    expect(await certStatus(CERT.vanillaA)).toBe('insufficient');
    await run(U.heA, `select public.certificate_review($1,'verified_internal')`, [await latestVersion(CERT.vanillaA)]);
    expect(await certStatus(CERT.vanillaA)).toBe('verified');
  });

  it('a missing expiry is "unknown" unless a person confirmed the version states none', async () => {
    const c = await run(U.heA, `insert into public.certificates (org_id, subject_type, supplier_id) values ($1,'supplier',$2) returning id`, [ORG.buyerA, SUP.evergreenA]);
    const id = (c.rows[0] as { id: string }).id;
    await run(U.heA, `select public.certificate_add_version($1)`, [id]);
    expect(await certStatus(id)).toBe('expiry_unknown');
    await run(U.heA, `select public.certificate_add_version($1, null, null, true, 'no expiry stated')`, [id]);
    expect(await certStatus(id)).toBe('assessment_required');
    await expect(run(U.heA, `select public.certificate_add_version($1, null, current_date + 5, true)`, [id])).rejects.toThrow();
  });

  it('expiring_soon follows the organization setting; only org.edit roles can change it', async () => {
    const c = await run(U.heA, `insert into public.certificates (org_id, subject_type, supplier_id) values ($1,'supplier',$2) returning id`, [ORG.buyerA, SUP.evergreenA]);
    const id = (c.rows[0] as { id: string }).id;
    await run(U.heA, `select public.certificate_add_version($1, current_date - 100, current_date + 45)`, [id]);
    const soon = async () => (await q<{ expiring_soon: boolean }>('select expiring_soon from public.certificate_status where certificate_id = $1', [id])).rows[0].expiring_soon;
    expect(await soon()).toBe(true); // default window is 60 days
    await expect(run(U.procA, `update public.organization_settings set expiring_soon_days = 30 where org_id = $1`, [ORG.buyerA])).resolves.toMatchObject({ affectedRows: 0 });
    await run(U.heA, `update public.organization_settings set expiring_soon_days = 30 where org_id = $1`, [ORG.buyerA]);
    expect(await soon()).toBe(false);
    await expect(run(U.heA, `update public.organization_settings set expiring_soon_days = 45 where org_id = $1`, [ORG.buyerA])).rejects.toThrow();
    await run(U.heA, `update public.organization_settings set expiring_soon_days = 60 where org_id = $1`, [ORG.buyerA]);
  });

  it('versions and reviews are immutable; a certificate must reference its own subject type; no cross-tenant supplier', async () => {
    await expect(q(`update public.certificate_versions set scope_text = 'x'`)).rejects.toThrow(/cannot be changed/);
    await expect(q(`delete from public.certificate_reviews`)).rejects.toThrow(/cannot be changed/);
    await expect(q(`insert into public.certificates (org_id, subject_type, manufacturer_id, supplier_id) values ($1,'supplier',null,$2)`, [ORG.buyerA, SUP.evergreenB])).rejects.toThrow(/foreign key/);
    await expect(q(`insert into public.certificates (org_id, subject_type) values ($1,'supplier')`, [ORG.buyerA])).rejects.toThrow();
  });

  it('other tenants cannot see or touch the certificates', async () => {
    expect((await run(U.heB, 'select id from public.certificates where id = $1', [CERT.vanillaA])).rows).toEqual([]);
    await expect(run(U.heB, `select public.certificate_add_version($1)`, [CERT.vanillaA])).rejects.toThrow(/not found/);
    await expect(run(U.heB, `select public.certificate_review($1,'verified_internal')`, [await latestVersion(CERT.vanillaA)])).rejects.toThrow(/not found/);
  });
});

describe('applications: creation, editing, versions', () => {
  it('HE, QA and R&D can create applications; Procurement and other tenants cannot', async () => {
    for (const u of [U.heA, U.qaA, U.rndA]) {
      const r = await run(u, `insert into public.applications (org_id, name, app_type, scheme, facility_id) values ($1,'App by ' || $2,'new','SC01',$3) returning internal_stage, version`, [ORG.buyerA, u, FAC.buyerAPlant]);
      expect(r.rows[0]).toEqual({ internal_stage: 'draft', version: 1 });
    }
    await expect(run(U.procA, `insert into public.applications (org_id, name, app_type) values ($1,'no','new')`, [ORG.buyerA])).rejects.toThrow(/row-level security/);
    await expect(run(U.heB, `insert into public.applications (org_id, name, app_type) values ($1,'forged','new')`, [ORG.buyerA])).rejects.toThrow(/row-level security/);
    await expect(run(U.heA, `insert into public.applications (org_id, name, app_type, facility_id) values ($1,'x','new',$2)`, [ORG.buyerA, FAC.buyerBPlant])).rejects.toThrow(/foreign key|row-level security/);
  });

  it('stage and approval columns are not writable by clients; illegal moves are refused even for the owner', async () => {
    await expect(run(U.heA, `update public.applications set internal_stage = 'approved' where id = $1`, [A.dessert])).rejects.toThrow(/permission denied/);
    await expect(run(U.heA, `update public.applications set version = 99 where id = $1`, [A.dessert])).rejects.toThrow(/permission denied/);
    await expect(run(U.heA, `update public.applications set external_ref = 'X' where id = $1`, [A.dessert])).rejects.toThrow(/permission denied/);
    await expect(q(`update public.applications set internal_stage = 'approved' where id = $1`, [A.dessert])).rejects.toThrow(/illegal application stage change/);
  });

  it('editing content bumps the version; the responsible person must be an active member', async () => {
    const before = await stage(A.dessert);
    await run(U.heA, `update public.applications set name = 'Vanilla Dessert Program v2' where id = $1`, [A.dessert]);
    const after = await stage(A.dessert);
    expect(after.version).toBe(before.version + 1);
    await expect(run(U.heA, `update public.applications set responsible_id = $2 where id = $1`, [A.dessert, U.heB])).rejects.toThrow(/active member/);
    await run(U.heA, `update public.applications set responsible_id = $2 where id = $1`, [A.dessert, U.qaA]);
  });

  it('clients cannot delete applications', async () => {
    await expect(run(U.adminA, `delete from public.applications`)).rejects.toThrow(/permission denied/);
    await expect(q(`delete from public.applications`)).rejects.toThrow(/cannot be deleted/);
  });
});

describe('readiness: explainable checklist', () => {
  it('a bare application lists what is missing; unknown and not-applicable are distinct states', async () => {
    const r = await readiness(U.heA, A.renewal); // SC02: products + evidence + training areas, no ingredients
    expect(r.scheme).toBe('ready');
    expect(r.facility).toBe('ready');
    expect(r.responsible).toBe('missing');
    expect(r.products).toBe('missing');
    expect(r.ingredients).toBe('not_applicable');
    expect(r.evidence).toBe('missing');
    // responsible, products, evidence, evidence_reviewed, evidence_current; Buyer A has verified training (seed TR-001)
    expect((await run(U.heA, 'select public.application_blockers($1) n', [A.renewal])).rows[0]).toEqual({ n: 5 });
    expect(r.training).toBe('ready');
  });

  it('a scheme without product areas marks them not applicable', async () => {
    const r = await run(U.heA, `insert into public.applications (org_id, name, app_type, scheme, facility_id) values ($1,'Logistics','new','SC06',$2) returning id`, [ORG.buyerA, FAC.buyerAPlant]);
    const id = (r.rows[0] as { id: string }).id;
    const s = await readiness(U.heA, id);
    expect(s.products).toBe('not_applicable');
    expect(s.ingredients).toBe('not_applicable');
    expect(s.evidence).toBe('missing'); // SC06 is checked on evidence
  });

  it('expired evidence, unknown expiry and unreviewed evidence block with different states', async () => {
    const app = A.contract;
    await run(U.heA, `select public.application_link_evidence($1,$2)`, [app, CERT.expiredA]);
    expect((await readiness(U.heA, app)).evidence).toBe('expired');
    await run(U.heA, `select public.application_unlink_evidence($1,$2)`, [app, CERT.expiredA]);
    const c = await run(U.heA, `insert into public.certificates (org_id, subject_type, supplier_id) values ($1,'supplier',$2) returning id`, [ORG.buyerA, SUP.evergreenA]);
    const unk = (c.rows[0] as { id: string }).id;
    await run(U.heA, `select public.certificate_add_version($1)`, [unk]);
    await run(U.heA, `select public.application_link_evidence($1,$2)`, [app, unk]);
    const r = await readiness(U.heA, app);
    expect(r.evidence).toBe('unknown');
    await run(U.heA, `select public.application_unlink_evidence($1,$2)`, [app, unk]);
  });

  it('procurement can read readiness aggregates but not BOM ratios', async () => {
    const r = await readiness(U.procA, A.beverage);
    expect(r.products).toBe('ready');
    expect((await run(U.procA, 'select * from public.bom_lines')).rows).toEqual([]);
  });
});

describe('end to end: prepare, submit, approve in order, record filing', () => {
  it('walks the whole flow with every guard', async () => {
    const app = A.beverage;
    // not ready yet: no responsible person, no evidence
    await expect(run(U.heA, 'select public.application_submit($1)', [app])).rejects.toThrow(/readiness item/);

    await run(U.heA, `update public.applications set responsible_id = $2 where id = $1`, [app, U.heA]);
    await run(U.heA, 'select public.application_link_evidence($1,$2)', [app, CERT.vanillaA]);
    const r1 = await readiness(U.heA, app);
    expect(r1).toMatchObject({ facility: 'ready', responsible: 'ready', products: 'ready', ingredients: 'ready', evidence: 'ready', evidence_current: 'ready' });
    expect((await readiness(U.heA, app)).evidence_reviewed).toBe('ready'); // verified earlier in this file

    // submit (a person without application.edit cannot)
    await expect(run(U.procA, 'select public.application_submit($1)', [app])).rejects.toThrow(/permission denied/);
    await run(U.heA, 'select public.application_submit($1)', [app]);
    let st = await stage(app);
    expect(st.internal_stage).toBe('in_review');
    const v = st.version;

    // sequential steps: step 1 is QA, so HE cannot decide yet, nor can Procurement
    await expect(run(U.heA2, `select public.application_decide($1,$2,'approved')`, [app, v])).rejects.toThrow(/role cannot decide/);
    await expect(run(U.procA, `select public.application_decide($1,$2,'approved')`, [app, v])).rejects.toThrow(/role cannot decide/);
    // comment required for changes/rejection; stale version refused
    await expect(run(U.qaA, `select public.application_decide($1,$2,'rejected')`, [app, v])).rejects.toThrow(/comment is required/);
    await expect(run(U.qaA, `select public.application_decide($1,$2,'approved')`, [app, v - 1])).rejects.toThrow(/changed since/);

    await run(U.qaA, `select public.application_decide($1,$2,'approved')`, [app, v]);
    await expect(run(U.qaA, `select public.application_decide($1,$2,'approved')`, [app, v])).rejects.toThrow(/role cannot decide|already decided/);
    expect((await stage(app)).internal_stage).toBe('in_review');

    // step 2 is HE: the submitter may not approve their own application
    await expect(run(U.heA, `select public.application_decide($1,$2,'approved')`, [app, v])).rejects.toThrow(/submitter cannot approve/);
    await run(U.heA2, `select public.application_decide($1,$2,'approved')`, [app, v]);
    st = await stage(app);
    expect(st.internal_stage).toBe('approved');

    // filing: HE only, stores the reference UNVERIFIED, official status stays a manual record
    await expect(run(U.qaA, `select public.application_record_filing($1,'REF-1')`, [app])).rejects.toThrow(/permission denied/);
    await expect(run(U.heA, `select public.application_record_filing($1,'  ')`, [app])).rejects.toThrow(/reference is required/);
    await run(U.heA, `select public.application_record_filing($1,'DEMO-REF-001')`, [app]);
    const done = (await q<{ internal_stage: string; external_status: string; external_ref: string; external_ref_verified: boolean }>(
      'select internal_stage, external_status, external_ref, external_ref_verified from public.applications where id = $1', [app])).rows[0];
    expect(done).toEqual({ internal_stage: 'filed', external_status: 'filed', external_ref: 'DEMO-REF-001', external_ref_verified: false });

    // a filed application is a closed record
    await expect(run(U.heA, `update public.applications set name = 'changed' where id = $1`, [app])).rejects.toThrow(/closed record/);
    await expect(run(U.heA, 'select public.application_unlink_evidence($1,$2)', [app, CERT.vanillaA])).rejects.toThrow(/closed record/);
    await expect(run(U.heA, `delete from public.application_products where application_id = $1`, [app])).rejects.toThrow(/closed record/);
    await expect(q(`update public.applications set internal_stage = 'preparing' where id = $1`, [app])).rejects.toThrow(/closed record/);

    // history reads in order and holds codes, not values
    const ev = (await run(U.heA, 'select event from public.application_events where application_id = $1 order by id', [app])).rows.map((r) => (r as { event: string }).event);
    expect(ev).toContain('SUBMITTED');
    expect(ev.filter((e) => e === 'DECISION_APPROVED').length).toBe(2);
    expect(ev[ev.length - 1]).toBe('FILING_RECORDED');
  });
});

describe('re-review: changes after submission invalidate the review', () => {
  const app = A.dessert;
  it('changes requested -> edit -> preparing; decisions bind to the version they were made on', async () => {
    // make the dessert application ready: responsible set earlier, link evidence, product A02 already linked
    await run(U.heA, 'select public.application_link_evidence($1,$2)', [app, CERT.vanillaA]);
    const blockers = (await run(U.heA, 'select public.application_blockers($1) n', [app])).rows[0] as { n: number };
    expect(blockers.n).toBe(0);
    await run(U.heA, 'select public.application_submit($1)', [app]);
    const v = (await stage(app)).version;
    await run(U.qaA, `select public.application_decide($1,$2,'changes_requested','please clarify scope')`, [app, v]);
    expect((await stage(app)).internal_stage).toBe('changes_requested');
    await run(U.heA, `update public.applications set name = 'Vanilla Dessert Program v3' where id = $1`, [app]);
    expect((await stage(app)).internal_stage).toBe('preparing');
  });

  it('a new certificate version while in review sends the application back to preparing', async () => {
    await run(U.heA, 'select public.application_submit($1)', [app]);
    expect((await stage(app)).internal_stage).toBe('in_review');
    const before = (await stage(app)).version;
    await run(U.procA, `select public.certificate_add_version($1, current_date - 1, current_date + 500, false, 'amended scope')`, [CERT.vanillaA]);
    const after = await stage(app);
    expect(after.internal_stage).toBe('preparing');
    expect(after.version).toBe(before + 1);
    const r = await readiness(U.heA, app);
    expect(r.evidence_current).toBe('unverified'); // link points at the older version
    expect(r.evidence_reviewed).toBe('unverified'); // new version needs a new review
    await run(U.heA, 'select public.application_link_evidence($1,$2)', [app, CERT.vanillaA]); // relink to latest
    await run(U.qaA, `select public.certificate_review($1,'verified_internal')`, [await latestVersion(CERT.vanillaA)]);
    expect((await run(U.heA, 'select public.application_blockers($1) n', [app])).rows[0]).toEqual({ n: 0 });
  });

  it('an ingredient that needs re-verification sends a submitted application back', async () => {
    await run(U.heA, 'select public.application_submit($1)', [app]);
    expect((await stage(app)).internal_stage).toBe('in_review');
    await run(U.procA, `select public.ingredient_add_version($1,'Malaysia','plant','DEMO-REF-X')`, ['00000000-0000-4000-8000-0000006a0002']);
    expect((await stage(app)).internal_stage).toBe('preparing');
    const r = await readiness(U.heA, app);
    expect(r.ingredients).toBe('unverified');
    await run(U.qaA, `select public.ingredient_review($1,2,'verified')`, ['00000000-0000-4000-8000-0000006a0002']);
  });

  it('approvals made on an older version do not count after a content change', async () => {
    await run(U.heA, 'select public.application_submit($1)', [app]);
    const v = (await stage(app)).version;
    await run(U.qaA, `select public.application_decide($1,$2,'approved')`, [app, v]);
    await run(U.heA, `update public.applications set name = 'Vanilla Dessert Program v4' where id = $1`, [app]);
    await run(U.heA, 'select public.application_submit($1)', [app]);
    const v2 = (await stage(app)).version;
    expect(v2).toBeGreaterThan(v);
    // step 1 again needs QA at the new version
    await expect(run(U.heA2, `select public.application_decide($1,$2,'approved')`, [app, v2])).rejects.toThrow(/role cannot decide/);
    await run(U.qaA, `select public.application_decide($1,$2,'approved')`, [app, v2]);
    const rows = (await q<{ application_version: number }>('select application_version from public.application_approvals where application_id = $1 order by created_at', [app])).rows;
    expect(rows.map((r) => r.application_version)).toContain(v);
  });

  it('a rejection ends the review and the application can be edited again', async () => {
    await run(U.heA2, `select public.application_decide($1,$2,'rejected','not suitable')`, [app, (await stage(app)).version]);
    expect((await stage(app)).internal_stage).toBe('rejected');
    await run(U.heA, `update public.applications set name = 'Vanilla Dessert Program v5' where id = $1`, [app]);
    expect((await stage(app)).internal_stage).toBe('preparing');
  });
});

describe('approval templates', () => {
  it('a parallel step needs distinct deciders AND distinct roles (Buyer B: QA + HE, quorum 2)', async () => {
    const app = A.harbor;
    const qaB2 = uid(20);
    const bothB = uid(21); // holds both roles, but still counts once
    await addUser(db, qaB2, 'Zul2', [{ org: ORG.buyerB, role: 'quality_assurance' }]);
    await addUser(db, bothB, 'Both', [{ org: ORG.buyerB, role: 'halal_executive' }, { org: ORG.buyerB, role: 'quality_assurance' }]);
    await run(U.heB, `update public.applications set responsible_id = $2 where id = $1`, [app, U.heB]);
    await run(U.heB, 'select public.application_link_evidence($1,$2)', [app, CERT.vanillaB]);
    await run(U.heB, `select public.certificate_review($1,'verified_internal')`, [await latestVersion(CERT.vanillaB)]);
    expect((await run(U.heB, 'select public.application_blockers($1) n', [app])).rows[0]).toEqual({ n: 0 });

    await run(U.qaB, 'select public.application_submit($1)', [app]);
    const v = (await stage(app)).version;

    // one person holding both roles is one decider: not a quorum of 2
    await run(bothB, `select public.application_decide($1,$2,'approved')`, [app, v]);
    expect((await stage(app)).internal_stage).toBe('in_review');
    await expect(run(bothB, `select public.application_decide($1,$2,'approved')`, [app, v])).rejects.toThrow(/already decided|role cannot decide/);
    // the role they used (Halal Executive) is taken, so another HE cannot fill the second seat
    await expect(run(U.heB, `select public.application_decide($1,$2,'approved')`, [app, v])).rejects.toThrow(/role cannot decide/);
    // the submitter (QA) cannot approve their own submission
    await expect(run(U.qaB, `select public.application_decide($1,$2,'approved')`, [app, v])).rejects.toThrow(/submitter cannot approve/);
    // a different QA fills the second seat
    await run(qaB2, `select public.application_decide($1,$2,'approved')`, [app, v]);
    expect((await stage(app)).internal_stage).toBe('approved');
  });

  it('only org.edit roles configure steps; unknown roles and impossible quorums are refused', async () => {
    await expect(run(U.qaA, `insert into public.approval_steps (org_id, position, name, roles) values ($1,9,'x','{quality_assurance}')`, [ORG.buyerA])).rejects.toThrow(/row-level security/);
    await expect(run(U.heA, `insert into public.approval_steps (org_id, position, name, roles) values ($1,9,'x','{nonsense}')`, [ORG.buyerA])).rejects.toThrow(/unknown role/);
    await expect(run(U.heA, `insert into public.approval_steps (org_id, position, name, roles, quorum) values ($1,9,'x','{quality_assurance}',2)`, [ORG.buyerA])).rejects.toThrow(/quorum/);
    await expect(run(U.heA, `insert into public.approval_steps (org_id, position, name, roles) values ($1,9,'x','{quality_assurance}')`, [ORG.buyerB])).rejects.toThrow(/row-level security/);
  });

  it('submit is refused when a step has nobody who can decide it', async () => {
    const org = '00000000-0000-4000-8000-0000000000aa';
    const fac = '00000000-0000-4000-8000-00000000aa01';
    const heT = uid(30);
    await q(`insert into public.organizations (id, code, name, kind) values ($1,'TEST-ORG','Test Org','buyer')`, [org]);
    await q(`insert into public.facilities (id, org_id, code, name, kind, schemes) values ($1,$2,'T1','Test plant','plant','{SC06}')`, [fac, org]);
    await addUser(db, heT, 'TestHE', [{ org, role: 'halal_executive' }]);
    await q(`insert into public.approval_steps (org_id, position, name, roles) values ($1,1,'QA review','{quality_assurance}')`, [org]);
    const app = ((await run(heT, `insert into public.applications (org_id, name, app_type, scheme, facility_id, responsible_id) values ($1,'Logistics','new','SC06',$2,$3) returning id`, [org, fac, heT])).rows[0] as { id: string }).id;
    const cert = ((await run(heT, `insert into public.certificates (org_id, subject_type, facility_id) values ($1,'own_facility',$2) returning id`, [org, fac])).rows[0] as { id: string }).id;
    await run(heT, `select public.certificate_add_version($1, current_date - 1, current_date + 200)`, [cert]);
    await run(heT, 'select public.application_link_evidence($1,$2)', [app, cert]);
    await run(heT, `select public.certificate_review($1,'verified_internal')`, [await latestVersion(cert)]);
    expect((await run(heT, 'select public.application_blockers($1) n', [app])).rows[0]).toEqual({ n: 0 });
    await expect(run(heT, 'select public.application_submit($1)', [app])).rejects.toThrow(/no active member who can decide/);
  });

  it('submit is refused when the organization has no approval template', async () => {
    const org = '00000000-0000-4000-8000-0000000000ab';
    const fac = '00000000-0000-4000-8000-00000000ab01';
    const heT = uid(31);
    await q(`insert into public.organizations (id, code, name, kind) values ($1,'TEST-ORG2','Test Org 2','buyer')`, [org]);
    await q(`insert into public.facilities (id, org_id, code, name, kind, schemes) values ($1,$2,'T1','Test plant','plant','{SC06}')`, [fac, org]);
    await addUser(db, heT, 'TestHE2', [{ org, role: 'halal_executive' }]);
    const app = ((await run(heT, `insert into public.applications (org_id, name, app_type, scheme, facility_id, responsible_id) values ($1,'Logistics','new','SC06',$2,$3) returning id`, [org, fac, heT])).rows[0] as { id: string }).id;
    const cert = ((await run(heT, `insert into public.certificates (org_id, subject_type, facility_id) values ($1,'own_facility',$2) returning id`, [org, fac])).rows[0] as { id: string }).id;
    await run(heT, `select public.certificate_add_version($1, current_date - 1, current_date + 200)`, [cert]);
    await run(heT, 'select public.application_link_evidence($1,$2)', [app, cert]);
    await run(heT, `select public.certificate_review($1,'verified_internal')`, [await latestVersion(cert)]);
    await expect(run(heT, 'select public.application_submit($1)', [app])).rejects.toThrow(/no approval template/);
  });
});

describe('tenant isolation and facility scope', () => {
  it('another tenant cannot see applications or call functions on them (same answer as for a missing one)', async () => {
    expect((await run(U.heB, 'select id from public.applications where id = $1', [A.beverage])).rows).toEqual([]);
    const missing = '99999999-9999-4999-8999-999999999999';
    for (const id of [A.beverage, missing]) {
      await expect(run(U.heB, 'select public.application_submit($1)', [id])).rejects.toThrow(/not found/);
      await expect(run(U.heB, 'select * from public.application_readiness($1)', [id])).rejects.toThrow(/not found/);
      await expect(run(U.heB, `select public.application_decide($1,1,'approved')`, [id])).rejects.toThrow(/not found/);
      await expect(run(U.heB, `select public.application_record_filing($1,'x')`, [id])).rejects.toThrow(/not found/);
    }
    await expect(run(U.heB, 'select public.application_link_evidence($1,$2)', [A.harbor, CERT.vanillaA])).rejects.toThrow(/not found/);
    await expect(run(U.heB, `insert into public.application_products (org_id, application_id, product_id) values ($1,$2,$3)`, [ORG.buyerB, A.harbor, PRODUCT.a01])).rejects.toThrow(/foreign key/);
  });

  it('a facility-scoped member sees only applications of their facility, with their events, links and tasks', async () => {
    const apps = (await run(U.qaScoped, 'select id from public.applications')).rows as { id: string }[];
    const ids = apps.map((a) => a.id);
    expect(ids).toContain(A.dessert);
    expect(ids).not.toContain(A.beverage);
    expect((await run(U.qaScoped, 'select * from public.application_events where application_id = $1', [A.beverage])).rows).toEqual([]);
    expect((await run(U.qaScoped, 'select * from public.application_products where application_id = $1', [A.beverage])).rows).toEqual([]);
    await expect(run(U.qaScoped, 'select * from public.application_readiness($1)', [A.beverage])).rejects.toThrow(/not found/);
    await expect(run(U.qaScoped, 'select public.application_submit($1)', [A.beverage])).rejects.toThrow(/not found/);
  });

  it('the supplier organization role has no access to buyer applications', async () => {
    expect((await run(U.supQa, 'select id from public.applications')).rows).toEqual([]);
  });

  it('application history and approvals are append-only', async () => {
    await expect(q('delete from public.application_events')).rejects.toThrow(/cannot be changed/);
    await expect(q(`update public.application_approvals set decision = 'approved'`)).rejects.toThrow(/cannot be changed/);
    await expect(run(U.heA, `insert into public.application_events (org_id, application_id, event) values ($1,$2,'FAKE')`, [ORG.buyerA, A.dessert])).rejects.toThrow(/permission denied/);
  });

  it('audit records application activity without names or values', async () => {
    const leak = await q(`select 1 from public.audit_events where payload::text ilike any (array['%Vanilla Dessert%','%DEMO-REF%','%please clarify%'])`);
    expect(leak.rows).toEqual([]);
    const seen = (await q<{ n: number }>(`select count(*)::int n from public.audit_events where action like 'applications.%'`)).rows[0].n;
    expect(seen).toBeGreaterThan(0);
  });
});

describe('tasks (My Work): deterministic, deduped, idempotent', () => {
  const refresh = async (user: string, org: string) => (await run(user, 'select public.tasks_refresh($1) r', [org])).rows[0] as { r: { created: number; updated: number; resolved: number } };
  const open = async (org: string) => (await q<{ rule_id: string; dedupe_key: string; priority: string; title_key: string }>(`select rule_id, dedupe_key, priority, title_key from public.tasks where org_id = $1 and status = 'open' order by dedupe_key`, [org])).rows;

  it('creates tasks from rules and a second run changes nothing', async () => {
    const first = (await refresh(U.heA, ORG.buyerA)).r;
    expect(first.created).toBeGreaterThan(0);
    const rules = new Set((await open(ORG.buyerA)).map((t) => t.rule_id));
    expect(rules.has('TASK-004')).toBe(true); // applications with blockers
    expect(rules.has('TASK-008')).toBe(true); // the seeded expired certificate
    const expired = (await open(ORG.buyerA)).find((t) => t.dedupe_key === `TASK-008:cert:${CERT.expiredA}`)!;
    expect(expired.priority).toBe('high');
    expect(expired.title_key).toBe('tasks.certExpired');
    const again = (await refresh(U.heA, ORG.buyerA)).r;
    expect(again).toEqual({ created: 0, updated: 0, resolved: 0 });
  });

  it('does not copy an open task and resolves it when the condition no longer holds', async () => {
    const certKey = `TASK-N02:cert:${CERT.expiredA}`;
    expect((await open(ORG.buyerA)).some((t) => t.dedupe_key === certKey)).toBe(false); // expired is a TASK-008 matter, not N02
    const c = await run(U.heA, `insert into public.certificates (org_id, subject_type, supplier_id, cert_number) values ($1,'supplier',$2,'N02-DEMO') returning id`, [ORG.buyerA, SUP.evergreenA]);
    const id = (c.rows[0] as { id: string }).id;
    await run(U.heA, `select public.certificate_add_version($1, current_date - 3, current_date + 365)`, [id]);
    await refresh(U.heA, ORG.buyerA);
    expect((await open(ORG.buyerA)).some((t) => t.dedupe_key === `TASK-N02:cert:${id}`)).toBe(true);
    await run(U.qaA, `select public.certificate_review($1,'verified_internal')`, [await latestVersion(id)]);
    const r = (await refresh(U.heA, ORG.buyerA)).r;
    expect(r.resolved).toBeGreaterThanOrEqual(1);
    const closed = (await q<{ outcome: string }>(`select outcome from public.tasks where dedupe_key = $1`, [`TASK-N02:cert:${id}`])).rows;
    expect(closed).toEqual([{ outcome: 'resolved_by_rule' }]);
  });

  it('a dismissed task is not recreated within 7 days; owner roles may close their tasks', async () => {
    const t = (await q<{ id: string }>(`select id from public.tasks where dedupe_key = $1 and status = 'open'`, [`TASK-008:cert:${CERT.expiredA}`])).rows[0];
    await expect(run(U.supQa, 'select public.task_close($1,$2)', [t.id, 'dismissed'])).rejects.toThrow(/not found/);
    await expect(run(U.rndA, 'select public.task_close($1,$2)', [t.id, 'dismissed'])).resolves.toBeDefined(); // R&D holds task.manage
    await refresh(U.heA, ORG.buyerA);
    expect((await open(ORG.buyerA)).some((x) => x.dedupe_key === `TASK-008:cert:${CERT.expiredA}`)).toBe(false);
    await expect(run(U.heA, 'select public.task_close($1,$2)', [t.id, 'completed'])).rejects.toThrow(/already closed/);
  });

  it('tasks are tenant-scoped; roles without task.manage cannot refresh; facility scope hides application tasks', async () => {
    await expect(run(U.heB, 'select public.tasks_refresh($1)', [ORG.buyerA])).rejects.toThrow(/not found/);
    await expect(run(U.supQa, 'select public.tasks_refresh($1)', [ORG.supplierA])).rejects.toThrow(/permission denied/);
    const theirs = (await run(U.heB, 'select org_id from public.tasks')).rows as { org_id: string }[];
    expect(theirs.every((x) => x.org_id === ORG.buyerB)).toBe(true);
    const scoped = (await run(U.qaScoped, `select subject_id from public.tasks where subject_type = 'application'`)).rows as { subject_id: string }[];
    expect(scoped.map((x) => x.subject_id)).not.toContain(A.beverage);
    await expect(run(U.heA, 'select * from public.tasks')).resolves.toBeDefined();
    await expect(run(U.heA, `insert into public.tasks (org_id, rule_id, subject_type, subject_id, dedupe_key, title_key) values ($1,'X','application',$2,'k','t')`, [ORG.buyerA, A.beverage])).rejects.toThrow(/permission denied/);
  });

  it('Buyer B (parallel template) gets its own tasks', async () => {
    const r = (await refresh(U.heB, ORG.buyerB)).r;
    expect(r.created).toBeGreaterThan(0);
    const keys = (await open(ORG.buyerB)).map((t) => t.dedupe_key);
    expect(keys.some((k) => k.startsWith('TASK-004:app:'))).toBe(true);
    expect(keys.every((k) => !k.includes(A.beverage))).toBe(true); // Buyer A's records never appear
  });
});

describe('member directory', () => {
  it('lists active members of your own organization only', async () => {
    const own = (await run(U.heA, 'select user_id, role from public.org_member_directory($1)', [ORG.buyerA])).rows as { user_id: string; role: string }[];
    expect(own.map((m) => m.user_id)).toContain(U.qaA);
    expect(own.map((m) => m.user_id)).not.toContain(U.heB);
    await expect(run(U.heB, 'select * from public.org_member_directory($1)', [ORG.buyerA])).rejects.toThrow(/not found/);
    await expect(run(null, 'select * from public.org_member_directory($1)', [ORG.buyerA])).rejects.toThrow(/permission denied/);
  });
});
