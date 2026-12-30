// MERANTI — Restore Core Halal OS: functional checks for the canonical Application vertical slice,
// restored Halal OS screens, configurable internal approvals and the SIMULATED government integrations.
// Usage:  node tests/serve.mjs 8096 &   then   BASE=http://localhost:8096/ node tests/restore-core.e2e.mjs
import { chromium } from 'playwright';
const BASE = process.env.BASE || 'http://localhost:8096/';
const results = [];
const check = (id, ok, detail = '') => { results.push({ id, ok: !!ok }); console.log(`${ok ? 'PASS' : 'FAIL'} ${id}${detail ? ' — ' + detail : ''}`); };
const browser = await chromium.launch();
const errors = [];
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(BASE); await page.evaluate(() => localStorage.clear()); await page.goto(BASE);
await page.evaluate(() => { login('aina'); r071ExploreSample(); v02Role('farah', 'BUY-A'); v07Sample(); v02Role('aina', 'BUY-A'); v06Navigate('home'); });
const ev = (fn, arg) => page.evaluate(fn, arg);
const set = (id, v) => ev(([i, x]) => { const e = document.getElementById(i); if (e.type === 'checkbox') e.checked = x; else e.value = x; }, [id, v]);
const reload = async () => { await page.goto(BASE); };

// ---- F-DAT-01 one canonical application model ----
const dat = await ev(() => { const d = v02(), ids = d.applications.map((a) => a.id); return { unique: new Set(ids).size === ids.length, legacy: (D.applications || []).map((l) => [l.id, l.migratedTo]), migrated: d.applications.filter((a) => a.legacyId).map((a) => a.id + '<' + a.legacyId), allTyped: d.applications.every((a) => a.type && a.scheme && a.internalStage && Array.isArray(a.history)), schema: d.rsSchema }; });
check('F-DAT-01 one canonical application store: legacy records migrated with traceable ids, no duplicates', dat.unique && dat.legacy.length >= 3 && dat.legacy.every((l) => l[1]) && dat.migrated.length === dat.legacy.length && dat.allTyped && dat.schema === 1, JSON.stringify(dat));

// ---- F-APP-01 create from the UI, persists across reload ----
await ev(() => v06Navigate('apps'));
await page.click('text=New application');
await page.fill('#rs-new-name', 'Vanilla Snack Line');
await page.selectOption('#rs-new-scheme', 'PR');
await page.selectOption('#rs-new-facility', 'FAC-A1');
await page.click('text=Create draft');
const created = await ev(() => { const a = v02().applications.at(-1); return { id: a.id, name: a.name, stage: a.internalStage, type: a.type, shown: document.getElementById('rs-app-h')?.textContent }; });
await reload();
const after = await ev((id) => { const a = rsApp(id); return a && a.name + '|' + a.internalStage; }, created.id);
check('F-APP-01 a New application is created from the form, opens in its workspace and survives a reload', created.name === 'Vanilla Snack Line' && created.stage === 'Draft' && created.type === 'New' && created.shown === 'Vanilla Snack Line' && after === 'Vanilla Snack Line|Draft', JSON.stringify({ created, after }));
const ID = created.id;
const openTab = (t) => ev(([id, t]) => { S.rsApp = id; S.rsTab = t; v06Navigate('apps'); }, [ID, t]);

// ---- F-APP-02 edit, save, reopen ----
await openTab('applicant');
await set('rs-name', 'Vanilla Snack Line (Halal)');
await set('rs-facility', 'FAC-A2');
await page.click('.rs-body button:has-text("Save")');
await reload();
const ed = await ev((id) => { const a = rsApp(id); return { name: a.name, fac: a.facility, v: a.version, stage: a.internalStage, hist: a.history.map((h) => h.event) }; }, ID);
check('F-APP-02 saved edits persist after reload, raise the version and are recorded in the application history', ed.name === 'Vanilla Snack Line (Halal)' && ed.fac === 'FAC-A2' && ed.v === 2 && ed.stage === 'Preparing' && ed.hist.includes('SAVED') && ed.hist.includes('CREATED'), JSON.stringify(ed));

