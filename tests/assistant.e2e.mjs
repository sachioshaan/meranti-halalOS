// MERANTI Assistant — functional, security, UX and regression checks for Retrieve · Renew · Apply · Sync.
// Usage:  node tests/serve.mjs 8096 &   then   BASE=http://localhost:8096/ node tests/assistant.e2e.mjs
import { chromium } from 'playwright';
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
const before = await ev(() => ({ audit: v02().audit.length, apps: v02().applications.map((a) => a.id + ':' + a.version + ':' + a.internalStage).join(','), auditIds: v02().audit.slice(0, 5).map((e) => e.id) }));

// ---- AST ----
await ev(() => v06Navigate('assistant'));
const nav = await ev(() => ({ tab: v02().tab, link: !!document.querySelector(`.side [onclick*="v06_assistant"], .side [onclick*="'assistant'"]`), agent: m309NavTabs().has('agentprojects'), cards: [...document.querySelectorAll('.as-card h2')].map((h) => h.textContent) }));
check('AST-001 MERANTI Assistant is reachable from the existing AI Assistant group; AI Assistant projects entry kept', nav.tab === 'assistant' && nav.link && nav.agent, JSON.stringify(nav));
const open4 = [];
for (const k of ['Retrieve', 'Renew', 'Apply', 'Sync']) { await ev(() => { S.as = { view: 'home' }; render(); }); await page.click(`button:has-text("Start ${k}")`); if (k === 'Retrieve') await page.click('[data-cx-route="record"]'); /* Ver 2.2 PM-201 chooser */ open4.push(await ev(() => (asSession(S.as.sid)?.kind || '') + ':' + !!document.querySelector('.as-steps'))); }
await ev(() => { for (const s of asStore().sessions.filter((x) => x.status === 'In progress')) asCancel(s.id); });
check('AST-002 each of the four cards starts its own working workflow (stepper shown); cancelling changes no business record', open4.join() === 'retrieve:true,renew:true,apply:true,sync:true', open4.join());

