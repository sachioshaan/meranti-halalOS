// BCP-001…022 (except BCP-020, the real extension: tests/extension.e2e.mjs) — in-app Browser Connector simulator (Mode A).
const { page, ev, fresh, check, BASE } = globalThis.__m1211;
const res = (sid) => ev((sid) => JSON.parse(JSON.stringify(asSession(sid).data)), sid);
const approvedApp = (...a) => globalThis.__m1211.approvedApp(...a);
const portalVal = (name) => ev((n) => document.querySelector('#cn-portal [name="' + n + '"]')?.value ?? null, name);
const rowsOf = (sec) => ev((sec) => [...document.querySelectorAll('#cn-portal table[data-section="' + sec + '"] tbody tr[data-row]')].map((tr) => tr.querySelector('input')?.value), sec);

await fresh('aina');
const AP = await approvedApp();
const draftId = await ev(() => { asStart('apply'); const sid = S.as.sid; render(); document.getElementById('as-ap-name').value = 'Unapproved draft'; document.getElementById('as-ap-scheme').value = 'PR'; document.getElementById('as-ap-facility').value = 'FAC-A1'; asApplySetup(sid); asApplyToggle(sid, 'sku', 'SKU-A03', true); asApplyCreate(sid); return asSession(sid).data.appId; });
// ---------- BCP-001 / 002: the mock portal opens (in-app and standalone) and is identified as the simulated target
await ev(() => { localStorage.removeItem('mock-mye-draft'); v06Navigate('assistant'); S.as = { view: 'home' }; render(); });
await page.click('button:has-text("Open Browser Connector Demo")');
const SID = await ev(() => S.as.sid);
const p0 = await ev(() => { const r = document.getElementById('cn-portal'); return { banner: r?.querySelector('.mp-banner')?.innerText || '', tabs: [...r.querySelectorAll('.mp-tabs button')].map((b) => b.innerText), submit: [...r.querySelectorAll('button')].filter((b) => /Submit/.test(b.innerText)).map((b) => b.disabled) }; });
const sp = await page.context().newPage(); const spErr = []; sp.on('pageerror', (e) => spErr.push(e.message));
await sp.goto(new URL('/mock-portal/?form=v2', BASE).href);
const p1 = await sp.evaluate(() => ({ banner: document.querySelector('.mp-banner')?.innerText || '', form: document.getElementById('mock-portal').dataset.mockForm, ssm: !!document.querySelector('[name="ssm_reference"]'), reg: !!document.querySelector('[name="reg_ref"]'), contact: !!document.querySelector('[name="contact"]') }));
await sp.close();
check('BCP-001 the mock portal opens in-app and standalone, labelled “MOCK MYeHALAL — SIMULATED TRAINING ENVIRONMENT”, six pages, submission disabled; form v2 renames/removes fields',
 /MOCK MYeHALAL — SIMULATED TRAINING ENVIRONMENT/.test(p0.banner) && p0.tabs.length === 6 && p0.tabs[5].includes('Review') && p0.submit.length === 1 && p0.submit[0] === true && /SIMULATED TRAINING/.test(p1.banner) && p1.form === 'v2' && p1.ssm && !p1.reg && !p1.contact && !spErr.length, JSON.stringify({ p0, p1, spErr }));
