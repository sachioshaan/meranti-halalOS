// P0 acceptance tests T01–T30 from the Engineering Change Request §8.
// Each test name starts with its ID; scripts/run-tests.mjs turns the results into TEST_REPORT.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { S, seedState, SAMPLE_CSV, SAMPLE_CSV_NAME, SAMPLE_PDFS, SAMPLE_XLSX_SHEETS, ingestFile, as, ADMIN, PROC, QA, QA2, HE, NOW, inflateRaw, enc, importCsv, recsOf, rec, reviewAll, approveAll, happyPath, writeZipDeflate } from './helpers.js';
import { allow } from '../../public/onboarding/js/core/policy.js';
import { buildXlsx } from '../../public/onboarding/js/core/xlsx.js';
import { serialize, deserialize } from '../../public/onboarding/js/core/storage.js';
import { escapeHtml } from '../../public/onboarding/js/core/util.js';

const H = 'Supplier Name,Product Name,Halal Cert Issuer,Cert No,Cert Scope,Valid From,Valid Until,Ingredient Name,SKU Code,Notes';
const row = (o = {}) => [o.s ?? 'Alpha Demo Foods', o.p ?? 'Alpha Flour', o.i ?? 'JAKIM (sample)', o.n ?? 'DEMO-T-1', o.sc ?? 'Product', o.f ?? '2025-01-01', o.u ?? '2028-01-01', o.ing ?? 'Flour', o.sku ?? 'SKU-CRY-100', o.notes ?? ''].join(',');
const csv = (...rows) => [H, ...rows].join('\n') + '\n';
const domainSnapshot = (st) => JSON.stringify(st.domain);

async function stagedJob(st, text, name = 't.csv') {
  const r = await importCsv(st, text, name);
  assert.equal(r.ok, true, JSON.stringify(r.job?.errors || r));
  const c = S.confirmMapping(st, PROC, r.job.id);
  assert.equal(c.ok, true, c.reason);
  return r.job;
}

test('T01 first organisation and facility registration creates Draft in the right tenant', () => {
  const st = seedState();
  const r = S.updateOrganization(st, ADMIN, { businessCategory: 'food_manufacturer', contactName: 'Aida' });
  assert.equal(r.ok, true);
  assert.equal(r.organization.id, 'org_a');
  assert.equal(r.organization.status, 'draft');
  const f = S.createFacility(st, ADMIN, { name: 'Second plant', type: 'warehouse', address: 'Fictional 2' });
  assert.equal(f.facility.organizationId, 'org_a');
  assert.equal(f.facility.status, 'draft');
  assert.equal(S.confirmOrganization(st, ADMIN).organization.status, 'confirmed');
  assert.equal(S.updateFacility(st, ADMIN, f.facility.id, {}, true).facility.status, 'confirmed');
  assert.equal(st.organizations.find((o) => o.id === 'org_b').contactName, 'Demo contact B', 'other tenant untouched');
});

test('T02 leaving the wizard and resuming restores input and progress', () => {
  const st = seedState();
  S.saveSession(st, ADMIN, { step: 'UI-02', draft: { sources: ['local_upload'], owners: 'Ben' } });
  S.updateOrganization(st, ADMIN, { contactName: 'Aida' });
  const restored = deserialize(serialize(st));
  const s = restored.sessions.find((x) => x.organizationId === 'org_a');
  assert.equal(s.step, 'UI-02');
  assert.deepEqual(s.draft.sources, ['local_upload']);
  assert.equal(restored.organizations.find((o) => o.id === 'org_a').contactName, 'Aida');
});

test('T03 switching to an organisation the user does not belong to is refused for read and update', () => {
  const st = seedState();
  const intoB = as('u_admin', 'org_b');
  assert.equal(S.updateOrganization(st, intoB, { contactName: 'hijack' }).code, 'NOT_A_MEMBER');
  assert.equal(S.listJobs(st, intoB).code, 'NOT_A_MEMBER');
  assert.equal(S.relationshipView(st, intoB).code, 'NOT_A_MEMBER');
  assert.equal(st.organizations.find((o) => o.id === 'org_b').contactName, 'Demo contact B');
  assert.ok(st.audit.some((a) => a.result === 'denied' && a.reason === 'NOT_A_MEMBER'));
});

