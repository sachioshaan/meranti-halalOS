// MERANTI Assistant — CEO review refinements (P0-01…P0-05, UX-01…05): FIX-* acceptance checks.
// Each check verifies state transitions, persisted values, permissions and the absence of side effects.
// Usage:  node tests/serve.mjs 8096 &   then   BASE=http://localhost:8096/ node tests/assistant-fix.e2e.mjs
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const axeSrc = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const BASE = process.env.BASE || 'http://localhost:8096/';
const results = [];
const check = (id, ok, detail = '') => { results.push({ id, ok: !!ok }); console.log(`${ok ? 'PASS' : 'FAIL'} ${id}${detail ? ' — ' + detail : ''}`); };
const browser = await chromium.launch();
const errors = [], external = [];
const host = new URL(BASE).host;
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => errors.push(e.message));
page.on('request', (r) => { const u = new URL(r.url()); if (!['data:', 'blob:'].includes(u.protocol) && u.host !== host) external.push(r.url()); });
await page.goto(BASE); await page.evaluate(() => localStorage.clear()); await page.goto(BASE);
const ev = (fn, arg) => page.evaluate(fn, arg);
await ev(() => { login('aina'); r071ExploreSample(); });
const text = () => ev(() => document.querySelector('main').innerText);

// ================= RETRIEVE =================
// Full simulated retrieval through the human-review and controlled-import gates (HE Aina resolves, stages, verifies and publishes).
const RID = await ev(() => {
 asStart('retrieve'); const sid = S.as.sid; render();
 document.getElementById('as-r-source').value = 'mye'; asRetrieveSource(sid); asRetrieveSelect(sid, 'DEMO-MYE-HIST-2023-0412'); asRetrieveLoad(sid);
 const s = asSession(sid); for (const i of s.data.items.filter((x) => x.needsReview && !x.decision)) asRetrieveDecide(sid, i.key, i.options[i.key === 'fac' ? 1 : 0]);
 asRetrieveConfirm(sid); asRetrieveStage(sid); for (const id of s.data.rowIds || []) { v07Approve(id); v07Publish(id); }
 asRetrievePublish(sid); return sid; });
const r1 = await ev((sid) => { const s = asSession(sid), a = rsApp(s.data.appId); return { id: a?.id, stage: a?.internalStage, status: a?.status, h: a?.historical, prov: a?.provenance?.ref, snap: !!a?.provenance?.snapshot, audit: v02().audit.some((e) => e.event === 'APP_RETRIEVED' && e.subject === a?.id), inApps: (() => { v06Navigate('apps'); return document.querySelector('main').innerText.includes(a.id); })(), session: s.status }; }, RID);
check('FIX-RET-01 importing a simulated historical application creates one record with source type, source reference, original status, import time, importing user and verification state (visible in Application Management)',
 r1.stage === 'Historical record (imported)' && r1.h?.sourceType === 'mye' && r1.h?.sourceRef === 'DEMO-MYE-HIST-2023-0412' && r1.h?.originalStatus === 'Certified (historical record, simulated)' && !!r1.h?.importedAt && r1.h?.importedBy === 'aina' && r1.h?.verification === 'Unverified' && r1.prov === 'DEMO-MYE-HIST-2023-0412' && r1.snap && r1.audit && r1.inApps && r1.session === 'Completed', JSON.stringify(r1));
const APPH = r1.id;
const r2 = await ev((id) => { const d = v02(), a = rsApp(id), ec = d.ecerts.length; S.rsApp = id; S.rsTab = 'overview'; v06Navigate('apps'); const t = document.querySelector('main').innerText;
 rsSimEcert(id); const ecAfter = d.ecerts.length; rsSubmitReview(id); const st = a.internalStage; const badge = rsStageBadge(a); const next = rsNextAction(a);
 return { filing: a.filing || null, ext: a.externalStatus, notCert: !/^(Certified|Approved|Filed)/.test(a.internalStage), detail: ['External status unverified', 'Not verified', 'SIMULATED', 'This is not a filing and not a certification'].every((w) => t.includes(w)), ecUnchanged: ec === ecAfter, stageKept: st === 'Historical record (imported)', badge: /Historical record/.test(badge), next, official: a.historical.officialStatus }; }, APPH);
check('FIX-RET-02 the unverified historical status is not shown as a filing or a certification: no filing record, “External status unverified” on the record, e-Cert simulation and internal submission refused',
 r2.filing === null && /External status unverified/.test(r2.ext) && r2.notCert && r2.detail && r2.ecUnchanged && r2.stageKept && r2.badge && /unverified/i.test(r2.next) && /Not verified/.test(r2.official), JSON.stringify(r2));