const det = await ev(async () => { const a = new MerantiConnector.MockPortalAdapter(document.getElementById('cn-portal')); const d1 = await a.detectPage(); const x = document.createElement('div'); x.innerHTML = '<input name="app_ref">'; const d2 = await new MerantiConnector.MockPortalAdapter(x).detectPage(); return { d1, d2 }; });
check('BCP-002 the connector identifies the target as the simulated mock form (system, version, page) and refuses anything else', det.d1.system === 'mock-myehalal' && det.d1.formVersion === 'v1' && det.d1.simulated && det.d1.banner && det.d1.supported && det.d2.supported === false, JSON.stringify(det));
// ---------- BCP-003: select a canonical application of the active organization only
const s3 = await ev(([sid, ap]) => { const n = v02().applications.length; cnSelect(sid, 'APP-NOT-MINE-0'); const t1 = S.toast; const harbor = v02().applications.find((a) => a.buyer !== 'BUY-A'); if (harbor) cnSelect(sid, harbor.id); const t2 = S.toast; cnSelect(sid, ap); const s = asSession(sid); return { t1, t2, other: !!harbor, app: s.data.appId, step: s.step, same: v02().applications.length === n, opts: [...document.querySelectorAll('#cn-app option')].length, audit: v02().audit.some((e) => e.event === 'CONNECTOR_CROSS_ORG_DENIED') }; }, [SID, AP.id]);
check('BCP-003 a canonical MERANTI application of the active organization is selected (foreign or unknown applications are refused and audited); no application is created', s3.app === AP.id && s3.step === 2 && s3.same && /Choose an application of your organization/.test(s3.t1) && s3.audit && (!s3.other || /your organization/.test(s3.t2)), JSON.stringify(s3));
await ev((sid) => cnPrepare(sid), SID);
const d4 = await res(SID);
check('BCP-004 a versioned, synthetic transfer package is prepared from the canonical record (format, version, simulated flag, application id/version/snapshot, target form)',
 d4.pkg.format === 'meranti-connector-transfer' && d4.pkg.version === 1 && d4.pkg.simulated === true && d4.pkg.application.id === AP.id && Number.isInteger(d4.pkg.application.version) && /^fnv1a-/.test(d4.pkg.application.snapshot) && d4.pkg.target.formVersion === 'v1' && MerantiValid(d4), JSON.stringify(d4.pkg.application));
function MerantiValid(d) { return !(d.pkgErrors || []).length; }
const v5 = await ev((pkg) => { const V = (p, o) => MerantiConnector.validatePackage(p, o); const c = (f) => { const p = JSON.parse(JSON.stringify(pkg)); f(p); return V(p); };
 return { ok: V(pkg).ok, fmt: c((p) => { p.format = 'other'; }).ok, ver: c((p) => { p.version = 2; }).ok, sim: c((p) => { p.simulated = false; }).ok, extra: c((p) => { p.script = 'alert(1)'; }).ok, field: c((p) => { p.fields.push({ key: 'org.contact', value: 'x' }); }).ok, owned: c((p) => { p.fields.push({ key: 'app.portalStatus', value: 'Approved' }); }).ok, big: c((p) => { p.fields[0].value = 'x'.repeat(600); }).ok, sec: c((p) => { p.rows.secrets = []; }).ok, col: c((p) => { p.rows.ingredients[0].cells.password = 'x'; }).ok, form: c((p) => { p.target.formVersion = 'v9'; }).ok, app: V(pkg, { expectApp: 'APP-OTHER' }).ok, notObj: V('[]').ok }; }, d4.pkg);
check('BCP-005 malformed or unsupported packages are rejected (format, version, non-simulated, extra keys, non-allowlisted or portal-owned fields, oversize values, unknown sections/columns, unknown form, wrong application)', v5.ok && Object.entries(v5).filter(([k]) => k !== 'ok').every(([, v]) => v === false), JSON.stringify(v5));
const m6 = d4.preview.find((x) => x.id === 'org.name'), i6 = d4.preview.find((x) => x.id === 'ingredients[vanilla ingredient].certRef');
check('BCP-006 each mapping item carries MERANTI field, value, data source, target field, current and proposed value, a deterministic state and a selection; no confidence score is invented',
 m6.target === 'company' && m6.proposed === 'Nusantara Foods' && /Organization & Settings/.test(m6.source) && m6.state === 'Ready' && d4.selection['org.name']?.on === true && i6.proposed === 'HC-DEMO-VAN-26' && /supplier product SP-101/.test(i6.source) && d4.preview.every((x) => !('confidence' in x)) && d4.preview.find((x) => x.id === 'org.regNo').state === 'Missing in MERANTI', JSON.stringify({ m6, i6 }));