test('T04 QA and HE are separated: HE cannot approve or publish what QA has not verified', async () => {
  const st = seedState();
  const job = await stagedJob(st, csv(row()));
  const sup = rec(st, job.id, 'supplier');
  const r = S.heApprove(st, HE, [sup.id]);
  assert.equal(r.results[0].code, 'NOT_QA_VERIFIED');
  assert.equal(S.publish(st, HE, job.id).code, 'NOTHING_TO_PUBLISH');
  assert.equal(S.qaDecide(st, HE, sup.id, 'qa_verify').code, 'ROLE_NOT_PERMITTED', 'HE cannot do QA');
  assert.equal(st.domain.suppliers.filter((s) => s.organizationId === 'org_a').length, 0);
});

test('T05 valid CSV with quotes, embedded commas and line breaks reaches staging without loss', async () => {
  const st = seedState();
  const text = csv(row({ p: '"Flour, Type ""00"""', notes: '"line one\nline two"' }));
  const job = await stagedJob(st, text);
  const sp = rec(st, job.id, 'supplier_product');
  assert.equal(sp.fields.productName, 'Flour, Type "00"');
  const ing = rec(st, job.id, 'buyer_ingredient');
  assert.equal(ing.fields.notes, 'line one\nline two');
  assert.equal(st.sourceRecords.filter((s) => s.jobId === job.id).length, 1);
  assert.ok(recsOf(st, job.id).every((r) => r.status !== 'published' && r.status !== 'qa_verified'), 'import never auto-verifies');
});

test('T06 bad column count and unterminated quote show reasons and change no master data', async () => {
  for (const bad of [csv(row(), 'only,three,cols'), csv(row({ s: '"Unclosed Supplier' }))]) {
    const st = seedState();
    const before = domainSnapshot(st);
    const r = await importCsv(st, bad);
    assert.equal(r.ok, false);
    assert.equal(r.code, 'PARSE_FAILED');
    assert.equal(r.job.status, 'failed');
    assert.ok(r.job.errors.some((e) => ['COLUMN_COUNT_MISMATCH', 'UNTERMINATED_QUOTE'].includes(e.code)), JSON.stringify(r.job.errors));
    assert.ok(r.job.errors.every((e) => e.detail));
    assert.equal(domainSnapshot(st), before);
    assert.equal(st.stagedRecords.length, 0);
  }
  const st = seedState();
  const notUtf8 = await ingestFile(st, PROC, { fileName: 'x.csv', bytes: new Uint8Array([0x53, 0x75, 0xff, 0xfe, 0x0a]), inflateRaw });
  assert.equal(notUtf8.job.errors[0].code, 'ENCODING_NOT_UTF8');
});