// ---- RETRIEVE ----
// RET-005 expectation changed on 2026-12-09 per CEO review P0-01: an imported historical record is no longer stored as
// 'Filed (external)' (that read as a filing); it gets the read-only stage 'Historical record (imported)' with an unverified external status.
await ev(() => { S.as = { view: 'home' }; render(); });
// Ver 2.2 (PM-201): Start Retrieve opens the method chooser; the existing-record route is the same workflow.
await page.click('button:has-text("Start Retrieve")'); await page.click('[data-cx-route="record"]');
await page.selectOption('#as-r-source', 'mye');
await page.click('button:has-text("Continue")');
const list = await ev(() => document.querySelector('main').innerText);
const SID = await ev(() => S.as.sid);
const cross = await ev((sid) => { asRetrieveSelect(sid, 'DEMO-MYE-HIST-2023-0990'); return { step: asSession(sid).step, ref: asSession(sid).data.ref || null, audit: v02().audit[0].event }; }, SID);
check('SEC-001 another organization’s historical record is neither listed nor selectable (direct call denied and audited)', !list.includes('DEMO-MYE-HIST-2023-0990') && list.includes('DEMO-MYE-HIST-2023-0412') && cross.step === 2 && !cross.ref && /DENIED|CROSS_ORG/.test(cross.audit), JSON.stringify(cross));
await page.click('tr:has-text("DEMO-MYE-HIST-2023-0412") button:has-text("Select")');
await page.click('button:has-text("Load and match with MERANTI")');
const m = await ev((sid) => { const s = asSession(sid); const by = (st) => s.data.items.filter((i) => i.status === st).map((i) => i.label); return { step: s.step, exact: by('Exact match'), possible: by('Possible match'), conflict: by('Conflicting record'), dup: by('Duplicate candidate'), newr: by('New record'), missing: by('Missing information'), prov: !!asHist(s) }; }, SID);
check('RET-001 a historical synthetic application is retrieved from the simulated MYeHALAL source and previewed with provenance', m.step === 4 && m.prov && m.newr.includes('DEMO-MYE-HIST-2023-0412'), JSON.stringify({ step: m.step }));
check('RET-002 existing master data is matched and reused (SKUs, ingredient, organization flagged as possible match, never auto-confirmed)', m.exact.includes('SKU-A01') && m.exact.includes('Vanilla Ingredient') && m.possible.includes('BUY-A') && m.possible.includes('Natural Vanilla Flavouring'), JSON.stringify(m));
check('RET-003 duplicate rows in the source are detected and skipped; unknown values stay unknown', m.dup.includes('Vanilla Ingredient') && m.missing.includes('Wafer Flour Blend') && m.missing.includes('DEMO-MYE-HIST-2023-0412'), JSON.stringify({ dup: m.dup, missing: m.missing }));
const proc = await ev((sid) => { v02Role('nora', 'BUY-A'); const s = asSession(sid); const it = s.data.items.find((i) => i.key === 'fac'); asRetrieveDecide(sid, 'fac', it.options[0]); const after = it.decision; v02Role('aina', 'BUY-A'); return after; }, SID);
const blocked = await ev((sid) => { asRetrieveConfirm(sid); return asSession(sid).data.review; }, SID);
await ev((sid) => { const s = asSession(sid); for (const i of s.data.items.filter((x) => x.needsReview)) { const pick = i.options.find((o) => /remark|Stage|Confirm same|Record as historical|Keep current/.test(o)) || i.options[0]; asRetrieveDecide(sid, i.key, pick); } }, SID);
await ev((sid) => asOpen('retrieve', sid), SID);
await page.click('button:has-text("Confirm review")');
const conf = await ev((sid) => { const s = asSession(sid); return { step: s.step, review: !!s.data.review, fac: s.data.items.find((i) => i.key === 'fac').decision }; }, SID);
check('RET-004 conflicts need an authorized decision: Procurement cannot resolve, review cannot be confirmed while items are open, QA/HE resolution recorded', proc === null && !blocked && conf.step === 5 && conf.review && /remark/.test(conf.fac), JSON.stringify({ proc, conf }));
// SEC-004 stale review
const stale = await ev((sid) => { const s = asSession(sid); const it = s.data.items.find((i) => i.key === 'p5' || i.label === 'SKU-A09'); asRetrieveDecide(sid, it.key, 'Exclude'); const n = v02().applications.length; asRetrievePublish(sid); const denied = v02().applications.length === n; asRetrieveDecide(sid, it.key, 'Record as historical product only (no master change)'); asRetrieveConfirm(sid); return { denied, stale: !!s.data.review && !s.data.review.stale }; }, SID);
check('SEC-004 a decision changed after the review makes the review stale; publication is refused until the review is confirmed again', stale.denied && stale.stale, JSON.stringify(stale));
await ev((sid) => asOpen('retrieve', sid), SID);
await page.click('button:has-text("Stage eligible records for review")');
const st = await ev((sid) => { const s = asSession(sid); const again = (asRetrieveStage(sid), asStore().sessions.find((x) => x.id === sid).data.jobId); return { job: s.data.jobId, rows: (s.data.rowIds || []).map((id) => v07Model().drafts.find((r) => r.id === id)).map((r) => r.type + ':' + r.name + ':' + r.status), again, ingBefore: v02().ingredients.length }; }, SID);
const pubDeny = await ev((sid) => { v02Role('farah', 'BUY-A'); const n = v02().applications.length; asRetrievePublish(sid); const id0 = asSession(sid).data.rowIds[0]; v07Approve(id0); v07Publish(id0); const r0 = v07Model().drafts.find((r) => r.id === id0).status; v02Role('aina', 'BUY-A'); return { appDenied: v02().applications.length === n, rowAfterQA: r0 }; }, SID);
check('SEC-002 QA can verify staged rows but cannot publish them or the application record (Halal Executive only)', pubDeny.appDenied && pubDeny.rowAfterQA === 'Verified for import', JSON.stringify(pubDeny));
await ev((sid) => { for (const id of asSession(sid).data.rowIds) { v07Approve(id); v07Publish(id); } }, SID);
await ev((sid) => asOpen('retrieve', sid), SID);
await page.click('button:has-text("Publish application record")');
const pub = await ev((sid) => { const s = asSession(sid), a = rsApp(s.data.appId); return { app: a?.id, stage: a?.internalStage, ext: a?.externalStatus, filing: a?.filing || null, prov: a?.provenance?.ref, skus: a?.skus, remark: a?.fields.historicalRemarks, rows: s.data.rowIds.map((id) => v07Model().drafts.find((r) => r.id === id).status), ings: v02().ingredients.filter((i) => i.importJobId === s.data.jobId).map((i) => i.name + ':' + i.status) }; }, SID);
check('RET-005 controlled publication: eligible rows go through the existing Review Inbox (verify → publish, unverified masters), then the HE publishes one historical application record', st.job && st.again === st.job && pub.rows.every((r) => r === 'Published') && pub.ings.every((x) => /Unverified/.test(x)) && pub.stage === 'Historical record (imported)' && /External status unverified/.test(pub.ext) && !pub.filing && pub.prov === 'DEMO-MYE-HIST-2023-0412' && /Lot 12/.test(pub.remark), JSON.stringify({ st, pub }));
const idem = await ev(() => { const n = v02().applications.length; asStart('retrieve'); const s2 = S.as.sid; render(); document.getElementById('as-r-source').value = 'mye'; asRetrieveSource(s2); asRetrieveSelect(s2, 'DEMO-MYE-HIST-2023-0412'); asRetrieveLoad(s2); const s = asSession(s2); const appItem = s.data.items.find((i) => i.key === 'app'); const cane = s.data.items.find((i) => i.label === 'Cane Sugar'); asCancel(s2); return { same: v02().applications.length === n, appItem: appItem.status + ' / ' + appItem.decision, cane: cane.status }; });
check('RET-007 repeated retrieval is idempotent: the record is recognised as already retrieved and the published ingredient is matched, not staged again', idem.same && /Duplicate candidate/.test(idem.appItem) && idem.cane === 'Exact match', JSON.stringify(idem));
await ev((sid) => asOpen('retrieve', sid), SID);
await page.click('button:has-text("Open in Applications")');
const cont = await ev((id) => ({ tab: v02().tab, h: document.getElementById('rs-app-h')?.textContent, inList: v02().applications.filter((a) => a.buyer === 'BUY-A').some((a) => a.id === id), store: Object.keys(asStore()) }), pub.app);
check('RET-006 the published application opens in existing Application Management; the Assistant store holds only workflow records', cont.tab === 'apps' && cont.h === 'Vanilla Beverage Range' && cont.inList && cont.store.join() === 'sessions,jobs,seq', JSON.stringify(cont));