const r3 = await ev(() => { const n = v02().applications.length, drafts = v07Model().drafts.length; asStart('retrieve'); const sid = S.as.sid; render(); document.getElementById('as-r-source').value = 'mye'; asRetrieveSource(sid); asRetrieveSelect(sid, 'DEMO-MYE-HIST-2023-0412'); asRetrieveLoad(sid);
 const s = asSession(sid), app = s.data.items.find((i) => i.key === 'app'); for (const i of s.data.items.filter((x) => x.needsReview && !x.decision)) asRetrieveDecide(sid, i.key, i.options[0]); asRetrieveConfirm(sid); asRetrieveStage(sid); asRetrievePublish(sid);
 const out = { app: app.status, apps: v02().applications.length - n, drafts: v07Model().drafts.length - drafts, toast: S.toast }; asCancel(sid); return out; });
check('FIX-RET-03 repeating the import is recognised as a duplicate: no second application record and no second staged row', r3.app === 'Duplicate candidate' && r3.apps === 0 && r3.drafts === 0 && /duplicate/i.test(r3.toast || ''), JSON.stringify(r3));
// file handoff → Data Management → reload → return to the same session
await ev(() => { S.as = { view: 'home' }; v06Navigate('assistant'); });
// Ver 2.2 (PM-201): the local-file route now sits in the Retrieve method chooser (same asStart('file') workflow).
await page.click('button:has-text("Start Retrieve")'); await page.click('[data-cx-route="file"]');
const f0 = await ev(() => { const s = asSession(S.as.sid); return { sid: s.id, kind: s.kind, src: s.data.source, step: s.step, t: document.querySelector('main').innerText }; });
await page.click('button:has-text("Go to Data Management → Imports")');
const f1 = await ev(() => ({ tab: v02().tab, banner: !!document.querySelector('.as-return'), apps: v02().applications.length }));
await ev(() => v07Stage([{ type: 'Ingredient', name: 'Historical Cocoa Powder', source: 'SP-102', certificate: '', expiry: '', sku: '', application: '', ingredient: '' }], 'historical-2021.csv'));
await page.reload();
await ev(() => v06Navigate('onboarding'));
const f2 = await ev(() => ({ banner: document.querySelector('.as-return')?.innerText || '' }));
await page.click('.as-return button:has-text("Return to Retrieve")');
const f3 = await ev((sid) => { const s = asSession(sid); return { tab: v02().tab, sid: S.as?.sid, returned: !!s.data.handoff.returned, jobs: s.data.handoff.jobs, shown: document.querySelector('main').innerText.includes(s.data.handoff.jobs[0] || '§') }; }, f0.sid);
const f4 = await ev((sid) => { asFileFinish(sid); return { st: asSession(sid).status, apps: v02().applications.length, log: asSession(sid).log.map((l) => l.event) }; }, f0.sid);
check('FIX-RET-04 file import handoff explains destination, formats, review and limits, survives a reload and returns to the same Assistant session; no application is created from the file',
 f0.kind === 'retrieve' && f0.src === 'file' && f0.step === 2 && ['Data Management → Imports', 'Supported formats', 'CSV', 'Review needed', 'Current limit', 'How to return'].every((w) => f0.t.includes(w)) && f1.tab === 'onboarding' && f1.banner && /Return to Retrieve/.test(f2.banner) && f3.tab === 'assistant' && f3.sid === f0.sid && f3.returned && f3.jobs.length === 1 && f3.shown && f4.st === 'Completed' && f4.apps === f1.apps && f4.log.includes('HANDOFF_TO_DATA_MANAGEMENT') && f4.log.includes('RETURNED_FROM_DATA_MANAGEMENT'),
 JSON.stringify({ f0: { ...f0, t: undefined }, f1, f2, f3, f4 }));
const r5 = await ev((appA) => { const d = v02(), audits = d.audit.filter((e) => e.event === 'ASSISTANT_CROSS_ORG_DENIED').length; asStart('retrieve'); const sid = S.as.sid; render(); document.getElementById('as-r-source').value = 'mye'; asRetrieveSource(sid);
 const listed = asHistFor('mye', 'BUY-A').some((h) => h.org !== 'BUY-A'); asRetrieveSelect(sid, 'DEMO-MYE-HIST-2023-0990'); const sel = asSession(sid).data.ref || null; asCancel(sid);
 v02Role('hana', 'BUY-B'); const n = d.assistant.sessions.length; asRenewFrom(appA); const bRenew = d.assistant.sessions.length === n; const bList = asHistFor('meranti', 'BUY-B').some((x) => x.ref === appA); const bSess = asSession(sid); v02Role('aina', 'BUY-A');
 return { listed, sel, audited: d.audit.filter((e) => e.event === 'ASSISTANT_CROSS_ORG_DENIED').length === audits + 1, bRenew, bList, bSess }; }, APPH);