test('T07 XLSX with several sheets, blanks and formulas: only allowed content is parsed, the rest is flagged', async () => {
  const st = seedState();
  // Build a real deflate-compressed XLSX from the stored builder's parts.
  const { readZipDirectory, readZipEntry } = await import('../../public/onboarding/js/core/zip.js');
  const stored = buildXlsx(SAMPLE_XLSX_SHEETS, { externalLink: true });
  const files = [];
  for (const e of readZipDirectory(stored)) files.push({ name: e.name, data: await readZipEntry(stored, e, inflateRaw) });
  const bytes = writeZipDeflate(files);
  const r = await ingestFile(st, PROC, { fileName: 'register.xlsx', bytes, inflateRaw });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.job.sheetName, 'Register');
  const codes = r.job.warnings.map((w) => w.code);
  assert.ok(codes.includes('XLSX_OTHER_SHEETS_NOT_IMPORTED'));
  assert.ok(codes.includes('XLSX_FORMULAS_NOT_EVALUATED'));
  assert.ok(codes.includes('XLSX_EXTERNAL_LINKS_IGNORED'));
  S.confirmMapping(st, PROC, r.job.id);
  const refined = rec(st, r.job.id, 'certificate', (x) => x.fields.certNumber === 'DEMO-JAK-5501');
  assert.equal(refined.fields.validFrom, '2025-01-01', 'Excel serial converted');
  const brown = rec(st, r.job.id, 'certificate', (x) => x.fields.certNumber === 'DEMO-JAK-5502');
  assert.equal(brown.fields.validUntil, '', 'formula not evaluated, cached value ignored');
  assert.ok(brown.issues.some((i) => i.code === 'XLSX_FORMULA_NOT_EVALUATED'));
  assert.ok(brown.issues.some((i) => i.code === 'REQUIRED_MISSING' && i.subject === 'validUntil'));
  const macro = await ingestFile(seedState(), PROC, { fileName: 'm.xlsx', bytes: buildXlsx(SAMPLE_XLSX_SHEETS, { macro: true }), inflateRaw });
  assert.equal(macro.job.errors[0].code, 'XLSX_MACRO_REFUSED');
  const fake = await ingestFile(seedState(), PROC, { fileName: 'fake.xlsx', bytes: enc('a,b\n1,2\n'), inflateRaw });
  assert.equal(fake.job.errors[0].code, 'CONTENT_TYPE_MISMATCH');
});

test('T08 PDF sample extraction is labelled with the real processing method', () => {
  const st = seedState();
  const r = S.createPdfSampleJob(st, PROC, SAMPLE_PDFS[0]);
  assert.equal(r.ok, true);
  assert.equal(r.job.sourceType, 'pdf_sample');
  assert.match(r.job.parserVersion, /simulated/i);
  const c = r.records[0];
  assert.match(c.provenance.method, /SIMULATED, no OCR\/AI/);
  assert.equal(c.fields.certNumber, 'DEMO-JAK-4401');
  assert.equal(c.provenance.fieldLocations.certNumber, 'page 1, line 3');
  assert.equal(c.fields.validUntil, '2027-01-31');
});

test('T09 manual entry records its source type without an original file', () => {
  const st = seedState();
  const r = S.createManualRecord(st, PROC, 'supplier', { supplierName: 'Manual Demo Supplier' }, { idempotencyKey: 'm1' });
  assert.equal(r.ok, true);
  assert.equal(r.job.sourceType, 'manual');
  assert.equal(r.job.sourceFileRef, null);
  assert.equal(r.record.provenance.sourceType, 'manual');
  assert.equal(r.record.provenance.enteredBy, 'u_proc');
  assert.match(r.record.provenance.fieldLocations.supplierName, /manual entry by u_proc/);
  assert.equal(S.createManualRecord(st, PROC, 'supplier', { supplierName: 'Manual Demo Supplier' }, { idempotencyKey: 'm1' }).idempotent, true);
});

test('T10 duplicates inside one import become merge candidates and are never merged automatically', async () => {
  const st = seedState();
  const job = await stagedJob(st, csv(row(), row()));
  const certs = recsOf(st, job.id).filter((r) => r.entityType === 'certificate');
  assert.equal(certs.length, 2);
  for (const c of certs) {
    assert.ok(c.issues.some((i) => i.code === 'DUPLICATE_IN_JOB' && i.blocking));
    assert.notEqual(c.status, 'merged');
  }
  assert.equal(S.qaDecide(st, QA, certs[0].id, 'qa_verify', 'x').code, 'BLOCKING_ISSUES');
  const is = certs[1].issues.find((i) => i.code === 'DUPLICATE_IN_JOB');
  assert.equal(S.resolveIssue(st, QA, certs[1].id, is.key, 'merge_into', { reason: '' }).code, 'REASON_REQUIRED');
  assert.equal(S.resolveIssue(st, QA, certs[1].id, is.key, 'merge_into', { reason: 'same row twice' }).ok, true);
  assert.equal(certs[1].status, 'merged');
  assert.ok(!certs[0].issues.some((i) => i.code === 'DUPLICATE_IN_JOB'));
});