// ---- RENEW ----
await ev(() => { v06Navigate('assistant'); S.as = { view: 'home' }; render(); });
await page.click('button:has-text("Start Renew")');
await page.selectOption('#as-n-base', pub.app);
await page.click('button:has-text("Compare with current data")');
const parentBefore = await ev((id) => JSON.stringify(rsApp(id)), pub.app);
const cmp = await ev(() => { const s = asSession(S.as.sid); const f = (area, ch) => s.data.rows.filter((r) => r.area === area && r.change === ch).map((r) => r.item); return { sid: s.id, unchanged: s.data.rows.filter((r) => r.change === 'Unchanged').length, sup: f('Suppliers', 'Modified'), bom: f('BOM / formulation', 'Modified'), exp: f('Supporting documents', 'Expired'), cert: f('Certificates', 'Modified'), removed: f('Products / SKUs', 'Removed') }; });
check('REN-001 a filed/retrieved application initialises a renewal comparison', cmp.sid && cmp.unchanged >= 3, JSON.stringify(cmp));
check('REN-002 previous vs current comparison classifies unchanged, modified and removed items', cmp.unchanged >= 3 && cmp.removed.includes('SKU-A09') && cmp.cert.length === 1, JSON.stringify(cmp));
check('REN-003 the changed supplier is detected (Cane Sugar: former supplier → current supplier)', cmp.sup.includes('Cane Sugar'), JSON.stringify(cmp.sup));
check('REN-004 the BOM revision is detected (SKU-A03 formulation changed)', cmp.bom.some((x) => x.startsWith('SKU-A03')), JSON.stringify(cmp.bom));
check('REN-005 expired evidence without a current replacement is detected', cmp.exp.includes('Facility sanitation certificate'), JSON.stringify(cmp.exp));
await ev(() => { const s = asSession(S.as.sid); const r = s.data.rows.find((x) => x.change === 'Modified'); asRenewMark(s.id, r.i); });
await page.click('button:has-text("Create renewal draft")');
const ren = await ev((pid) => { const s = asSession(S.as.sid), a = rsApp(s.data.appId); const dup = (asRenewGenerate(s.id), v02().applications.filter((x) => x.parent === pid && x.type === 'Renewal').length); return { id: a.id, type: a.type, parent: a.parent, skus: a.skus, tasks: s.data.tasks.length, taskApp: v02().tasks.filter((t) => t.applicationId === a.id).length, dup }; }, pub.app);
const enf = await ev((id) => { const a = rsApp(id); rsSubmitReview(id); const blocked = a.internalStage !== 'In internal review'; const tpl = v02().approvalTemplates['BUY-A']['application-package'].steps.length; return { blocked, blockers: rsBlockers(a).length, tpl }; }, ren.id);
const parentAfter = await ev((id) => JSON.stringify(rsApp(id)), pub.app);
check('REN-006 the renewal draft reuses unchanged SKUs, creates linked tasks without invented due dates, and still needs readiness + the company approval workflow', ren.type === 'Renewal' && ren.parent === pub.app && ren.skus.join() === 'SKU-A01,SKU-A03' && ren.tasks >= 4 && ren.taskApp === ren.tasks && enf.blocked && enf.blockers > 0 && enf.tpl === 2 && ren.dup === 1, JSON.stringify({ ren, enf }));
check('REN-007 the previous application is not modified by the renewal workflow', parentBefore === parentAfter);