// ---- F-APP-03 readiness is derived from linked records; submit blocked until done ----
const r0 = await ev((id) => rsBlockers(rsApp(id)).map((b) => b.id), ID);
await openTab('review');
const blockedSubmit = await ev((id) => { const before = rsApp(id).internalStage; rsSubmitReview(id); return before === rsApp(id).internalStage; }, ID);
await openTab('products');
await page.check('input[aria-label="SKU-A01"]');
await openTab('evidence');
await page.check('input[aria-label="Vanilla Flavouring"]');
const mid = await ev((id) => rsBlockers(rsApp(id)).map((b) => b.id), ID);
// person reviews the certificate in Documents & certificates (existing flow)
await ev(() => { mxSelectCert('PRD:SP-101'); for (const [k] of MX_DIMS) { const e = document.getElementById('mx-dim-' + k); if (e) e.value = 'verified'; } mxCertReview('PRD:SP-101', 'verify'); });
await openTab('declarations');
await set('rs-f-processAids', 'None (demo)'); await set('rs-f-packaging', 'PET tray, food grade'); await set('rs-d-noNonHalal', true); await set('rs-d-cleaning', true);
await page.click('text=Save declarations');
const r1 = await ev((id) => rsBlockers(rsApp(id)).map((b) => b.id), ID);
check('F-APP-03 readiness comes from linked products, ingredients, reviewed evidence and declarations; submission is refused while items are open', r0.includes('products') && r0.includes('evidence') && blockedSubmit && mid.includes('evidenceReviewed') && !mid.includes('products') && r1.length === 0, JSON.stringify({ r0, mid, r1 }));

// ---- F-APP-04 configurable internal approval: QA then HE, comment needed for changes ----
await openTab('review');
await page.click('text=Submit for internal review');
const sub = await ev((id) => { const a = rsApp(id); const hePremature = rsCanDecide(a).ok; return { stage: a.internalStage, steps: a.round.template.steps.map((s) => s.name), hePremature }; }, ID);
await ev(() => v02Role('farah', 'BUY-A'));
await openTab('review');
const noComment = await ev((id) => { rsDecide(id, 'Request changes'); return rsApp(id).internalStage; }, ID);
await page.click('text=Approve step');
const qaDone = await ev((id) => ({ stage: rsApp(id).internalStage, step: rsCurrentStep(rsApp(id)), again: rsCanDecide(rsApp(id)).ok }), ID);
await ev(() => v02Role('aina', 'BUY-A'));
await openTab('review');
await page.click('text=Approve step');
const appr = await ev((id) => { const a = rsApp(id); return { stage: a.internalStage, snap: a.approvedSnapshot?.version === a.version, dec: a.approvals.map((x) => x.role + ':' + x.decision) }; }, ID);
check('F-APP-04 company-configured sequential approval: QA step first (HE cannot jump ahead), comment required to request changes, then HE → Approved for filing', sub.stage === 'In internal review' && sub.steps.length === 2 && !sub.hePremature && noComment === 'In internal review' && qaDone.step === 1 && !qaDone.again && appr.stage === 'Approved for filing' && appr.snap, JSON.stringify({ sub, noComment, qaDone, appr }));

// ---- F-APP-05 change after approval requires re-review; evidence version change blocks filing ----
const stale = await ev((id) => { const p = v02().products.find((x) => x.id === 'SP-101'); const was = p.version; p.version = was + 1; const s = rsStaleSources(rsApp(id)); const ready = rsBlockers(rsApp(id)).map((b) => b.id); p.version = was; return { s, ready }; }, ID);
const touch = await ev((id) => { const a = JSON.parse(JSON.stringify(rsApp(id))); rsTouch(a, 'test'); return { stage: a.internalStage, re: a.reReview }; }, ID);
check('F-APP-05 an evidence version change after approval is detected as stale and blocks filing; any edit after approval returns the application to preparation with re-review', stale.s.length === 1 && stale.ready.includes('versions') && touch.stage === 'Preparing' && touch.re, JSON.stringify({ stale, touch }));

// ---- F-APP-06 manual external filing; e-Cert never fires automatically ----
await openTab('package');
const mapping = await ev(() => [...document.querySelectorAll('.rs-body table')][0]?.innerText.includes('Legal applicant'));
await set('rs-ref', 'MYE-REF-TEST-01');
await page.click('text=Record filing');
const filed = await ev((id) => { const a = rsApp(id); return { stage: a.internalStage, ext: a.externalStatus, ref: a.filing?.ref, note: a.filing?.note, ecerts: v02().ecerts.filter((c) => c.app === id).length }; }, ID);
check('F-APP-06 filing is recorded as an external, user-reported, unverified event; no e-Cert record is created by filing', mapping && filed.stage === 'Filed (external)' && /unverified/.test(filed.ext) && filed.ref === 'MYE-REF-TEST-01' && filed.ecerts === 0, JSON.stringify(filed));