test('T11 a record already in master data cannot be registered twice', async () => {
  const { st } = await happyPath();
  const before = st.domain.certificates.filter((c) => c.organizationId === 'org_a').length;
  const job = await stagedJob(st, csv(row({ s: 'Kilang Cili Demo', p: 'Chilli Flakes', n: 'DEMO-JAK-3301', f: '2025-07-01', u: '2027-06-30', ing: 'Chilli Flakes', sku: 'SKU-SMB-250' })), 'again.csv');
  const c = rec(st, job.id, 'certificate');
  assert.ok(c.issues.some((i) => i.code === 'DUPLICATE_MASTER' && i.blocking));
  reviewAll(st, job.id);
  approveAll(st, job.id);
  const r = S.publish(st, HE, job.id);
  assert.ok(r.code === 'NOTHING_TO_PUBLISH' || r.ok);
  assert.equal(st.domain.certificates.filter((x) => x.organizationId === 'org_a').length, before);
  assert.equal(st.domain.suppliers.filter((x) => x.organizationId === 'org_a' && x.name === 'Kilang Cili Demo').length, 1);
});

test('T12 invalid or expired certificate dates are held as Invalid/Expired', async () => {
  const st = seedState();
  const job = await stagedJob(st, csv(row({ n: 'A', u: '2025-02-30' }), row({ n: 'B', s: 'Beta Demo', u: '2026-01-31' }), row({ n: 'C', s: 'Gamma Demo', f: '2028-01-01', u: '2027-01-01' })));
  const get = (n) => rec(st, job.id, 'certificate', (r) => r.fields.certNumber === n);
  assert.ok(get('A').issues.some((i) => i.code === 'DATE_INVALID'));
  assert.ok(get('B').issues.some((i) => i.code === 'CERT_EXPIRED' && i.blocking));
  assert.ok(get('C').issues.some((i) => i.code === 'DATE_RANGE_INVALID'));
  for (const n of ['A', 'B', 'C']) assert.notEqual(get(n).status, 'qa_verified');
  const is = get('B').issues.find((i) => i.code === 'CERT_EXPIRED');
  S.resolveIssue(st, QA, get('B').id, is.key, 'acknowledge_expired', { reason: 'keep as history' });
  assert.equal(get('B').evidenceStatus, 'expired_retained', 'stored, but not valid evidence');
});

test('T13 supplier / product mismatch blocks safe publishing', async () => {
  const st = seedState();
  const job = await stagedJob(st, csv(row({ n: 'DEMO-X-1' }), row({ s: 'Other Demo Supplier', p: 'Other Product', n: 'DEMO-X-1', ing: 'Other' })));
  const certs = recsOf(st, job.id).filter((r) => r.entityType === 'certificate');
  for (const c of certs) {
    assert.ok(c.issues.some((i) => i.code === 'SUPPLIER_PRODUCT_MISMATCH' && i.blocking));
    assert.equal(S.qaDecide(st, QA, c.id, 'qa_verify', 'x').ok, false);
  }
  reviewAll(st, job.id); approveAll(st, job.id); S.publish(st, HE, job.id);
  assert.equal(st.domain.certificates.filter((c) => c.number === 'DEMO-X-1').length, 0);
});

test('T14 editing staged data after approval invalidates earlier QA/HE approval', async () => {
  const st = seedState();
  const job = await stagedJob(st, csv(row()));
  reviewAll(st, job.id);
  const cert = rec(st, job.id, 'certificate');
  assert.equal(cert.status, 'qa_verified');
  S.heApprove(st, HE, [cert.id]);
  assert.equal(cert.status, 'he_approved');
  assert.equal(S.editRecord(st, PROC, cert.id, { validUntil: '2029-01-01' }, 'supplier sent new date').ok, true);
  assert.notEqual(cert.status, 'he_approved');
  assert.ok(st.reviewDecisions.filter((d) => d.recordId === cert.id).every((d) => d.invalidatedAt));
  assert.equal(S.heApprove(st, HE, [cert.id]).results[0].code, 'NOT_QA_VERIFIED');
});

