// M1211 — CTO corrections (Appendix A), Historical Data Import (HDI-*) and Browser Connector PoC (BCP-*) acceptance checks.
// Every check reads persisted state or the rendered DOM; nothing is asserted from a hard-coded expectation of success.
// Usage:  node tests/serve.mjs 8096 &   then   BASE=http://localhost:8096/ node tests/m1211.e2e.mjs [section…]
//         sections: sec hdi bcp int (default: all)
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
const BASE = process.env.BASE || 'http://localhost:8096/';
const only = process.argv.slice(2);
const want = (s) => !only.length || only.includes(s);
const results = [];
const check = (id, ok, detail = '') => { results.push({ id, ok: !!ok }); console.log(`${ok ? 'PASS' : 'FAIL'} ${id}${detail ? ' — ' + detail : ''}`); };
const browser = await chromium.launch();
const errors = [], external = [];
const host = new URL(BASE).host;
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: false });
const page = await ctx.newPage();
page.on('pageerror', (e) => errors.push(e.message));
page.on('request', (r) => { const u = new URL(r.url()); if (!['data:', 'blob:'].includes(u.protocol) && u.host !== host) external.push(r.url()); });
const ev = (fn, arg) => page.evaluate(fn, arg);
const fresh = async (user = 'aina') => { await page.goto(BASE); await ev(() => localStorage.clear()); await page.goto(BASE); await ev((u) => { login(u); r071ExploreSample(); }, user); };
// A canonical application taken through the real Apply flow, certificate review and both internal approvals.
async function approvedApp(name = 'Vanilla Oat Drink line') {
  const id = await ev((name) => { asStart('apply'); const sid = S.as.sid; render(); document.getElementById('as-ap-name').value = name; document.getElementById('as-ap-scheme').value = 'PR'; document.getElementById('as-ap-facility').value = 'FAC-A1'; asApplySetup(sid);
    asApplyToggle(sid, 'sku', 'SKU-A01', true); asApplyToggle(sid, 'doc', 'PRD:SP-101', true); asApplyCreate(sid); asOpen('apply', sid); return asSession(sid).data.appId; }, name);
  for (const [k, v] of [['f-processAids', 'None (demo)'], ['f-packaging', 'PET bottle (demo)']]) { await page.fill(`#as-map-${k}`, v); await page.click(`tr:has(#as-map-${k}) button:has-text("Save correction")`); }
  for (const k of ['d-noNonHalal', 'd-cleaning']) { await page.selectOption(`#as-map-${k}`, 'true'); await page.click(`tr:has(#as-map-${k}) button:has-text("Save correction")`); }
  return ev((id) => { v06Navigate('certificates'); mxSelectCert('PRD:SP-101'); for (const [k] of MX_DIMS) { const e = document.getElementById('mx-dim-' + k); if (e) e.value = 'verified'; } mxCertReview('PRD:SP-101', 'verify');
    rsSubmitReview(id); v02Role('farah', 'BUY-A'); rsDecide(id, 'Approve'); v02Role('aina', 'BUY-A'); rsDecide(id, 'Approve'); return { id, stage: rsApp(id).internalStage }; }, id);
}
globalThis.__m1211 = { page, ev, fresh, check, BASE, readFileSync, approvedApp };