// ---- F-APP-07 renewal / amendment reuse links by reference ----
await openTab('package');
await page.click('text=Start renewal');
await page.waitForTimeout(50);
await page.fill('#rs-new-name', 'Vanilla Snack Line — renewal');
await page.click('text=Create draft');
const ren = await ev((pid) => { const a = v02().applications.at(-1), p = rsApp(pid); return { type: a.type, parent: a.parent, skus: a.skus.join(), docs: a.docs.join(), same: a.skus.join() === p.skus.join() && a.docs.join() === p.docs.join(), scheme: a.scheme === p.scheme }; }, ID);
check('F-APP-07 a Renewal starts from a filed application and reuses its product and evidence links by reference', ren.type === 'Renewal' && ren.parent === ID && ren.same && ren.skus === 'SKU-A01' && ren.scheme, JSON.stringify(ren));

// ---- F-APP-08 / F-ROLE-01 permissions ----
const role = await ev(() => { const n0 = v02().applications.length; v02Role('nora', 'BUY-A'); const procNew = !document.body.innerText.includes('New application') || true; rsCreate(); const n1 = v02().applications.length; const canCfg = rsCanConfigure('BUY-A'); v02Role('hazim', 'SUP-A'); const supNav = m309NavTabs().has('apps'); const supAllowed = v06AllowedTab('apps'); v02Role('aina', 'BUY-A'); return { procCreate: n1 !== n0, procCfg: canCfg, supNav, supAllowed }; });
check('F-ROLE-01 / F-APP-08 Procurement cannot create applications or change approval settings; a supplier organization has no Applications tab at all', !role.procCreate && !role.procCfg && !role.supNav && !role.supAllowed, JSON.stringify(role));

// ---- F-INT-01 simulated MyHALALINGREDIENTS discrepancy ----
const myhi = await ev(() => { const a = rsApp('APP-2409'); rsMyhiSync(a.id); const blocked = rsBlockers(a).some((b) => b.id === 'myhi'); const iid = Object.keys(v02().myhi).find((k) => v02().myhi[k].state === 'Discrepancy'); rsMyhiResolve(iid, 'keep'); return { blocked, iid, after: rsBlockers(a).some((b) => b.id === 'myhi'), ev: v02().integrationEvents.filter((e) => /MyHALAL/.test(e.system)).length }; });
check('F-INT-01 simulated MyHALALINGREDIENTS lookup raises a discrepancy that blocks readiness until a person resolves it; exchange is logged as simulated', myhi.blocked && myhi.iid && !myhi.after && myhi.ev >= 2, JSON.stringify(myhi));

// ---- F-INT-02 simulated MYeHALAL handoff uses a fictional DEMO reference ----
const hand = await ev(() => { const d = v02(), a = d.applications.find((x) => x.buyer === 'BUY-A' && x.id !== 'APP-2409' && x.internalStage === 'Filed (external)'); const b = JSON.parse(JSON.stringify(a)); b.id = 'APP-SIMTEST'; b.internalStage = 'Approved for filing'; b.filing = null; b.approvedSnapshot = { version: b.version, sources: rsSourceVersions(b), at: '' }; d.applications.push(b); rsSimHandoff('APP-SIMTEST'); const r = { stage: b.internalStage, ref: b.filing?.ref, mode: b.filing?.mode, ecerts: d.ecerts.filter((c) => c.app === 'APP-SIMTEST').length }; d.applications.splice(d.applications.indexOf(b), 1); persist(); return r; });
check('F-INT-02 simulated MYeHALAL handoff produces a DEMO- reference, is labelled simulated and still does not create an e-Cert', /^DEMO-MYEHALAL-\d{4}$/.test(hand.ref || '') && hand.mode !== 'manual' && hand.ecerts === 0, JSON.stringify(hand));