test('T15 missing provenance holds the record as unconfirmed evidence', () => {
  const st = seedState();
  const r = S.createPdfSampleJob(st, PROC, SAMPLE_PDFS[1]);
  const c = r.records[0];
  const p = c.issues.find((i) => i.code === 'PROVENANCE_MISSING');
  assert.ok(p && p.blocking && p.subject === 'scope');
  assert.equal(S.qaDecide(st, QA, c.id, 'qa_verify', 'x').code, 'BLOCKING_ISSUES');
  assert.equal(S.resolveIssue(st, QA, c.id, p.key, 'source_confirmed', { reason: 'checked', location: '' }).code, 'LOCATION_REQUIRED');
  assert.equal(S.resolveIssue(st, QA, c.id, p.key, 'source_confirmed', { reason: 'checked original', location: 'page 1, header' }).ok, true);
  assert.ok(!c.issues.some((i) => i.code === 'PROVENANCE_MISSING'));
});

test('T16 a BOM line whose ingredient is missing is blocked from publishing', async () => {
  const st = seedState();
  const r = S.createManualRecord(st, PROC, 'bom_link', { ingredientName: 'Ghost Ingredient', skuCode: 'SKU-CRY-100' });
  assert.ok(r.record.issues.some((i) => i.code === 'BOM_INGREDIENT_MISSING' && i.blocking));
  assert.equal(r.record.status, 'needs_correction');
  assert.equal(S.qaDecide(st, QA, r.record.id, 'qa_verify', 'x').code, 'BAD_STATE');
  assert.equal(st.domain.bomLinks.length, 0);
});

test('T17 verified records publish to the correct organisation exactly once', async () => {
  const { st, pub } = await happyPath();
  assert.equal(pub.ok, true);
  const certs = st.domain.certificates.filter((c) => c.number === 'DEMO-JAK-1001');
  assert.equal(certs.length, 1);
  assert.equal(certs[0].organizationId, 'org_a');
  assert.ok(st.domain.suppliers.filter((s) => s.organizationId === 'org_b').every((s) => s.id === 'sup_b_1'), 'nothing written to org B');
});

test('T18 running the same publish several times creates no duplicate master data or tasks', async () => {
  const { st, job } = await happyPath();
  const counts = () => JSON.stringify([st.domain.suppliers.length, st.domain.certificates.length, st.domain.buyerIngredients.length, st.domain.bomLinks.length, st.tasks.length, st.changeEvents.length]);
  const c0 = counts();
  const again = S.publish(st, HE, job.id, { idempotencyKey: `pub-${job.id}-1` });
  assert.equal(again.idempotent, true);
  const third = S.publish(st, HE, job.id, { idempotencyKey: 'another-click' });
  assert.equal(third.code, 'NOTHING_TO_PUBLISH');
  assert.equal(counts(), c0);
});

test('T19 a failure in the middle of publish keeps each dependency group consistent', async () => {
  const st = seedState();
  const job = await stagedJob(st, csv(row(), row({ s: 'Beta Demo', p: 'Beta Oil', n: 'DEMO-B-1', ing: 'Oil' })));
  reviewAll(st, job.id); approveAll(st, job.id);
  S.setFailureInjection(st, { groupKey: 'beta demo', afterWrites: 2 });
  const r = S.publish(st, HE, job.id, { idempotencyKey: 'p1' });
  const beta = r.run.groups.find((g) => g.groupKey === 'beta demo');
  const alpha = r.run.groups.find((g) => g.groupKey === 'alpha demo foods');
  assert.equal(beta.status, 'failed_rolled_back');
  assert.equal(alpha.status, 'ok');
  assert.equal(st.domain.suppliers.filter((s) => s.name === 'Beta Demo').length, 0, 'no half-written group');
  assert.equal(st.domain.supplierProducts.filter((s) => s.name === 'Beta Oil').length, 0);
  assert.equal(job.status, 'partially_published');
  S.setFailureInjection(st, null);
  const retry = S.publish(st, HE, job.id, { idempotencyKey: 'p2' });
  assert.equal(retry.run.groups.find((g) => g.groupKey === 'beta demo').status, 'ok');
  assert.equal(st.domain.suppliers.filter((s) => s.name === 'Beta Demo').length, 1);
  assert.equal(st.domain.suppliers.filter((s) => s.name === 'Alpha Demo Foods').length, 1);
  assert.equal(job.status, 'published');
});