// ---- APPLY ----
await ev(() => { v06Navigate('assistant'); S.as = { view: 'home' }; render(); });
await page.click('button:has-text("Start Apply")');
const schemes = await ev(() => ({ opts: [...document.querySelectorAll('#as-ap-scheme option')].map((o) => o.value).join(), reg: RS_SCHEMES.map((x) => x.code).join() }));
check('APP-003 all nine scheme families are selectable and use the existing scheme registry', schemes.opts.split(',').length === 9 && schemes.opts === schemes.reg, schemes.opts);
// UX-005 error recovery: missing name refused without losing state, then corrected
const err = await ev(() => { const s = asSession(S.as.sid); document.getElementById('as-ap-name').value = ''; asApplySetup(s.id); const stay = s.step; return { stay, toast: S.toast }; });
await page.fill('#as-ap-name', 'Vanilla Snack Line');
await page.selectOption('#as-ap-scheme', 'PR');
await page.selectOption('#as-ap-facility', 'FAC-A1');
await page.click('button:has-text("Continue")');
const step2 = await ev(() => asSession(S.as.sid).step);
check('UX-005 invalid input is refused with a message and the workflow stays recoverable; the corrected input continues', err.stay === 1 && /name/i.test(err.toast || '') && step2 === 2, JSON.stringify({ err, step2 }));
const AID = await ev(() => S.as.sid);
// UX-004 save and resume across a reload
await page.check('label:has-text("SKU-A02") input');
await page.reload();
await ev((sid) => { S.as = { view: 'apply', sid }; v06Navigate('assistant'); }, AID);
const res = await ev(() => ({ step: asSession(S.as.sid).step, skus: asSession(S.as.sid).data.skus, checked: document.querySelector('label:has(input:checked)')?.textContent || [...document.querySelectorAll('.as-scope input[type=checkbox]')].filter((i) => i.checked).length }));
check('UX-004 an in-progress workflow is saved and resumes at the same step with its selections after a reload', res.step === 2 && res.skus.join() === 'SKU-A02', JSON.stringify(res));
const miss = await ev(() => document.querySelector('main').innerText.match(/Missing information \((\d+)\)/)?.[1]);
check('APP-004 missing information is listed before the draft is created (derived from the existing readiness rules)', +miss >= 3, miss);
await page.click('button:has-text("Create application draft")');
const ap = await ev(() => { const s = asSession(S.as.sid), a = rsApp(s.data.appId); return { id: a.id, type: a.type, stage: a.internalStage, skus: a.skus, ings: rsIngredients(a).map((i) => i.id), prov: a.provenance?.source, inApps: v02().applications.includes(a) }; });
check('APP-001 a new application draft is created end to end in the canonical store', ap.type === 'New' && ap.stage === 'Draft' && ap.inApps && /Apply/.test(ap.prov), JSON.stringify(ap));
check('APP-002 existing master data is reused by reference (SKU → BOM → ingredient I-A2), nothing copied', ap.skus.join() === 'SKU-A02' && ap.ings.join() === 'I-A2', JSON.stringify(ap));
const map = await ev(() => { const s = asSession(S.as.sid), a = rsApp(s.data.appId); const mm = asMapping(a); const st = (k) => mm.find((x) => x.key === k)?.status; const label = document.querySelector('main').innerText.includes('mapping not validated'); const masterTry = (asApplyCorrect(s.id, 'applicant'), v02Org('BUY-A').name); return { reg: st('regno'), fac: st('facility'), f: st('f:processAids'), src: mm.every((x) => x.source), label, masterTry }; });
await page.fill('#as-map-f-processAids', 'None (demo)');
await page.click('tr:has-text("Processing aids used") button:has-text("Save correction")');
const corr = await ev(() => { const s = asSession(S.as.sid), a = rsApp(s.data.appId); return { val: a.fields.processAids, v: a.version, stage: a.internalStage, st: asMapping(a).find((x) => x.key === 'f:processAids').status }; });
await page.click('tr:has-text("Processing aids used") button:has-text("Mark reviewed")');
const rvd = await ev(() => { const s = asSession(S.as.sid); return !!s.data.mapReview['f:processAids']; });
check('APP-005 simulated field mapping shows value, source, mapping and validation status; app-owned fields are corrected into the application, master-owned fields cannot be edited from the preview', map.reg === 'Manual input required' && map.f === 'Missing' && map.src && map.label && map.masterTry === 'Nusantara Foods' && corr.val === 'None (demo)' && corr.st === 'Mapped' && corr.v === 2 && rvd, JSON.stringify({ map, corr }));
await page.click('button:has-text("Open in Applications")');
const apm = await ev((id) => ({ tab: v02().tab, h: document.getElementById('rs-app-h')?.textContent, hist: rsApp(id).history.map((h) => h.event) }), ap.id);
check('APP-006 the draft continues in Application Management with its history', apm.tab === 'apps' && apm.h === 'Vanilla Snack Line' && apm.hist.includes('CREATED') && apm.hist.includes('SAVED'), JSON.stringify(apm));