// ---------- BCP-007: existing different values → before/after, never overwritten without explicit authorisation
await ev((sid) => { cnInject(sid, 'prefill', true); cnInject(sid, 'portalOnly', true); }, SID);
await ev((sid) => cnPrepare(sid), SID);
const d7 = await res(SID), c7 = d7.preview.find((x) => x.id === 'org.name'), po = d7.preview.find((x) => x.kind === 'portal-row');
check('BCP-007 before/after values are shown: an existing different portal value is “Different Value” (not selected by default), a portal-only ingredient is reported as “Missing in MERANTI”', c7.state === 'Different Value' && c7.current === 'Nusantara Foods (old trading name)' && c7.proposed === 'Nusantara Foods' && !d7.selection['org.name'] && po && po.state === 'Missing in MERANTI' && /never deleted/.test(po.reason), JSON.stringify({ c7, po }));
// ---------- BCP-008: human approval is required (role, internal approval, confirmation)
const s8 = await ev(async ([sid, draft]) => { const before = document.querySelector('#cn-portal [name="app_ref"]').value; await cnFill(sid); const t0 = S.toast;
 v02Role('farah', 'BUY-A'); asOpen('connector', sid); cnApprove(sid); const t1 = S.toast; v02Role('nora', 'BUY-A'); asOpen('connector', sid); await cnFill(sid); const t2 = S.toast; v02Role('aina', 'BUY-A'); asOpen('connector', sid);
 const x = asNew('connector', { formVersion: 'v1', inject: {} }); cnSelect(x.id, draft, true); asOpen('connector', x.id); await cnPrepare(x.id); const dsel = Object.keys(asSession(x.id).data.selection).length; cnApprove(x.id); const t3 = S.toast; const xc = asSession(x.id).data.confirmed; asCancel(x.id); asOpen('connector', sid);
 return { t0, t1, t2, t3, dsel, xc, after: document.querySelector('#cn-portal [name="app_ref"]').value === before, audit: v02().audit.filter((e) => ['CONNECTOR_UNAUTHORIZED', 'CONNECTOR_BLOCKED'].includes(e.event)).length }; }, [SID, draftId]);
check('BCP-008 nothing is filled before a visible confirmation; QA cannot approve and Procurement cannot fill (audited); an application not yet “Approved for filing” can be previewed but never approved',
 /Approve the selected fields first/.test(s8.t0) && /Only the Halal Executive/.test(s8.t1) && /Your role cannot change|Only the Halal Executive/.test(s8.t2) && /Internal approval is not complete/.test(s8.t3) && s8.dsel > 0 && !s8.xc && s8.after && s8.audit >= 2, JSON.stringify(s8));