test('T20 a same-named supplier in another company is never treated as the same company', async () => {
  const st = seedState();
  const job = await stagedJob(st, csv(row({ s: 'Demo Spice Trading Sdn Bhd' })));
  const sup = rec(st, job.id, 'supplier');
  assert.ok(!sup.issues.some((i) => i.subject === 'sup_b_1'), 'Org B master is invisible to Org A matching');
  reviewAll(st, job.id); approveAll(st, job.id); S.publish(st, HE, job.id);
  const named = st.domain.suppliers.filter((s) => s.name === 'Demo Spice Trading Sdn Bhd');
  assert.equal(named.length, 2);
  assert.deepEqual(named.map((s) => s.organizationId).sort(), ['org_a', 'org_b']);
});

test('T21 completing the first task records First Value and Core Activated', async () => {
  const { st } = await happyPath();
  const t = st.tasks.find((x) => x.type === 'first_expiry_check');
  assert.equal(S.completeTask(st, HE, t.id, { checkedIds: t.items.slice(1) }).code, 'ITEMS_UNCHECKED');
  assert.equal(S.completeTask(st, QA, t.id, { checkedIds: t.items }).code, 'ROLE_NOT_PERMITTED');
  const r = S.completeTask(st, HE, t.id, { checkedIds: t.items });
  assert.equal(r.ok, true);
  const s = st.sessions.find((x) => x.organizationId === 'org_a');
  assert.equal(s.firstValueAt, NOW);
  assert.equal(s.coreActivatedAt, NOW);
  assert.equal(S.progressSummary(st, 'org_a').activated, true);
});

test('T22 only creating the task does not activate the organisation', async () => {
  const { st } = await happyPath();
  assert.equal(st.tasks.filter((x) => x.type === 'first_expiry_check').length, 1);
  assert.equal(S.progressSummary(st, 'org_a').activated, false);
  assert.equal(st.sessions.find((x) => x.organizationId === 'org_a').coreActivatedAt, null);
});

test('T23 re-importing a renewed certificate creates a revision candidate and re-evaluates impact', async () => {
  const { st } = await happyPath();
  const r = S.createPdfSampleJob(st, PROC, SAMPLE_PDFS[1]);
  const c = r.records[0];
  assert.ok(c.issues.some((i) => i.code === 'REVISION_CANDIDATE'));
  reviewAll(st, r.job.id); approveAll(st, r.job.id);
  const p = S.publish(st, HE, r.job.id);
  assert.equal(p.ok, true);
  const cert = st.domain.certificates.find((x) => x.number === 'DEMO-IF-2201' && x.organizationId === 'org_a');
  assert.equal(cert.version, 2);
  assert.equal(cert.validUntil, '2029-04-30');
  assert.equal(cert.history.length, 1, 'old version kept');
  const ev = st.changeEvents.find((e) => e.entityId === cert.id && e.newVersion === 2);
  assert.equal(ev.impactStatus, 'impacted');
  const ing = st.domain.buyerIngredients.find((i) => i.name === 'Shortening');
  assert.equal(ing.approvalStatus, 're_evaluation_required', 'approval is not silently kept');
  assert.ok(st.tasks.some((t) => t.type === 're_evaluate_approval' && t.sourceEventId === ev.id));
});