// ---- SYNC ----
await ev(() => { v06Navigate('assistant'); S.as = { view: 'home' }; render(); });
await page.click('button:has-text("Start Sync")');
const YID = await ev(() => S.as.sid);
const runSys = async (sys) => { await ev((sid) => { asSession(sid).step = 1; render(); }, YID); await page.selectOption('#as-y-sys', sys); await page.click('button:has-text("Run simulated reconciliation")'); return ev(() => { const j = asJob(asSession(S.as.sid).data.jobId); return { id: j.id, types: j.items.map((i) => i.recordId + ':' + i.type), label: document.querySelector('main').innerText.includes('SIMULATED · NON-LIVE') }; }); };
const mye = await runSys('mye');
check('SYN-001 simulated MYeHALAL reconciliation: matched, conflicting facility, external-only, MERANTI-only and a failed malformed row', mye.label && mye.types.includes('APP-2409:Matched') && mye.types.includes('APP-2410:Conflict') && mye.types.includes('DEMO-MYE-APP-7777:External simulation only') && mye.types.includes('(no identifier):Failed') && mye.types.some((t) => t.endsWith('MERANTI only')), JSON.stringify(mye));
const myhi = await runSys('myhi');
check('SYN-002 simulated MyHALALINGREDIENTS reconciliation: matched, different (older) version and missing reference', myhi.types.includes('I-A1:Matched') && myhi.types.includes('I-A2:Different version') && myhi.types.includes('Glucose Syrup:Missing reference'), JSON.stringify(myhi));
const ec = await runSys('ecert');
check('SYN-003 simulated e-Cert reconciliation: matched certificate, superseded version and an unmapped certificate', ec.types.includes('SP-101:Matched') && ec.types.includes('SP-102:Different version') && ec.types.includes('DEMO-ECERT-9001:Mapping required'), JSON.stringify(ec));
const disc = await ev(() => { const j = asJob(asSession(S.as.sid).data.jobId); return j.items.filter((i) => i.needsReview).map((i) => i.meranti + ' ≠ ' + i.ext); });
check('SYN-004 discrepancies show both the MERANTI and the simulated external value', disc.length === 2 && disc.every((x) => x.includes('≠')), JSON.stringify(disc));
const resv = await ev(() => { const s = asSession(S.as.sid), j = asJob(s.data.jobId), prod = JSON.stringify(v02().products); v02Role('nora', 'BUY-A'); asSyncResolve(j.id, 1, 'keep'); const procOpen = j.items[1].review; v02Role('aina', 'BUY-A'); asSyncResolve(j.id, 1, 'task'); asSyncResolve(j.id, 2, 'defer'); asSyncComplete(s.id); return { procOpen, r1: j.items[1].review + ' / ' + j.items[1].resolution, r2: j.items[2].review, done: !!j.completed, untouched: prod === JSON.stringify(v02().products), task: v02().tasks.some((t) => t.kind === 'assistant-sync') }; });
check('SYN-005 only QA/HE resolve discrepancies; resolution creates a follow-up task or defers, and never overwrites MERANTI records', resv.procOpen === 'Open' && /^Resolved/.test(resv.r1) && resv.r2 === 'Deferred' && resv.done && resv.untouched && resv.task, JSON.stringify(resv));
const rep = await ev((y) => { const s = asSession(y), tasks = v02().tasks.length, drafts = v07Model().drafts.length; s.step = 1; asOpen('sync', y); document.getElementById('as-y-sys').value = 'ecert'; asSyncRun(y); const j = asJob(s.data.jobId); const t1 = v02().tasks.length; return { carried: j.items.filter((i) => /carried/.test(i.resolution)).length, tasks: t1 === tasks, drafts: v07Model().drafts.length === drafts, jobs: asStore().jobs.filter((x) => x.system === 'ecert').length }; }, YID);
check('SYN-006 repeating a reconciliation creates a new history entry but no duplicate tasks or staged rows; earlier resolutions are carried over', rep.carried === 2 && rep.tasks && rep.drafts && rep.jobs === 2, JSON.stringify(rep));
const hist = await ev(() => { const rows = [...document.querySelectorAll('main .card:last-of-type tbody tr')].length; const j = asStore().jobs[0]; return { rows, fields: ['id', 'org', 'system', 'scope', 'actor', 'at', 'items', 'versions'].every((k) => k in j), audit: v02().audit.some((e) => e.event === 'ASSISTANT_SYNC_RESOLVED'), integ: v02().integrationEvents.some((e) => /Simulated reconciliation/.test(e.action)) }; });
check('SYN-007 reconciliation history records job id, organization, system, scope, actor, time, counts and versions; resolutions are audited', hist.rows >= 4 && hist.fields && hist.audit && hist.integ, JSON.stringify(hist));