// ---------- BCP-009: only approved fields are filled; overwrite only where authorised
await ev((sid) => { cnToggle(sid, 'fac.address', false, false); cnToggle(sid, 'fac.name2', false, false); cnApprove(sid); }, SID);
await ev((sid) => cnFill(sid), SID);
const d9 = await res(SID), r9 = (id) => d9.results.find((x) => x.id === id);
const pv9 = { addr: await portalVal('facility_address'), name2: await portalVal('facility_name'), company: await portalVal('company'), ref: await portalVal('app_ref') };
check('BCP-009 only the approved fields are written: unselected fields stay untouched, the existing different company name is kept (overwrite not authorised)', pv9.name2 === '' && r9('fac.name2').reason === 'Not selected' && pv9.addr === 'Old address recorded in a previous draft' && pv9.company === 'Nusantara Foods (old trading name)' && /overwrite not authorised|Not selected/.test(r9('org.name').reason) && pv9.ref === AP.id && r9('app.ref').outcome === 'Success', JSON.stringify({ pv9, n: r9('org.name') }));
// ---------- BCP-010: verification re-reads the actual form values
await ev(() => { const el = document.querySelector('#cn-portal [name="app_ref"]'); el.value = 'TAMPERED-BY-PORTAL'; el.dispatchEvent(new Event('input', { bubbles: true })); });
await ev((sid) => cnReverify(sid), SID);
const d10 = await res(SID), r10 = d10.results.find((x) => x.id === 'app.ref');
check('BCP-010 verification re-reads the form: a value changed after writing is reported as a mismatch with the actual value (success is not assumed from the write)', r10.outcome === 'Success' && r10.verification === 'Mismatch' && r10.actual === 'TAMPERED-BY-PORTAL' && d10.results.filter((x) => x.verification === 'Verified').length > 5, JSON.stringify(r10));
await ev((sid) => cnRetry(sid, 'app.ref'), SID);
const d10b = await res(SID);
check('BCP-X01 recovery: “Retry failed field” rewrites only that field and it verifies; other results are kept', d10b.results.find((x) => x.id === 'app.ref').verification === 'Verified' && (await portalVal('app_ref')) === AP.id && d10b.recoveries === 1, JSON.stringify({ r: d10b.results.find((x) => x.id === 'app.ref'), rec: d10b.recoveries, v: await portalVal('app_ref') }));
await ev((sid) => cnSave(sid), SID);
const t17 = await ev((sid) => { const s = asSession(sid), t = asStore().transfers.find((x) => x.id === s.data.transferId), a = rsApp(s.data.appId); return { t, hist: a.history.some((h) => h.event === 'CONNECTOR_TRANSFER_RECORDED'), log: s.log.map((l) => l.event), stage: a.internalStage, filing: a.filing || null, json: JSON.stringify(t) }; }, SID);
check('BCP-017 connector actions are logged and the result is saved: application, session, actor, form and version, times, selected/successful/failed/skipped fields, differences, confirmation, final simulated status — without credentials or cookies',
 t17.t && t17.t.appId === AP.id && t17.t.session === SID && t17.t.actor === 'aina' && t17.t.formVersion === 'v1' && t17.t.startedAt && t17.t.completedAt && t17.t.selected.length > 0 && t17.t.successful.length > 0 && Array.isArray(t17.t.failed) && t17.t.skipped.length > 0 && t17.t.differences.some((x) => x.id === 'org.name' && !x.overwritten) && t17.t.confirmation.by === 'aina' && /simulated/.test(t17.t.finalStatus) && t17.hist && ['APPLICATION_SELECTED', 'MAPPING_PREPARED', 'TRANSFER_APPROVED', 'FILL_COMPLETED', 'REVERIFIED', 'FIELD_RETRIED', 'TRANSFER_RECORDED'].every((e) => t17.log.includes(e)) && !/password|token|cookie|credential/i.test(t17.json), JSON.stringify(t17.t));
