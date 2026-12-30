import { beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { FAC, ORG, addUser, as, createDb, uid } from './helpers';

const U = {
  heA: uid(1), heA2: uid(2), qaA: uid(3), qaA2: uid(4), rndA: uid(5), procA: uid(6), adminA: uid(7),
  qaScoped: uid(8), // QA of Buyer A limited to FAC-A2 (audit AUD-020 only)
  heB: uid(9), supQa: uid(10), picP: uid(11), hqP: uid(12),
};
const AUD = { a21: '00000000-0000-4000-8000-0000000a2021', a20: '00000000-0000-4000-8000-0000000a2020' };
const FIND = { f1: '00000000-0000-4000-8000-00000f010001', f3: '00000000-0000-4000-8000-00000f010003' };
const CAPA = { c101: '00000000-0000-4000-8000-00000ca10101', c103: '00000000-0000-4000-8000-00000ca10103' };
const TR = { tr1: '00000000-0000-4000-8000-00000a0a0001', tr2: '00000000-0000-4000-8000-00000a0a0002', trP: '00000000-0000-4000-8000-00000a0a0003' };

let db: PGlite;
const q = <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => db.query<T>(sql, params);
const run = (user: string | null, sql: string, params: unknown[] = []) => as(db, user, () => q(sql, params));
const capaRow = async (id: string) => (await q<Record<string, unknown>>('select * from public.capas where id = $1', [id])).rows[0];
const findingStatus = async (id: string) => (await q<{ status: string }>('select status from public.findings where id = $1', [id])).rows[0].status;

/** A fresh audit with one confirmed finding. */
async function newFinding(ref: string, severity = 'major') {
  const audit = ((await run(U.qaA, `insert into public.audit_reports (org_id, reference, audited_on) values ($1,$2,current_date - 3) returning id`, [ORG.buyerA, ref])).rows[0] as { id: string }).id;
  const finding = ((await run(U.qaA, `select public.finding_add($1,'Synthetic finding','detail',$2) id`, [audit, severity])).rows[0] as { id: string }).id;
  await run(U.heA, `select public.finding_review($1,'confirm')`, [finding]);
  return { audit, finding };
}

beforeAll(async () => {
  db = await createDb();
  await addUser(db, U.heA, 'Aina', [{ org: ORG.buyerA, role: 'halal_executive' }]);
  await addUser(db, U.heA2, 'Aina2', [{ org: ORG.buyerA, role: 'halal_executive' }]);
  await addUser(db, U.qaA, 'Farah', [{ org: ORG.buyerA, role: 'quality_assurance' }]);
  await addUser(db, U.qaA2, 'Farah2', [{ org: ORG.buyerA, role: 'quality_assurance' }]);
  await addUser(db, U.rndA, 'Irfan', [{ org: ORG.buyerA, role: 'rnd' }]);
  await addUser(db, U.procA, 'Nora', [{ org: ORG.buyerA, role: 'procurement' }]);
  await addUser(db, U.adminA, 'AdminA', [{ org: ORG.buyerA, role: 'organization_admin' }]);
  await addUser(db, U.qaScoped, 'Scoped', [{ org: ORG.buyerA, role: 'quality_assurance', facility: FAC.buyerAOutlet }]);
  await addUser(db, U.heB, 'Hana', [{ org: ORG.buyerB, role: 'halal_executive' }]);
  await addUser(db, U.supQa, 'Hazim', [{ org: ORG.supplierA, role: 'supplier_qa' }]);
  await addUser(db, U.picP, 'Siti', [{ org: ORG.premA, role: 'food_premises_pic' }]);
  await addUser(db, U.hqP, 'Rahim', [{ org: ORG.premA, role: 'restaurant_hq' }]);
});

describe('seed: legacy audit and CAPA records mapped onto the lifecycle', () => {
  it('has the three legacy CAPAs in the states the legacy statuses map to', async () => {
    const r = (await q<{ source_label: string; status: string }>(`select source_label, status from public.capas order by source_label`)).rows;
    expect(r).toEqual([
      { source_label: 'AUD-020 · Finding 03', status: 'evidence_review' },
      { source_label: 'AUD-021 · Finding 01', status: 'confirmed' },
      { source_label: 'AUD-021 · Finding 02', status: 'in_progress' },
    ]);
  });
});

describe('audits and findings', () => {
  it('HE and QA manage audits and findings; Procurement and others cannot; numbering is per audit', async () => {
    const a = (await run(U.heA, `insert into public.audit_reports (org_id, reference, audited_on) values ($1,'AUD-T1',current_date) returning id`, [ORG.buyerA])).rows[0] as { id: string };
    await expect(run(U.procA, `insert into public.audit_reports (org_id, reference, audited_on) values ($1,'AUD-T2',current_date)`, [ORG.buyerA])).rejects.toThrow(/row-level security/);
    await expect(run(U.heA, `insert into public.audit_reports (org_id, reference, audited_on) values ($1,'AUD-T1',current_date)`, [ORG.buyerA])).rejects.toThrow(/duplicate key/);
    await expect(run(U.heB, `insert into public.audit_reports (org_id, reference, audited_on) values ($1,'AUD-X',current_date)`, [ORG.buyerA])).rejects.toThrow(/row-level security/);
    await run(U.heA, `select public.finding_add($1,'One')`, [a.id]);
    await run(U.qaA, `select public.finding_add($1,'Two','d','critical')`, [a.id]);
    const seqs = (await q<{ seq: number }>('select seq from public.findings where audit_id = $1 order by seq', [a.id])).rows.map((r) => r.seq);
    expect(seqs).toEqual([1, 2]);
    await expect(run(U.procA, `select public.finding_add($1,'Nope')`, [a.id])).rejects.toThrow(/permission denied/);
  });

  it('findings are reviewed by a person: confirm, or reject/clarify with a note; clients cannot set the status', async () => {
    const audit = ((await run(U.qaA, `insert into public.audit_reports (org_id, reference, audited_on) values ($1,'AUD-T3',current_date) returning id`, [ORG.buyerA])).rows[0] as { id: string }).id;
    const f = ((await run(U.qaA, `select public.finding_add($1,'Needs a look') id`, [audit])).rows[0] as { id: string }).id;
    await expect(run(U.qaA, `update public.findings set status = 'confirmed' where id = $1`, [f])).rejects.toThrow(/permission denied/);
    await expect(run(U.procA, `select public.finding_review($1,'confirm')`, [f])).rejects.toThrow(/permission denied/);
    await expect(run(U.qaA, `select public.finding_review($1,'reject')`, [f])).rejects.toThrow(/note is required/);
    await expect(run(U.qaA, `select public.finding_review($1,'bogus')`, [f])).rejects.toThrow(/invalid decision/);
    await run(U.qaA, `select public.finding_review($1,'clarify','which area?')`, [f]);
    expect(await findingStatus(f)).toBe('needs_clarification');
    await run(U.qaA, `select public.finding_review($1,'confirm')`, [f]);
    expect(await findingStatus(f)).toBe('confirmed');
    await expect(run(U.qaA, `select public.finding_review($1,'confirm')`, [f])).rejects.toThrow(/not awaiting review/);
  });

  it('editing a confirmed finding sends it back to review', async () => {
    const { finding } = await newFinding('AUD-T4');
    await run(U.qaA, `update public.findings set detail = 'changed wording' where id = $1`, [finding]);
    expect(await findingStatus(finding)).toBe('pending_review');
  });

  it('a facility-scoped member sees only the audits of their facility', async () => {
    const ids = ((await run(U.qaScoped, 'select id from public.audit_reports')).rows as { id: string }[]).map((r) => r.id);
    expect(ids).toContain(AUD.a20);
    expect(ids).not.toContain(AUD.a21);
    expect((await run(U.qaScoped, 'select * from public.findings where audit_id = $1', [AUD.a21])).rows).toEqual([]);
    expect((await run(U.qaScoped, 'select * from public.capas where id = $1', [CAPA.c101])).rows).toEqual([]);
    await expect(run(U.qaScoped, `select public.finding_review($1,'confirm')`, [FIND.f1])).rejects.toThrow(/not found/);
    await expect(run(U.qaScoped, 'select public.capa_close($1)', [CAPA.c101])).rejects.toThrow(/not found/);
  });

  it('another tenant sees nothing and gets "not found" from every function', async () => {
    expect((await run(U.heB, 'select * from public.findings')).rows).toEqual([]);
    const missing = '99999999-9999-4999-8999-999999999999';
    for (const id of [FIND.f1, missing]) {
      await expect(run(U.heB, `select public.finding_review($1,'confirm')`, [id])).rejects.toThrow(/not found/);
      await expect(run(U.heB, 'select public.capa_create_from_finding($1)', [id])).rejects.toThrow(/not found/);
    }
    for (const id of [CAPA.c101, missing]) {
      await expect(run(U.heB, 'select public.capa_start($1)', [id])).rejects.toThrow(/not found/);
      await expect(run(U.heB, `select public.capa_decide($1,'approved')`, [id])).rejects.toThrow(/not found/);
      await expect(run(U.heB, 'select public.capa_close($1)', [id])).rejects.toThrow(/not found/);
    }
    expect((await run(U.supQa, 'select id from public.capas')).rows).toEqual([]);
  });
});

describe('CAPA lifecycle with separation of duties', () => {
  let capa: string;
  let finding: string;

  it('a CAPA needs a confirmed finding and there is one live CAPA per finding', async () => {
    const audit = ((await run(U.qaA, `insert into public.audit_reports (org_id, reference, audited_on) values ($1,'AUD-L1',current_date - 2) returning id`, [ORG.buyerA])).rows[0] as { id: string }).id;
    finding = ((await run(U.qaA, `select public.finding_add($1,'Lifecycle finding',null,'critical') id`, [audit])).rows[0] as { id: string }).id;
    await expect(run(U.qaA, 'select public.capa_create_from_finding($1)', [finding])).rejects.toThrow(/confirmed by a person/);
    await run(U.heA, `select public.finding_review($1,'confirm')`, [finding]);
    await expect(run(U.procA, 'select public.capa_create_from_finding($1)', [finding])).rejects.toThrow(/permission denied/);
    capa = ((await run(U.qaA, 'select public.capa_create_from_finding($1) id', [finding])).rows[0] as { id: string }).id;
    const c = await capaRow(capa);
    expect(c.status).toBe('confirmed');
    expect(c.severity).toBe('critical');
    expect(await findingStatus(finding)).toBe('action_required');
    await expect(run(U.qaA, 'select public.capa_create_from_finding($1)', [finding])).rejects.toThrow(/not confirmed|confirmed by a person|already exists/);
  });

  it('a plan needs root cause, action plan, an active-member owner and a due date or an exception', async () => {
    const call = (rc: string | null, ap: string | null, owner: string | null, due: string | null, ex: string | null) =>
      run(U.qaA, 'select public.capa_propose_plan($1,$2,$3,$4,$5::date,$6)', [capa, rc, ap, owner, due, ex]);
    await expect(call(null, 'plan', U.qaA2, '2027-03-01', null)).rejects.toThrow(/root cause and action plan/);
    await expect(call('cause', '  ', U.qaA2, '2027-03-01', null)).rejects.toThrow(/root cause and action plan/);
    await expect(call('cause', 'plan', null, '2027-03-01', null)).rejects.toThrow(/owner is required/);
    await expect(call('cause', 'plan', U.qaA2, null, null)).rejects.toThrow(/due date or an approved exception/);
    await expect(call('cause', 'plan', U.heB, '2027-03-01', null)).rejects.toThrow(/active member/);
    await expect(run(U.procA, 'select public.capa_propose_plan($1,$2,$3,$4,$5::date,$6)', [capa, 'c', 'p', U.qaA2, '2027-03-01', null])).rejects.toThrow(/permission denied/);
    await call('Synthetic root cause', 'Synthetic action plan', U.qaA2, '2027-03-01', null);
    expect((await capaRow(capa)).status).toBe('root_cause_review');
  });

  it('review and approval: the proposer cannot decide; QA cannot approve a plan; returns need a note', async () => {
    await expect(run(U.qaA, `select public.capa_decide($1,'approved')`, [capa])).rejects.toThrow(/proposed the plan cannot decide/);
    await expect(run(U.procA, `select public.capa_decide($1,'approved')`, [capa])).rejects.toThrow(/permission denied/);
    await expect(run(U.heA, `select public.capa_decide($1,'returned')`, [capa])).rejects.toThrow(/note is required/);
    // return, revise, resubmit
    await run(U.heA, `select public.capa_decide($1,'returned','cause is too vague')`, [capa]);
    expect((await capaRow(capa)).status).toBe('returned_for_correction');
    await run(U.qaA, 'select public.capa_propose_plan($1,$2,$3,$4,$5::date,$6)', [capa, 'Better cause', 'Better plan', U.qaA2, '2027-03-01', null]);
    await run(U.heA, `select public.capa_decide($1,'approved')`, [capa]); // root cause accepted
    expect((await capaRow(capa)).status).toBe('plan_pending_approval');
    await expect(run(U.qaA2, `select public.capa_decide($1,'approved')`, [capa])).rejects.toThrow(/permission denied/); // QA cannot approve the plan
    await expect(run(U.qaA, `select public.capa_decide($1,'approved')`, [capa])).rejects.toThrow(/permission denied/);
    await run(U.heA2, `select public.capa_decide($1,'approved')`, [capa]);
    const c = await capaRow(capa);
    expect(c.status).toBe('open');
    expect(c.plan_approved_by).toBe(U.heA2);
  });

  it('only the owner or a CAPA updater starts work; evidence is required to submit it', async () => {
    await expect(run(U.procA, 'select public.capa_start($1)', [capa])).rejects.toThrow(/permission denied/);
    await run(U.qaA2, 'select public.capa_start($1)', [capa]); // owner
    expect((await capaRow(capa)).status).toBe('in_progress');
    await expect(run(U.qaA2, `select public.capa_submit_evidence($1,'  ')`, [capa])).rejects.toThrow(/evidence is required/);
    await run(U.qaA2, `select public.capa_submit_evidence($1,'Synthetic: records attached')`, [capa]);
    expect((await capaRow(capa)).status).toBe('evidence_review');
  });

  it('three separate facts: evidence accepted, effectiveness verified, closure; the owner decides none of them', async () => {
    await expect(run(U.qaA2, `select public.capa_decide($1,'approved')`, [capa])).rejects.toThrow(/owner cannot accept their own evidence/);
    await expect(run(U.heA, 'select public.capa_close($1)', [capa])).rejects.toThrow(/effectiveness verification and accepted evidence/);
    await run(U.qaA, `select public.capa_decide($1,'approved')`, [capa]);
    let c = await capaRow(capa);
    expect(c.status).toBe('effectiveness_verification');
    expect(c.evidence_accepted_by).toBe(U.qaA);
    expect(c.effectiveness_verified_by).toBeNull();

    // closing before verification is refused for everyone, including a direct update by the table owner
    await expect(run(U.heA, 'select public.capa_close($1)', [capa])).rejects.toThrow(/effectiveness verification/);
    await expect(q(`update public.capas set status = 'closed', closed_at = now() where id = $1`, [capa])).rejects.toThrow(/required before closure/);
    await expect(run(U.qaA2, `select public.capa_verify_effectiveness($1,true,'ok')`, [capa])).rejects.toThrow(/owner cannot verify/);
    await expect(run(U.qaA, `select public.capa_verify_effectiveness($1,true,'')`, [capa])).rejects.toThrow(/note is required/);
    await run(U.qaA, `select public.capa_verify_effectiveness($1,true,'No recurrence in 30 days (synthetic)')`, [capa]);
    c = await capaRow(capa);
    expect(c.effectiveness_verified_by).toBe(U.qaA);

    // closing needs capa.close (Halal Executive)
    await expect(run(U.qaA, 'select public.capa_close($1)', [capa])).rejects.toThrow(/permission denied/);
    await run(U.heA, 'select public.capa_close($1)', [capa]);
    c = await capaRow(capa);
    expect(c.status).toBe('closed');
    expect(c.closed_by).toBe(U.heA);
    expect(await findingStatus(finding)).toBe('resolved');
  });

  it('a closed CAPA cannot be reassigned or edited, even by the owner of the table', async () => {
    await expect(run(U.qaA, `update public.capas set owner_id = $2 where id = $1`, [capa, U.rndA])).rejects.toThrow(/closed or cancelled/);
    await expect(run(U.qaA, `update public.capas set due_on = current_date + 90 where id = $1`, [capa])).rejects.toThrow(/closed or cancelled/);
    await expect(q(`update public.capas set root_cause = 'rewritten' where id = $1`, [capa])).rejects.toThrow(/closed or cancelled/);
    await expect(run(U.qaA2, `select public.capa_edit_content($1,'a','b','c')`, [capa])).rejects.toThrow(/closed or cancelled/);
    await expect(q('delete from public.capas')).rejects.toThrow(/cannot be deleted/);
  });

  it('reopening needs a note and removes every verification; the finding is reopened', async () => {
    await expect(run(U.qaA, `select public.capa_reopen($1,'x')`, [capa])).rejects.toThrow(/permission denied/);
    await expect(run(U.heA, `select public.capa_reopen($1,' ')`, [capa])).rejects.toThrow(/note is required/);
    await run(U.heA, `select public.capa_reopen($1,'Recurrence seen')`, [capa]);
    const c = await capaRow(capa);
    expect(c.status).toBe('in_progress');
    expect(c.evidence_accepted_by).toBeNull();
    expect(c.effectiveness_verified_by).toBeNull();
    expect(c.closed_at).toBeNull();
    expect(await findingStatus(finding)).toBe('reopened');
  });

  it('editing content after evidence acceptance removes the acceptance and the effectiveness verification', async () => {
    await run(U.qaA2, `select public.capa_submit_evidence($1,'Updated evidence')`, [capa]);
    await run(U.qaA, `select public.capa_decide($1,'approved')`, [capa]);
    await run(U.heA, `select public.capa_verify_effectiveness($1,true,'verified again')`, [capa]);
    expect((await capaRow(capa)).effectiveness_verified_by).toBe(U.heA);
    await run(U.qaA2, `select public.capa_edit_content($1,'Better cause','Better plan','Edited evidence')`, [capa]);
    const c = await capaRow(capa);
    expect(c.status).toBe('evidence_review');
    expect(c.evidence_accepted_by).toBeNull();
    expect(c.effectiveness_verified_by).toBeNull();
    await expect(run(U.heA, 'select public.capa_close($1)', [capa])).rejects.toThrow(/effectiveness verification|required before closure/);
  });

  it('a failed effectiveness check returns the CAPA to work; cancelling frees the finding for a new CAPA', async () => {
    await run(U.qaA, `select public.capa_decide($1,'approved')`, [capa]);
    await run(U.heA, `select public.capa_verify_effectiveness($1,false,'problem persists')`, [capa]);
    expect((await capaRow(capa)).status).toBe('in_progress');
    await expect(run(U.qaA, `select public.capa_cancel($1,'x')`, [capa])).rejects.toThrow(/permission denied/);
    await run(U.heA, `select public.capa_cancel($1,'Superseded by a new plan')`, [capa]);
    expect((await capaRow(capa)).status).toBe('cancelled');
    expect(await findingStatus(finding)).toBe('confirmed');
    const again = ((await run(U.qaA, 'select public.capa_create_from_finding($1) id', [finding])).rows[0] as { id: string }).id;
    expect(again).not.toBe(capa);
  });

  it('clients cannot write lifecycle or verification columns; illegal transitions are refused for every caller', async () => {
    const col = (c: string, v: string) => run(U.qaA, `update public.capas set ${c} = ${v} where id = $1`, [CAPA.c101]);
    await expect(col('status', `'closed'`)).rejects.toThrow(/permission denied/);
    await expect(col('root_cause', `'x'`)).rejects.toThrow(/permission denied/);
    await expect(col('effectiveness_verified_by', `'${U.qaA}'`)).rejects.toThrow(/permission denied/);
    await expect(col('plan_approved_by', `'${U.heA}'`)).rejects.toThrow(/permission denied/);
    await expect(q(`update public.capas set status = 'closed' where id = $1`, [CAPA.c101])).rejects.toThrow(/illegal CAPA status change/);
    await expect(q(`update public.capas set status = 'open' where id = $1`, [CAPA.c101])).rejects.toThrow(/illegal CAPA status change/);
  });

  it('severity, owner and due date are editable by QA/HE (legacy capa.update) and not by others; owner must be a member', async () => {
    await run(U.qaA, `update public.capas set severity = 'major', due_on = current_date + 30 where id = $1`, [CAPA.c101]);
    await expect(run(U.procA, `update public.capas set severity = 'minor' where id = $1`, [CAPA.c101])).resolves.toMatchObject({ affectedRows: 0 });
    await expect(run(U.qaA, `update public.capas set owner_id = $2 where id = $1`, [CAPA.c101, U.heB])).rejects.toThrow(/active member/);
    await run(U.qaA, `update public.capas set owner_id = $2 where id = $1`, [CAPA.c101, U.qaA2]);
    await q(`update public.capas set due_on = date '2026-10-22', severity = 'critical', owner_id = null where id = $1`, [CAPA.c101]); // restore seed
  });

  it('history is append-only and the audit trail carries no CAPA text', async () => {
    const ev = (await run(U.qaA, 'select event from public.capa_events where capa_id = $1 order by id', [capa])).rows.map((r) => (r as { event: string }).event);
    expect(ev[0]).toBe('CREATED');
    expect(ev).toContain('PLAN_PROPOSED');
    expect(ev).toContain('CLOSED');
    expect(ev).toContain('REOPENED');
    await expect(q('delete from public.capa_events')).rejects.toThrow(/cannot be changed/);
    await expect(run(U.heA, `insert into public.capa_events (org_id, capa_id, event) values ($1,$2,'FAKE')`, [ORG.buyerA, capa])).rejects.toThrow(/permission denied/);
    const leak = await q(`select 1 from public.audit_events where payload::text ilike any (array['%Better cause%','%problem persists%','%Synthetic root cause%'])`);
    expect(leak.rows).toEqual([]);
  });
});

describe('training records', () => {
  it('statuses: verified, pending, evidence missing, expired and expiry unknown are distinct', async () => {
    const st = async (id: string) => (await q<{ status: string }>('select status from public.training_status where training_id = $1', [id])).rows[0].status;
    expect(await st(TR.tr1)).toBe('verified');
    expect(await st(TR.tr2)).toBe('expired');
    expect(await st(TR.trP)).toBe('pending_verification');
    const r = await run(U.heA, `insert into public.training_records (org_id, title, trainee_label) values ($1,'No dates','Everyone') returning id`, [ORG.buyerA]);
    expect(await st((r.rows[0] as { id: string }).id)).toBe('expiry_unknown');
    const r2 = await run(U.heA, `insert into public.training_records (org_id, title, trainee_label, expires_on) values ($1,'No evidence','Everyone', current_date + 100) returning id`, [ORG.buyerA]);
    expect(await st((r2.rows[0] as { id: string }).id)).toBe('evidence_missing');
  });

  it('who may record and verify; verification needs evidence and an unexpired date', async () => {
    await expect(run(U.procA, `insert into public.training_records (org_id, title, trainee_label) values ($1,'x','y')`, [ORG.buyerA])).rejects.toThrow(/row-level security/);
    await expect(run(U.heB, `insert into public.training_records (org_id, title, trainee_label) values ($1,'x','y')`, [ORG.buyerA])).rejects.toThrow(/row-level security/);
    await expect(run(U.picP, 'select public.training_verify($1)', [TR.trP])).rejects.toThrow(/permission denied/); // PIC prepares, HQ verifies
    await expect(run(U.heA, 'select public.training_verify($1)', [TR.tr2])).rejects.toThrow(/evidence is required|expired/);
    await run(U.heA, `update public.training_records set evidence_ref = 'DEMO-TR-002' where id = $1`, [TR.tr2]);
    await expect(run(U.heA, 'select public.training_verify($1)', [TR.tr2])).rejects.toThrow(/expired training cannot be verified/);
    await run(U.hqP, 'select public.training_verify($1)', [TR.trP]);
    expect((await q<{ status: string }>('select status from public.training_status where training_id = $1', [TR.trP])).rows[0].status).toBe('verified');
  });

  it('editing a verified record removes its verification', async () => {
    await run(U.picP, `update public.training_records set trainee_label = 'Kitchen team (9)' where id = $1`, [TR.trP]);
    expect((await q<{ status: string }>('select status from public.training_status where training_id = $1', [TR.trP])).rows[0].status).toBe('pending_verification');
    await run(U.hqP, 'select public.training_verify($1)', [TR.trP]);
  });

  it('is tenant-scoped, cannot be verified through direct writes', async () => {
    expect((await run(U.heB, 'select * from public.training_records')).rows).toEqual([]);
    await expect(run(U.heB, 'select public.training_verify($1)', [TR.tr1])).rejects.toThrow(/not found/);
    await expect(run(U.heA, `update public.training_records set verified_at = now() where id = $1`, [TR.tr2])).rejects.toThrow(/permission denied/);
  });

  it('the training readiness item follows the records of the organization', async () => {
    const app = ((await run(U.picP, `insert into public.applications (org_id, name, app_type, scheme, facility_id, responsible_id) values ($1,'Bangsar outlet','new','SC02',$2,$3) returning id`, [ORG.premA, FAC.premOutlet, U.picP])).rows[0] as { id: string }).id;
    const item = async () => ((await run(U.picP, `select state from public.application_readiness($1) where item = 'training'`, [app])).rows[0] as { state: string }).state;
    expect(await item()).toBe('ready'); // verified above
    await run(U.picP, `update public.training_records set evidence_ref = 'changed' where id = $1`, [TR.trP]);
    expect(await item()).toBe('unverified');
    await q(`update public.training_records set expires_on = current_date - 1 where id = $1`, [TR.trP]);
    expect(await item()).toBe('expired');
    await q(`update public.training_records set expires_on = null where id = $1`, [TR.trP]);
    expect(await item()).toBe('unknown');
    await q(`update public.training_records set archived_at = now() where id = $1`, [TR.trP]);
    expect(await item()).toBe('missing');
    // SC01 applications are not checked on training
    const sc01 = ((await run(U.heA, `insert into public.applications (org_id, name, app_type, scheme, facility_id) values ($1,'x','new','SC01',$2) returning id`, [ORG.buyerA, FAC.buyerAPlant])).rows[0] as { id: string }).id;
    expect(((await run(U.heA, `select state from public.application_readiness($1) where item = 'training'`, [sc01])).rows[0] as { state: string }).state).toBe('not_applicable');
  });
});

describe('tasks for findings, CAPA and training', () => {
  const refresh = async (user: string, org: string) => ((await run(user, 'select public.tasks_refresh($1) r', [org])).rows[0] as { r: { created: number; updated: number; resolved: number } }).r;
  const open = async () => (await q<{ rule_id: string; dedupe_key: string; priority: string; title_key: string; owner_role: string | null }>(
    `select rule_id, dedupe_key, priority, title_key, owner_role from public.tasks where org_id = $1 and status = 'open'`, [ORG.buyerA])).rows;

  it('overdue CAPA, CAPA awaiting a plan and expired training produce tasks; a second run changes nothing', async () => {
    const r = await refresh(U.heA, ORG.buyerA);
    expect(r.created).toBeGreaterThan(0);
    const t = await open();
    const overdue = t.find((x) => x.dedupe_key === `TASK-003:capa:${CAPA.c101}`);
    expect(overdue).toMatchObject({ priority: 'high', title_key: 'tasks.capaOverdue', owner_role: 'halal_executive' }); // escalates to HE
    expect(t.some((x) => x.dedupe_key === `TASK-N03:capa:${CAPA.c101}:confirmed`)).toBe(true);
    expect(t.some((x) => x.dedupe_key === `TASK-006:capa:${CAPA.c103}:evidence_review`)).toBe(true);
    expect(t.some((x) => x.dedupe_key === `TASK-N04:training:${TR.tr2}`)).toBe(true);
    expect(await refresh(U.heA, ORG.buyerA)).toEqual({ created: 0, updated: 0, resolved: 0 });
  });

  it('a confirmed finding without a CAPA gets TASK-001, resolved once the CAPA exists', async () => {
    const { finding } = await newFinding('AUD-T9', 'critical');
    await refresh(U.heA, ORG.buyerA);
    const t = (await open()).find((x) => x.dedupe_key === `TASK-001:finding:${finding}`);
    expect(t).toMatchObject({ rule_id: 'TASK-001', priority: 'high', owner_role: 'quality_assurance' });
    await run(U.qaA, 'select public.capa_create_from_finding($1)', [finding]);
    const r = await refresh(U.heA, ORG.buyerA);
    expect(r.resolved).toBeGreaterThanOrEqual(1);
    expect((await open()).some((x) => x.dedupe_key === `TASK-001:finding:${finding}`)).toBe(false);
  });

  it('stage-specific tasks replace each other as the CAPA moves; due soon raises TASK-002', async () => {
    const { finding } = await newFinding('AUD-T10');
    const c = ((await run(U.qaA, 'select public.capa_create_from_finding($1) id', [finding])).rows[0] as { id: string }).id;
    await run(U.qaA, 'select public.capa_propose_plan($1,$2,$3,$4,current_date + 3,null)', [c, 'cause', 'plan', U.qaA2]);
    await refresh(U.heA, ORG.buyerA);
    let keys = (await open()).map((x) => x.dedupe_key);
    expect(keys).toContain(`TASK-007:capa:${c}:root_cause_review`);
    expect(keys).toContain(`TASK-002:capa:${c}`); // due in 3 days
    await run(U.heA, `select public.capa_decide($1,'approved')`, [c]);
    const r = await refresh(U.heA, ORG.buyerA);
    keys = (await open()).map((x) => x.dedupe_key);
    expect(keys).not.toContain(`TASK-007:capa:${c}:root_cause_review`);
    expect(keys).toContain(`TASK-007:capa:${c}:plan_pending_approval`);
    expect(r.resolved).toBeGreaterThanOrEqual(1);
    expect((await open()).find((x) => x.dedupe_key === `TASK-007:capa:${c}:plan_pending_approval`)!.owner_role).toBe('halal_executive');
  });

  it('closed CAPA leave no tasks; tasks of CAPA outside a member\'s facility scope are hidden', async () => {
    const scoped = (await run(U.qaScoped, `select subject_id from public.tasks where subject_type in ('capa', 'finding')`)).rows as { subject_id: string }[];
    expect(scoped.map((x) => x.subject_id)).not.toContain(CAPA.c101);
    expect(scoped.map((x) => x.subject_id)).not.toContain(FIND.f1);
    expect(scoped.map((x) => x.subject_id)).toContain(CAPA.c103); // AUD-020 is in the Klang kitchen
    const other = (await run(U.heB, 'select org_id from public.tasks')).rows as { org_id: string }[];
    expect(other.every((x) => x.org_id === ORG.buyerB)).toBe(true);
  });
});