test('T24 zero impacted SKUs because of missing BOM data is Unknown, not No Impact', async () => {
  const st = seedState();
  const job = await stagedJob(st, ['Supplier Name,Product Name,Halal Cert Issuer,Cert No,Cert Scope,Valid From,Valid Until', 'Solo Demo,Solo Salt,JAKIM (sample),DEMO-S-1,Product,2025-01-01,2028-01-01'].join('\n'));
  reviewAll(st, job.id); approveAll(st, job.id); S.publish(st, HE, job.id);
  const cert = st.domain.certificates.find((c) => c.number === 'DEMO-S-1');
  const impact = S.evaluateImpact(st, as('u_he'), cert);
  assert.equal(impact.skus.length, 0);
  assert.equal(impact.status, 'unknown');
  for (const s of st.domain.skus.filter((x) => x.organizationId === 'org_a')) S.setSkuCoverage(st, QA, s.id, 'confirmed_complete', 'BOM reviewed');
  assert.equal(S.evaluateImpact(st, as('u_he'), cert).status, 'not_impacted', 'only after a person confirms coverage');
});

test('T25 reversal with a dependent BOM shows the targets and reason instead of deleting', async () => {
  const { st } = await happyPath();
  const ing = st.domain.buyerIngredients.find((i) => i.name === 'Shortening');
  const r = S.requestReversal(st, QA, ing.id, 'wrong supplier');
  assert.equal(r.code, 'REVERSAL_BLOCKED');
  assert.ok(r.dependents.some((d) => d.type === 'bom_link'));
  assert.ok(r.nextSteps.length > 0);
  assert.equal(ing.status, 'active');
  assert.ok(st.domain.buyerIngredients.includes(ing), 'nothing deleted');
  const bom = st.domain.bomLinks.find((b) => b.ingredientId === ing.id);
  const req = S.requestReversal(st, QA, bom.id, 'BOM line was wrong');
  assert.equal(req.ok, true);
  assert.equal(S.approveReversal(st, as('u_qa'), req.reversal.id, 'x').code, 'ROLE_NOT_PERMITTED');
  const ok = S.approveReversal(st, HE, req.reversal.id, 'confirmed');
  assert.equal(ok.ok, true);
  assert.equal(bom.status, 'reversed');
  assert.ok(st.domain.bomLinks.includes(bom), 'kept with history');
  assert.ok(st.changeEvents.some((e) => e.entityId === bom.id && e.compensating));
});

test('T26 re-import after a reversal keeps the audit trail and creates no duplicates', async () => {
  const { st, job } = await happyPath();
  const cert = st.domain.certificates.find((c) => c.number === 'DEMO-JAK-3301');
  const req = S.requestReversal(st, QA, cert.id, 'uploaded by mistake');
  S.approveReversal(st, HE, req.reversal.id, 'ok');
  const auditLen = st.audit.length;
  const dup = await importCsv(st, SAMPLE_CSV, SAMPLE_CSV_NAME);
  assert.equal(dup.code, 'DUPLICATE_JOB');
  const re = await importCsv(st, SAMPLE_CSV, SAMPLE_CSV_NAME, PROC, { reimportOf: job.id, reason: 'restore reversed certificate' });
  assert.equal(re.ok, true);
  S.confirmMapping(st, PROC, re.job.id);
  const c = rec(st, re.job.id, 'certificate', (r) => r.fields.certNumber === 'DEMO-JAK-3301');
  assert.ok(c.issues.some((i) => i.code === 'MATCHES_REVERSED'));
  reviewAll(st, re.job.id); approveAll(st, re.job.id); S.publish(st, HE, re.job.id);
  assert.equal(st.domain.certificates.filter((x) => x.number === 'DEMO-JAK-3301').length, 1);
  assert.equal(cert.status, 'active');
  assert.equal(cert.version, 3);
  assert.equal(st.domain.suppliers.filter((s) => s.organizationId === 'org_a').length, 3);
  assert.ok(st.audit.length > auditLen);
  assert.equal(S.verifyAuditChain(st).ok, true);
});