check('FIX-RET-05 cross-organization historical lookup is denied: another org’s record is not listed or selectable (audited), and Harbor Foods cannot list, renew or open Nusantara’s imported record or session',
 !r5.listed && r5.sel === null && r5.audited && r5.bRenew && !r5.bList && r5.bSess === null, JSON.stringify(r5));

// ================= RENEW / IMPACT ASSESSMENT =================
await ev((id) => { S.as = { view: 'retrieve', sid: null }; asRenewFrom(id); }, APPH);
const n1 = await ev((base) => { const s = asSession(S.as.sid), d = v02(); const sup = s.data.rows.find((r) => r.area === 'Suppliers' && r.item === 'Cane Sugar'), bom = s.data.rows.find((r) => r.area === 'BOM / formulation' && r.item.startsWith('SKU-A03'));
 const ss = asImpactScope(s, sup), sb = asImpactScope(s, bom); return { sid: s.id, base: s.data.baseId === base, step: s.step, sup: sup?.change, supAssess: asNeedsAssessment(sup), bomAssess: asNeedsAssessment(bom), ss, sb, unchangedAssess: s.data.rows.filter((r) => r.change === 'Unchanged').some(asNeedsAssessment), ingName: d.ingredients.find((i) => i.id === ss.ingredients[0])?.name }; }, APPH);
check('FIX-REN-01 a supplier/ingredient change is linked to its ingredient, supplier product, affected SKUs/BOM and applications (started from the imported record)',
 n1.base && n1.step === 2 && n1.sup === 'Modified' && n1.supAssess && n1.bomAssess && !n1.unchangedAssess && n1.ingName === 'Cane Sugar' && n1.ss.sourceProduct && n1.ss.skus.length >= 1 && n1.ss.apps.includes(APPH) && n1.sb.skus.join() === 'SKU-A03' && n1.sb.ingredients.length >= 1, JSON.stringify(n1));
const imp0 = await ev(() => v02().impacts.length);
await page.click('button:has-text("Create renewal draft")');
const n2 = await ev((base) => { const s = asSession(S.as.sid), d = v02(), a = rsApp(s.data.appId), ids = a.impactIds || [], imps = ids.map((id) => d.impacts.find((i) => i.id === id)); const t = document.querySelector('main').innerText;
 return { app: a.id, ids, all: imps.every((i) => i && i.origin === 'renewal' && i.status === 'QA Review Pending' && i.baselineApp === base && i.renewalApp === a.id && i.sessionId === s.id), skus: imps.map((i) => i.skus.join('+')), inView: t.includes('Impact assessments') && ids.every((id) => t.includes(id)), parent: rsApp(base).internalStage }; }, APPH);
await page.click(`button:has-text("Open impact assessment") >> nth=0`);
const n2b = await ev((ids) => ({ tab: v02().tab, card: !!document.getElementById('as-ia-' + ids[0]), focus: !!document.querySelector('.as-ia.as-focus'), connectGuide: document.querySelector('main').innerText.length > 400 }), n2.ids);
check('FIX-REN-02 the renewal creates linked impact-assessment drafts (QA Review Pending) that keep the baseline, renewal and session references, appear in Renew and open in Audit & CAPA; the parent stays unchanged',
 n2.ids.length === 2 && n2.all && n2.inView && n2.parent === 'Historical record (imported)' && n2b.tab === 'auditboard' && n2b.card && n2b.focus, JSON.stringify({ n2, n2b, created: imp0 }));
const n3 = await ev((ctx) => { const d = v02(), before = d.impacts.length; asRenewAssess(ctx.sid); const again = d.impacts.length;
 asStart('renew'); const s2 = S.as.sid; asRenewSelect(s2, ctx.base); asRenewAssess(s2); const linked = Object.values(asSession(s2).data.impacts || {}); const after = d.impacts.length; asRenewGenerate(s2); const dupDraft = d.applications.filter((a) => a.parent === ctx.base && a.type === 'Renewal').length; asCancel(s2);
 return { same: before === again && again === after, linked, dupDraft }; }, { sid: n1.sid, base: APPH });