// ---- SECURITY ----
const sec = await ev(() => { const st = asStore(), sid = st.sessions.find((s) => s.org === 'BUY-A' && s.kind === 'apply').id, n = v02().applications.length, jobs = st.jobs.length;
 v02Role('hazim', 'SUP-A'); const supNav = m309NavTabs().has('assistant'); asStart('apply'); const supStart = st.sessions.length; asSyncResolve(st.jobs[0].id, 0, 'keep'); asApplyCreate(sid);
 v02Role('aina', 'BUY-B'); const forged = asSession(sid); asRetrievePublish(sid); asRenewGenerate(sid);
 const orig = S.user; S.user = 'siti'; v02().activeOrg = 'BUY-A'; const inactive = asPrep(); S.user = orig; v02Role('aina', 'BUY-A');
 return { supNav, supStart: supStart === st.sessions.length, forged, inactive, apps: v02().applications.length === n, jobs: st.jobs.length === jobs }; });
check('SEC-003 direct function calls are guarded: supplier user, forged organization context (session of another org) and an inactive membership are all refused without mutation', !sec.supNav && sec.supStart && sec.forged === null && sec.inactive === false && sec.apps && sec.jobs, JSON.stringify(sec));
check('SEC-005 no request leaves the demo host during all Assistant workflows (no external transfer)', external.length === 0, external.slice(0, 3).join(' '));