// ================= SEC: Appendix A authorization and data-integrity corrections =================
if (want('sec')) {
 await fresh();
 const a1 = await ev(() => ({ unknown: mxCan('no.such.action'), missing: mxCan(undefined), empty: mxCan(''), proto: mxCan('constructor'), known: mxCan('record.publish').ok }));
 check('SEC-01 the effective mxCan (M309 layer) denies an unknown, missing or prototype action key by default (a known action still works)', !a1.unknown.ok && /deny by default/.test(a1.unknown.reason) && !a1.missing.ok && !a1.empty.ok && !a1.proto.ok && a1.known, JSON.stringify(a1));
 const a2 = await ev(() => { const m = mxT().memberships.find((x) => x.userId === 'aina' && x.organizationId === 'BUY-A'); m.status = 'suspended'; const r = mxCan('record.publish'); const nav = typeof m309NavSpec === 'function'; m.status = 'active'; return { ok: r.ok, reason: r.reason, after: mxCan('record.publish').ok, nav }; });
 check('SEC-02 an inactive (suspended) membership grants nothing', !a2.ok && /not a member/.test(a2.reason) && a2.after, JSON.stringify(a2));
 const a3 = await ev(() => { const d = v02(), rows = v07Stage([{ type: 'Ingredient', name: 'SEC forged org row', source: 'SP-102', certificate: '', expiry: '', sku: '', application: '', ingredient: '' }], 'sec.csv'); const id = v07Model().drafts.find((x) => x.name === 'SEC forged org row').id; v07Approve(id);
  const org = d.activeOrg; d.activeOrg = 'FAKE-ORG-999'; const forged = mxCan('record.publish'); v07Publish(id); const st1 = v07Model().drafts.find((x) => x.id === id).status;
  d.activeOrg = 'SUP-A'; const supplier = mxCan('record.publish'); v07Publish(id); const st2 = v07Model().drafts.find((x) => x.id === id).status; d.activeOrg = org; return { forged: forged.ok, supplier: supplier.ok, st1, st2, id }; });
 check('SEC-03 a forged or foreign active organization cannot publish a staged row (row stays “Verified for import”)', !a3.forged && !a3.supplier && a3.st1 === 'Verified for import' && a3.st2 === 'Verified for import', JSON.stringify(a3));
 const a4 = await ev((id) => { login('farah'); const n = v02().audit.length; v07Publish(id); const st = v07Model().drafts.find((x) => x.id === id).status; mxStudioPublishAll(); const st2 = v07Model().drafts.find((x) => x.id === id).status; return { role: me().role, st, st2, pub: v02().audit.slice(n).some((e) => /PUBLISH/.test(e.event) && e.subject === id) }; }, a3.id);
 check('SEC-04 direct invocation of v07Publish and mxStudioPublishAll by Quality Assurance is refused (Halal Executive only)', a4.role === 'Quality Assurance' && a4.st === 'Verified for import' && a4.st2 === 'Verified for import' && !a4.pub, JSON.stringify(a4));
 const a5 = await ev(() => { const d = v02(), snap = JSON.stringify(d.requests.map((r) => [r.id, r.status])) + JSON.stringify(d.impacts.map((i) => [i.id, i.status, i.capa?.status]));
  login('aina'); v02Grant(); v02Deliver(); v02Qa(); login('farah'); v02Close(); v02Grant(); login('nora'); v02Qa(); v02Close(); const imp = d.impacts[0]; if (imp) mxCapaUpdate(imp.id); login('hazim'); v02Qa(); v02Close();
  const after = JSON.stringify(d.requests.map((r) => [r.id, r.status])) + JSON.stringify(d.impacts.map((i) => [i.id, i.status, i.capa?.status])); login('aina'); return { same: snap === after }; });
 check('SEC-05 direct invocation of Connect grant/deliver/QA/close and CAPA update with the wrong role or organization changes nothing', a5.same, JSON.stringify(a5));
 const a6 = await ev(() => { const q = r08(), s = mxStudio(); q.org = 'BUY-A'; q.workspaceCreated = true; q.userId = 'aina'; const n = v02().audit.filter((e) => e.event === 'FIRST_TASK_COMPLETED').length; const certs = m309QualifyingCerts().length; s.task = false; s.checked = []; mxStudioTask();
  return { certs, task: !!s.task, audits: v02().audit.filter((e) => e.event === 'FIRST_TASK_COMPLETED').length - n, err: q.error }; });
 check('SEC-06 with zero qualifying certificates the first task is not completed and no expiry verification is recorded', a6.certs === 0 && !a6.task && a6.audits === 0 && /no published certificate/i.test(a6.err), JSON.stringify(a6));
}

for (const mod of ['hdi', 'bcp', 'int']) if (want(mod)) { try { await import(new URL(`./m1211-${mod}.part.mjs`, import.meta.url)); } catch (e) { if (e.code === 'ERR_MODULE_NOT_FOUND' && /part\.mjs/.test(e.message)) continue; check(`${mod.toUpperCase()}-load`, false, e.stack); } }

check('M1211-00 no page errors and no request leaves the demo host', !errors.length && !external.length, JSON.stringify({ errors, external }));
await browser.close();
const pass = results.filter((r) => r.ok).length;
console.log(`RESULT ${pass} / ${results.length}`);
process.exit(pass === results.length ? 0 : 1);