check('FIX-REN-03 repeating the reassessment (same workflow or a new comparison of the same baseline) reuses the existing assessments: no duplicate assessment and no duplicate renewal draft',
 n3.same && n3.linked.length === 2 && n3.linked.every((id) => n2.ids.includes(id)) && n3.dupDraft === 1, JSON.stringify(n3));
const n4 = await ev((ctx) => { const d = v02(), a = rsApp(ctx.app), id = ctx.ids[0], imp = d.impacts.find((i) => i.id === id), stage0 = a.internalStage;
 const blk = rsBlockers(a).find((b) => b.id === 'impact'); rsSubmitReview(a.id); const submitBlocked = a.internalStage === stage0;
 asImpactClose(id); const heBeforeQa = imp.status; asImpactQa(id); const heAsQa = imp.status;
 v02Role('nora', 'BUY-A'); asImpactQa(id); const proc = imp.status;
 v02Role('farah', 'BUY-A'); v06Navigate('auditboard'); asImpactQa(id); const qaEmpty = imp.status; asImpactClose(id); const qaClose = imp.status;
 for (const k of ['finding', 'plan', 'evidence']) document.getElementById(`as-ia-${k}-${id}`).value = 'Demo ' + k; asImpactQa(id); const qa = imp.status;
 v02Role('hana', 'BUY-B'); asImpactClose(id); const other = imp.status;
 v02Role('aina', 'BUY-A'); asImpactClose(id); const closed = imp.status; const stillOpen = rsBlockers(a).find((b) => b.id === 'impact');
 const id2 = ctx.ids[1], i2 = d.impacts.find((i) => i.id === id2); v02Role('farah', 'BUY-A'); v06Navigate('auditboard'); for (const k of ['finding', 'plan', 'evidence']) document.getElementById(`as-ia-${k}-${id2}`).value = 'Demo ' + k; asImpactQa(id2); v02Role('aina', 'BUY-A'); asImpactClose(id2);
 const done = rsBlockers(a).find((b) => b.id === 'impact'); const audit = ['IMPACT_ASSESSMENT_CREATED', 'IMPACT_QA_VERIFIED', 'IMPACT_CLOSED_INTERNAL'].every((e) => d.audit.some((x) => x.event === e && (x.subject === id || x.subject === id2)));
 return { blk: !!blk, submitBlocked, heBeforeQa, heAsQa, proc, qaEmpty, qaClose, qa, other, closed, stillOpen: !!stillOpen, i2: i2.status, done: !!done, audit, review: d.reviews.some((r) => r.impactId === id) }; }, { app: n2.app, ids: n2.ids });
check('FIX-REN-04 a pending mandatory assessment blocks internal review; no shortcut: HE cannot close before QA or act as QA, Procurement and another org are refused, QA needs finding/plan/evidence and cannot close; after QA verification and HE closure the blocker clears',
 n4.blk && n4.submitBlocked && n4.heBeforeQa === 'QA Review Pending' && n4.heAsQa === 'QA Review Pending' && n4.proc === 'QA Review Pending' && n4.qaEmpty === 'QA Review Pending' && n4.qaClose === 'QA Review Pending' && n4.qa === 'QA Verified' && n4.other === 'QA Verified' && n4.closed === 'Closed' && n4.stillOpen && n4.i2 === 'Closed' && !n4.done && n4.audit && n4.review, JSON.stringify(n4));

// ================= APPLY =================
const AP = await ev(() => { asStart('apply'); const sid = S.as.sid; render(); document.getElementById('as-ap-name').value = 'Vanilla Oat Drink line'; document.getElementById('as-ap-scheme').value = 'PR'; document.getElementById('as-ap-facility').value = 'FAC-A1'; asApplySetup(sid);
 asApplyToggle(sid, 'sku', 'SKU-A01', true); asApplyToggle(sid, 'doc', 'PRD:SP-101', true); const d = v02(), n = d.applications.length, ings = JSON.stringify(d.ingredients), prods = JSON.stringify(d.products); asApplyCreate(sid); asApplyCreate(sid);
 const a = rsApp(asSession(sid).data.appId); return { sid, id: a.id, created: d.applications.length - n, bySession: d.applications.filter((x) => x.provenance?.sessionId === sid).length, skus: a.skus, docs: a.docs, ingRef: rsIngredients(a).map((i) => i.id), ingsSame: ings === JSON.stringify(d.ingredients), prodsSame: prods === JSON.stringify(d.products), stage: a.internalStage }; });
check('FIX-APP-01 Apply creates exactly one canonical draft (second create refused) that references existing SKU, BOM ingredient and supplier evidence without copying master records',
 AP.created === 1 && AP.bySession === 1 && AP.skus.join() === 'SKU-A01' && AP.docs.join() === 'PRD:SP-101' && AP.ingRef.join() === 'I-A1' && AP.ingsSame && AP.prodsSame && AP.stage === 'Draft', JSON.stringify(AP));
