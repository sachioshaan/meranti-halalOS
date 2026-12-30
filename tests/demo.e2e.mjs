// MERANTI public demo — automated regression + acceptance suite (browser E2E, Playwright/Chromium).
// Usage:  python3 -m http.server 8095 -d public &   then   BASE=http://localhost:8095/ node tests/demo.e2e.mjs
// Writes tests/results/latest.json, tests/results/latest.md and screenshots to tests/results/screenshots/.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';

const BASE = process.env.BASE || 'http://localhost:8095/';
const OUT = new URL('./results/', import.meta.url).pathname;
const SHOTS = OUT + 'screenshots/';
mkdirSync(SHOTS, { recursive: true });
let COMMIT = 'unknown';
try { COMMIT = execSync('git rev-parse --short HEAD').toString().trim() + (execSync('git status --porcelain public').toString().trim() ? '+uncommitted' : ''); } catch {}
const ENV = `Chromium (Playwright) · Node ${process.version} · ${process.platform}`;
const DATE = new Date().toISOString();

const results = [];
function check(id, scenario, expected, actualOk, actual = '', pre = '') {
  const ok = !!actualOk;
  results.push({ id, scenario, preconditions: pre, expected, actual: String(actual).slice(0, 400), result: ok ? 'PASS' : 'FAIL', error: ok ? '' : String(actual).slice(0, 400), environment: ENV, commit: COMMIT, date: DATE });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${id} ${scenario}${actual && !ok ? ' — ' + String(actual).slice(0, 300) : ''}`);
}
async function guard(id, scenario, fn) { try { await fn(); } catch (e) { check(id, scenario, 'test runs', false, 'Exception: ' + e.message.split('\n')[0]); } }

const browser = await chromium.launch();
async function fresh(viewport = { width: 1440, height: 900 }) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  const errs = [], external = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  page.on('dialog', (d) => d.accept());
  page.on('request', (r) => { if (!r.url().startsWith(BASE) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) external.push(r.url()); });
  await page.addInitScript(() => { window.setv = (id, v) => { let e = document.getElementById(id); if (!e) { e = document.createElement('input'); e.id = id; e.type = 'hidden'; document.body.appendChild(e); } e.value = v; }; window.prompt = () => null; });
  await page.goto(BASE);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  const ev = (f, a) => page.evaluate(f, a);
  return { ctx, page, errs, external, ev, text: () => page.locator('body').innerText() };
}
const SEED_SNAPSHOT = () => {
  const d = v02(); const pick = (o) => JSON.stringify({
    org: d.orgs.find((x) => x.id === o),
    rows: ['ingredients', 'bom', 'applications', 'documents', 'requests', 'tasks', 'conflicts'].map((k) => (d[k] || []).filter((x) => x.buyer === o || x.org === o).length),
    products: d.products.filter((p) => p.org === o).map((p) => p.id),
  });
  return { 'BUY-A': pick('BUY-A'), 'BUY-B': pick('BUY-B'), 'SUP-A': pick('SUP-A'), 'DIST-A': pick('DIST-A') };
};
// Drives the registration through the real UI controls.
async function register(page, ev, { name = 'Amina Hassan', email = 'amina@example.test', company = 'Sinar Foods Sdn Bhd', facility = 'Shah Alam Factory', scheme = 'SC09', track = 'existing' } = {}) {
  await ev(() => mxStartRegistration());
  await page.fill('#r08-name', name); await page.fill('#r08-email', email); await ev(() => r08Next());
  await page.fill('#r08-code', '246810'); await ev(() => r08Next());
  await page.fill('#r08-company', company); await page.fill('#r08-facility', facility); await page.selectOption('#r08-scheme', scheme); await ev(() => r08Next());
  await page.check(`input[name="r08-track"][value="${track}"]`); await ev(() => r08Next());
  return ev(() => ({ org: r08().org, user: r08().userId, step: r08().step }));
}

// ======================= Group A — Registration =======================
await guard('A', 'registration group', async () => {
  const { page, ev, text, errs, ctx } = await fresh();
  const t0 = await text();
  check('A00', 'First-time visitor sees the welcome/onboarding page before any dashboard', 'Welcome page, no signed-in user', t0.includes('Welcome to your halal workspace') && !(await ev(() => !!S.user)), t0.slice(0, 80));
  const before = await ev(SEED_SNAPSHOT);
  // A05 invalid input on step 0 and 1
  await ev(() => mxStartRegistration());
  const warnBeforeReg = (await text()).includes('fictional data only');
  const noPassword = (await page.locator('#r08-password').count()) === 0;
  await page.fill('#r08-name', 'A'); await page.fill('#r08-email', 'not-an-email'); await ev(() => r08Next());
  const e1 = await ev(() => ({ step: r08().step, err: r08().error }));
  await page.fill('#r08-name', 'Amina Hassan'); await page.fill('#r08-email', 'bad@'); await ev(() => r08Next());
  const e2 = await ev(() => ({ step: r08().step, err: r08().error }));
  await page.fill('#r08-name', 'Amina Hassan'); await page.fill('#r08-email', 'amina@example.test'); await ev(() => r08Next());
  await page.fill('#r08-code', '111111'); await ev(() => r08Next());
  const e3 = await ev(() => ({ step: r08().step, err: r08().error }));
  check('A05', 'Invalid input is rejected with clear feedback (name, email, verification code)', 'Each error blocks only its own step with a readable message',
    e1.step === 0 && /name/i.test(e1.err) && e2.step === 0 && /email/i.test(e2.err) && e3.step === 1 && e3.err.includes('246810'), JSON.stringify([e1, e2, e3]));
  check('F06a', 'Synthetic-only warning is shown before registration; no real password is requested', 'Warning visible on step 1 and no password field', warnBeforeReg && noPassword, `warning=${warnBeforeReg} noPassword=${noPassword}`);
  await page.fill('#r08-code', '246810'); await ev(() => r08Next());
  await page.fill('#r08-company', 'Sinar Foods Sdn Bhd'); await page.fill('#r08-facility', 'Shah Alam Factory');
  const schemes = await page.locator('#r08-scheme option').count();
  await page.selectOption('#r08-scheme', 'SC09'); await ev(() => r08Next());
  await page.check('input[name="r08-track"][value="existing"]'); await ev(() => r08Next());
  const r1 = await ev(() => ({ org: r08().org, user: r08().userId, scheme: r08().scheme, kind: mxOrgKind(r08().org), member: mxMember(r08().userId, r08().org), seedIds: ['BUY-A', 'BUY-B', 'SUP-A', 'DIST-A', 'OEM-A', 'BRAND-A'] }));
  check('A01', 'New registration creates a unique organization (not a seed slot)', 'New ORG-… id, buyer kind, user is its member',
    /^ORG-[0-9A-F]{12}$/.test(r1.org) && !r1.seedIds.includes(r1.org) && r1.kind === 'buyer' && r1.member && /^USR-/.test(r1.user), JSON.stringify(r1));
  check('A01b', 'All 9 scheme families are selectable and the choice is saved', '9 options; SC09 stored', schemes === 9 && r1.scheme === 'SC09', `${schemes} options, saved ${r1.scheme}`);
  const after = await ev(SEED_SNAPSHOT);
  check('A02', 'Existing demo organizations remain unchanged after registering a buyer', 'BUY-A, BUY-B, SUP-A, DIST-A snapshots identical', JSON.stringify(before) === JSON.stringify(after), JSON.stringify({ before: before['BUY-B'], after: after['BUY-B'] }));
  // A03 save & exit, reload, resume — no duplicate organization
  await ev(() => { r08().step = 5; render(); });
  await ev(() => r09Save(true));
  await page.reload();
  const orgCount1 = await ev(() => v02().orgs.length);
  await ev(() => r071Resume());
  await ev(() => r08Skip()); await ev(() => r08Finish());
  const r3 = await ev(() => ({ user: S.user, org: v02().activeOrg, orgs: v02().orgs.length, reg: r08().org, act: r08().activation }));
  check('A03', 'Register → save & exit → reload → resume restores the same organization without duplication', 'Same org id, org count unchanged, user signed in as registrant',
    r3.org === r1.org && r3.reg === r1.org && r3.orgs === orgCount1 && r3.user === r1.user, JSON.stringify(r3));
  await page.screenshot({ path: SHOTS + 'dashboard-existing-path-1440.png' });
  // A04 second registration in the same browser: supplier
  const before2 = await ev(SEED_SNAPSHOT);
  const r2 = await register(page, ev, { name: 'Lee Supplier', email: 'lee@example.test', company: 'Tropika Ingredients', facility: 'Klang Plant', scheme: 'PR', track: 'connect' });
  await ev(() => { r08Skip(); r08Finish(); });
  const iso = await ev(([a, b]) => ({ kindB: mxOrgKind(b.org), aMemberOfB: mxMember(a.user, b.org), bMemberOfA: mxMember(b.user, a.org), orgsDistinct: a.org !== b.org, archived: mxT().registrations.length, aOrgStill: v02().orgs.some((o) => o.id === a.org) }), [r1, r2]);
  const after2 = await ev(SEED_SNAPSHOT);
  check('A04', 'Two organizations registered in one browser stay distinct and isolated', 'Distinct ids, no cross membership, first registration archived not deleted',
    iso.orgsDistinct && !iso.aMemberOfB && !iso.bMemberOfA && iso.kindB === 'supplier' && iso.archived === 1 && iso.aOrgStill, JSON.stringify(iso));
  check('A02b', 'Registering a new Supplier leaves all existing suppliers and buyers unchanged', 'Snapshots identical', JSON.stringify(before2) === JSON.stringify(after2), '');
  // A06 identity cannot act for a company it does not belong to
  const deny = await ev(([a]) => { const cnt = () => v02().audit.filter((e) => e.event === 'DENIED' && /not a member/.test(e.description)).length; const n = cnt(); switchUser(a.user); v02().activeOrg = 'BUY-A'; setv('v02-product', 'SP-101'); setv('v02-path', 'distributor'); v02CreateRequest(); return { created: v02().requests.length, denied: cnt() > n }; }, [r1]);
  check('D04', 'Forcing the acting company in the client does not bypass action authorization', 'Request creation denied for a non-member identity', deny.created === 0 && deny.denied, JSON.stringify(deny));
  check('A-ERR', 'No uncaught JavaScript errors in the registration journeys', 'none', errs.length === 0, errs.slice(0, 3).join(' | '));
  await ctx.close();
});

// ======================= Group B — Import & classification =======================
await guard('B', 'import group', async () => {
  const { page, ev, text, errs, ctx, external } = await fresh();
  await register(page, ev, { track: 'existing' });
  // B05 fixtures
  await ev(() => v095AllCompanyDocs()); await ev(() => v095AllCompanyDocs());
  const fx = await ev(() => r08().uploads.map((u) => [u.name, u.classification]));
  const company = fx.filter(([n]) => !n.includes('Halal_Certificate'));
  for (let i = 0; i < fx.length; i++) if (!fx[i][0].includes('Halal_Certificate')) await ev((i) => r09UseDocument(i), i);
  const staged = await ev(() => v07Model().drafts.filter((d) => d.org === r08().org).length);
  check('B05', 'Company documents are never staged as supplier/halal certificates', 'Company docs classified as company types; 0 certificate drafts',
    fx.length === 6 && company.every(([, c]) => !['halal_certificate', 'supplier_certificate'].includes(c)) && staged === 0, JSON.stringify(fx));
  // upload tests through the real file input
  const up = async (files) => { await page.setInputFiles('#r09-files', files); await page.waitForTimeout(400); return ev(() => ({ n: r08().uploads.length, err: r08().error, last: r08().uploads.at(-1) })); };
  const r = await up([{ name: 'unknown-notes.txt', mimeType: 'text/plain', buffer: Buffer.from('meeting notes about something') }]);
  check('B03', 'A document of unknown type stays “classification required” and cannot be staged as a certificate', 'classification=unknown; staging refused with message',
    r.last.classification === 'unknown' && (await (async () => { await ev((i) => r09UseDocument(i), r.n - 1); return ev(() => /document type/i.test(r08().error)); })()), JSON.stringify(r.last?.classification));
  await ev((i) => mxSetClassification(i, 'supplier_certificate'), r.n - 1);
  const reclass = await ev((i) => r08().uploads[i], r.n - 1);
  check('B03b', 'Reviewer can edit the classification; the change is recorded with reviewer and time', 'classification updated + history entry', reclass.classification === 'supplier_certificate' && reclass.history?.length === 1 && reclass.reviewedAt, JSON.stringify(reclass.history));
  const bad = await up([{ name: 'macro.docm', mimeType: 'application/octet-stream', buffer: Buffer.from('x') }]);
  check('F04', 'Unsupported file type is rejected with a clear message', 'Rejected, not added', bad.n === r.n && /Unsupported/i.test(bad.err), bad.err);
  const fake = await up([{ name: 'fake.pdf', mimeType: 'application/pdf', buffer: Buffer.from('this is not a pdf') }]);
  check('F03a', 'Malformed file (wrong magic bytes) fails safely', 'Rejected as invalid PDF', fake.n === r.n && /valid PDF/i.test(fake.err), fake.err);
  const big = await up([{ name: 'big.csv', mimeType: 'text/csv', buffer: Buffer.alloc(5 * 1024 * 1024 + 10, 65) }]);
  check('F03b', 'Oversized file fails safely', 'Rejected over 5 MB', big.n === r.n && /5 ?MB/i.test(big.err), big.err);
  const pdf = await up([{ name: 'scan.pdf', mimeType: 'application/pdf', buffer: Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(100, 32)]) }]);
  check('B04', 'PDF processing status uses the exact Mode C message (r14, MER-014)', 'Document received as a demo candidate. Automated extraction unavailable. Manual review required.', pdf.last.status === 'Document received as a demo candidate. Automated extraction unavailable. Manual review required.' && pdf.last.extractionMethod === 'none', pdf.last.status + ' / ' + pdf.last.extraction);
  const evil = '<img src=x onerror="window.__xss=1">.txt';
  const x = await up([{ name: evil, mimeType: 'text/plain', buffer: Buffer.from('<script>window.__xss2=1</script> Certificate Number: HC-1') }]);
  await ev(() => { r08().step = 4; render(); });
  const xss = await ev(() => ({ a: !!window.__xss, b: !!window.__xss2, shown: document.body.innerText.includes('<img src=x') }));
  check('F01', 'Malicious filenames are rendered as text', 'No handler executes; filename visible as text', !xss.a && xss.shown, JSON.stringify(xss));
  check('F02', 'Script-like extracted content is treated as text', 'No script executes', !xss.b, JSON.stringify(xss));
  check('F07a', 'No external network request during file intake', '0 external requests', external.length === 0, external.join(', '));
  await page.screenshot({ path: SHOTS + 'onboarding-documents-1440.png', fullPage: true });
  // limit per session
  const many = Array.from({ length: 12 }, (_, i) => ({ name: `n${i}.txt`, mimeType: 'text/plain', buffer: Buffer.from('note ' + i) }));
  const lim = await up(many);
  const userFiles = await ev(() => r08().uploads.filter((u) => !u.id.startsWith('FIXTURE-')).length);
  check('F03c', 'Number of files per session is limited', '≤ 10 user files', userFiles <= 10 && /Limit/i.test(lim.err), `${userFiles} files`);
  const stored = await ev(() => Math.max(...r08().uploads.map((u) => (u.excerpt || '').length)));
  check('F03d', 'Only a short text excerpt is persisted (no raw file content)', 'excerpt ≤ 600 chars', stored <= 600, String(stored));

  // CSV import (Halal OS data onboarding) as the buyer HE of BUY-A
  await ev(() => { switchUser('aina'); });
  const stage = (csv) => ev((csv) => { setv('v07-csv', csv); v07Paste(); return { drafts: v07Model().drafts.filter((d) => d.org === 'BUY-A').length, err: S.toast || '' }; }, csv);
  const s1 = await stage('type,name,source,certificate,expiry\nIngredient,Test Sugar,SP-101,,\nCertificate,Old Cert,SP-101,HC-OLD-1,2025-01-31\nCertificate,Bad Date,SP-101,HC-BAD-1,2026-02-30\nIngredient,Orphan Salt,,,\nIngredient,Test Sugar,SP-101,,');
  const rows = await ev(() => v07Model().drafts.filter((d) => d.org === 'BUY-A').map((d) => ({ id: d.id, name: d.name, issues: d.issues, st: mxRowStates(d) })));
  check('B01', 'Valid CSV produces staged records only (master unchanged)', '5 staged rows; no new master ingredient', s1.drafts === 5 && (await ev(() => !v02().ingredients.some((i) => i.name === 'Test Sugar'))), JSON.stringify(s1));
  const s2 = await stage('type,name\n"Ingredient,Broken');
  check('B02', 'Malformed CSV is rejected safely with a message', 'No new rows; error shown', s2.drafts === 5, s2.err);
  const by = (n) => rows.find((r) => r.name === n);
  check('B07', 'Expired certificates are flagged in evidence review state', 'Old Cert → Expired', by('Old Cert').st.evidence === 'Expired', JSON.stringify(by('Old Cert').st));
  check('B08', 'Invalid calendar dates are rejected', '2026-02-30 → date issue', by('Bad Date').issues.some((i) => /calendar date/i.test(i)), JSON.stringify(by('Bad Date').issues));
  check('B09', 'Unmapped supplier products remain unresolved', 'Orphan Salt → not mapped issue', by('Orphan Salt').issues.some((i) => /not mapped/i.test(i)), JSON.stringify(by('Orphan Salt').issues));
  // duplicate: publish one "Test Sugar", then the other row is a duplicate
  const sugar = rows.filter((r) => r.name === 'Test Sugar').map((r) => r.id);
  await ev((id) => { v07Approve(id); v07Publish(id); }, sugar[0]);
  const dup = await ev((id) => { const row = v07Model().drafts.find((d) => d.id === id); row.issues = v07Issue(row, 'BUY-A'); return row.issues; }, sugar[1]);
  check('B06', 'Duplicate records are detected', 'Second “Test Sugar” flagged as duplicate', dup.some((i) => /duplicate/i.test(i)), JSON.stringify(dup));
  check('B-ERR', 'No uncaught JavaScript errors in import paths', 'none', errs.length === 0, errs.slice(0, 3).join(' | '));
  await ctx.close();
});

// ======================= Group C — Review & publish =======================
await guard('C', 'publish group', async () => {
  const { ev, errs, ctx } = await fresh();
  await ev(() => switchUser('aina'));
  await ev(() => { setv('v07-csv', 'type,name,source,certificate,expiry\nCertificate,Coconut Cert,SP-102,HC-C-1,2027-06-30\nIngredient,Demo Flour,SP-101,,'); v07Paste(); });
  const ids = await ev(() => v07Model().drafts.filter((d) => d.org === 'BUY-A').map((d) => d.id));
  const [cert, ing] = ids;
  await ev((id) => v07Publish(id), cert);
  check('C01', 'Unreviewed records cannot be published', 'Publish denied; row not published', await ev((id) => v07Model().drafts.find((d) => d.id === id).status !== 'Published', cert), '');
  await ev((id) => v07Approve(id), cert);
  await ev((id) => v07Edit(id, 'expiry', '2027-07-31'), cert);
  const c2 = await ev((id) => { const r = v07Model().drafts.find((d) => d.id === id); return { status: r.status, reviewer: r.reviewedBy, st: mxRowStates(r) }; }, cert);
  check('C02', 'A correction invalidates the previous review', 'Status back to Needs review; data review “Corrected/Unreviewed”', c2.status === 'Needs review' && !c2.reviewer, JSON.stringify(c2));
  await ev((id) => v07Approve(id), cert);
  // C05: change underlying row after approval without going through the editor (simulates stale state)
  await ev((id) => { v07Model().drafts.find((d) => d.id === id).certificate = 'HC-C-2'; }, cert);
  await ev((id) => v07Publish(id), cert);
  const c5 = await ev((id) => v07Model().drafts.find((d) => d.id === id).status, cert);
  check('C05', 'A stale approval is rejected at publish time', 'Publish refused; row returns to Needs review', c5 === 'Needs review', c5);
  await ev((id) => v07Approve(id), cert);
  await ev(() => switchUser('farah'));
  await ev((id) => v07Publish(id), cert);
  check('C03', 'Unauthorized role (QA) cannot publish', 'Row stays Verified for import', (await ev((id) => v07Model().drafts.find((d) => d.id === id).status, cert)) === 'Verified for import', '');
  await ev(() => switchUser('hazim'));
  const supPub = await ev((id) => { v02().activeOrg = 'BUY-A'; v07Publish(id); return v07Model().drafts.find((d) => d.id === id).status; }, cert);
  check('D03', 'A supplier identity cannot publish a buyer’s records even after forcing the buyer company in the client', 'Not published', supPub !== 'Published', supPub);
  await ev(() => switchUser('aina'));
  const docsBefore = await ev(() => v02().documents.length);
  await ev((id) => v07Publish(id), cert); await ev((id) => v07Publish(id), cert);
  const docsAfter = await ev(() => v02().documents.length);
  check('C04', 'Duplicate publication does not create duplicate master records', 'Exactly one document created', docsAfter === docsBefore + 1, `${docsBefore} → ${docsAfter}`);
  // C06/C08: BOM publish failure must not leave partial records
  await ev(() => { setv('v07-csv', 'type,name,ingredient,sku,application\nBOM,Bad BOM,I-NOPE,SKU-X,APP-NOPE'); v07Paste(); });
  const bomId = await ev(() => v07Model().drafts.filter((d) => d.org === 'BUY-A').at(-1).id);
  const bomBefore = await ev(() => v02().bom.length);
  await ev((id) => { v07Approve(id); v07Publish(id); }, bomId);
  const c6 = await ev((id) => ({ bom: v02().bom.length, status: v07Model().drafts.find((d) => d.id === id).status }), bomId);
  check('C06', 'A failed publication does not corrupt dependent records', 'BOM row with unknown ingredient/application not published; BOM unchanged', c6.bom === bomBefore && c6.status !== 'Published', JSON.stringify(c6));
  // C07 reversal preserves history; C08 ingredient referenced by BOM cannot be rolled back
  await ev((id) => { v07Approve(id); v07Publish(id); }, ing);
  const ingRec = await ev((id) => v07Model().drafts.find((d) => d.id === id).recordId, ing);
  await ev((rid) => { v02().ingredients.find((i) => i.id === rid).status = 'Verified'; v02().bom.push({ id: 'BOM-T', buyer: 'BUY-A', ingredient: rid, sku: 'SKU-T', app: 'A-1', version: 1 }); }, ingRec);
  await ev((id) => v07Rollback(id), ing);
  const c8 = await ev((id) => v07Model().drafts.find((d) => d.id === id).status, ing);
  check('C08', 'Dependent BOM relationships stay consistent (rollback of a referenced ingredient is refused)', 'Ingredient stays Published', c8 === 'Published', c8);
  await ev((id) => v07Rollback(id), cert);
  const c7 = await ev((id) => { const r = v07Model().drafts.find((d) => d.id === id); const doc = v02().documents.find((x) => x.id === r.recordId); return { row: r.status, doc: doc?.status, audit: v02().audit.filter((e) => e.subject === id).map((e) => e.event) }; }, cert);
  check('C07', 'Reversal preserves history (row, archived record and audit trail kept)', 'Row Rolled back, document Archived, audit has VERIFIED + ROLLED_BACK',
    c7.row === 'Rolled back' && c7.doc === 'Archived' && c7.audit.includes('IMPORT_ROW_VERIFIED') && c7.audit.includes('IMPORT_ROLLED_BACK'), JSON.stringify(c7));
  check('C-ERR', 'No uncaught JavaScript errors in publish paths', 'none', errs.length === 0, errs.slice(0, 3).join(' | '));
  await ctx.close();
});

// ======================= Group D + E — authorization and Connect workflow =======================
await guard('E', 'connect group', async () => {
  const { page, ev, text, errs, ctx } = await fresh();
  await ev(() => { login('aina'); r071ExploreSample(); });
  const nav = await text();
  // M309-06 (spec change): the data group is now "Data Management" (Imports, Review Inbox, Connected sources, Import History).
  check('OS-01', 'Halal OS + Connect navigation is preserved under the canonical M309 information architecture', 'Halal Operations, MERANTI Connect, Data Management, AI Assistant visible', ['Halal Operations', 'MERANTI Connect', 'Data Management', 'AI Assistant'].every((s) => nav.includes(s)), '');
  const legacy = await ev(() => { const out = {}; for (const t of ['home', 'apps', 'records', 'renewals', 'auditboard', 'training', 'onboarding', 'work', 'request', 'impact', 'review']) { v02().tab = t; render(); out[t] = document.body.innerText.length > 500; } v02().tab = 'home'; render(); return out; });
  check('OS-02', 'Legacy Halal OS and Connect views still render for the buyer HE', 'All views render', Object.values(legacy).every(Boolean), JSON.stringify(legacy));
  const R = () => ev(() => { const d = v02(), r = d.requests.at(-1); return { status: r?.status, impacts: d.impacts.filter((i) => i.requestId === r?.id).map((i) => i.status) }; });
  const as = (user, org) => ev(([u, o]) => { v02Role(u, o); const r = v02().requests.at(-1); if (r) v02SelectRequest(r.id); }, [user, org]);
  const flow = [];
  await ev(() => { v02Role('aina', 'BUY-A'); setv('v02-product', 'SP-101'); setv('v02-path', 'distributor'); v02CreateRequest(); }); flow.push((await R()).status);
  await ev(() => v02Close()); const earlyClose = (await R()).status === 'Requested';
  await as('hazim', 'SUP-A'); await ev(() => { v02Respond(); v02Extract(); }); flow.push((await R()).status);
  await ev(() => v02Approve()); flow.push((await R()).status);
  await as('adil', 'DIST-A'); await ev(() => v02Deliver()); const noGrantDeliver = (await R()).status === 'Source Approved';
  await as('hazim', 'SUP-A'); await ev(() => { setv('v02-expiry', '2027-12-31'); v02Grant(); }); flow.push((await R()).status);
  await as('adil', 'DIST-A'); await ev(() => v02Deliver()); flow.push((await R()).status);
  await as('aina', 'BUY-A'); await ev(() => v02Receive()); const receiveBeforeMap = (await R()).status === 'Delivered';
  await ev(() => { v02CheckMapping(); v02Receive(); }); flow.push((await R()).status);
  await ev(() => v02Close()); const closeBeforeQa = (await R()).status === 'Impact Review';
  await as('hazim', 'SUP-A'); await ev(() => { v02().activeOrg = 'BUY-A'; setv('v02-proof', 'x'); setv('v02-cause', 'x'); setv('v02-plan', 'x'); v02Qa(); v02Close(); }); const supplierBypass = (await R()).status === 'Impact Review';
  await as('farah', 'BUY-A'); await ev(() => { setv('v02-proof', 'Synthetic evidence'); setv('v02-cause', 'Supplier cert renewed'); setv('v02-plan', 'Track via Connect'); v02Qa(); }); flow.push((await R()).status);
  await as('aina', 'BUY-A'); await ev(() => v02Close()); flow.push((await R()).status);
  const expected = ['Requested', 'Evidence review', 'Source Approved', 'Grant Active', 'Delivered', 'Impact Review', 'QA Verified', 'Closed'];
  check('E07', 'Request → Evidence → Grant → Delivery → Mapping → Impact → QA → HE stays governed; QA/HE cannot be bypassed', 'Exact order; out-of-order and supplier attempts denied',
    JSON.stringify(flow) === JSON.stringify(expected) && earlyClose && noGrantDeliver && receiveBeforeMap && closeBeforeQa && supplierBypass, flow.join(' → '));
  // E06 + E08: BOM/evidence change on BUY-A reopens review; BUY-B workflows untouched
  const bOther = await ev(() => JSON.stringify(v02().requests.filter((r) => r.buyer === 'BUY-B')));
  const sku = await ev(() => { const d = v02(), r = d.requests.at(-1), ing = d.ingredients.filter((i) => i.buyer === 'BUY-A' && i.source === r.source).map((i) => i.id); return d.bom.find((b) => b.buyer === 'BUY-A' && ing.includes(b.ingredient))?.sku; });
  const deliv = await ev(() => v02().deliveries.length);
  await ev((s) => v04ChangeBOM(s), sku);
  const e6 = await R();
  check('E06', 'A change after approval reopens impact review and preserves the old assessment', 'Mapping Review Required; previous impact Superseded; no forced redelivery',
    e6.status === 'Mapping Review Required' && e6.impacts.every((s) => /Superseded|re-review/i.test(s)) && (await ev(() => v02().deliveries.length)) === deliv, JSON.stringify(e6));
  check('E08', 'Unrelated buyer workflows remain unchanged', 'BUY-B requests identical', (await ev(() => JSON.stringify(v02().requests.filter((r) => r.buyer === 'BUY-B')))) === bOther, '');
  // D05 revoked relationship / grant
  await ev(() => { v02Role('hana', 'BUY-B'); setv('v02-product', 'SP-101'); setv('v02-path', 'direct'); v02CreateRequest(); });
  await as('hazim', 'SUP-A'); await ev(() => { v02Respond(); v02Extract(); v02Approve(); setv('v02-expiry', '2027-12-31'); v02Grant(); });
  const g = await ev(() => { const d = v02(), r = d.requests.at(-1), g = d.grants.find((x) => x.requestId === r.id); return { recipient: g?.recipient, version: g?.version, actions: g?.actions }; });
  await ev(() => { v02().relationships.find((x) => x.from === 'SUP-A' && x.to === 'BUY-B').active = false; v02Deliver(); });
  const d5 = await ev(() => v02().deliveries.filter((x) => x.requestId === v02().requests.at(-1).id).length);
  await ev(() => { v02().relationships.find((x) => x.from === 'SUP-A' && x.to === 'BUY-B').active = true; v02Revoke(); v02Deliver(); });
  const d5b = await ev(() => ({ n: v02().deliveries.filter((x) => x.requestId === v02().requests.at(-1).id).length, status: v02().requests.at(-1).status }));
  check('D05', 'A revoked relationship or grant cannot authorize a new delivery', 'No delivery while relationship inactive; none after grant revocation', d5 === 0 && d5b.n === 0 && d5b.status === 'Grant Revoked', JSON.stringify({ d5, ...d5b }));
  check('CN-02', 'Grant is scoped to one recipient, item and version; no re-sharing right on a direct grant', 'recipient BUY-B, v2, no redistribute', g.recipient === 'BUY-B' && g.version === 2 && !g.actions.includes('redistribute'), JSON.stringify(g));
  // D02 supplier cannot see buyer-private BOM
  await ev(() => v02Role('hazim', 'SUP-A'));
  const sup = await ev(() => { const skus = v02().bom.map((b) => b.sku); let leak = false; for (const t of ['home', 'work', 'request', 'evidence', 'grant', 'delivery', 'records', 'renewals', 'impact', 'apps']) { if (!v06AllowedTab(t)) continue; v02().tab = t; render(); if (skus.some((s) => document.body.innerText.includes(s))) leak = t; } return { leak, can: mxCan('bom.private').ok }; });
  check('D02', 'Supplier cannot read buyer-private BOMs/SKUs in any reachable view', 'No SKU text in supplier views; bom.private denied', !sup.leak && !sup.can, JSON.stringify(sup));
  // D01 staging isolation BUY-A vs BUY-B
  await ev(() => { v02Role('aina', 'BUY-A'); setv('v07-csv', 'type,name,source\nIngredient,Secret A Ingredient,SP-101'); v07Paste(); });
  await ev(() => { v02Role('hana', 'BUY-B'); v02().tab = 'onboarding'; render(); });
  const d1 = await ev(() => ({ visible: document.body.innerText.includes('Secret A Ingredient'), user: S.user }));
  const d1b = await ev(() => { v02().activeOrg = 'BUY-A'; const id = v07Model().drafts.find((d) => d.name === 'Secret A Ingredient').id; v07Approve(id); return v07Model().drafts.find((d) => d.id === id).status; });
  check('D01', 'Buyer A’s private staging records are not visible to or editable by Buyer B', 'Hidden in BUY-B view; approval attempt by BUY-B identity denied', !d1.visible && d1.user === 'hana' && d1b === 'Needs review', JSON.stringify({ ...d1, d1b }));
  check('E-ERR', 'No uncaught JavaScript errors in Connect paths', 'none', errs.length === 0, errs.slice(0, 3).join(' | '));
  await ctx.close();
});

// ======================= Group E — onboarding first business actions =======================
for (const [id, track, steps] of [['E01', 'existing', ['review', 'renewal']], ['E02', 'new', ['scope']], ['E03', 'connect', ['profile', 'evidence', 'review', 'response']]]) {
  await guard(id, 'first action ' + track, async () => {
    const { page, ev, text, errs, ctx } = await fresh();
    await register(page, ev, { track });
    await ev(() => { r08Skip(); r08Finish(); });
    const card = await text();
    const before = await ev(() => ({ t: mxFirstTask(), pending: document.body.innerText }));
    if (track === 'existing') { await ev(() => mxFirstStep('renewal')); }
    const outOfOrder = track === 'existing' ? await ev(() => !mxFirstTask().steps.includes('renewal')) : true;
    for (const s of steps) await ev((s) => mxFirstStep(s), s);
    const after = await ev(() => ({ t: mxFirstTask(), dash: document.body.innerText, act: r08().activation, tasksOnDash: v02().tasks.filter((t) => t.org === v02().activeOrg).length }));
    const done = /^(Completed|Action recorded)/.test(after.t.status);
    check(id, `${track} onboarding reaches a meaningful first business action`, 'First-action card shown; steps complete in order; dashboard shows the same task',
      card.includes('Your first business action') && done && outOfOrder && after.dash.includes(after.t.status) && after.tasksOnDash >= 1, `${after.t.status} · steps=${after.t.steps.join(',')} · ${after.act}`);
    if (track === 'existing') {
      check('E04', 'Completing the first task does not imply compliance approval', 'Document not marked valid/approved; card says not an approval',
        !/valid|approved/i.test(await ev(() => v02().documents.find((d) => d.id === mxFirstTask().documentId).status)) && after.dash.includes('not a halal approval'), '');
      check('E05', 'Dashboard and onboarding read the same records', 'Pending task count includes the first-action task', /Pending internal tasks\s*\n?\s*1/.test(after.dash) || after.tasksOnDash === 1, String(after.tasksOnDash));
    }
    await page.screenshot({ path: SHOTS + `first-action-${track}-1440.png` });
    if (track === 'connect') { await page.setViewportSize({ width: 390, height: 844 }); await page.screenshot({ path: SHOTS + 'first-action-connect-390.png' }); }
    check(id + '-ERR', `No uncaught JavaScript errors in the ${track} journey`, 'none', errs.length === 0, errs.slice(0, 3).join(' | '));
    await ctx.close();
  });
}

// ======================= Data Intelligence & Agent (P1 regression) =======================
await guard('DATA', 'data group', async () => {
  const { page, ev, text, errs, external, ctx } = await fresh();
  await ev(() => { login('aina'); r071ExploreSample(); v095Open('connected'); });
  const t = await text();
  const SOURCES = ['MYeHALAL', 'Company database', 'ERP / QMS', 'Google Drive', 'Dropbox', 'SharePoint / OneDrive', 'Local files', 'MERANTI Connect'];
  for (const s of SOURCES) await ev((s) => v095Connect(s), s);
  const st = await ev(() => { const x = D.v095.organizations['BUY-A']; return { n: x.records.length, allStaged: x.records.every((r) => ['pending', 'conflict'].includes(r.state)), tasks: x.tasks.length }; });
  const label = (await text()).includes('SIMULATED CONNECTION') && !(await text()).includes('LIVE CONNECTED');
  check('P1-01', 'Eight simulated sources create staged records only; labelled “Simulated connection”; no external request', 'staged only, label shown, 0 external', SOURCES.every((s) => t.includes(s)) && st.allStaged && st.tasks === 0 && label && external.length === 0, JSON.stringify(st));
  const conflictId = await ev(() => D.v095.organizations['BUY-A'].records.find((r) => r.state === 'conflict').id);
  await ev((id) => v095Approve(id), conflictId);
  check('P1-02', 'Conflicting values cannot be verified before correction', 'still conflict', await ev((id) => D.v095.organizations['BUY-A'].records.find((r) => r.id === id).state === 'conflict', conflictId), '');
  await ev(() => v095Bulk());
  const bulk = await ev(() => D.v095.organizations['BUY-A'].records.filter((r) => r.state === 'approved' && r.issue).length);
  check('P1-03', 'Bulk verification only touches eligible records', 'no record with open issue approved', bulk === 0, String(bulk));
  await ev(() => { const x = D.v095.organizations['BUY-A']; x.records.filter((r) => r.state === 'pending').forEach((r) => v095Approve(r.id)); });
  const t1 = await ev(() => D.v095.organizations['BUY-A'].tasks.map((t) => t.id));
  await ev(() => v095Bulk());
  const t2 = await ev(() => D.v095.organizations['BUY-A'].tasks.map((t) => t.id));
  check('P1-04', 'Verified candidates generate deterministic, non-duplicated tasks', 'same task ids after re-run', t1.length > 0 && JSON.stringify(t1) === JSON.stringify(t2) && new Set(t1).size === t1.length, `${t1.length} tasks`);
  const gd = await ev(() => { v095Disconnect('Google Drive'); const x = D.v095.organizations['BUY-A']; return { kept: x.records.filter((r) => r.source === 'Google Drive').length, approvedKept: x.records.filter((r) => r.source === 'Google Drive' && r.state === 'approved' && r.sourceDisconnected).length, hist: x.records.filter((r) => r.source === 'Google Drive').every((r) => r.history.some((h) => h.action === 'source disconnected')) }; });
  await ev(() => v095Connect('Google Drive'));
  const re = await ev(() => D.v095.organizations['BUY-A'].records.filter((r) => r.source === 'Google Drive').length);
  check('P1-05', 'Disconnect keeps verified records and review history; reconnect does not duplicate', 'records kept, history entry, same count after reconnect', gd.kept > 0 && gd.approvedKept > 0 && gd.hist && re === gd.kept, JSON.stringify({ ...gd, re }));
  const firstApproved = await ev(() => D.v095.organizations['BUY-A'].records.find((r) => r.state === 'approved' && r.flag === 'expired').id);
  const n1 = await ev(() => D.v095.organizations['BUY-A'].tasks.length);
  await ev((id) => v095Defer(id), firstApproved);
  const n2 = await ev(() => D.v095.organizations['BUY-A'].tasks.length);
  check('P1-06', 'Changing a source record’s state re-evaluates derived tasks', 'deferring a verified record removes its task', n2 === n1 - 1, `${n1} → ${n2}`);
  await ev(() => { v02Role('hana', 'BUY-B'); });
  const leak = await ev(() => ({ n: (D.v095.organizations['BUY-B']?.records || []).length, txt: document.body.innerText.includes('HC-DEMO-OLD-88') }));
  check('D01b', 'Buyer B sees none of Buyer A’s connected-source records', '0 records, no text leak', leak.n === 0 && !leak.txt, JSON.stringify(leak));
  await ev(() => { v02Role('aina', 'BUY-A'); v095Open('agentprojects'); });
  await page.fill('#v095-question', 'Which certificates are expiring?'); await ev(() => v095Ask());
  await ev(() => v095NewChat());
  const ag = await ev(() => { const x = D.v095.organizations['BUY-A']; return { projects: x.projects.length, chats: x.projects[0].chats.length, last: x.projects[0].chats[0].messages.at(-1)?.text || '' }; });
  const agText = await text();
  check('P1-07', 'Agent Projects: five defaults, new chat, history; replies are labelled simulated and claim no authority', '5 projects, 2 chats, simulated label',
    ag.projects === 5 && ag.chats === 2 && /Simulated/i.test(ag.last) && /not.*(LLM|real AI)|simulated/i.test(agText) && !/i (have )?approved/i.test(ag.last), ag.last.slice(0, 120));
  await page.screenshot({ path: SHOTS + 'agent-projects-1440.png' });
  check('DATA-ERR', 'No uncaught JavaScript errors in data and agent paths', 'none', errs.length === 0, errs.slice(0, 3).join(' | '));
  await ctx.close();
});

// ======================= F05 reset, F06 warnings, build info =======================
await guard('F', 'security group', async () => {
  const { page, ev, text, errs, external, ctx } = await fresh();
  await register(page, ev, { track: 'existing' });
  await ev(() => { r08().step = 4; render(); });
  const warnFiles = (await text()).includes('fictional data only');
  check('F06', 'Public-demo warning appears before document intake', 'Warning shown on the document step', warnFiles, '');
  await ev(() => { r08Skip(); r08Finish(); });
  await ev(() => resetDemo());
  const after = await ev(() => ({ reg: !!D.registration?.workspaceCreated, users: mxT().users.length, orgs: v02().orgs.filter((o) => o.registered).length, people: people.filter((p) => /^USR-/.test(p.id)).length, seedOk: v02().orgs.some((o) => o.id === 'BUY-A') }));
  await page.reload();
  const afterReload = await ev(() => ({ users: (D.tenancy?.users || []).length, orgs: v02().orgs.filter((o) => o.registered).length }));
  check('F05', 'Reset removes all registered demo organizations and users and restores seed data', 'No registrations left after reset and reload',
    !after.reg && after.users === 0 && after.orgs === 0 && after.people === 0 && after.seedOk && afterReload.users === 0 && afterReload.orgs === 0, JSON.stringify({ after, afterReload }));
  // r14 (MER-019): build information lives inside the Demo controls disclosure; open it before reading.
  const build = await ev(() => { document.querySelectorAll('details.mx-persp').forEach((d) => { d.open = true; }); return document.body.innerText; });
  check('VER-01', 'Build information keeps product version, onboarding module, commit and environment separate', 'All four fields visible (in Demo controls)', ['Product demo', 'Onboarding module', 'Git commit', 'Environment'].every((s) => build.includes(s)), '');
  const csp = await ev(async () => { try { await import('https://cdn.jsdelivr.net/npm/tesseract.js'); return 'loaded'; } catch (e) { return 'blocked'; } });
  check('F07', 'No unapproved external data transfer occurs during synthetic workflows; third-party scripts cannot load', '0 external requests; dynamic import of a CDN script blocked', external.filter((u) => !u.includes('cdn.jsdelivr.net')).length === 0 && csp === 'blocked', `external=${external.length} cdnImport=${csp}`);
  check('F-ERR', 'No uncaught JavaScript errors in reset/build paths', 'none', errs.length === 0, errs.slice(0, 3).join(' | '));
  await ctx.close();
});

// ======================= Group UX — 0.10.0 UX layer =======================
await guard('UX', 'UX group', async () => {
  const { page, ev, text, errs, ctx } = await fresh();
  await ev(() => { login('aina'); r071ExploreSample(); });
  const groups = await ev(() => { const g = (u, o) => { v02Role(u, o); return visibleNav().map((n) => n.en + ':' + n.views.map((v) => v[1]).join('|')); }; return { he: g('aina', 'BUY-A'), sup: g('hazim', 'SUP-A'), dist: g('adil', 'DIST-A'), admin: (switchUser('sachio'), visibleNav().map((n) => n.en)) }; });
  const heNames = groups.he.map((x) => x.split(':')[0]);
  // M309-06 (spec change): canonical groups — Data Management and AI Assistant are separate groups; Organization & Settings.
  check('UX-01', 'Buyer HE navigation is grouped by job and Demo tools are separated at the end', 'Home, Halal Operations, MERANTI Connect, Data Management, AI Assistant, Organization & Settings, Demo tools', JSON.stringify(heNames) === JSON.stringify(['Home', 'Halal Operations', 'MERANTI Connect', 'Data Management', 'AI Assistant', 'Organization & Settings', 'Demo tools']), JSON.stringify(heNames));
  const supTxt = groups.sup.join(' '), distTxt = groups.dist.join(' ');
  // M309-06/07 (spec change): suppliers and distributors now have their own Halal Operations group (their certificates,
  // source evidence and renewals); the invariant kept is that no buyer-private menu is visible to them.
  check('UX-02', 'Role-based menus: supplier and distributor see no buyer-private menus; administrator sees only setup + demo tools', 'no Data Management / SKU impact / QA & HE approvals / Applications / Training for SUP/DIST; admin = Home, Organization & Settings, Demo tools', !/Data Management|SKU impact|QA & HE|Applications|Training|Audit & CAPA/.test(supTxt + distTxt) && JSON.stringify(groups.admin) === JSON.stringify(['Home', 'Organization & Settings', 'Demo tools']), supTxt + ' / ' + distTxt + ' / ' + groups.admin);
  await ev(() => { v02Role('aina', 'BUY-A'); setv('v02-product', 'SP-101'); setv('v02-path', 'distributor'); v02CreateRequest(); v02().tab = 'home'; render(); });
  const dash = await ev(() => ({ prio: !!document.querySelector('.mx-priority h2'), start: [...document.querySelectorAll('.mx-priority button')].some((b) => /Start task/.test(b.textContent)) || /No action needed/.test(document.querySelector('.mx-priority').innerText), buckets: [...document.querySelectorAll('.mx-bucket h3')].map((h) => h.firstChild.textContent.trim()), waiting: [...document.querySelectorAll('.mx-bucket')][1].innerText.includes(v02().requests.at(-1).id), kpi: document.querySelectorAll('.mx-kpi').length, legacyRemoved: !document.querySelector('.mx-more') }));
  check('UX-03', 'Task-first dashboard: priority (or "no action needed"), four work buckets, new request listed under Waiting for others, clickable KPIs; legacy overview removed (r14, MER-007)', 'priority + [Action required, Waiting for others, In progress, Completed] + request waiting + 4 KPIs', dash.prio && dash.start && JSON.stringify(dash.buckets) === JSON.stringify(['Action required', 'Waiting for others', 'In progress', 'Completed']) && dash.waiting && dash.kpi === 4 && dash.legacyRemoved, JSON.stringify(dash));
  const supDash = await ev(() => { v02Role('hazim', 'SUP-A'); v02().tab = 'home'; render(); const r = { start: [...document.querySelectorAll('.mx-priority button')].some((b) => /Start task/.test(b.textContent)), title: document.querySelector('.mx-priority h2').textContent }; v02Role('aina', 'BUY-A'); return r; });
  check('UX-03b', 'The same request is the supplier\'s top priority with a Start task button', 'Start task shown, title = request', supDash.start && /^REQ|·/.test(supDash.title), JSON.stringify(supDash));
  await page.screenshot({ path: SHOTS + 'ux-dashboard.png', fullPage: false });
  const val = await ev(() => { const t = v02Now().slice(0, 10), add = (n) => new Date(Date.parse(t + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10); return [mxValidity(add(-1)).key, mxValidity(add(30)).key, mxValidity(add(90)).key, mxValidity(add(91)).key, mxValidity('').key, mxValidity('2026-02-30').key, mxValidity(add(200)).key]; });
  check('UX-04', 'Certificate DATE status is computed from the stated expiry (r14 vocabulary; never "Valid"; evidence review is a separate dimension)', 'Expired, Expiring Soon, Expiring Soon, Within Stated Date Period, Expiry Unknown, Invalid Date, Within Stated Date Period', JSON.stringify(val) === JSON.stringify(['Expired', 'Expiring Soon', 'Expiring Soon', 'Within Stated Date Period', 'Expiry Unknown', 'Invalid Date', 'Within Stated Date Period']), JSON.stringify(val));
  await ev(() => go('os', 'v06_certificates'));
  const cert = await ev(() => ({ tab: v02().tab, rows: document.querySelectorAll('.mx-valid').length, ownOnly: !document.body.innerText.includes('Buyer B') }));
  check('UX-05', 'Documents & certificates view lists the buyer\'s certificates with a validity chip', 'tab=certificates, ≥1 row', cert.tab === 'certificates' && cert.rows >= 1, JSON.stringify(cert));
  await page.screenshot({ path: SHOTS + 'ux-certificates.png', fullPage: false });
  await ev(() => { v02Role('aina', 'BUY-A'); v02SelectRequest(v02().requests.at(-1).id); go('connect', 'v06_request'); });
  const rd = await ev(() => { const el = document.querySelector('.mx-req'); return el ? { cur: el.querySelector('[aria-current="step"]')?.textContent, txt: el.innerText } : null; });
  check('UX-06', 'Request detail shows responsible party, 7-step timeline and why it cannot proceed', 'current step = Request Created; responsible Supplier QA; reason "Supplier review pending" (r14 wording)', rd && rd.cur === 'Request Created' && /Supplier QA/.test(rd.txt) && /Supplier review pending/.test(rd.txt) && /How to resolve/.test(rd.txt), rd ? rd.cur + ' | ' + rd.txt.slice(0, 200) : 'no card');
  await page.screenshot({ path: SHOTS + 'ux-request-detail.png', fullPage: false });
  const exp = await ev(() => { const p = v02().products.find((x) => x.id === 'SP-101'), old = p.expiry; p.expiry = '2020-01-01'; render(); const t = document.querySelector('.mx-req').innerText; p.expiry = old; render(); return /Certificate expired/.test(t); });
  check('UX-07', 'An expired source document is explained as a blocker with a resolution', 'Certificate expired reason shown (r14 wording)', exp, String(exp));
  const ms = await ev(() => { setLanguage('ms'); const r = { lang: document.documentElement.lang, nav: document.querySelector('.sideitems').innerText, pressed: document.querySelector('.lang button[aria-pressed="true"]')?.textContent }; setLanguage('ja'); r.ja = document.querySelector('.sideitems').innerText.includes('ハラール業務'); setLanguage('en'); return r; });
  check('UX-08', 'Bahasa Melayu switch translates navigation (draft), sets html lang and aria-pressed; Japanese still works', 'lang=ms, "Operasi Halal", BM pressed, JA nav', ms.lang === 'ms' && ms.nav.includes('Operasi Halal') && ms.pressed === 'BM' && ms.ja, JSON.stringify({ ...ms, nav: ms.nav.slice(0, 80) }));
  const a11y = await ev(() => ({ skip: !!document.querySelector('a.mx-skip[href="#main-content"]'), main: !!document.getElementById('main-content'), current: !!document.querySelector('.subnav [aria-current="page"]'), live: !!document.querySelector('[role="status"][aria-live="polite"]'), posTab: document.querySelectorAll('[tabindex]:not([tabindex="0"]):not([tabindex="-1"])').length, unlabeledSelect: [...document.querySelectorAll('select')].filter((s) => !s.getAttribute('aria-label') && !s.id && !s.closest('label') && !s.previousElementSibling).length }));
  check('UX-09', 'Accessibility basics: skip link, main landmark, aria-current, live region, no positive tabindex', 'all true, 0 positive tabindex', a11y.skip && a11y.main && a11y.current && a11y.live && a11y.posTab === 0, JSON.stringify(a11y));
  await ctx.close();
  // onboarding stages + start options
  const o = await fresh();
  await o.ev(() => mxStartRegistration());
  const st0 = await o.ev(() => document.querySelector('.mx-stage')?.innerText);
  await register(o.page, o.ev, { email: 'ux@example.test' });
  const st4 = await o.ev(() => ({ step: r08().step, stage: document.querySelector('.mx-stage')?.innerText, opts: [...document.querySelectorAll('.mx-start button b')].map((b) => b.textContent) }));
  await o.page.screenshot({ path: SHOTS + 'ux-onboarding-start-options.png', fullPage: false });
  await o.ev(() => [...document.querySelectorAll('.mx-start button')][2].click());
  const st6 = await o.ev(() => r08().step);
  // M309-08 (spec change): the onboarding now shows ONE five-stage progression (was three stages in v0.10.0).
  check('UX-10', 'Onboarding shows 5 user-facing stages and offers sample / import / empty start options', 'Stage 1 of 5 at step 1; Stage 3 of 5 (Data & setup) with 3 options at step 5; empty → first-action step', /Stage 1 of 5/.test(st0) && st4.step === 4 && /Stage 3 of 5/.test(st4.stage) && st4.opts.length === 3 && st6 === 6, JSON.stringify({ st0, st4, st6 }));
  await o.ctx.close();
  // mobile
  const m = await fresh({ width: 390, height: 844 });
  await m.ev(() => { login('aina'); r071ExploreSample(); });
  const mob = await m.ev(() => ({ overflow: document.documentElement.scrollWidth - window.innerWidth, prio: !!document.querySelector('.mx-priority') }));
  await m.page.screenshot({ path: SHOTS + 'ux-mobile-dashboard.png', fullPage: false });
  check('UX-11', 'Mobile (390 px): dashboard renders without horizontal page overflow', 'overflow ≤ 0 px, priority card present', mob.prio && mob.overflow <= 0, JSON.stringify(mob));
  check('UX-ERR', 'No uncaught JavaScript errors in UX paths', 'none', errs.length + o.errs.length + m.errs.length === 0, [...errs, ...o.errs, ...m.errs].slice(0, 3).join(' | '));
  await m.ctx.close();
});

// ======================= Group UX2 — CAPA, AI assistant, import guide, breadcrumb, WCAG (axe-core) =======================
await guard('UX2', 'UX2 group', async () => {
  const { page, ev, errs, ctx } = await fresh();
  await ev(() => { login('aina'); r071ExploreSample(); v02Role('aina', 'BUY-A'); go('os', 'v06_auditboard'); });
  const capa = await ev(() => ({ guide: /CAPA guide/.test(document.body.innerText), steps: document.querySelectorAll('.mx-timeline li').length, crumb: document.querySelector('.bread').innerText }));
  check('UX-12', 'Audit & CAPA opens with a 7-step CAPA guide (r14, MER-016) (or an explained empty state); breadcrumb shows group / page', 'CAPA guide; crumb "Halal Operations / Audit & CAPA"', capa.guide && (capa.steps % 7 === 0) && /Halal Operations\s*\/\s*Audit & CAPA/.test(capa.crumb), JSON.stringify(capa));
  await ev(() => go('data', 'v06_agentprojects'));
  const ai = await ev(() => { const n0 = document.querySelectorAll('.v095-chat, .v095-msg, [class*="msg"]').length; const has = !!document.querySelector('.mx-agent'); mxAgentAsk(0); return { has, cannot: /cannot/i.test(document.querySelector('.mx-agent')?.innerText || ''), asked: document.body.innerText.includes('Which certificates expire in the next 90 days?') }; });
  check('UX-13', 'AI Assistant states what it can and cannot do, and suggested questions produce a (simulated) answer', 'intro + limits + question in chat', ai.has && ai.cannot && ai.asked, JSON.stringify(ai));
  await ev(() => go('data', 'v06_onboarding'));
  const imp = await ev(() => ({ guide: document.querySelector('.mx-import')?.innerText || '' }));
  check('UX-14', 'Data onboarding shows the current step, staged/review/approved/published counts and the human-approval rule', 'Step x / 5 + counts', /Step 1 \/ 5/.test(imp.guide) && /Need review/.test(imp.guide) && /approving/.test(imp.guide), imp.guide.slice(0, 160));
  const persp = await ev(() => { go('home', 'v06_home'); const d = document.querySelector('.mx-persp'); const pr = document.querySelector('.mx-priority'); return { closed: d && !d.open, before: !!(d && pr && (d.compareDocumentPosition(pr) & Node.DOCUMENT_POSITION_FOLLOWING)), switcher: !!d?.querySelector('select') }; });
  check('UX-15', 'Demo company/role switcher is collapsed into one line so the dashboard comes first', 'collapsed, still available', persp.closed && persp.switcher, JSON.stringify(persp));
  const axeSrc = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
  const screens = [['login', () => { logout(); }], ['welcome', () => { login('aina'); }], ['dashboard', () => { r071ExploreSample(); v02Role('aina', 'BUY-A'); go('home', 'v06_home'); }], ['certificates', () => go('os', 'v06_certificates')], ['request', () => { setv('v02-product', 'SP-101'); setv('v02-path', 'distributor'); v02CreateRequest(); v02SelectRequest(v02().requests.at(-1).id); go('connect', 'v06_request'); }], ['capa', () => go('os', 'v06_auditboard')], ['assistant', () => go('data', 'v06_agentprojects')], ['import', () => go('data', 'v06_onboarding')], ['supplier', () => { v02Role('hazim', 'SUP-A'); go('home', 'v06_home'); }], ['registration', () => { mxStartRegistration(); }]];
  const found = [];
  for (const [name, f] of screens) {
    await ev(f);
    await page.addScriptTag({ content: axeSrc });
    const v = await ev(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } })).violations.filter((x) => ['serious', 'critical'].includes(x.impact)).map((x) => x.id + '×' + x.nodes.length));
    if (v.length) found.push(name + ': ' + v.join(','));
  }
  check('UX-16', 'axe-core WCAG 2.2 A/AA: no serious or critical violations on 10 key screens', '0', found.length === 0, found.join(' | ') || '0 violations');
  check('UX2-ERR', 'No uncaught JavaScript errors in UX2 paths', 'none', errs.length === 0, errs.slice(0, 3).join(' | '));
  await ctx.close();
});

// ======================= Unit tests for domain rules (run in the page) =======================
await guard('U', 'unit group', async () => {
  const { ev, ctx } = await fresh();
  const u = await ev(() => ({
    dates: [mxValidDate('2026-02-28'), mxValidDate('2026-02-30'), mxValidDate('2024-02-29'), mxValidDate('2026-13-01'), mxValidDate('26-01-01')],
    cls: [mxClassify('DEMO_SSM_Company_Profile.pdf', ''), mxClassify('x.pdf', 'Certificate Number: HC-1 halal certificate'), mxClassify('notes.txt', 'hello'), mxClassify('BOM_v2.csv', ''), mxClassify('Training_attendance.xlsx', '')],
    can: (() => { switchUser('farah'); const a = mxCan('record.publish').ok; switchUser('aina'); const b = mxCan('record.publish').ok; const c = mxCan('record.publish', 'BUY-B').ok; switchUser('sachio'); const e = mxCan('request.create', 'BUY-A').ok; switchUser('hazim'); const f = mxCan('grant.issue', 'SUP-A').ok; const g = mxCan('bom.private', 'SUP-A').ok; return [a, b, c, e, f, g]; })(),
    uid: new Set(Array.from({ length: 500 }, () => mxUid('ORG'))).size,
  }));
  check('U01', 'Calendar date validation', '[T,F,T,F,F]', JSON.stringify(u.dates) === JSON.stringify([true, false, true, false, false]), JSON.stringify(u.dates));
  check('U02', 'Document classifier (company, certificate, unknown, BOM, training)', 'company_registration, halal_certificate, unknown, bom, training', JSON.stringify(u.cls) === JSON.stringify(['company_registration', 'halal_certificate', 'unknown', 'bom', 'training']), JSON.stringify(u.cls));
  check('U03', 'Permission matrix (QA publish ✗, HE publish ✓, HE of other org ✗, operator business action ✗, supplier grant ✓, supplier private BOM ✗)', '[F,T,F,F,T,F]', JSON.stringify(u.can) === JSON.stringify([false, true, false, false, true, false]), JSON.stringify(u.can));
  check('U04', 'Collision-resistant identifiers', '500 unique ids', u.uid === 500, String(u.uid));
  await ctx.close();
});

await browser.close();
const pass = results.filter((r) => r.result === 'PASS').length;
console.log(`RESULT ${pass} / ${results.length}`);
writeFileSync(OUT + 'latest.json', JSON.stringify(results, null, 2));
const md = [`# Test results — ${DATE}`, '', `Commit: \`${COMMIT}\` · Environment: ${ENV} · Base URL: ${BASE}`, '', `**${pass} / ${results.length} passed**`, '', '| Test ID | Scenario | Expected | Actual | Result |', '|---|---|---|---|---|',
  ...results.map((r) => `| ${r.id} | ${r.scenario.replace(/\|/g, '/')} | ${r.expected.replace(/\|/g, '/')} | ${(r.actual || '—').replace(/\|/g, '/').replace(/\n/g, ' ')} | ${r.result} |`)].join('\n');
writeFileSync(OUT + 'latest.md', md + '\n');
process.exit(pass === results.length ? 0 : 1);