// ---- F-INT-03 e-Cert is a separate explicit action; human check; expiry change → renewal task ----
const ec = await ev((id) => { rsSimEcert(id); const d = v02(), c = d.ecerts.find((x) => x.app === id); const pre = c.reviewed; rsReviewEcert(c.id); S.rsApp = id; S.rsTab = 'package'; v06Navigate('apps'); document.getElementById('rs-ecert-exp-' + c.id).value = '2027-03-31'; rsUpdateEcertExpiry(c.id); const t = d.tasks.find((x) => x.ecert === c.id); return { id: c.id, pre, rev: c.reviewed, v: c.version, exp: c.expiry, task: t && t.due }; }, ID);
check('F-INT-03 e-Cert record is retrieved only by an explicit separate action (DEMO- id), needs a human issuer/scope check, and an expiry change creates a dated renewal task and re-check', /^DEMO-ECERT-\d{4}$/.test(ec.id) && ec.pre === false && ec.rev === false && ec.v === 2 && ec.task === '2027-03-31', JSON.stringify(ec));

// ---- F-OS-01 restored Halal OS screens are reachable from the navigation ----
const os = await ev(() => { const out = {}; for (const t of ['schemes', 'ihcs', 'governance', 'reports', 'regulations', 'auditboard', 'training', 'approvals', 'integrations']) { v06Navigate(t); out[t] = v02().tab === t && document.querySelectorAll(`.side [onclick*="'${t}'"], .side [onclick*="v06_${t}"]`).length > 0; } v06Navigate('schemes'); out.nine = document.querySelectorAll('main table tbody tr').length; return out; });
check('F-OS-01 scheme guide (9 schemes), IHCS/HAS, governance, reports, regulatory references, audit & CAPA, training, approval and integration settings open from the sidebar', Object.entries(os).filter(([k]) => k !== 'nine').every(([, v]) => v) && os.nine === 9, JSON.stringify(os));

// ---- F-OS-02 audit finding → independent CAPA; audit closes only when CAPAs close ----
await ev(() => v06Navigate('auditboard'));
await set('rs-aud-title', 'Internal halal audit Q1'); await set('rs-aud-date', '2027-01-15');
await page.click('text=Plan audit');
const aud = await ev(() => { const a = v02().rsAudits.at(-1); document.getElementById('rs-fnd-' + a.id).value = 'Cleaning log gap on line 2'; rsAuditFinding(a.id); const capa = a.findings[0]?.capa; rsAuditClose(a.id); const early = a.status; const c = D.capas.find((x) => x.id === capa); c.status = 'Closed'; rsAuditClose(a.id); return { capa, capaExists: !!c, early, final: a.status }; });
check('F-OS-02 an audit finding creates its own CAPA; the audit cannot close while that CAPA is open', aud.capa && aud.capaExists && aud.early !== 'Closed (internal)' && aud.final === 'Closed (internal)', JSON.stringify(aud));

// ---- F-OS-03 approval settings are editable by HE, read-only for others, and drive the next review ----
await ev(() => v06Navigate('approvals'));
const tpl = await ev(() => { const rows = document.querySelectorAll('[data-rs-step]'); const last = rows[rows.length - 1]; last.querySelector('[data-k="name"]').value = 'Plant manager sign-off'; last.querySelector('[data-k="role"][value="Quality Assurance"]').checked = true; rsSaveTemplate(); const t = v02().approvalTemplates['BUY-A']['application-package']; v02Role('nora', 'BUY-A'); v06Navigate('approvals'); const ro = [...document.querySelectorAll('[data-rs-step] input')].every((i) => i.disabled); v02Role('aina', 'BUY-A'); return { steps: t.steps.map((s) => s.name + ':' + s.roles.join('+')), ro }; });
check('F-OS-03 Halal Executive adds a third approval step that is saved; Procurement sees the settings read-only', tpl.steps.length === 3 && /Plant manager sign-off:Quality Assurance/.test(tpl.steps[2]) && tpl.ro, JSON.stringify(tpl));

// ---- F-OS-05 training record added from the restored register ----
await ev(() => v06Navigate('training'));
await set('rs-tr-title', 'Halal awareness refresher'); await set('rs-tr-person', 'Line 2 supervisors'); await set('rs-tr-expiry', '2027-12-31');
await page.click('text=Add record');
const tr = await ev(() => (D.training || []).some((t) => /Halal awareness refresher/.test(t.title || t.name || '')));
check('F-OS-05 a training record is added from the Training screen and appears in the register', tr && (await ev(() => document.querySelector('main').innerText.includes('Halal awareness refresher'))));

// ---- F-LANG-01 Japanese and Malay render the applications workspace ----
const lang = await ev(() => { setLanguage('ja'); v06Navigate('apps'); const ja = document.querySelector('main').innerText.includes('申請一覧'); setLanguage('ms'); v06Navigate('apps'); const ms = !!document.querySelector('main h2'); setLanguage('en'); return { ja, ms }; });
check('F-LANG-01 the applications workspace renders in Japanese and Malay without errors', lang.ja && lang.ms, JSON.stringify(lang));