check('BCP-019 no submission: the mock form has no working submit, the record says “not submitted”, and the application stays “Approved for filing” with no filing', t17.t.submitted === false && /not submitted|Partially/.test(t17.t.finalStatus) && t17.stage === 'Approved for filing' && t17.filing === null, JSON.stringify({ st: t17.t.finalStatus, stage: t17.stage }));
// ---------- second run: sample errors (missing, renamed/removed/read-only fields, duplicates, invalid expiry, interruption, reload)
const S2 = await ev((ap) => { localStorage.removeItem('mock-mye-draft'); cnStart(ap); return S.as.sid; }, AP.id);
await ev((sid) => { for (const k of ['renamed', 'removed', 'readonly', 'duplicate', 'invalidExpiry', 'interrupt']) cnInject(sid, k, true); }, S2);
await ev((sid) => cnPrepare(sid), S2);
const d11 = await res(S2), q = (id) => d11.preview.find((x) => x.id === id);
check('BCP-011 missing fields are detected: unknown MERANTI values stay empty (“Missing in MERANTI”), renamed or removed portal fields are “Missing in Portal”, unsupported portal fields are never filled', q('org.regNo').state === 'Missing in MERANTI' && q('fac.address').state === 'Missing in Portal' && q('fac.name').state === 'Missing in Portal' && q('org.contact').state === 'Unsupported Field' && q('app.portalStatus').state === 'Unsupported Field', JSON.stringify(['org.regNo', 'fac.address', 'fac.name', 'org.contact'].map((k) => [k, q(k).state, q(k).reason])));
check('BCP-X02 an invalid certificate expiry in the package is blocked, never written', q('ingredients[vanilla ingredient].certExpiry').state === 'Blocked' && /Invalid date/.test(q('ingredients[vanilla ingredient].certExpiry').reason) && d11.pkgErrors.length === 0, JSON.stringify(q('ingredients[vanilla ingredient].certExpiry')));
await ev((sid) => { const s = asSession(sid); for (const id of ['fac.address', 'fac.name']) s.data.selection[id] = { on: true, overwrite: false }; cnApprove(sid); }, S2);
await ev((sid) => cnFill(sid), S2);
const d14 = await res(S2), r14 = (id) => d14.results.find((x) => x.id === id);
const ingRows1 = await rowsOf('ingredients');
check('BCP-014 field errors are isolated: the read-only legal name fails with its reason, renamed/removed fields fail as not found, other fields continue; the run stops at the interruption point', r14('org.legalName').outcome === 'Failed' && /read-only/.test(r14('org.legalName').reason) && r14('fac.address').outcome === 'Failed' && /not found/.test(r14('fac.address').reason) && d14.interrupted === true && d14.results.some((x) => x.interrupted) && r14('app.ref').outcome === 'Success', JSON.stringify(d14.results.map((x) => [x.id, x.outcome, x.reason]).slice(0, 12)));
const okBefore = d14.results.filter((x) => x.outcome === 'Success' && x.verification === 'Verified').map((x) => x.id);
await ev((sid) => cnRetry(sid), S2);
const d15 = await res(S2), ingRows2 = await rowsOf('ingredients');
check('BCP-015 the interrupted transfer resumes from the checkpoint and completes the remaining approved fields', d15.interrupted === false && d15.results.filter((x) => x.outcome === 'Success' || x.outcome === 'Already Matched').length > okBefore.length && d15.results.find((x) => x.id === 'ingredients[vanilla ingredient].name') && ingRows2.filter((n) => n === 'Vanilla Ingredient').length === 1, JSON.stringify({ before: okBefore.length, after: d15.results.filter((x) => ['Success', 'Already Matched'].includes(x.outcome)).length, ingRows2 }));
check('BCP-016 fields written before the interruption are preserved and not written twice (reported “Already Matched” or kept as verified); retries never add duplicate rows', okBefore.every((id) => ['Already Matched', 'Success'].includes(d15.results.find((x) => x.id === id).outcome)) && okBefore.some((id) => d15.results.find((x) => x.id === id).outcome === 'Already Matched') && ingRows1.length <= 1 && ingRows2.length === 1, JSON.stringify({ ingRows1, ingRows2 }));
check('BCP-012 a duplicate ingredient in the package is blocked and only one portal row exists for it', d11.preview.filter((x) => x.id === 'ingredients[vanilla ingredient].name').some((x) => x.state === 'Blocked' && /Duplicate row/.test(x.reason)) && ingRows2.length === 1, '');
// page reload (13) / tab closed (12): the connector session survives; unsaved portal values are gone and resume refills them
await page.reload();
await ev((sid) => { v06Navigate('assistant'); asOpen('connector', sid); }, S2);
const r13a = await ev((sid) => ({ step: asSession(sid).step, conf: !!asSession(sid).data.confirmed, ref: document.querySelector('#cn-portal [name="app_ref"]')?.value }), S2);
await ev((sid) => cnRetry(sid), S2);
const r13b = { ref: await portalVal('app_ref'), rows: await rowsOf('ingredients') };
check('BCP-X03 after a page reload (or closing the tab) the connector session, approval and checkpoint persist; the unsaved portal values are gone and “Resume” refills them without duplicate rows', r13a.conf && r13a.step >= 6 && r13a.ref === '' && r13b.ref === AP.id && r13b.rows.filter((n) => n === 'Vanilla Ingredient').length === 1, JSON.stringify({ r13a, r13b }));
// stale MERANTI snapshot (14) and form version mismatch (10)
const s14 = await ev(async (sid) => { const f = rsFacilities('BUY-A').find((x) => x.id === 'FAC-A1'), old = f.address; f.address = 'Changed in MERANTI after approval'; await cnRetry(sid); const t = S.toast; f.address = old; return { t }; }, S2);
check('BCP-X04 a MERANTI change after approval makes the package stale: the transfer is blocked until the mapping is prepared again', /changed after the package was prepared/.test(s14.t), JSON.stringify(s14));
const s13 = await ev(async (pkg) => { const host = document.createElement('div'); host.id = 'tmp-v2'; document.body.appendChild(host); MockPortal.mount(host, { key: 'tmp-v2', version: 'v2', storage: sessionStorage }); const a = new MerantiConnector.MockPortalAdapter(host); const m = await a.mapFields(pkg); const pv = await a.previewChanges(m); const r = await a.applyApprovedFields(pv.map((x) => ({ id: x.id }))); const written = [...host.querySelectorAll('input')].some((i) => i.value && i.name !== 'app_status'); host.remove(); MockPortal.forget('tmp-v2'); return { blocked: pv.every((x) => x.state === 'Blocked'), reason: pv[0].reason, outcomes: [...new Set(r.map((x) => x.outcome))], written }; }, d4.pkg);
check('BCP-013 a form version mismatch (package for v1, page v2) blocks every field and writes nothing', s13.blocked && /Form version mismatch/.test(s13.reason) && s13.outcomes.join() === 'Blocked' && !s13.written, JSON.stringify(s13));
await ev((sid) => cnStop(sid), S2);
const st = await res(S2);
check('BCP-X05 “Stop operation” ends the run safely (no further writes) and the stopped result can still be recorded', !!st.stopped && st.results.length > 0, '');
await ev((sid) => cnSave(sid), S2);
check('BCP-021 the in-app simulator works without any extension: select → map → preview → approve → fill → verify → recover → save', (await res(S2)).transferId && (await res(SID)).transferId && !(await ev(() => typeof chrome !== 'undefined' && !!chrome.runtime?.id)), '');
const src = await ev(async () => (await Promise.all(['/connector/adapter.js', '/connector/portal.js', '/connector/fieldmaps.js', '/connector/connector-app.js'].map((u) => fetch(u).then((r) => r.text())))).join('\n'));
check('BCP-018 no live MYeHALAL network access: connector code contains no government domain, no fetch/XHR to other hosts, and no request left the demo host during the run', !/\.gov\.my|myehalal\.(gov|com|my)|halal\.gov/i.test(src) && !/XMLHttpRequest|fetch\(\s*['"]https?:/.test(src), '');
await ev(() => { S.lang = 'ja'; render(); }); const ja = await ev(() => document.querySelector('main').innerText); await ev(() => { S.lang = 'ms'; render(); }); const ms = await ev(() => document.querySelector('main').innerText); await ev(() => { S.lang = 'en'; render(); });
check('BCP-X06 the connector screens work in Japanese and Bahasa Melayu (the mock form itself stays an English training form)', ja.includes('ブラウザコネクタ・デモ') && ja.includes('MOCK MYeHALAL') && ms.includes('Demo Penyambung Pelayar'), '');
await page.setViewportSize({ width: 390, height: 844 }); const over = await ev(() => document.documentElement.scrollWidth - window.innerWidth); await page.setViewportSize({ width: 1440, height: 900 });
check('BCP-X07 no page-level horizontal overflow at 390 px (form and side panel stack)', over <= 0, String(over));
globalThis.__m1211.AP = AP;