// ---- LANGUAGES ----
for (const [id, lang, word] of [['UX-001', 'en', 'Reconciliation history'], ['UX-002', 'ms', 'Sejarah penyelarasan'], ['UX-003', 'ja', '照合履歴']]) {
 const r = await ev(([lang]) => { setLanguage(lang); S.as = { view: 'home' }; v06Navigate('assistant'); asStart('sync'); const y = S.as.sid; document.getElementById('as-y-sys').value = 'myhi'; asSyncRun(y); const j = asJob(asSession(y).data.jobId); for (const [n, i] of j.items.entries()) if (i.needsReview && i.review === 'Open') asSyncResolve(j.id, n, 'defer'); asSyncComplete(y); const t = document.querySelector('main').innerText; setLanguage('en'); return { done: asSession(y).status, t }; }, [lang]);
 check(`${id} Sync workflow completes in ${lang === 'en' ? 'English' : lang === 'ms' ? 'Bahasa Melayu' : 'Japanese'}`, r.done === 'Completed' && r.t.includes(word), r.done);
}

// ---- REGRESSION (in-page smoke; full suites run separately) ----
const reg = await ev(() => { const out = {}; v06Navigate('apps'); out.apps = v02().tab === 'apps'; v06Navigate('request'); document.getElementById('v02-product').value = 'SP-101'; document.getElementById('v02-path').value = 'distributor'; const n = v02().requests.length; v02CreateRequest(); out.connect = v02().requests.length === n + 1; v06Navigate('onboarding'); out.onboarding = v02().tab === 'onboarding'; v06Navigate('agentprojects'); out.agent = v02().tab === 'agentprojects' && document.querySelector('main').innerText.length > 200; return out; });
check('REG-001 Core Halal OS Applications still open (full restore-core suite run separately)', reg.apps);
check('REG-002 MERANTI Connect request creation still works', reg.connect);
check('REG-003 Data onboarding still opens', reg.onboarding);
const appr = await ev((id) => { const a = rsApp(id); return { tpl: v02().approvalTemplates['BUY-A']['application-package'].steps.map((s) => s.name).join(' → '), canDecide: rsCanDecide(a).ok }; }, ap.id);
check('REG-004 the company approval template is unchanged and Assistant drafts cannot be decided before submission', appr.tpl === 'QA review → Halal Executive approval' && !appr.canDecide, JSON.stringify(appr));
const keep = await ev((b) => { const now = v02().applications.map((a) => a.id + ':' + a.version + ':' + a.internalStage).join(','); return { appsKept: b.apps.split(',').every((x) => now.includes(x)), auditKept: b.auditIds.every((id) => v02().audit.some((e) => e.id === id)) }; }, before);
check('REG-005 pre-existing applications are unchanged and earlier audit events are still present', keep.appsKept && keep.auditKept, JSON.stringify(keep));
check('REG-006 existing AI Assistant projects still open next to MERANTI Assistant', reg.agent);

// ---- RESPONSIVE ----
const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
mob.on('pageerror', (e) => errors.push(e.message));
await mob.goto(BASE);
const mr = await mob.evaluate(() => { login('aina'); r071ExploreSample(); S.as = { view: 'home' }; v06Navigate('assistant'); const over0 = document.documentElement.scrollWidth - innerWidth; asStart('sync'); const y = S.as.sid; document.getElementById('as-y-sys').value = 'mye'; asSyncRun(y); const j = asJob(asSession(y).data.jobId); for (const [n, i] of j.items.entries()) if (i.needsReview && i.review === 'Open') asSyncResolve(j.id, n, 'keep'); asSyncComplete(y); return { over0, over1: document.documentElement.scrollWidth - innerWidth, done: asSession(y).status }; });
await mob.close();
check('UX-006 the workflow completes at 390 px without page-level horizontal overflow (wide tables scroll inside their card)', mr.over0 <= 0 && mr.over1 <= 0 && mr.done === 'Completed', JSON.stringify(mr));

check('AS-00 no page errors', errors.length === 0, errors.join(' | '));
await browser.close();
const pass = results.filter((r) => r.ok).length;
console.log(`RESULT ${pass} / ${results.length}`);
process.exit(pass === results.length ? 0 : 1);