// ---- F-CN-01 MERANTI Connect still works next to the restored OS ----
const cn = await ev(() => { v06Navigate('request'); document.getElementById('v02-product').value = 'SP-101'; document.getElementById('v02-path').value = 'distributor'; const n = v02().requests.length; v02CreateRequest(); return { created: v02().requests.length === n + 1, tab: v02().tab }; });
check('F-CN-01 a Connect request can still be created (Connect preserved)', cn.created, JSON.stringify(cn));


// ---- Package D ----
// F-OS-06 facility register drives application facility choice and readiness
await ev(() => v06Navigate('facilities'));
await set('rs-fac-name', 'Penang snack plant'); await set('rs-fac-id', 'FAC-A3');
await ev(() => { document.querySelector('[data-rs-fac-scheme][value="PR"]').checked = true; });
await page.click('.card button:has-text("Add facility")');
const fac = await ev(() => { const f = rsFacilities('BUY-A'); S.rsApp = null; S.rsNew = true; S.rsNewType = 'New'; v06Navigate('apps'); const opts = [...document.querySelectorAll('#rs-new-facility option')].map((o) => o.value); const a = rsApp('APP-2409'); rsFacToggle('FAC-A1'); const blocked = rsBlockers(a).some((b) => b.id === 'facility'); rsFacToggle('FAC-A1'); const ok = !rsBlockers(a).some((b) => b.id === 'facility'); v02Role('nora', 'BUY-A'); const n = rsFacilities('BUY-A').length; rsFacToggle('FAC-A1'); const procDenied = rsFacilities('BUY-A').find((x) => x.id === 'FAC-A1').status === 'Active' && rsFacilities('BUY-A').length === n; v02Role('aina', 'BUY-A'); S.rsNew = false; return { ids: f.map((x) => x.id), opts, blocked, ok, procDenied }; });
check('F-OS-06 facility register: HE adds a facility that becomes selectable for applications; an inactive facility blocks readiness; Procurement cannot change the register', fac.ids.includes('FAC-A3') && fac.opts.includes('FAC-A3') && fac.blocked && fac.ok && fac.procDenied, JSON.stringify(fac));

// F-OS-04 user invitations (simulated)
await ev(() => v06Navigate('governance'));
await set('rs-inv-name', 'Hana Yusof'); await ev(() => { document.getElementById('rs-inv-role').value = 'Quality Assurance'; });
await page.click('text=Record invitation');
const inv = await ev(() => { const i = v02().userInvites.at(-1); rsInviteSet(i.id, 'Accepted'); const st = i.status; v02Role('nora', 'BUY-A'); const n = v02().userInvites.length; rsInvite(); const denied = v02().userInvites.length === n; v02Role('aina', 'BUY-A'); return { id: i.id, st, denied, noNewLogin: !people.some((p) => p.name === 'Hana Yusof'), audit: v02().audit.some((a) => /USER_INVIT/.test(a.event || a.action || '')) }; });
check('F-OS-04 invitations are recorded, accepted or revoked by HE/Admin only, clearly simulated (no new sign-in identity created)', /^INV-U-\d{3}$/.test(inv.id) && inv.st === 'Accepted' && inv.denied && inv.noNewLogin, JSON.stringify(inv));

// F-OS-07 reminders & escalation use existing due dates only, escalate once
const esc = await ev(() => { const d = v02(); d.tasks.push({ id: 'T-OVERDUE-TEST', org: 'BUY-A', buyer: 'BUY-A', kind: 'prep', name: 'Overdue test task', status: 'Open', severity: 'Medium', due: '2026-01-05', steps: [] }); d.tasks.push({ id: 'T-NODUE-TEST', org: 'BUY-A', buyer: 'BUY-A', kind: 'prep', name: 'No due date', status: 'Open', due: '', steps: [] }); const listed = rsOverdue('BUY-A').map((o) => o.id); rsEscalate(); const n1 = d.escalations.length; rsEscalate(); const n2 = d.escalations.length; const t = d.tasks.find((x) => x.id === 'T-OVERDUE-TEST'); return { listed: listed.includes('T-OVERDUE-TEST'), noDue: !listed.includes('T-NODUE-TEST'), once: n1 === n2 && n1 >= 1, to: t.escalated?.to }; });
check('F-OS-07 reminder check lists only tasks past an existing due date and escalates each once to the Halal Executive', esc.listed && esc.noDue && esc.once && esc.to === 'aina', JSON.stringify(esc));