const a2 = await ev((ap) => { const fac = JSON.stringify(rsFacilities('BUY-A')), org = v02Org('BUY-A').name; asApplyCorrect(ap.sid, 'facility'); const t1 = S.toast; asApplyCorrect(ap.sid, 'applicant'); const t = document.querySelector('main').innerText;
 return { refused: /owned by Facility register/.test(t1 || ''), facSame: fac === JSON.stringify(rsFacilities('BUY-A')), orgSame: org === v02Org('BUY-A').name, cols: ['Editing owner', 'Official mapping', 'Human review', 'Organization & Settings → Facilities', 'This application (edit here)'].every((w) => t.includes(w)) }; }, AP);
await page.click('tr:has-text("Premise / facility") button:has-text("Open owner screen")');
const a2b = await ev(() => v02().tab);
check('FIX-APP-02 a master-owned field cannot be corrected from the form preview; the preview names the owning module and opens it (Organization & Settings), and master data stays unchanged', a2.refused && a2.facSame && a2.orgSame && a2.cols && a2b === 'setup', JSON.stringify({ a2, a2b }));
// complete the application-owned fields through the Assistant, review evidence in the owning screen, then the company template decides
await ev((ap) => { asOpen('apply', ap.sid); }, AP);
for (const [k, v] of [['f-processAids', 'None (demo)'], ['f-packaging', 'PET bottle (demo)']]) { await page.fill(`#as-map-${k}`, v); await page.click(`tr:has(#as-map-${k}) button:has-text("Save correction")`); }
for (const k of ['d-noNonHalal', 'd-cleaning']) { await page.selectOption(`#as-map-${k}`, 'true'); await page.click(`tr:has(#as-map-${k}) button:has-text("Save correction")`); }
await ev(() => { v06Navigate('certificates'); mxSelectCert('PRD:SP-101'); for (const [k] of MX_DIMS) { const e = document.getElementById('mx-dim-' + k); if (e) e.value = 'verified'; } mxCertReview('PRD:SP-101', 'verify'); });
const a3 = await ev((ap) => { const a = rsApp(ap.id); const hist = a.history.filter((h) => h.event === 'SAVED').length; const v = a.version; const bl = rsBlockers(a).map((b) => b.id); rsSubmitReview(a.id); const st1 = a.internalStage;
 const heFirst = rsCanDecide(a).ok; v02Role('nora', 'BUY-A'); const proc = rsCanDecide(a).ok; v02Role('aina', 'BUY-A'); const pkg = (S.rsApp = a.id, S.rsTab = 'review', v06Navigate('apps'), true);
 return { hist, v, bl, st1, heFirst, proc, pkg, fields: a.fields.processAids, decl: a.declarations.noNonHalal }; }, AP);
await ev(() => v02Role('farah', 'BUY-A')); await ev((id) => { S.rsApp = id; S.rsTab = 'review'; v06Navigate('apps'); }, AP.id); await page.click('text=Approve step');
const a3b = await ev((id) => { const a = rsApp(id); const filedEarly = (rsRecordFiling(id), a.internalStage); return { stage: a.internalStage, step: rsCurrentStep(a), filedEarly }; }, AP.id);
await ev(() => v02Role('aina', 'BUY-A')); await ev((id) => { S.rsApp = id; S.rsTab = 'review'; v06Navigate('apps'); }, AP.id); await page.click('text=Approve step');
const a3c = await ev((id) => { const a = rsApp(id); return { stage: a.internalStage, approvals: a.approvals.map((x) => x.role + ':' + x.decision), ext: a.externalStatus, filing: a.filing || null }; }, AP.id);
check('FIX-APP-03 application-owned edits persist with version history; the company-configured approval (QA review → HE approval) is enforced: HE and Procurement cannot jump ahead, no filing before approval; approval does not create a filing',
 a3.hist >= 4 && a3.v >= 5 && a3.bl.length === 0 && a3.st1 === 'In internal review' && !a3.heFirst && !a3.proc && a3.fields === 'None (demo)' && a3.decl === true && a3b.stage === 'In internal review' && a3b.step === 1 && a3b.filedEarly === 'In internal review' && a3c.stage === 'Approved for filing' && a3c.filing === null && a3c.ext === 'Not filed', JSON.stringify({ a3, a3b, a3c }));