test('T27 guessing another company\'s Job/Source/Review/Export IDs is refused everywhere', () => {
  const st = seedState();
  assert.equal(S.getJob(st, ADMIN, 'job_b_0001').code, 'OBJECT_OUTSIDE_TENANT');
  assert.equal(S.getSourceRecords(st, ADMIN, 'job_b_0001').code, 'OBJECT_OUTSIDE_TENANT');
  assert.equal(S.getRecords(st, QA, 'job_b_0001').code, 'OBJECT_OUTSIDE_TENANT');
  assert.equal(S.getReviewDecisions(st, QA, 'rec_b_1').code, 'OBJECT_OUTSIDE_TENANT');
  assert.equal(S.exportCsv(st, ADMIN, 'org_b').code, 'OBJECT_OUTSIDE_TENANT');
  assert.equal(S.publish(st, HE, 'job_b_0001').code, 'OBJECT_OUTSIDE_TENANT');
  assert.equal(S.retryJob(st, ADMIN, 'job_b_0001').code, 'OBJECT_OUTSIDE_TENANT');
  assert.equal(S.search(st, ADMIN, 'Demo Spice').hits.length, 0, 'search never returns org B data');
  assert.ok(!S.listJobs(st, ADMIN).jobs.some((j) => j.id === 'job_b_0001'));
  assert.equal(S.getJob(st, as('u_operator'), 'job_b_0001').code, 'OPERATOR_NOT_TENANT_USER');
});

test('T28 CSV and HTML injection do not execute in export or on screen', async () => {
  const st = seedState();
  const evil = '=HYPERLINK("http://x","click")';
  const job = await stagedJob(st, csv(row({ s: '"<img src=x onerror=alert(1)>"', n: '"=1+2"', i: `"${evil.replace(/"/g, '""')}"` })));
  reviewAll(st, job.id); approveAll(st, job.id); S.publish(st, HE, job.id);
  const out = S.exportCsv(st, HE).csv;
  for (const line of out.split('\r\n').slice(1).filter(Boolean)) {
    for (const cell of line.match(/("([^"]|"")*"|[^,]*)/g).filter((x) => x !== '')) {
      const v = cell.startsWith('"') ? cell.slice(1, -1).replace(/""/g, '"') : cell;
      assert.ok(!/^[=+\-@]/.test(v), `unsafe cell: ${v}`);
    }
  }
  assert.ok(out.includes("'=1+2"));
  assert.equal(escapeHtml('<img src=x onerror=alert(1)>'), '&lt;img src=x onerror=alert(1)&gt;');
});

test('T29 a direct publish call by the wrong role is refused, not only hidden in the UI', async () => {
  const st = seedState();
  const job = await stagedJob(st, csv(row()));
  reviewAll(st, job.id); approveAll(st, job.id);
  for (const ctx of [PROC, QA, ADMIN, as('u_operator'), as('u_b_admin', 'org_b'), as('u_b_admin', 'org_a')]) {
    const r = S.publish(st, ctx, job.id);
    assert.equal(r.ok, false, `${ctx.userId} must not publish`);
  }
  assert.equal(allow(st, PROC, 'publish.execute').ok, false);
  assert.equal(st.domain.certificates.filter((c) => c.organizationId === 'org_a').length, 0);
  // Segregation of duties: a QA who imported data cannot verify it.
  const m = S.createManualRecord(st, QA, 'supplier', { supplierName: 'SoD Demo' });
  assert.equal(S.qaDecide(st, QA, m.record.id, 'qa_verify', 'x').code, 'SEGREGATION_OF_DUTIES');
  assert.equal(S.qaDecide(st, QA2, m.record.id, 'qa_verify', 'x').ok, true);
});

test('T30 reset and retry with the same fixture is reproducible', async () => {
  const a = await happyPath();
  const b = await happyPath();
  const strip = (st) => JSON.stringify({ d: st.domain, t: st.tasks.map((t) => ({ ...t })), j: st.importJobs.map((j) => j.status) });
  assert.equal(strip(a.st), strip(b.st));
  // Simulated connector failure then retry.
  const st = seedState();
  const f = S.createConnectorJob(st, PROC, { provider: 'google_drive', folder: '/Halal Certs (demo)', simulateFailure: true });
  assert.equal(f.job.status, 'failed');
  const r = S.retryJob(st, PROC, f.job.id);
  assert.equal(r.ok, true);
  assert.equal(r.job.retries, 1);
});