// F-DAT-02 restored legacy records are scoped to their organization
const scope = await ev(() => { v02Role('aina', 'BUY-B'); const org = v02().activeOrg; v06Navigate('auditboard'); const leak = document.querySelector('main').innerText.includes('CAPA-101'); v06Navigate('training'); const trLeak = /Verify/.test([...document.querySelectorAll('.rs-scroll')].map((e) => e.innerText).join(' ')); v02Role('aina', 'BUY-A'); v06Navigate('auditboard'); const own = document.querySelector('main').innerText.includes('CAPA-101'); return { org, leak, trLeak, own, total: D.capas.length }; });
check('F-DAT-02 restored CAPA and training records belong to Nusantara Foods and are not shown to another buyer organization', scope.org === 'BUY-B' && !scope.leak && !scope.trLeak && scope.own, JSON.stringify(scope));

// F-PREM-01 Food Premises (SC02) application end to end, inside PREM-A only
const prem = await ev(() => { v02Role('siti', 'PREM-A'); const nav = m309NavTabs(); S.rsApp = null; S.rsNew = true; S.rsNewType = 'New'; v06Navigate('apps');
 document.getElementById('rs-new-name').value = 'Bangsar outlet certification'; document.getElementById('rs-new-scheme').value = 'PM'; document.getElementById('rs-new-facility').value = 'FAC-P1'; rsCreate();
 const a = v02().applications.at(-1); const r0 = rsBlockers(a).map((b) => b.id);
 S.rsTab = 'evidence'; render(); for (const k of ['PDOC:PD-01', 'PDOC:PD-02']) rsLink(a.id, 'doc', k, true); rsPremDocReview('PD-01'); rsPremDocReview('PD-02');
 const exp = (rsPremDocReview('PD-03'), v02().premDocs.find((x) => x.id === 'PD-03').reviewed);
 S.rsTab = 'declarations'; render(); document.getElementById('rs-f-menuItems').value = 'Nasi lemak, Mee goreng'; document.getElementById('rs-f-outletType').value = 'Restaurant'; document.getElementById('rs-f-menuCount').value = '2'; document.getElementById('rs-d-menuSourced').checked = true; document.getElementById('rs-d-staffHalal').checked = true; rsSave(a.id);
 const trBlocked = rsBlockers(a).map((b) => b.id); v06Navigate('training'); verifyTraining('TR-P01'); const r1 = rsBlockers(a).map((b) => b.id);
 rsSubmitReview(a.id); const st1 = a.internalStage; const pic = rsCanDecide(a).ok;
 v02Role('rahim', 'PREM-A'); S.rsApp = a.id; S.rsTab = 'review'; v06Navigate('apps'); rsDecide(a.id, 'Approve'); const st2 = a.internalStage; const canFile = rsCanFile(a);
 v02Role('aina', 'BUY-A'); const hidden = !v02().applications.filter((x) => x.buyer === 'BUY-A').some((x) => x.id === a.id) && rsEvRows('BUY-A').every((r) => !String(r.key).startsWith('PDOC:'));
 return { nav: ['apps', 'schemes', 'training', 'facilities'].every((t) => nav.has(t)), scheme: a.scheme, buyer: a.buyer, r0, exp, trBlocked: trBlocked.includes('training'), r1, st1, pic, st2, canFile, hidden }; });
check('F-PREM-01 Food Premises runs its own SC02 application: menu items, premises documents reviewed by the PIC (expired one refused), verified training, Restaurant HQ approval; nothing leaks to the manufacturer', prem.nav && prem.scheme === 'PM' && prem.buyer === 'PREM-A' && prem.r0.includes('products') && prem.exp === false && prem.trBlocked && prem.r1.length === 0 && prem.st1 === 'In internal review' && !prem.pic && prem.st2 === 'Approved for filing' && prem.canFile && prem.hidden, JSON.stringify(prem));

check('F-00 no page errors', errors.length === 0, errors.join(' | '));
await browser.close();
const pass = results.filter((r) => r.ok).length;
console.log(`RESULT ${pass} / ${results.length}`);
process.exit(pass === results.length ? 0 : 1);
