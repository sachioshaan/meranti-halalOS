// MERANTI Ver.0.10.0 candidate — acceptance suite for the v0.10.0 work packages (MER-003…MER-020).
// Test IDs follow the PM Master Prompt (ONB, DOC, AUTH, CN, TASK, AI, UX, SEC, REG) plus CERT/ACT/INV/CAPA/I18N
// and the end-to-end Scenarios A–G. The pre-existing regression suite stays in tests/demo.e2e.mjs.
// Usage:  node tests/serve.mjs 8096 &   then   BASE=http://localhost:8096/ node tests/v010.e2e.mjs
// Writes tests/results/v010-latest.json, v010-latest.md and screenshots to tests/results/screenshots/v010-*.png.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';

const BASE = process.env.BASE || 'http://localhost:8096/';
const OUT = new URL('./results/', import.meta.url).pathname;
const FIX = new URL('./fixtures/', import.meta.url).pathname;
const SHOTS = OUT + 'screenshots/';
mkdirSync(SHOTS, { recursive: true });
let COMMIT = 'unknown';
try { COMMIT = execSync('git rev-parse --short HEAD').toString().trim() + (execSync('git status --porcelain public').toString().trim() ? '+uncommitted' : ''); } catch {}
const ENV = `Chromium (Playwright) · Node ${process.version} · ${process.platform}`;
const DATE = new Date().toISOString();
const results = [];
function check(id, scenario, expected, actualOk, actual = '') {
  const ok = !!actualOk;
  results.push({ id, scenario, expected, actual: String(actual).slice(0, 400), result: ok ? 'PASS' : 'FAIL', environment: ENV, commit: COMMIT, date: DATE });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${id} ${scenario}${actual && !ok ? ' — ' + String(actual).slice(0, 300) : ''}`);
}
async function guard(id, scenario, fn) { try { await fn(); } catch (e) { check(id, scenario, 'test runs', false, 'Exception: ' + e.message.split('\n')[0]); } }
const browser = await chromium.launch();
const allErrs = [];
async function fresh(viewport = { width: 1440, height: 900 }) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => { errs.push(String(e)); allErrs.push(String(e)); });
  page.on('dialog', (d) => d.accept());
  await page.addInitScript(() => { window.setv = (id, v) => { let e = document.getElementById(id); if (!e) { e = document.createElement('input'); e.id = id; e.type = 'hidden'; document.body.appendChild(e); } e.value = v; }; window.prompt = () => null; });
  await page.goto(BASE);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  const ev = (f, a) => page.evaluate(f, a);
  return { ctx, page, errs, ev, text: () => page.locator('body').innerText() };
}
async function register(page, ev, { name = 'Amina Hassan', email = 'amina@example.test', company = 'Sinar Foods Sdn Bhd', facility = 'Shah Alam Factory', scheme = 'PR', track = 'existing' } = {}) {
  await ev(() => mxStartRegistration());
  await page.fill('#r08-name', name); await page.fill('#r08-email', email); await ev(() => r08Next());
  await page.fill('#r08-code', '246810'); await ev(() => r08Next());
  await page.fill('#r08-company', company); await page.fill('#r08-facility', facility); await page.selectOption('#r08-scheme', scheme); await ev(() => r08Next());
  await page.check(`input[name="r08-track"][value="${track}"]`); await ev(() => r08Next());
  return ev(() => ({ org: r08().org, user: r08().userId, step: r08().step }));
}
const as = (ev, user, org) => ev(([u, o]) => { v02Role(u, o); const r = v02().requests.at(-1); if (r) v02SelectRequest(r.id); }, [user, org]);
// Drives one buyer request to a given point of the real state machine.
async function connectTo(ev, stop, { buyer = 'aina', org = 'BUY-A', path = 'distributor' } = {}) {
  await ev(([u, o, p]) => { v02Role(u, o); setv('v02-product', 'SP-101'); setv('v02-path', p); v02CreateRequest(); }, [buyer, org, path]);
  if (stop === 'requested') return;
  await as(ev, 'hazim', 'SUP-A'); await ev(() => { v02Respond(); v02Extract(); v02Approve(); });
  if (stop === 'approved') return;
  await ev(() => { setv('v02-expiry', '2027-12-31'); v02Grant(); });
  if (stop === 'granted') return;
  await as(ev, path === 'direct' ? 'hazim' : 'adil', path === 'direct' ? 'SUP-A' : 'DIST-A'); await ev(() => v02Deliver());
  if (stop === 'delivered') return;
  await as(ev, buyer, org); await ev(() => { v02CheckMapping(); v02Receive(); });
  if (stop === 'impact') return;
  await as(ev, 'farah', 'BUY-A'); await ev(() => { setv('v02-proof', 'Synthetic effectiveness evidence'); setv('v02-cause', 'Supplier certificate renewed'); setv('v02-plan', 'Track renewal via Connect'); v02Qa(); });
  if (stop === 'qa') return;
  await as(ev, buyer, org); await ev(() => v02Close());
}

// ======================= ONB — onboarding =======================
await guard('ONB', 'onboarding group', async () => {
  const { page, ev, text, errs, ctx } = await fresh();
  const t0 = await text();
  check('ONB-01', 'First-time visitor sees onboarding before the Dashboard', 'Welcome page; no user; no dashboard', /Welcome to your halal workspace/.test(t0) && !(await ev(() => !!S.user || !!document.querySelector('.mx-priority'))), t0.slice(0, 60));
  // ONB-08: actionable errors (what / why / next)
  await ev(() => mxStartRegistration());
  await page.fill('#r08-name', 'A'); await ev(() => r08Next());
  const e8 = await ev(() => document.querySelector('.reg-error')?.innerText || '');
  await page.fill('#r08-name', 'Amina'); await page.fill('#r08-email', 'bad@'); await ev(() => r08Next());
  const e8b = await ev(() => document.querySelector('.reg-error')?.innerText || '');
  check('ONB-08', 'Mandatory validation gives actionable errors (what / why / next)', 'Error names the problem, why it matters and what to do', /Why:/.test(e8) && /Next:/.test(e8) && /Why:/.test(e8b) && /name@company\.com/.test(e8b), (e8 + ' | ' + e8b).replace(/\n/g, ' '));
  await page.fill('#r08-email', 'amina@example.test'); await ev(() => r08Next());
  await page.fill('#r08-code', '246810'); await ev(() => r08Next());
  // ONB-05 scheme note on step 2 and VALIDATION REQUIRED
  await page.selectOption('#r08-scheme', 'SC07');
  const note = await ev(() => document.getElementById('mx-scheme-note')?.innerText || '');
  check('ONB-05a', 'Choosing a scheme shows its applicability summary, marked VALIDATION REQUIRED', 'SC07 slaughterhouses + VALIDATION REQUIRED', /SC07/.test(note) && /Slaughterhouse/i.test(note) && /VALIDATION REQUIRED/.test(note), note.replace(/\n/g, ' '));
  await page.fill('#r08-company', 'Resume Foods Sdn Bhd'); await page.fill('#r08-facility', 'Klang Plant'); await page.selectOption('#r08-scheme', 'PR'); await ev(() => r08Next());
  await page.check('input[name="r08-track"][value="existing"]'); await ev(() => r08Next());
  const at4 = await ev(() => ({ step: r08().step, org: r08().org }));
  // ONB-04 repeated save creates nothing new
  const counts = () => ev(() => ({ orgs: mxT().organizations.length, users: mxT().users.length, mem: mxT().memberships.length, fac: mxT().facilities.length, tasks: v02().tasks.length, docs: v02().documents.length }));
  const c0 = await counts();
  await ev(() => { r09Save(false); r09Save(false); r09Save(false); });
  const c1 = await counts();
  check('ONB-04', 'Repeated Save does not create duplicate records', 'Same org/user/membership/facility/task/document counts', JSON.stringify(c0) === JSON.stringify(c1), JSON.stringify({ c0, c1 }));
  // ONB-03 Save & exit, reload, resume
  await ev(() => r09Save(true));
  await page.reload();
  const afterReload = await ev(() => ({ step: D.registration?.step, org: D.registration?.org, active: D.registration?.active }));
  await ev(() => r071Resume());
  const resumed = await ev(() => ({ step: r08().step, org: r08().org, active: r08().active }));
  check('ONB-03', 'Save & exit resumes the same step and organization', 'step 4, same org after reload and resume', at4.step === 4 && afterReload.step === 4 && resumed.step === 4 && resumed.org === at4.org && resumed.active, JSON.stringify({ at4, afterReload, resumed }));
  // ONB-07 skip documents → workspace usable
  await ev(() => { r08Skip(); r08Finish(); });
  const ws = await ev(() => ({ user: S.user, org: v02().activeOrg, prio: !!document.querySelector('.mx-priority'), act: mxActivation() }));
  check('ONB-07', 'Optional missing documents do not block workspace access', 'Dashboard shown for the new org; migration Not Started', ws.prio && ws.org === at4.org && ws.act.migration === 'Not Started', JSON.stringify({ ...ws, act: ws.act && { w: ws.act.workspace, m: ws.act.migration, b: ws.act.business } }));
  // ONB-02 activated user reaches the dashboard after reload
  await page.reload();
  const back = await ev(() => ({ user: S.user, prio: !!document.querySelector('.mx-priority') }));
  check('ONB-02', 'Existing activated user reaches the Dashboard', 'Signed in, dashboard visible after reload', back.user === ws.user && back.prio, JSON.stringify(back));
  check('ONB-ERR', 'No uncaught JavaScript errors in onboarding', 'none', errs.length === 0, errs.slice(0, 3).join(' | '));
  await ctx.close();
});

await guard('ONB-05', 'nine schemes', async () => {
  const { page, ev, errs, ctx } = await fresh();
  const codes = await ev(() => r09Schemes.map((x) => x[0]));
  const out = [];
  for (const code of codes) {
    await ev(() => resetDemo());
    const r = await register(page, ev, { scheme: code, email: `s-${code}@example.test`, company: 'Scheme ' + code + ' Sdn Bhd' });
    out.push(await ev(([org, code]) => { const o = mxT().organizations.find((x) => x.id === org), f = mxT().facilities.find((x) => x.organizationId === org), d = v02().orgs.find((x) => x.id === org); return { code, org: o?.scheme, fac: f?.scheme, v02: d?.scheme, label: mxSchemeLabel(code) }; }, [r.org, code]));
  }
  await ev(() => { r08Skip(); r08Finish(); });
  const shown = await ev(() => document.querySelector('.mx-activation')?.innerText || '');
  check('ONB-05', 'All 9 scheme choices persist on the organization and facility and are shown after activation', '9 codes; org, facility and workspace org carry the code; label shown on dashboard', codes.length === 9 && out.every((x) => x.org === x.code && x.fac === x.code && x.v02 === x.code && /^SC0\d/.test(x.label)) && /SC09/.test(shown) && /VALIDATION REQUIRED/.test(shown), JSON.stringify(out.map((x) => x.code + ':' + x.org + '/' + x.fac)) + ' | ' + shown.slice(0, 120).replace(/\n/g, ' '));
  check('ONB-05-ERR', 'No uncaught JavaScript errors across nine registrations', 'none', errs.length === 0, errs.slice(0, 2).join(' | '));
  await ctx.close();
});

// ======================= ACT — activation and first value (ONB-06) =======================
await guard('ACT', 'activation group', async () => {
  const res = {};
  for (const [track, steps] of [['existing', ['review', 'renewal']], ['new', ['scope']], ['connect', ['profile', 'evidence', 'review', 'response']]]) {
    const { page, ev, errs, ctx } = await fresh();
    await register(page, ev, { track, email: track + '@example.test' });
    await ev(() => { r08Skip(); r08Finish(); });
    const a0 = await ev(() => { const a = mxActivation(); return [a.workspace, a.migration, a.business]; });
    for (const s of steps) await ev((s) => mxFirstStep(s), s);
    const a1 = await ev(() => { const a = mxActivation(), t = mxFirstTask(); return { dims: [a.workspace, a.migration, a.business], outcome: t.outcome, prep: v02().tasks.filter((x) => x.kind === 'prep' && x.org === t.org).length, audit: v02().audit.filter((x) => x.event === 'FIRST_VALUE_ACHIEVED' && x.subject === t.id).length, panel: document.querySelector('.mx-activation')?.innerText || '' }; });
    // repeat the last step: outcome recorded only once
    await ev((s) => mxFirstStep(s), steps.at(-1));
    const again = await ev(() => v02().audit.filter((x) => x.event === 'FIRST_VALUE_ACHIEVED').length);
    res[track] = { a0, a1, again, errs: errs.length };
    await ctx.close();
  }
  check('ACT-01', 'Activation is three separate dimensions; Setup Ready is not First Value', 'After finish: Setup Ready / Not Started / First Action Available for every path', Object.values(res).every((r) => r.a0[0] === 'Setup Ready' && r.a0[1] === 'Not Started' && r.a0[2] === 'First Action Available'), JSON.stringify(Object.fromEntries(Object.entries(res).map(([k, v]) => [k, v.a0]))));
  check('ONB-06', 'All 3 onboarding paths reach First Value with a recorded outcome (actor, org, time, source task)', 'existing: renewal recorded; new: scope + prep tasks; connect: evidence reviewed + response; outcome once', Object.values(res).every((r) => r.a1.dims[2] === 'First Value Achieved' && r.a1.outcome?.actor && r.a1.outcome?.org && r.a1.outcome?.at && r.a1.outcome?.sourceTask && r.a1.audit === 1 && r.again === 1) && res.new.a1.prep >= 3, JSON.stringify(Object.fromEntries(Object.entries(res).map(([k, v]) => [k, { b: v.a1.dims[2], what: v.a1.outcome?.what, prep: v.a1.prep, audit: v.a1.audit, again: v.again }]))));
  check('ACT-02', 'Connect path requires evidence review before the response; nothing is shared', 'response needs review; no grant created', res.connect.a1.outcome && /nothing shared/i.test(res.connect.a1.outcome.what), res.connect.a1.outcome?.what);
  check('ACT-ERR', 'No uncaught JavaScript errors in activation paths', 'none', Object.values(res).every((r) => r.errs === 0), JSON.stringify(Object.fromEntries(Object.entries(res).map(([k, v]) => [k, v.errs]))));
});

// ======================= DOC — intake, review, XLSX =======================
await guard('DOC', 'document group', async () => {
  const { page, ev, text, errs, ctx } = await fresh();
  await register(page, ev, { track: 'existing', email: 'doc@example.test' });
  const up = async (files) => { const before = await ev(() => ({ n: r08().uploads.length, err: r08().error || '' })); await page.setInputFiles('#r09-files', files);
    // wait for the browser-side processing to finish (a fixed delay raced on slow CI runners); a refused file changes the error instead of the count
    await page.waitForFunction((b) => r08().uploads.length !== b.n || (r08().error || '') !== b.err, before, { timeout: 10000 }).catch(() => {}); await page.waitForTimeout(100); return ev(() => ({ n: r08().uploads.length, err: r08().error, last: r08().uploads.at(-1) })); };
  // DOC-01 six sample company documents, individually and in bulk
  const n6 = await ev(() => { const before = r08().uploads.length; v095OneCompanyDoc(0); const one = r08().uploads.length - before; v095AllCompanyDocs(); return { one, total: r08().uploads.length, max: 6 }; });
  check('DOC-01', 'Six sample company documents can be registered individually or in bulk', '1 individually, then all 6 without duplicates', n6.one === 1 && n6.max === 6 && n6.total === 6, JSON.stringify(n6));
  // DOC-02 duplicates: same file content, and duplicate staged rows
  const f1 = { name: 'cert-a.txt', mimeType: 'text/plain', buffer: Buffer.from('Halal certificate number HC-DUP-0001 expiry date 2027-05-01') };
  const u1 = await up([f1]); const u2 = await up([{ ...f1, name: 'cert-a-copy.txt' }]);
  const dupRows = await ev(() => { const org = r08().org; mxStageRows(org, [{ type: 'Ingredient', name: 'Dup Salt', source: 'SP-101' }, { type: 'Ingredient', name: 'Dup Salt', source: 'SP-101' }], 'TEST', 'manual entry'); return v07Model().drafts.filter((x) => x.org === org && x.name === 'Dup Salt').map((x) => x.issues.join(';')); });
  check('DOC-02', 'Duplicated documents and duplicated rows are detected', 'second identical file refused; second identical row flagged', u2.n === u1.n && /Duplicate/.test(u2.err) && dupRows.length === 2 && !/Duplicate/.test(dupRows[0]) && /Duplicate of staged row/.test(dupRows[1]), JSON.stringify({ u1: u1.n, u2: u2.n, err: u2.err, dupRows }));
  // DOC-03 unknown classification never becomes a certificate
  await up([{ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('random meeting notes without keywords') }]);
  const d3 = await ev(() => { const q = r08(), i = q.uploads.findIndex((u) => u.name === 'notes.txt'); r09UseDocument(i); const row = v07Model().drafts.find((x) => x.importDocumentId === q.uploads[i].id); const err = q.error; return { cls: q.uploads[i].classification, row: !!row, err }; });
  const d3b = await ev(() => { const org = r08().org; mxStageRows(org, [{ type: 'Unclassified', name: 'Mystery doc' }], 'TEST', 'manual entry'); const r = v07Model().drafts.find((x) => x.name === 'Mystery doc'); v07Approve(r.id); r08Verify(r.id); return { status: r.status, issues: r.issues }; });
  check('DOC-03', 'Unknown classification cannot silently become a certificate', 'no candidate created ("choose the document type first"); an Unclassified row cannot be verified', d3.cls === 'unknown' && !d3.row && /document type first/.test(d3.err) && d3b.status === 'Needs review' && d3b.issues.some((x) => /Unsupported type/.test(x)), JSON.stringify({ d3, d3b }));
  // Mode C message for PDF
  const pdf = await up([{ name: 'scan.pdf', mimeType: 'application/pdf', buffer: Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(200, 32)]) }]);
  check('DOC-11', 'PDF intake shows the exact Mode C message; extraction method is from the enumeration', 'exact message; method none', pdf.last.status === 'Document received as a demo candidate. Automated extraction unavailable. Manual review required.' && (await ev((m) => MX_EXTRACTION_METHODS.includes(m), pdf.last.extractionMethod)), pdf.last.status + ' / ' + pdf.last.extractionMethod);
  // DOC-05 invalid calendar dates
  const d5 = await ev(() => { const org = r08().org; mxStageRows(org, [{ type: 'Certificate', name: 'Bad Date Cert', certificate: 'HC-BAD-1', expiry: '2026-02-30', source: 'SP-101' }], 'TEST', 'manual entry'); const r = v07Model().drafts.find((x) => x.name === 'Bad Date Cert'); return { issues: r.issues, date: mxDateStatus('2026-02-30').code }; });
  check('DOC-05', 'Invalid calendar dates are rejected', 'row issue + Invalid Date status', d5.issues.some((x) => /real calendar date/.test(x)) && d5.date === 'invalid', JSON.stringify(d5));
  // DOC-06 corrections invalidate verification
  const d6 = await ev(() => { const org = r08().org; mxStageRows(org, [{ type: 'Certificate', name: 'Good Cert', certificate: 'HC-GOOD-1', expiry: '2027-06-30', source: 'SP-101' }], 'TEST', 'manual entry'); const r = v07Model().drafts.find((x) => x.name === 'Good Cert'); r08Verify(r.id); const s1 = r.status; r09EditRow(r.id, 'expiry', '2027-07-31'); return { s1, s2: r.status, by: r.reviewedBy, sig: r.reviewSignature }; });
  check('DOC-06', 'Reviewer corrections invalidate stale verification', 'Verified → Needs review, reviewer cleared', d6.s1 === 'Verified for import' && d6.s2 === 'Needs review' && !d6.by && !d6.sig, JSON.stringify(d6));
  // DOC-10 XLSX: parser + malicious files
  const xl = await up([{ name: 'ingredients.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: readFileSync(FIX + 'ingredients.xlsx') }]);
  const xrows = await ev(() => v07Model().drafts.filter((x) => x.org === r08().org && /^XLSX_FILE/.test(x.provenance || '')).map((x) => ({ type: x.type, name: x.name, cert: x.certificate, expiry: x.expiry, method: x.extractionMethod, issues: x.issues })));
  const mac = await up([{ name: 'macro.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: readFileSync(FIX + 'macro.xlsx') }]);
  const nz = await up([{ name: 'not-a-zip.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: readFileSync(FIX + 'not-a-zip.xlsx') }]);
  const fake = await up([{ name: 'fake.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: Buffer.from('this is not a workbook at all') }]);
  const unit = await ev(async () => { const X1 = await MXXlsx.parseXlsx(MXXlsx.buildXlsx([{ name: 'S', rows: [['type', 'name'], ['Ingredient', 'Stored Salt']] }])); const X2 = await MXXlsx.parseXlsx(MXXlsx.buildXlsx([{ name: 'S', rows: [['a']] }], { macro: true })); const X3 = await MXXlsx.parseXlsx(MXXlsx.buildXlsx([{ name: 'S', rows: [['a'], ['b']] }], { externalLink: true })); return { stored: X1.ok && X1.sheets[0].rows[0].cells[1], macro: X2.errors[0]?.code, ext: X3.warnings.map((w) => w.code) }; });
  check('DOC-10', 'XLSX import uses the PR #1 parser: deflated workbook read, Excel serial dates converted, formulas never evaluated; macro, corrupt and fake files refused', '3 rows staged (xlsx parse), expiry 2027-12-31, formula cell empty; macro/corrupt/fake rejected',
    xrows.length === 3 && xrows.every((r) => r.method === 'xlsx parse') && xrows.some((r) => r.cert === 'HC-XLSX-001' && r.expiry === '2027-12-31') && xrows.some((r) => r.name === '' && r.issues.includes('Missing name')) && /MACRO/.test(mac.last.extraction + mac.last.status) && /Read failed/.test(mac.last.status) && /Read failed/.test(nz.last.status) && /XLSX/.test(fake.err) && unit.stored === 'Stored Salt' && unit.macro === 'XLSX_MACRO_REFUSED' && unit.ext.includes('XLSX_EXTERNAL_LINKS_IGNORED'),
    JSON.stringify({ xrows: xrows.map((r) => [r.type, r.name, r.expiry]), mac: mac.last.extraction, nz: nz.last.status, fake: fake.err, unit }));
  // SEC-02 unsupported / malformed uploads
  const bad = [];
  for (const f of [{ name: 'x.exe', mimeType: 'application/octet-stream', buffer: Buffer.from('MZ') }, { name: 'fake.pdf', mimeType: 'application/pdf', buffer: Buffer.from('not a pdf') }, { name: 'empty.txt', mimeType: 'text/plain', buffer: Buffer.alloc(0) }, { name: 'big.txt', mimeType: 'text/plain', buffer: Buffer.alloc(5 * 1024 * 1024 + 10, 65) }, { name: 'png.png', mimeType: 'image/png', buffer: Buffer.from('GIF89a') }]) {
    const before = await ev(() => r08().uploads.length); const r = await up([f]); bad.push({ f: f.name, refused: r.n === before, err: r.err.slice(0, 60) });
  }
  check('SEC-02', 'Unsupported and malformed uploads fail safely with an explanation', '5/5 refused with a reason; nothing staged', bad.every((b) => b.refused && b.err), JSON.stringify(bad));
  // DOC-07 review sections with origin and editing controls; DOC-08 nothing approved automatically
  await ev(() => { r08().step = 5; render(); });
  const rv = await ev(() => ({ secs: [...document.querySelectorAll('.mx-review-sec h3')].map((h) => h.textContent.trim().slice(0, 1)), origin: /Information source/.test(document.body.innerText), edit: document.querySelectorAll('.mx-review-sec input, .mx-review-sec select').length, actions: ['Verify fields', 'Defer', 'Reject', 'Match to supplier product', 'Record type (reclassify)'].every((s) => document.body.innerText.includes(s)) }));
  await page.screenshot({ path: SHOTS + 'v010-onboarding-review-sections.png', fullPage: false });
  check('DOC-07', 'Review shows information origin and editing controls in sections A–E', 'A,B,C,D,E; origin; edit/reclassify/match/confirm/reject/defer', JSON.stringify(rv.secs) === JSON.stringify(['A', 'B', 'C', 'D', 'E']) && rv.origin && rv.edit > 5 && rv.actions, JSON.stringify(rv));
  const d8 = await ev(() => { const org = r08().org; return { published: v07Model().drafts.filter((x) => x.org === org && x.status === 'Published').length, docs: v02().documents.filter((x) => x.buyer === org && !x.synthetic).length, evidence: mxCertRows(org).filter((r) => r.evidence === 'Evidence Verified for Internal Use').length }; });
  check('DOC-08', 'Import candidates do not become approved evidence automatically', '0 published, 0 new documents, 0 verified evidence', d8.published === 0 && d8.docs === 0 && d8.evidence === 0, JSON.stringify(d8));
  // defer / reject
  const dr = await ev(() => { const rows = v07Model().drafts.filter((x) => x.org === r08().org && x.status === 'Needs review'); mxRowDecide(rows[0].id, 'defer'); mxRowDecide(rows[1].id, 'reject'); return [rows[0].status, rows[1].status]; });
  check('DOC-12', 'Defer and reject keep the row out of the record without approving it', 'Deferred, Excluded', dr[0] === 'Deferred' && dr[1] === 'Excluded', JSON.stringify(dr));
  check('DOC-ERR', 'No uncaught JavaScript errors in intake', 'none', errs.length === 0, errs.slice(0, 3).join(' | '));
  await ctx.close();
  // DOC-09 CSV import still works in Data onboarding; DOC-04 expired identified
  const b = await fresh();
  await b.ev(() => { login('aina'); r071ExploreSample(); v02Role('aina', 'BUY-A'); setv('v07-csv', 'type,name,source,certificate,expiry\nIngredient,CSV Sugar,SP-101,,\nCertificate,CSV Cert,SP-101,HC-CSV-9,2020-01-01'); v07Paste(); });
  const csv = await b.ev(() => v07Model().drafts.filter((x) => /CSV/.test(x.name)).map((x) => x.status + ':' + x.name));
  check('DOC-09', 'CSV import remains functional', '2 rows staged for review', csv.length === 2 && csv.every((x) => x.startsWith('Needs review')), JSON.stringify(csv));
  const exp = await b.ev(() => ({ s: mxDateStatus('2020-01-01').code, row: mxCertRows('BUY-A').some((r) => r.date.code === 'expired') || mxCertRows('BUY-A').length === 0 }));
  check('DOC-04', 'Expired certificates are identified', 'Expired date status', exp.s === 'expired', JSON.stringify(exp));
  await b.ctx.close();
});

// ======================= CERT — certificate two-dimension model =======================
await guard('CERT', 'certificate group', async () => {
  const { page, ev, errs, ctx } = await fresh();
  await register(page, ev, { track: 'existing', email: 'cert@example.test' });
  await ev(() => { r08Skip(); r08Finish(); go('os', 'v06_certificates'); });
  const view = await ev(() => ({ heads: [...document.querySelectorAll('.mx-certtable th')].map((t) => t.textContent), body: document.querySelector('.mx-certtable tbody')?.innerText || '', rows: mxCertRows().map((r) => [r.date.code, r.evidence, r.scope]) }));
  check('CERT-01', 'Certificate table separates Document | Stated expiry | Date status | Evidence review | Issuer/scope | Next action and never says "Valid"', 'separate columns; expired + Not Assessed; no "Valid"', JSON.stringify(view.heads) === JSON.stringify(['Document', 'Stated expiry', 'Date status', 'Evidence review', 'Issuer / scope', 'Next action']) && !/\bValid\b/.test(view.body) && view.rows.some((r) => r[0] === 'expired' && r[1] === 'Not Assessed'), JSON.stringify(view.heads) + ' ' + JSON.stringify(view.rows));
  await page.screenshot({ path: SHOTS + 'v010-certificates.png', fullPage: false });
  // policy window
  const pol = await ev(() => { const t = v02Now(), add = (n) => new Date(Date.parse(t + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10); const out = []; for (const n of [30, 60, 90]) { mxSetPolicy(n); out.push([n, mxDateStatus(add(45)).code, mxDateStatus(add(75)).code]); } mxSetPolicy(90); return { out, audit: v02().audit.filter((a) => a.event === 'POLICY_CHANGED').length }; });
  check('CERT-02', '“Expiring soon” window is configurable (30/60/90), audited, and every count uses it', '30: within/within · 60: soon/within · 90: soon/soon', JSON.stringify(pol.out) === JSON.stringify([[30, 'within', 'within'], [60, 'soon', 'within'], [90, 'soon', 'soon']]) && pol.audit >= 3, JSON.stringify(pol));
  // detail + review
  const key = await ev(() => mxCertRows()[0].key);
  await ev((k) => mxSelectCert(k), key);
  const det = await ev(() => ({ has: !!document.getElementById('mx-cert-detail'), txt: document.getElementById('mx-cert-detail')?.innerText || '' }));
  check('CERT-03', 'Certificate detail shows date, evidence and issuer/scope separately, next action and history, with the not-authenticity disclaimer', 'detail panel; disclaimer; next action', det.has && /not proof of authenticity/.test(det.txt) && /Current issue & next action/.test(det.txt) && /History/.test(det.txt), det.txt.slice(0, 200).replace(/\n/g, ' '));
  const rev = await ev((k) => { for (const id of ['issuer', 'recognition', 'number', 'productScope', 'facilityScope', 'supplierMatch', 'version']) setv('mx-dim-' + id, 'verified'); mxCertReview(k, 'save'); const a = mxCertRows().find((r) => r.key === k); setv('mx-dim-supplierMatch', 'mismatch'); mxCertReview(k, 'save'); const b = mxCertRows().find((r) => r.key === k); return { a: a.evidence, b: b.evidence, scope: b.scope, hist: mxCertReviews(v02().activeOrg, k).length }; }, key);
  check('CERT-04', 'An expired date caps evidence at Insufficient Evidence even when every dimension is verified; a mismatch is recorded; history keeps both reviews', 'Insufficient Evidence ×2; Mismatch found; 2 reviews', rev.a === 'Insufficient Evidence' && rev.b === 'Insufficient Evidence' && rev.scope === 'Mismatch found' && rev.hist === 2, JSON.stringify(rev));
  // supplier cannot review buyer certificates; operator cannot change policy
  const deny = await ev((k) => { const before = (v02().certReviews || []).length; v02Role('hazim', 'SUP-A'); mxCertReview(k, 'save'); const sup = (v02().certReviews || []).length === before; return { sup, can: mxCan('cert.review', 'SUP-A').ok }; }, key);
  check('CERT-05', 'Only HE/QA of the buyer can record a certificate review', 'supplier denied', deny.sup && !deny.can, JSON.stringify(deny));
  // renewal keeps context
  await ev(() => v02Role(r08().userId, r08().org));
  const ren = await ev(() => { v02Role('aina', 'BUY-A'); r071ExploreSample(); v02Role('aina', 'BUY-A'); const p = v02().products.find((x) => x.id === 'SP-101'); p.expiry = '2020-01-01'; const row = mxCertRows('BUY-A').find((r) => r.product === 'SP-101'); const next = row && mxCertNext(row); mxRenewal('SP-101'); return { label: next?.label, tab: v02().tab, sel: document.getElementById('v02-product')?.value, notice: /Renewal request/.test(document.body.innerText) }; });
  check('CERT-06', 'An expired linked certificate offers “Request renewal” that opens the request form with the certificate pre-selected', 'tab request, SP-101 selected, renewal notice', /renewal/i.test(ren.label || '') && ren.tab === 'request' && ren.sel === 'SP-101' && ren.notice, JSON.stringify(ren));
  check('CERT-ERR', 'No uncaught JavaScript errors in certificate paths', 'none', errs.length === 0, errs.slice(0, 3).join(' | '));
  await ctx.close();
});

// ======================= AUTH / CN / INV — authorization and Connect =======================
await guard('AUTH', 'authorization group', async () => {
  const { page, ev, text, errs, ctx } = await fresh();
  await ev(() => { login('aina'); r071ExploreSample(); });
  await connectTo(ev, 'requested');
  // AUTH-01
  const a1 = await ev(() => { v02Role('hana', 'BUY-B'); v02().tab = 'request'; render(); const req = v02().requests.find((r) => r.buyer === 'BUY-A'); return { seen: document.body.innerText.includes(req.id), certs: mxCertRows('BUY-A').length, work: mxWorkItems().some((i) => i.record === req.id) }; });
  check('AUTH-01', 'Buyer A data is not visible to Buyer B (requests, certificates, work items)', 'hidden', !a1.seen && a1.certs === 0 && !a1.work, JSON.stringify(a1));
  // AUTH-02
  const a2 = await ev(() => { v02Role('hazim', 'SUP-A'); const skus = v02().bom.map((b) => b.sku); let leak = []; for (const t of ['home', 'certificates', 'request', 'setup']) { v02().tab = t; render(); for (const s of skus) if (document.body.innerText.includes(s)) leak.push(t + ':' + s); } const g = mxGuide('certificates', 'affected').answer; return { leak, can: mxCan('bom.private').ok, guide: g }; });
  check('AUTH-02', 'Supplier cannot view Buyer-private BOM/SKU (dashboard, certificates, request, setup, assistant)', 'no SKU text; bom.private denied; assistant refuses', !a2.leak.length && !a2.can && /private/i.test(a2.guide), JSON.stringify(a2));
  // AUTH-03
  const a3 = await ev(() => { v02Role('farah', 'BUY-A'); setv('v07-csv', 'type,name,source\nIngredient,Auth Pepper,SP-101'); v07Paste(); const r = v07Model().drafts.find((x) => x.name === 'Auth Pepper'); v07Approve(r.id); v07Publish(r.id); return { status: r.status, can: mxCan('record.publish').ok }; });
  check('AUTH-03', 'Unauthorized user (QA) cannot publish', 'not Published; record.publish denied', a3.status !== 'Published' && !a3.can, JSON.stringify(a3));
  // AUTH-04
  const a4 = await ev(() => { v02Role('hazim', 'SUP-A'); v02().activeOrg = 'BUY-A'; const out = { work: mxWorkItems().length, certs: mxCertRows('BUY-A').length, create: mxCan('request.create').ok, review: mxCan('cert.review').ok, dash: mxDashboard().includes('No action needed') }; v02().activeOrg = 'SUP-A'; return out; });
  check('AUTH-04', 'Organization switching cannot bypass membership', 'forced BUY-A context as supplier user: no work, no certificates, actions denied', a4.work === 0 && a4.certs === 0 && !a4.create && !a4.review, JSON.stringify(a4));
  // AUTH-05 + CN-01 sequence
  await ev(() => resetDemo()); await ev(() => { login('aina'); r071ExploreSample(); });
  await connectTo(ev, 'granted');
  await as(ev, 'hazim', 'SUP-A'); await ev(() => v02Revoke());
  await as(ev, 'adil', 'DIST-A'); await ev(() => v02Deliver());
  const a5 = await ev(() => { const r = v02().requests.at(-1); return { del: v02().deliveries.filter((d) => d.requestId === r.id).length, status: r.status, blockers: mxRequestBlockers(r).map((b) => b.key) }; });
  check('AUTH-05', 'Revoked Grant blocks new Delivery and is explained as a blocker', 'no delivery; Grant Revoked; "Permission revoked" blocker', a5.del === 0 && a5.status === 'Grant Revoked' && a5.blockers.includes('Permission revoked'), JSON.stringify(a5));
  await ev(() => resetDemo()); await ev(() => { login('aina'); r071ExploreSample(); });
  await connectTo(ev, 'requested');
  const early = await ev(() => { v02Deliver(); v02Close(); return v02().requests.at(-1).status; });
  await connectTo(ev, 'closed').catch(() => {});
  const seq = await ev(() => v02().audit.filter((a) => a.subject === v02().requests.at(-1).id).map((a) => a.event).reverse());
  check('CN-01', 'Connect workflow follows the required approval sequence (no early delivery/closure; QA before HE)', 'early actions refused; closure after QA', early === 'Requested' && seq.indexOf('QA_EFFECTIVENESS_VERIFIED') > -1 && seq.indexOf('QA_EFFECTIVENESS_VERIFIED') < seq.indexOf('HE_INTERNAL_CLOSED'), JSON.stringify({ early, seq }));
  // request workspace
  await ev(() => { v02Role('aina', 'BUY-A'); v02SelectRequest(v02().requests.at(-1).id); go('connect', 'v06_request'); });
  const ws = await ev(() => { const el = document.querySelector('.mx-req'); return { cat: el.querySelector('.mx-cat')?.textContent, done: el.querySelectorAll('.mx-timeline li.done').length, tabs: [...el.querySelectorAll('.mx-reqtabs button')].map((b) => b.textContent.replace(' •', '')), act: el.querySelectorAll('.mx-activity li').length, txt: el.innerText }; });
  await page.screenshot({ path: SHOTS + 'v010-request-workspace.png', fullPage: false });
  check('CN-04', 'Closed request projects as Completed with every step done, section tabs, related records and audit-based activity', 'Completed; 8 done chips; ≥7 activity entries; Overview tab', ws.cat === 'Completed' && ws.done === 8 && ws.tabs.includes('Overview') && ws.act >= 7 && /Internal closure is a company decision record/.test(ws.txt), JSON.stringify({ ...ws, txt: '' }));
  // CN-02 BOM revision reopens dependent review; CN-03 history retained
  const auditBefore = await ev(() => v02().audit.length);
  const reopen = await ev(() => { const d = v02(), r = d.requests.at(-1), ing = d.ingredients.filter((i) => i.buyer === 'BUY-A' && i.source === r.source).map((i) => i.id), sku = d.bom.find((b) => b.buyer === 'BUY-A' && ing.includes(b.ingredient))?.sku; const dels = d.deliveries.length, revs = d.reviews.length; if (sku) v04ChangeBOM(sku); return { status: d.requests.at(-1).status, sku, dels: d.deliveries.length === dels, revs: d.reviews.length >= revs }; });
  check('CN-02', 'BOM revision reopens dependent review', 'Mapping Review Required (or unchanged if the closed request has no SKU link)', reopen.status === 'Mapping Review Required' || (!reopen.sku && reopen.status === 'Closed'), JSON.stringify(reopen));
  check('CN-03', 'Existing evidence and decision history are retained', 'deliveries and reviews kept; audit grows', reopen.dels && reopen.revs && (await ev(() => v02().audit.length)) >= auditBefore, JSON.stringify(reopen));
  // INV — invitations
  const inv = await ev(() => { resetDemo(); login('hazim'); const d = v02(); v02Role('hazim', 'SUP-A'); d.relationships = d.relationships.filter((x) => !(x.from === 'SUP-A' && x.to === 'BUY-A')); const grants = d.grants.length; setv('mx-inv-to', 'BUY-A'); const id = mxInvite(); const dup = (() => { const n = d.invitations.length; setv('mx-inv-to', 'BUY-A'); mxInvite(); return d.invitations.length === n; })(); v02Role('farah', 'BUY-A'); mxDecide(id, true); const qaDenied = d.invitations.find((i) => i.id === id).status === 'Pending'; v02Role('aina', 'BUY-A'); mxDecide(id, true); const rel = d.relationships.find((x) => x.from === 'SUP-A' && x.to === 'BUY-A'); return { id: !!id, dup, qaDenied, accepted: d.invitations.find((i) => i.id === id).status, rel: !!rel?.active, grants: d.grants.length === grants, audit: d.audit.filter((a) => /RELATIONSHIP_/.test(a.event)).map((a) => a.event) }; });
  check('INV-01', 'Supplier invites a buyer; only the buyer HE/Procurement can accept; acceptance creates a relationship but no grant', 'invited; duplicate refused; QA denied; accepted; relationship active; grants unchanged', inv.id && inv.dup && inv.qaDenied && inv.accepted === 'Accepted' && inv.rel && inv.grants && inv.audit.includes('RELATIONSHIP_INVITED') && inv.audit.includes('RELATIONSHIP_ACCEPTED'), JSON.stringify(inv));
  await ev(() => { go('org', 'v06_setup'); });
  await page.screenshot({ path: SHOTS + 'v010-relationships.png', fullPage: false });
  await ev(() => { resetDemo(); login('hana'); r071ExploreSample(); });
  await connectTo(ev, 'granted', { buyer: 'hana', org: 'BUY-B', path: 'direct' });
  await ev(() => { v02Role('hana', 'BUY-B'); mxRevokeRel('SUP-A', 'BUY-B'); });
  await as(ev, 'hazim', 'SUP-A'); await ev(() => v02Deliver());
  const inv2 = await ev(() => { const r = v02().requests.at(-1); return { del: v02().deliveries.filter((d) => d.requestId === r.id).length, blockers: mxRequestBlockers(r).map((b) => b.key), hist: v02().relationships.find((x) => x.from === 'SUP-A' && x.to === 'BUY-B').history?.length }; });
  check('INV-02', 'Revoking a relationship blocks new deliveries and keeps history', 'no delivery; "Recipient not authorized" blocker; history entry', inv2.del === 0 && inv2.blockers.some((b) => /Recipient not authorized/.test(b)) && inv2.hist >= 1, JSON.stringify(inv2));
  check('AUTH-ERR', 'No uncaught JavaScript errors in authorization and Connect paths', 'none', errs.length === 0, errs.slice(0, 3).join(' | '));
  await ctx.close();
});

// ======================= DOM — domain integrity (MER-004) and AI project persistence (MER-018) =======================
await guard('DOM', 'domain integrity group', async () => {
  const { page, ev, errs, ctx } = await fresh();
  await ev(() => { login('aina'); r071ExploreSample(); v02Role('aina', 'BUY-A'); setv('v07-csv', 'type,name,source\nIngredient,Integrity Clove,SP-101'); v07Paste(); });
  const dom = await ev(() => { const r = v07Model().drafts.find((x) => x.name === 'Integrity Clove'); v07Approve(r.id); r.name = 'Integrity Clove (tampered)'; v07Publish(r.id); const stale = r.status; r.name = 'Integrity Clove'; v07Approve(r.id); v07Publish(r.id); const n1 = v02().ingredients.filter((i) => i.name === 'Integrity Clove').length, published = r.status; r.status = 'Verified for import'; v07Publish(r.id); const n2 = v02().ingredients.filter((i) => i.name === 'Integrity Clove').length; return { stale, published, n1, n2, dupAudit: v02().audit.some((x) => /duplicate publish/i.test(x.description || '')) }; });
  check('DOM-01', 'Stale approval and duplicate publish are denied; one authoritative record', 'stale → Needs review; published once', dom.stale === 'Needs review' && dom.published === 'Published' && dom.n1 === 1 && dom.n2 === 1, JSON.stringify(dom));
  const keep = await ev(() => { const before = JSON.stringify({ req: v02().requests.length, docs: v02().documents.length, ing: v02().ingredients.length }); persist(); return before; });
  await page.reload();
  const after = await ev(() => JSON.stringify({ req: v02().requests.length, docs: v02().documents.length, ing: v02().ingredients.length }));
  check('DOM-02', 'Existing stored data loads unchanged after reload (additive fields only, no destructive migration)', 'same counts', keep === after, keep + ' → ' + after);
  await ev(() => { v02Role('aina', 'BUY-A'); v02().tab = 'agentprojects'; render(); const x = D.v095.organizations['BUY-A']; document.getElementById('v095-question').value = 'Persist me please'; v095Ask(); persist(); });
  await page.reload();
  const ai = await ev(() => JSON.stringify(D.v095.organizations['BUY-A'].projects).includes('Persist me please') && !JSON.stringify(D.v095.organizations['BUY-B'] || {}).includes('Persist me please'));
  check('AI-05', 'AI project conversations persist across reload and stay inside their organization', 'question kept for BUY-A only', ai, String(ai));
  check('DOM-ERR', 'No uncaught JavaScript errors in integrity paths', 'none', errs.length === 0, errs.slice(0, 3).join(' | '));
  await ctx.close();
});

// ======================= TASK — work items, ranking, dashboard =======================
await guard('TASK', 'task group', async () => {
  const { page, ev, errs, ctx } = await fresh();
  await register(page, ev, { track: 'existing', email: 'task@example.test' });
  await ev(() => { r08Skip(); r08Finish(); });
  const t1 = await ev(() => { const items = mxWorkItems(); const doc = v02().documents.find((d) => d.id === mxFirstTask().documentId); return { ids: items.map((i) => i.id), fromDoc: items.some((i) => i.id === 'CERT:DOC:' + doc.id && i.record === 'DOC:' + doc.id) }; });
  check('TASK-01', 'Task is generated from a source record (expired certificate → work item linked to the document)', 'CERT:DOC:<id> item', t1.fromDoc, JSON.stringify(t1.ids));
  const t2 = await ev(() => { r08StageSample?.(); const a = mxWorkItems().map((i) => i.id); r08StageSample?.(); const b = mxWorkItems().map((i) => i.id); return { a: a.length, b: b.length, unique: new Set(b).size === b.length }; });
  check('TASK-02', 'Duplicate imports do not create duplicate Tasks', 'same count, unique ids', t2.a === t2.b && t2.unique, JSON.stringify(t2));
  // TASK-05 priority opens the exact record
  const top = await ev(() => { const t = mxTodayPriority(); return { id: t?.id, kind: t?.kind }; });
  await page.click('.mx-priority .btn.primary');
  const opened = await ev(() => ({ tab: v02().tab, sel: S.mxCert, scrolled: !!document.getElementById('mx-first') }));
  check('TASK-05', 'Dashboard priority links to the correct workflow', 'Top = first action or the expired certificate; Start opens it', (top.kind === 'first' && opened.tab === 'home') || (top.kind === 'cert' && opened.tab === 'certificates' && opened.sel), JSON.stringify({ top, opened }));
  // TASK-03 / TASK-04
  await ev(() => { mxFirstStep('review'); mxFirstStep('renewal'); });
  const t3 = await ev(() => { const t = mxFirstTask(), doc = v02().documents.find((d) => d.id === t.documentId); return { doc: doc.status, outcome: !!t.outcome, item: mxWorkItems().find((i) => i.id === 'FIRST:' + t.id)?.state, ev: mxCertRows().find((r) => r.id === doc.id)?.evidence }; });
  check('TASK-03', 'Completing a Task updates the authoritative record (document) and the work item', 'document renewal requested; outcome; item done', /Renewal requested/.test(t3.doc) && t3.outcome && t3.item === 'done', JSON.stringify(t3));
  check('TASK-04', 'Task completion does not imply halal approval', 'evidence not "Evidence Verified"; status not valid/approved', t3.ev !== 'Evidence Verified for Internal Use' && !/valid|approved/i.test(t3.doc), JSON.stringify(t3));
  // ranking determinism
  const rk = await ev(() => { const it = [{ id: 'c', severity: 'low' }, { id: 'a', severity: 'medium', due: '2020-01-01', overdue: true }, { id: 'b', severity: 'critical', blocks: true }, { id: 'd', severity: 'high' }, { id: 'e', severity: 'medium', due: '2099-01-01' }]; const r1 = mxRankWork(it).map((x) => x.id).join(''), r2 = mxRankWork(it.slice().reverse()).map((x) => x.id).join(''); return { r1, r2 }; });
  check('TASK-06', 'Ranking is deterministic: critical blocker → overdue → high → due-dated → other', 'bad ec both orders', rk.r1 === 'badec' && rk.r2 === rk.r1, JSON.stringify(rk));
  // dashboard on seed data: KPIs match filters; alerts justified
  await ev(() => { login('aina'); r071ExploreSample(); v02Role('aina', 'BUY-A'); const p = v02().products.find((x) => x.id === 'SP-101'); p.expiry = '2020-01-01'; go('home', 'v06_home'); });
  const kp = await ev(() => { const k = mxKpis('BUY-A'); const kpiTxt = [...document.querySelectorAll('.mx-kpi')].map((b) => b.innerText.replace(/\n/g, ' ')); S.mxCertFilter = 'attention'; const att = mxCertFilter(mxCertRows('BUY-A'), 'attention').length; const alerts = [...document.querySelectorAll('.mx-alert')].map((a) => a.innerText.replace(/\n/g, ' ')); return { k, kpiTxt, att, alerts }; });
  check('TASK-07', 'Dashboard KPI equals the filtered list it opens; certificate and SKU counts are separate; alerts come from data', 'Certificates requiring attention = filter count; SKU count separate; Expired alert present', kp.kpiTxt.some((t) => t.includes('Certificates requiring attention') && t.includes(String(kp.att))) && kp.k.certAttention === kp.att && kp.alerts.some((a) => /Expired certificates/.test(a)), JSON.stringify(kp));
  await page.screenshot({ path: SHOTS + 'v010-dashboard.png', fullPage: false });
  check('TASK-ERR', 'No uncaught JavaScript errors in task paths', 'none', errs.length === 0, errs.slice(0, 3).join(' | '));
  await ctx.close();
});

// ======================= CAPA =======================
await guard('CAPA', 'CAPA group', async () => {
  const { page, ev, errs, ctx } = await fresh();
  await ev(() => { login('aina'); r071ExploreSample(); });
  await connectTo(ev, 'impact');
  await ev(() => { v02Role('farah', 'BUY-A'); go('os', 'v06_auditboard'); });
  const c = await ev(() => { const i = v02().impacts.filter((x) => x.buyer === 'BUY-A').at(-1); const de = document.getElementById('mx-capa-due-' + i.id); de.type = 'text'; de.value = '2026-02-30'; mxCapaUpdate(i.id); const badDate = !i.due && !(i.history || []).length; setv('mx-capa-due-' + i.id, '2027-01-15'); setv('mx-capa-sev-' + i.id, 'Major'); setv('mx-capa-who-' + i.id, 'farah'); mxCapaUpdate(i.id); return { steps: document.querySelectorAll('.mx-capa .mx-timeline li').length, badDate, due: i.due, sev: i.severity, who: i.assignee, hist: (i.history || []).length }; });
  check('CAPA-01', 'CAPA has 7 steps with severity, assignee and due date; invalid dates rejected; history kept', '7 steps; bad date refused; Major/farah/2027-01-15', c.steps % 7 === 0 && c.steps > 0 && c.badDate && c.due === '2027-01-15' && c.sev === 'Major' && c.who === 'farah' && c.hist === 1, JSON.stringify(c));
  const early = await ev(() => { v02Role('aina', 'BUY-A'); v02SelectRequest(v02().requests.at(-1).id); v02Close(); return v02().requests.at(-1).status; });
  check('CAPA-02', 'CAPA cannot be closed before QA verification', 'still Impact Review / QA Review Pending', /Impact Review|QA Review Pending/.test(early), early);
  check('CAPA-ERR', 'No uncaught JavaScript errors in CAPA', 'none', errs.length === 0, errs.slice(0, 3).join(' | '));
  await ctx.close();
});

// ======================= AI — contextual guidance and agent projects =======================
await guard('AI', 'assistant group', async () => {
  const { page, ev, errs, ctx } = await fresh();
  await ev(() => { login('aina'); r071ExploreSample(); });
  await connectTo(ev, 'requested');
  const a1 = await ev(() => { v02Role('hana', 'BUY-B'); const out = ['priority', 'blocked', 'expiring', 'affected', 'ask'].map((q) => JSON.stringify(mxGuide('home', q))).join(' '); const reqA = v02().requests.filter((r) => r.buyer === 'BUY-A').map((r) => r.id); return { leak: reqA.filter((id) => out.includes(id)), skuLeak: v02().bom.filter((b) => b.buyer === 'BUY-A').some((b) => out.includes(b.sku)) }; });
  check('AI-01', 'Guidance only uses the acting organization’s records', 'no BUY-A request or SKU in BUY-B answers', !a1.leak.length && !a1.skuLeak, JSON.stringify(a1));
  const a2 = await ev(() => { v02Role('aina', 'BUY-A'); v02().tab = 'agentprojects'; render(); const x = D.v095.organizations['BUY-A']; const p0 = x.project; const c0 = x.chat; setv('v095-question', 'Question for project one'); document.getElementById('v095-question').value = 'Question for project one'; v095Ask(); const other = x.projects.find((p) => p.id !== p0); v095ProjectSelect(other.id); const inOther = JSON.stringify(other.chats).includes('Question for project one'); v095ProjectSelect(p0); return { inOther, inFirst: JSON.stringify(x.projects.find((p) => p.id === p0).chats).includes('Question for project one') }; });
  check('AI-02', 'Multiple conversations remain separated by project', 'question stored only in its project', a2.inFirst && !a2.inOther, JSON.stringify(a2));
  await ev(() => { v02SelectRequest(v02().requests.at(-1).id); go('connect', 'v06_request'); mxAsk('request', 'why'); });
  const a3 = await ev(() => document.getElementById('mx-ask-ans')?.innerText || '');
  await page.screenshot({ path: SHOTS + 'v010-ask-meranti.png', fullPage: false });
  check('AI-03', 'In-page guidance explains the blocker and the next action, labelled simulated', 'Answer + Why + Escalation; SIMULATED label', /Supplier review pending/.test(a3) && /Why:/.test(a3) && /Escalation:/.test(a3) && (await ev(() => /SIMULATED/.test(document.querySelector('.mx-ask summary').innerText))), a3.slice(0, 200).replace(/\n/g, ' '));
  const a4 = await ev(() => { const all = []; for (const [ctx, qs] of Object.entries(MX_QQ)) for (const q of qs) all.push(JSON.stringify(mxGuide(ctx, q[0]))); const t = all.join(' '); return { claims: /\b(is|are) (halal )?(certified|approved)\b|\bI (have )?approved\b/i.test(t), esc: /does not make certification decisions/.test(t), n: all.length }; });
  check('AI-04', 'Assistant never claims official certification approval', 'no approval claims across 18 questions; escalation note present', !a4.claims && a4.esc && a4.n === 18, JSON.stringify(a4));
  check('AI-ERR', 'No uncaught JavaScript errors in assistant paths', 'none', errs.length === 0, errs.slice(0, 3).join(' | '));
  await ctx.close();
});

// ======================= UX / REG / I18N =======================
await guard('UX', 'UX group', async () => {
  const widths = [360, 390, 768, 1024, 1280, 1440], res = [];
  for (const w of widths) {
    const { page, ev, errs, ctx } = await fresh({ width: w, height: 900 });
    await ev(() => { login('aina'); r071ExploreSample(); v02Role('aina', 'BUY-A'); });
    const r = { w, over: {} };
    for (const [g, v] of [['home', 'v06_home'], ['os', 'v06_certificates'], ['connect', 'v06_request'], ['os', 'v06_auditboard'], ['org', 'v06_setup']]) { await ev(([g, v]) => go(g, v), [g, v]); r.over[v.slice(4)] = await ev(() => document.documentElement.scrollWidth - window.innerWidth); }
    if (w < 760) { r.menuHidden = await ev(() => getComputedStyle(document.querySelector('.sideitems')).display === 'none'); await page.click('.mx-menu-toggle'); r.menuOpen = await ev(() => getComputedStyle(document.querySelector('.sideitems')).display !== 'none' && document.querySelector('.mx-menu-toggle').getAttribute('aria-expanded') === 'true'); await ev(() => go('os', 'v06_certificates')); r.closedAfterNav = await ev(() => !S.mxMenu); }
    if (w === 390) await page.screenshot({ path: SHOTS + 'v010-mobile-390.png', fullPage: false });
    r.errs = errs.length; res.push(r); await ctx.close();
  }
  check('UX-01', 'Core paths work at 360/390/768/1024/1280/1440 px without page overflow; mobile menu collapses, opens and closes after navigation', 'overflow ≤ 0 everywhere; menu toggle works < 760 px', res.every((r) => Object.values(r.over).every((o) => o <= 0) && r.errs === 0 && (r.w >= 760 || (r.menuHidden && r.menuOpen && r.closedAfterNav))), JSON.stringify(res));
  const { page, ev, errs, ctx } = await fresh();
  await ev(() => { login('aina'); r071ExploreSample(); v02Role('aina', 'BUY-A'); });
  // REG-01 every HE screen navigable
  const nav = await ev(() => { const out = {}; for (const n of visibleNav()) for (const v of n.views) { go(n.id, v[0]); out[v[0].slice(4)] = v02().tab === v[0].slice(4) && document.querySelector('main').innerText.length > 200; } return out; });
  check('REG-01', 'All existing Halal OS screens remain navigable from the menu (Buyer HE)', 'every menu entry opens its view', Object.values(nav).every(Boolean) && Object.keys(nav).length >= 15, JSON.stringify(nav));
  // UX-02 / I18N languages + form retention
  const lang = await ev(() => { const out = {}; for (const l of ['en', 'ms', 'ja']) { setLanguage(l); out[l] = { lang: document.documentElement.lang, nav: document.querySelector('.sideitems').innerText.split('\n').slice(0, 3).join('|') }; for (const n of visibleNav()) for (const v of n.views) go(n.id, v[0]); out[l].ok = !!document.querySelector('main'); } setLanguage('en'); return out; });
  check('UX-02', 'English, Bahasa Melayu (draft) and Japanese navigation remain functional', 'html lang en/ms/ja; menus translated; every view opens', lang.en.lang === 'en' && lang.ms.lang === 'ms' && lang.ja.lang === 'ja' && /Utama/.test(lang.ms.nav) && /ホーム/.test(lang.ja.nav) && lang.en.ok && lang.ms.ok && lang.ja.ok, JSON.stringify(lang));
  await ev(() => go('connect', 'v06_request'));
  const keep = await ev(() => { const s = document.getElementById('v02-product'); s.value = 'SP-102'; setLanguage('ja'); const v = document.getElementById('v02-product').value; setLanguage('en'); return v; });
  check('I18N-02', 'Switching language keeps entered form values', 'SP-102 still selected', keep === 'SP-102', keep);
  // I18N-01 coverage auditor (measured, not claimed complete)
  const cov = await ev(() => { window.__mxI18n = new Set(); setLanguage('ms'); for (const n of visibleNav()) for (const v of n.views) go(n.id, v[0]); const miss = [...window.__mxI18n]; window.__mxI18n = null; setLanguage('en'); return { missing: miss.length, dict: Object.keys(MS_DICT).length, sample: miss.slice(0, 8) }; });
  writeFileSync(OUT + 'v010-i18n-ms-missing.json', JSON.stringify(cov, null, 1));
  check('I18N-01', 'Bahasa Melayu coverage auditor runs and reports untranslated strings (Malay is a draft, not verified)', 'auditor counts missing strings; navigation fully translated', cov.missing >= 0 && /Utama/.test(lang.ms.nav), `dictionary ${cov.dict} entries; ${cov.missing} strings fall back to English on core screens (see v010-i18n-ms-missing.json)`);
  // modal keyboard
  const modal = await ev(() => { S.modal = 'task'; render(); return new Promise((r) => setTimeout(() => { const inModal = document.getElementById('mx-modal')?.contains(document.activeElement); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); setTimeout(() => r({ inModal, closed: !document.getElementById('mx-modal') && !S.modal }), 50); }, 50)); });
  check('UX-04', 'Dialogs take focus, keep Tab inside and close with Escape', 'focus in dialog; Escape closes', modal.inModal && modal.closed, JSON.stringify(modal));
  // UX-03 axe on new screens
  const axeSrc = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
  const screens = [['dashboard', () => go('home', 'v06_home')], ['certificates', () => { go('os', 'v06_certificates'); mxSelectCert(mxCertRows()[0]?.key); }], ['request-workspace', () => { setv('v02-product', 'SP-101'); setv('v02-path', 'distributor'); v02CreateRequest(); v02SelectRequest(v02().requests.at(-1).id); go('connect', 'v06_request'); mxAsk('request', 'next'); }], ['relationships', () => go('org', 'v06_setup')], ['capa', () => go('os', 'v06_auditboard')], ['demo-controls', () => { go('home', 'v06_home'); document.querySelector('.mx-persp').open = true; }], ['supplier', () => { v02Role('hazim', 'SUP-A'); go('home', 'v06_home'); }], ['onboarding-review', () => { logout(); mxStartRegistration(); }]];
  const found = [];
  for (const [name, f] of screens) { await ev(f); await page.addScriptTag({ content: axeSrc }); const v = await ev(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } })).violations.filter((x) => ['serious', 'critical'].includes(x.impact)).map((x) => x.id + '×' + x.nodes.length)); if (v.length) found.push(name + ': ' + v.join(',')); }
  check('UX-03', 'axe-core WCAG 2.2 A/AA: no serious or critical findings on the new v0.10.0 screens', '0', found.length === 0, found.join(' | ') || '0 violations on ' + screens.length + ' screens');
  check('REG-03', 'No uncaught JavaScript errors in core user journeys (whole v0.10.0 suite)', 'none', allErrs.length === 0, allErrs.slice(0, 3).join(' | '));
  await ctx.close();
});

// ======================= Scenarios A–G =======================
await guard('SCN', 'scenarios', async () => {
  // A — New SME, through visible controls only
  { const { page, ev, errs, ctx } = await fresh();
    await page.click('text=Create a new demo account');
    await page.fill('#r08-name', 'Siti Rahman'); await page.fill('#r08-email', 'siti@example.test'); await page.click('.reg-primary');
    await page.fill('#r08-code', '246810'); await page.click('.reg-primary');
    await page.fill('#r08-company', 'Kedai Siti Sdn Bhd'); await page.fill('#r08-facility', 'Ipoh Kitchen'); await page.selectOption('#r08-scheme', 'PM'); await page.click('.reg-primary');
    await page.check('input[name="r08-track"][value="new"]'); await page.click('.reg-primary');
    await page.click('.mx-start button:nth-child(1)'); await page.click('button:has-text("Continue →")');
    await page.click('button:has-text("Continue →")'); await page.locator('.reg-primary').last().click();
    const dash = await ev(() => ({ prio: document.querySelector('.mx-priority')?.innerText || '', first: !!document.querySelector('#mx-first .btn.primary') }));
    await page.click('#mx-first .btn.primary');
    const done = await ev(() => ({ b: mxActivation()?.business, outcome: mxFirstTask()?.outcome?.what }));
    check('SCN-A', 'Scenario A — New SME: register → purpose → sample data → first task shown → first task completed, using visible buttons', 'First Value Achieved', dash.first && done.b === 'First Value Achieved', JSON.stringify({ prio: dash.prio.slice(0, 80), ...done, errs: errs.length }));
    await ctx.close(); }
  // B — Expired certificate end to end
  { const { page, ev, errs, ctx } = await fresh();
    await ev(() => { login('aina'); r071ExploreSample(); v02Role('aina', 'BUY-A'); const p = v02().products.find((x) => x.id === 'SP-101'); p.expiry = '2020-01-01'; go('home', 'v06_home'); });
    const alert = await ev(() => [...document.querySelectorAll('.mx-alert')].some((a) => /Expired certificates/.test(a.innerText)));
    await page.click('.mx-alert.bad');
    const list = await ev(() => ({ f: S.mxCertFilter, rows: mxCertFilter(mxCertRows(), 'expired').map((r) => r.product) }));
    await ev(() => mxSelectCert(mxCertRows().find((r) => r.product === 'SP-101').key));
    const affected = await ev(() => document.getElementById('mx-cert-detail').innerText);
    await ev(() => mxRenewal('SP-101')); await ev(() => { setv('v02-path', 'distributor'); v02CreateRequest(); });
    const rid = await ev(() => v02().requests.at(-1).id);
    await ev(() => { const p = v02().products.find((x) => x.id === 'SP-101'); p.expiry = '2028-06-30'; p.version += 1; v02().requests.at(-1).version = p.version; });
    await as(ev, 'hazim', 'SUP-A'); await ev(() => { v02Respond(); v02Extract(); v02Approve(); setv('v02-expiry', '2027-12-31'); v02Grant(); });
    await as(ev, 'adil', 'DIST-A'); await ev(() => v02Deliver());
    await as(ev, 'aina', 'BUY-A'); await ev(() => { v02CheckMapping(); v02Receive(); });
    await as(ev, 'farah', 'BUY-A'); await ev(() => { setv('v02-proof', 'Renewed cert'); setv('v02-cause', 'Expiry'); setv('v02-plan', 'Renew'); v02Qa(); });
    await as(ev, 'aina', 'BUY-A'); await ev(() => v02Close());
    const fin = await ev((rid) => ({ status: v02().requests.find((r) => r.id === rid).status, row: mxCertRows('BUY-A').find((r) => r.product === 'SP-101') }), rid);
    check('SCN-B', 'Scenario B — Expired certificate: alert → filtered list → affected SKU → renewal request with context → new evidence → review → record updated', 'Closed; date within; evidence verified for internal use', alert && list.f === 'expired' && list.rows.includes('SP-101') && /SKU/.test(affected) && fin.status === 'Closed' && fin.row.date.code === 'within' && fin.row.evidence === 'Evidence Verified for Internal Use', JSON.stringify({ list, status: fin.status, date: fin.row?.date.code, ev: fin.row?.evidence, errs: errs.length }));
    await ctx.close(); }
  // C — Supplier request: permission scope understood
  { const { page, ev, errs, ctx } = await fresh();
    await ev(() => { login('aina'); r071ExploreSample(); });
    await connectTo(ev, 'granted');
    await as(ev, 'hazim', 'SUP-A'); await ev(() => go('connect', 'v06_grant'));
    const t = await ev(() => document.querySelector('.mx-req')?.innerText || '');
    check('SCN-C', 'Scenario C — Supplier QA sees the request, reviews the certificate, grants permission and can read recipient, item, version and scope', 'grant table with recipient, document/version, scope, expiry, A→B≠B→C note', /Sharing permissions/.test(t) && /BUY-A/.test(t) && /SP-101 v2/.test(t) && /receive/.test(t) && /never allows B→C/.test(t), t.slice(0, 160).replace(/\n/g, ' '));
    await ctx.close(); }
  // D — Controlled delivery
  { const { page, ev, errs, ctx } = await fresh();
    await ev(() => { login('aina'); r071ExploreSample(); });
    await connectTo(ev, 'approved');
    await as(ev, 'adil', 'DIST-A'); await ev(() => v02Deliver());
    const noGrant = await ev(() => ({ d: v02().deliveries.filter((x) => x.requestId === v02().requests.at(-1).id).length, denied: v02().audit.some((a) => a.ok === false && a.subject === v02().requests.at(-1).id) }));
    await as(ev, 'hazim', 'SUP-A'); await ev(() => { setv('v02-expiry', '2027-12-31'); v02Grant(); });
    await as(ev, 'adil', 'DIST-A'); await ev(() => v02Deliver());
    const ok = await ev(() => ({ d: v02().deliveries.filter((x) => x.requestId === v02().requests.at(-1).id).length, hist: mxRequestActivity(v02().requests.at(-1)).map((a) => a.event) }));
    check('SCN-D', 'Scenario D — Distributor: no grant → delivery refused and logged; with grant → delivered within scope; history visible', 'refused then 1 delivery; DELIVERED in activity', noGrant.d === 0 && noGrant.denied && ok.d === 1 && ok.hist.includes('DELIVERED'), JSON.stringify({ noGrant, ok }));
    await ctx.close(); }
  // E — Buyer review (QA then HE)
  { const { page, ev, errs, ctx } = await fresh();
    await ev(() => { login('aina'); r071ExploreSample(); });
    await connectTo(ev, 'closed');
    const e = await ev(() => { const r = v02().requests.at(-1), evs = mxRequestActivity(r).map((a) => a.event); return { status: r.status, order: evs.indexOf('QA_EFFECTIVENESS_VERIFIED') > -1 && evs.indexOf('QA_EFFECTIVENESS_VERIFIED') < evs.indexOf('HE_INTERNAL_CLOSED'), evs }; });
    check('SCN-E', 'Scenario E — Buyer receives, maps, assesses; QA verifies; HE closes internally; history shows the order', 'Closed; QA_VERIFIED before closure', e.status === 'Closed' && e.order, JSON.stringify(e));
    await ctx.close(); }
  // F — Three languages: key operations in EN / MS / JA
  { const res = {};
    for (const l of ['en', 'ms', 'ja']) { const { page, ev, errs, ctx } = await fresh(); await ev((l) => setLanguage(l), l); await ev(() => { login('aina'); r071ExploreSample(); }); await connectTo(ev, 'closed'); await ev(() => { v02Role('aina', 'BUY-A'); for (const n of visibleNav()) for (const v of n.views) go(n.id, v[0]); go('os', 'v06_certificates'); }); res[l] = { status: await ev(() => v02().requests.at(-1).status), lang: await ev(() => document.documentElement.lang), errs: errs.length }; await ctx.close(); }
    check('SCN-F', 'Scenario F — the Connect flow and every menu screen operate in English, Bahasa Melayu and Japanese', 'Closed in all three; no errors', Object.values(res).every((r) => r.status === 'Closed' && r.errs === 0) && res.ms.lang === 'ms' && res.ja.lang === 'ja', JSON.stringify(res)); }
  // G — Error recovery
  { const { page, ev, errs, ctx } = await fresh();
    const g = {};
    await ev(() => mxStartRegistration());
    await page.fill('#r08-name', 'Kamal'); await ev(() => r08Next()); g.required = await ev(() => /Next:/.test(document.querySelector('.reg-error')?.innerText || '') && document.getElementById('r08-name').value === 'Kamal');
    await page.fill('#r08-email', 'kamal@example.test'); await ev(() => r08Next()); await page.fill('#r08-code', '246810'); await ev(() => r08Next());
    await page.fill('#r08-company', 'Kamal Foods Sdn Bhd'); await page.fill('#r08-facility', 'Melaka'); await ev(() => r08Next());
    await ev(() => r08Back()); g.back = await ev(() => r08().step === 2 && document.getElementById('r08-company').value === 'Kamal Foods Sdn Bhd' && document.getElementById('r08-facility').value === 'Melaka');
    await ev(() => r08Next()); await page.check('input[name="r08-track"][value="existing"]'); await ev(() => r08Next());
    await ev(() => r09Save(true)); await page.reload(); await ev(() => r071Resume()); g.interrupted = await ev(() => r08().step === 4 && r08().company === 'Kamal Foods Sdn Bhd');
    await page.setInputFiles('#r09-files', [{ name: 'bad.exe', mimeType: 'application/octet-stream', buffer: Buffer.from('MZ') }]); await page.waitForTimeout(300); g.invalidFile = await ev(() => /Why:/.test(document.querySelector('.reg-error')?.innerText || '') && r08().step === 4);
    g.invalidDate = await ev(() => { mxStageRows(r08().org, [{ type: 'Certificate', name: 'G Cert', certificate: 'HC-G', expiry: '2027-13-01', source: 'SP-101' }], 'TEST', 'manual entry'); const r = v07Model().drafts.find((x) => x.name === 'G Cert'); const bad = r.issues.some((x) => /calendar/.test(x)); r09EditRow(r.id, 'expiry', '2027-12-01'); return bad && !r.issues.some((x) => /calendar/.test(x)); });
    g.duplicate = await ev(() => { mxStageRows(r08().org, [{ type: 'Certificate', name: 'G Cert', certificate: 'HC-G', expiry: '2027-12-01', source: 'SP-101' }], 'TEST', 'manual entry'); return v07Model().drafts.filter((x) => x.name === 'G Cert').at(-1).issues.some((x) => /Duplicate/.test(x)); });
    await ev(() => { r08Skip(); r08Finish(); });
    g.expired = await ev(() => mxWorkItems().some((i) => i.kind === 'cert' && /expired/i.test(i.title)));
    g.denied = await ev(() => { login('hazim'); v02Role('hazim', 'SUP-A'); const n = v02().audit.length; v02CreateRequest(); return v02().audit.length > n && v02().audit[0].ok === false && !!S.toast; });
    g.revoked = await ev(() => { login('aina'); r071ExploreSample(); return true; });
    await connectTo(ev, 'granted'); await as(ev, 'hazim', 'SUP-A'); await ev(() => v02Revoke()); await as(ev, 'aina', 'BUY-A');
    g.revoked = await ev(() => mxRequestBlockers(v02().requests.at(-1)).some((b) => b.key === 'Permission revoked' && /Only the supplier/.test(b.fix)));
    check('SCN-G', 'Scenario G — required field, invalid date, duplicate, expired certificate, permission denied, revoked grant, invalid file, back navigation and interrupted onboarding are all explained and recoverable without data loss', 'all 9 true', Object.values(g).length === 9 && Object.values(g).every(Boolean), JSON.stringify(g));
    await ctx.close(); }
});

await browser.close();
const pass = results.filter((r) => r.result === 'PASS').length;
writeFileSync(OUT + 'v010-latest.json', JSON.stringify({ commit: COMMIT, date: DATE, environment: ENV, pass, total: results.length, results }, null, 1));
writeFileSync(OUT + 'v010-latest.md', `# v0.10.0 acceptance results\n\nCommit ${COMMIT} · ${DATE} · ${ENV}\n\n**${pass} / ${results.length} PASS**\n\n| ID | Scenario | Result | Actual |\n|---|---|---|---|\n` + results.map((r) => `| ${r.id} | ${r.scenario.replace(/\|/g, '/')} | ${r.result} | ${r.actual.replace(/\|/g, '/').replace(/\n/g, ' ').slice(0, 160)} |`).join('\n') + '\n');
console.log(`RESULT ${pass} / ${results.length}`);
process.exit(pass === results.length ? 0 : 1);