// ================= SYNC =================
const y1 = await ev(() => { S.as = { view: 'home' }; v06Navigate('assistant'); asStart('sync'); const y = S.as.sid; document.getElementById('as-y-sys').value = 'mye'; asSyncRun(y); const t2 = document.querySelector('main').innerText; const j = asJob(asSession(y).data.jobId);
 for (const [n, i] of j.items.entries()) if (i.needsReview && i.review === 'Open') asSyncResolve(j.id, n, 'defer'); asSyncComplete(y); const t3 = document.querySelector('main').innerText; const ie = v02().integrationEvents.find((e) => /Simulated reconciliation/.test(e.action) && e.action.includes(j.id));
 const live = /(live sync|connected to MYeHALAL|synchroni[sz]ed with (MYeHALAL|MyHALALINGREDIENTS|e-Cert))/i.test(t2 + t3); return { y, t2: ['SIMULATED · NON-LIVE', 'Last comparison performed', 'fictional fixture dated', 'nothing was read from or sent to an external system'].every((w) => t2.includes(w)), t3: t3.includes('no external or government record was read, changed or synchronized'), deferredVisible: t3.includes('Deferred'), live, ie: !!ie && /nothing sent or received/.test(ie.detail || ie.note || JSON.stringify(ie)), sim: j.simulated === true }; });
check('FIX-SYN-01 the reconciliation is clearly simulated and non-live (fixture date, last comparison, completion text); deferred items stay visible; no live/connected wording', y1.t2 && y1.t3 && y1.deferredVisible && !y1.live && y1.ie && y1.sim, JSON.stringify(y1));
const y2 = await ev(() => { asStart('sync'); const y = S.as.sid; document.getElementById('as-y-sys').value = 'myhi'; asSyncRun(y); let j = asJob(asSession(y).data.jobId);
 for (const [n, i] of j.items.entries()) if (i.needsReview && i.review === 'Open') asSyncResolve(j.id, n, i.stage ? 'stage' : 'task'); const resolved = j.items.filter((i) => i.review === 'Resolved').length;
 const d = v02(), tasks = d.tasks.length, drafts = v07Model().drafts.length; const st = asSession(y); st.step = 1; asOpen('sync', y); document.getElementById('as-y-sys').value = 'myhi'; asSyncRun(y); j = asJob(st.data.jobId);
 const carried = j.items.filter((i) => /carried/.test(i.resolution)).length; const again = j.items.findIndex((i) => /carried/.test(i.resolution)); asSyncResolve(j.id, again, 'task');
 return { resolved, tasks: d.tasks.length - tasks, drafts: v07Model().drafts.length - drafts, carried, jobs: asStore().jobs.filter((x) => x.system === 'myhi').length }; });
check('FIX-SYN-02 repeating the same comparison creates a new history entry but no duplicate tasks or staged rows; earlier resolutions are carried over', y2.resolved >= 2 && y2.tasks === 0 && y2.drafts === 0 && y2.carried === y2.resolved && y2.jobs >= 2, JSON.stringify(y2));
const y3 = await ev(() => { asStart('sync'); const y = S.as.sid; document.getElementById('as-y-sys').value = 'ecert'; asSyncRun(y); const j = asJob(asSession(y).data.jobId), n = j.items.findIndex((i) => i.needsReview), denied0 = v02().audit.filter((e) => e.event === 'DENIED').length, prods = JSON.stringify(v02().products);
 v02Role('nora', 'BUY-A'); asSyncResolve(j.id, n, 'keep'); asSyncComplete(y); const a = j.items[n].review + '/' + !!j.completed;
 v02Role('hana', 'BUY-B'); asSyncResolve(j.id, n, 'task'); const b = j.items[n].review;
 const orig = S.user; v02Role('aina', 'BUY-A'); S.user = 'siti'; asSyncResolve(j.id, n, 'defer'); const c = j.items[n].review; S.user = orig; v02Role('aina', 'BUY-A');
 return { a, b, c, denied: v02().audit.filter((e) => e.event === 'DENIED').length - denied0, prods: prods === JSON.stringify(v02().products) }; });
check('FIX-SYN-03 unauthorized resolution is rejected and audited: Procurement (resolve and complete), another organization and an inactive membership leave the item open; nothing is overwritten', y3.a === 'Open/false' && y3.b === 'Open' && y3.c === 'Open' && y3.denied >= 3 && y3.prods, JSON.stringify(y3));

// ================= UX =================
// FIX-UX-01: Aina walks the four workflows through the visible buttons, starting from the Assistant home.
await ev(() => { S.as = { view: 'home' }; v06Navigate('assistant'); });
const homeOrder = await ev(() => { const t = document.querySelector('main').innerText; const i = (w) => t.indexOf(w); return { cards: [...document.querySelectorAll('.as-card h2')].map((h) => h.textContent).join(), order: i('Start Retrieve') < i('Continue your work') && i('Continue your work') < i('Needs your action') && i('Needs your action') < i('Recent activity and history'), rule: t.includes('Rule-based · no AI model') && t.includes('rule-based, not AI') }; });
await page.click('button:has-text("Start Retrieve")'); await page.click('[data-cx-route="record"]'); await page.selectOption('#as-r-source', 'meranti'); await page.click('button:has-text("Continue")'); await page.click(`tr:has-text("${APPH}") button:has-text("Select")`); await page.click('button:has-text("Continue")');
await page.click('button:has-text("Start a renewal")');
const w1 = await ev(() => ({ kind: asSession(S.as.sid)?.kind, step: asSession(S.as.sid)?.step }));
await ev(() => { S.as = { view: 'home' }; render(); }); await page.click('button:has-text("Start Apply")'); await page.fill('#as-ap-name', 'Walkthrough draft'); await page.click('button:has-text("Continue")'); await page.check('label:has-text("SKU-A03") input'); await page.click('button:has-text("Create application draft")');
const w2 = await ev(() => ({ step: asSession(S.as.sid).step, map: !!document.querySelector('#as-map-f-processAids') }));
await ev(() => { S.as = { view: 'home' }; render(); }); await page.click('button:has-text("Start Sync")'); await page.selectOption('#as-y-sys', 'ecert'); await page.click('button:has-text("Run simulated reconciliation")');
for (let k = 0; k < 4; k++) { const b = await page.$('button:has-text("Defer")'); if (!b) break; await b.click(); }
await page.click('button:has-text("Complete reconciliation")');
const w3 = await ev(() => asSession(S.as.sid).status);
check('FIX-UX-01 Aina’s walkthrough: home shows the four actions first, then continue-work, then needs-action, then history (rule-based labels); Retrieve → Renew, Apply → mapping and Sync → completion all work through visible buttons',
 homeOrder.cards === 'Retrieve,Renew,Apply,Sync' && homeOrder.order && homeOrder.rule && w1.kind === 'renew' && w1.step === 2 && w2.step === 4 && w2.map && w3 === 'Completed', JSON.stringify({ homeOrder, w1, w2, w3 }));
// FIX-UX-02: save, reload, resume (renew mid-way with linked impacts, apply mapping)
const keep = await ev(() => { asStart('renew'); const sid = S.as.sid; const base = asRenewBases('BUY-A').find((a) => a.internalStage === 'Historical record (imported)').id; asRenewSelect(sid, base); return { sid, rows: asSession(sid).data.rows.length }; });
await page.reload();
const back = await ev((sid) => { S.as = { view: 'renew', sid }; v06Navigate('assistant'); const s = asSession(sid); return { step: s.step, rows: s.data.rows.length, impacts: Object.keys(s.data.impacts || {}).length, shown: document.querySelector('main').innerText.includes('Impact assessments'), hist: v02().applications.filter((a) => a.internalStage === 'Historical record (imported)').length }; }, keep.sid);
check('FIX-UX-02 after saving and reloading, a workflow resumes at the same step with its comparison data and impact links; imported records keep their status', back.step === 2 && back.rows === keep.rows && back.shown && back.hist === 1, JSON.stringify({ keep, back }));
// FIX-UX-03: EN / BM / JA, axe (WCAG 2.2 A/AA) on Assistant screens, 390 px, keyboard-reachable controls
const screens = [['home', null], ['retrieve-file', null], ['renew', keep.sid], ['apply', AP.sid], ['impact', null]];
const ux = {}; const axeBad = {};
for (const lang of ['en', 'ms', 'ja']) {
 for (const [name, sid] of screens) {
  await ev(([lang, name, sid]) => { setLanguage(lang); if (name === 'home') { S.as = { view: 'home' }; v06Navigate('assistant'); } else if (name === 'retrieve-file') { asStart('file'); } else if (name === 'impact') { v06Navigate('auditboard'); } else { asOpen(name, sid); } }, [lang, name, sid]);
  const r = await ev(() => { const t = document.querySelector('main').innerText; const roots = [...document.querySelectorAll('.as-scope, .as-ia, .as-return')]; const btns = roots.flatMap((r) => [...r.querySelectorAll('button, select, input, summary')]); return { raw: /\$\{|undefined|\[object Object\]|NaN/.test(t), unlabeled: btns.filter((b) => !(b.textContent.trim() || b.getAttribute('aria-label') || b.labels?.length)).length, neg: btns.filter((b) => b.tabIndex < 0).length, len: t.length }; });
  await page.addScriptTag({ content: axeSrc });
  const v = await ev(async () => (await axe.run(document.querySelector('.as-scope') || document.querySelector('main'), { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } })).violations.map((x) => x.id + ':' + x.nodes.length));
  if (v.length) axeBad[lang + ':' + name] = v;
  ux[lang + ':' + name] = r;
 }
}
const words = await ev(() => { const out = {}; for (const lang of ['ms', 'ja']) { setLanguage(lang); S.as = { view: 'home' }; v06Navigate('assistant'); out[lang] = document.querySelector('main').innerText; } setLanguage('en'); return { ms: ['Teruskan kerja anda', 'Perlu tindakan anda'].every((w) => out.ms.includes(w)), ja: ['作業を続ける', '対応が必要なもの'].every((w) => out.ja.includes(w)) }; });
const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
mob.on('pageerror', (e) => errors.push(e.message));
await mob.goto(BASE);
const over = await mob.evaluate(([sids]) => { login('aina'); const out = {}; const o = () => document.documentElement.scrollWidth - document.documentElement.clientWidth;
 S.as = { view: 'home' }; v06Navigate('assistant'); out.home = o(); asStart('file'); out.file = o(); for (const [k, sid] of sids) { asOpen(k, sid); out[k] = o(); } v06Navigate('auditboard'); out.impact = o(); return out; }, [[['renew', keep.sid], ['apply', AP.sid]]]);
const bad = Object.entries(ux).filter(([, r]) => r.raw || r.unlabeled || r.neg || r.len < 200).map(([k, r]) => k + ':' + JSON.stringify(r));
check('FIX-UX-03 EN/BM/JA: every Assistant screen renders translated text without raw template output, all controls are labelled and keyboard-reachable, axe WCAG 2.2 A/AA has 0 violations, and nothing overflows the page at 390 px',
 !bad.length && words.ms && words.ja && Object.keys(axeBad).length === 0 && Object.values(over).every((x) => x <= 0), JSON.stringify({ bad, words, axeBad, over }));

// ================= REGRESSION (in-page; full suites run separately) =================
const reg = await ev((apId) => { setLanguage('en'); v02Role('aina', 'BUY-A'); const out = {}; v06Navigate('auditboard'); const t = document.querySelector('main').innerText; out.capa = t.includes('Change impact assessments from renewals') && t.length > 800;
 v06Navigate('apps'); S.rsApp = null; render(); out.apps = document.querySelector('main').innerText.includes('Applications'); const ap = rsApp(apId); document.body.insertAdjacentHTML('beforeend', '<input id="rs-ref" value="REF-FROM-PORTAL-1">'); rsRecordFiling(apId); document.getElementById('rs-ref').remove(); asStore(); out.filedKept = ap.internalStage === 'Filed (external)' && ap.filing?.mode === 'manual' && !ap.historical && asRenewBases('BUY-A').some((a) => a.id === apId);
 v06Navigate('request'); document.getElementById('v02-product').value = 'SP-101'; document.getElementById('v02-path').value = 'distributor'; const n = v02().requests.length; v02CreateRequest(); out.connect = v02().requests.length === n + 1;
 v06Navigate('onboarding'); out.onboarding = v02().tab === 'onboarding' && !document.querySelector('.as-return'); const m = v07Model(), j = m.jobs.length; v07Stage([{ type: 'Ingredient', name: 'Regression Row', source: 'SP-101', certificate: '', expiry: '', sku: '', application: '', ingredient: '' }], 'regression.csv'); out.imports = m.jobs.length === j + 1; return out; }, AP.id);
check('FIX-REG-01 Core Halal OS: Applications and Audit & CAPA still render (existing Connect CAPA guide kept); a native manual filing still becomes “Filed (external)”, is not re-labelled as historical and remains a renewal baseline', reg.capa && reg.apps && reg.filedKept, JSON.stringify(reg));
check('FIX-REG-02 MERANTI Connect request creation still works', reg.connect);
check('FIX-REG-03 onboarding and Data Management imports still work (no stale Assistant banner once the handoff is closed)', reg.onboarding && reg.imports);
check('FIX-SEC no request leaves the demo host; no page errors', external.length === 0 && errors.length === 0, JSON.stringify({ external: external.slice(0, 3), errors: errors.slice(0, 3) }));
const p = results.filter((r) => r.ok).length;
console.log(`RESULT ${p} / ${results.length}`);
await browser.close();
process.exit(p === results.length ? 0 : 1);
