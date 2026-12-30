// INT-01…12 (+ BCP-022) — G5 integration of Historical Import and the Browser Connector into Retrieve / Renew / Apply / Sync.
// Runs inside tests/m1211.e2e.mjs (shares its page and helpers). Uses the real UI where a button is the entry point.
import { fileURLToPath } from 'node:url';
const { page, ev, fresh, check } = globalThis.__m1211;
const pub = (p) => fileURLToPath(new URL('../public/' + p, import.meta.url));
const A = ['Previous_Halal_Application.pdf', 'Raw_Material_List.xlsx', 'Product_SKU_List.xlsx', 'BOM_Formulation.xlsx', 'Supplier_List.xlsx', 'Halal_Certificates.pdf'].map((f) => pub('samples/hdi/A/' + f));
const main = () => ev(() => document.querySelector('main').innerText);
const errs = []; page.on('pageerror', (e) => errs.push(e.message));

await fresh('aina');
// ---------- INT-01 Retrieve → Import: the Retrieve “documents” source opens the Historical Data Import workflow; scenario A imports
await ev(() => { v06Navigate('assistant'); S.as = { view: 'home' }; render(); });
const home = await main();
await page.click('#cx-retrieve-start'); // Ver 2.2 (PM-201): documents route is in the Retrieve method chooser
await page.click('button:has-text("Import Historical Application from Documents")');
const SID = await ev(() => S.as.sid);
await page.setInputFiles('#hdi-file', A);
await page.waitForFunction(() => asSession(S.as.sid).data.docs.length >= 6);
await page.click('button:has-text("Read the files")');
await page.waitForFunction(() => { const s = asSession(S.as.sid); return s.step === 2 && !S.hdiBusy && !s.data.docs.some((d) => ['Uploaded', 'Reading'].includes(d.status)); });
const imp = await ev((sid) => { asSession(sid).step = 3; hdiRunMatch(sid); const s = asSession(sid);
  for (const i of s.data.items.filter((x) => x.needsReview && !x.decision)) hdiDecide(sid, i.key, i.options.includes('Mark as unknown') ? 'Mark as unknown' : i.options.find((o) => !/stop/i.test(o)));
  hdiConfirm(sid); hdiImport(sid); const t = asSession(sid), a = rsApp(t.data.appId); return { step: t.step, status: t.status, appId: t.data.appId, stage: a?.internalStage, buyer: a?.buyer, src: a?.provenance?.source || '' }; }, SID);
const viaRetrieve = await ev(() => { asStart('retrieve'); const sid = S.as.sid; render(); const sel = document.getElementById('as-r-source'); const has = !!sel && [...sel.options].some((o) => o.value === 'docs'); if (has) sel.value = 'docs'; asRetrieveSource(sid); return { has, k: asSession(S.as.sid)?.kind, old: asSession(sid).status }; });
check('INT-01 Retrieve → Import: the Assistant home offers “Import Historical Application from Documents”, the Retrieve “documents” source opens the import workflow, and scenario A becomes a historical record (not a filing)',
  /Import Historical Application from Documents/.test(home) && viaRetrieve.has && viaRetrieve.k === 'import' && viaRetrieve.old === 'Cancelled' && imp.step === 7 && imp.stage === 'Historical record (imported)' && imp.buyer === 'BUY-A', JSON.stringify({ imp, viaRetrieve }));
// ---------- INT-02 Import → Renew: the imported record is offered as a renewal baseline and a renewal draft is created from it
const ren = await ev((base) => { asStart('renew'); const sid = S.as.sid; const bases = asRenewBases('BUY-A').map((a) => a.id); asRenewSelect(sid, base); const s = asSession(sid); s.step = 3; asRenewGenerate(sid); const t = asSession(sid), a = rsApp(t.data.appId);
  return { sid, bases, rows: (t.data.rows || []).length, appId: t.data.appId, parent: a?.parent, type: a?.type, step: t.step, baseStage: rsApp(base).internalStage }; }, imp.appId);
check('INT-02 Import → Renew: the imported historical application is a renewal baseline; the renewal draft is a new canonical application whose parent is the imported record (which stays unchanged)',
  ren.bases.includes(imp.appId) && ren.rows > 0 && ren.type === 'Renewal' && ren.parent === imp.appId && ren.step === 4 && ren.baseStage === 'Historical record (imported)', JSON.stringify(ren));
// ---------- INT-03 Renew → Impact: changes found by the comparison are routed to impact assessment / tasks, not silently accepted
const imc = await ev((sid) => { const s = asSession(sid), d = v02(), rows = s.data.rows || []; return { action: rows.filter((r) => AS_ACTION.includes(r.change)).length, tasks: (s.data.tasks || []).length, impacts: d.impacts.filter((i) => i.origin === 'renewal' && i.applicationId === s.data.appId).length, blockers: rsBlockers(rsApp(s.data.appId)).length }; }, ren.sid);
check('INT-03 Renew → Impact: compared changes needing action become renewal tasks and/or impact assessments that block readiness', imc.action > 0 && (imc.tasks + imc.impacts) > 0 && imc.blockers > 0, JSON.stringify(imc));
// ---------- INT-04 Renew → Connector: contextual “Prepare Browser Connector Transfer”; preview allowed, approval blocked until approved for filing
await ev((sid) => asOpen('renew', sid), ren.sid);
const rv = await main();
await page.click('[data-testid="cn-from-renew"]');
const r4 = await ev(async (app) => { const s = asSession(S.as.sid); await cnPrepare(s.id); cnApprove(s.id); const t = S.toast; const x = asSession(s.id); return { kind: x.kind, app: x.data.appId, prev: (x.data.preview || []).length, confirmed: !!x.data.confirmed, t, stage: rsApp(app).internalStage }; }, ren.appId);
check('INT-04 Renew → Connector: the renewal draft shows “Prepare Browser Connector Transfer”; it opens the connector on that application with a mapping preview, and approval is refused until internal approval is complete',
  /Prepare Browser Connector Transfer/.test(rv) && r4.kind === 'connector' && r4.app === ren.appId && r4.prev > 0 && !r4.confirmed && /Internal approval is not complete/.test(r4.t), JSON.stringify(r4));
// ---------- INT-05 Apply → Connector: contextual “Preview Mock Portal Form” on an approved application; fill, verify and save the mock draft
await ev(() => localStorage.removeItem('mock-mye-draft'));
const AP = await globalThis.__m1211.approvedApp('Integration oat drink');
const apSid = await ev((id) => asStore().sessions.find((s) => s.kind === 'apply' && s.data.appId === id)?.id, AP.id);
await ev((sid) => asOpen('apply', sid), apSid);
const av = await main();
await page.click('[data-testid="cn-from-apply"]');
const CS = await ev(() => S.as.sid);
const r5 = await ev(async (sid) => { await cnPrepare(sid); cnApprove(sid); await cnFill(sid); const s = asSession(sid); return { app: s.data.appId, ok: (s.data.results || []).filter((r) => r.outcome === 'Success').length, verified: (s.data.results || []).filter((r) => r.verification === 'Verified').length, step: s.step }; }, CS);
await page.click('#cn-portal .mp-tabs button[data-page="review"]');
await page.click('#cn-portal button:has-text("Save draft")');
const draft = await ev(() => JSON.parse(localStorage.getItem('mock-mye-draft') || 'null'));
await ev((sid) => cnSave(sid), CS);
check('INT-05 Apply → Connector: the approved application shows “Preview Mock Portal Form”; approved fields are filled and verified, and the mock draft is saved locally (simulated)',
  /Preview Mock Portal Form/.test(av) && AP.stage === 'Approved for filing' && r5.app === AP.id && r5.ok > 0 && r5.verified > 0 && draft?.simulated === true && draft.values.app_ref === AP.id, JSON.stringify({ r5, ref: draft?.values?.app_ref }));
// ---------- INT-06 / BCP-022 Connector → Sync: local simulated reconciliation of the saved mock draft against the canonical application
const snapA = await ev((id) => JSON.stringify(rsApp(id)), AP.id);
const runSync = () => ev(() => { asStart('sync'); const sid = S.as.sid; render(); const sel = document.getElementById('as-y-sys'); const has = [...sel.options].some((o) => o.value === 'mock'); sel.value = 'mock'; asSyncRun(sid); const s = asSession(sid), j = asJob(s.data.jobId); return { has, sid, job: j && JSON.parse(JSON.stringify(j)) }; });
const y1 = await runSync();
const it1 = (rid) => y1.job.items.find((i) => i.recordId === rid);
await ev(() => { const d = JSON.parse(localStorage.getItem('mock-mye-draft')); d.values.company = 'Edited in the mock portal'; d.rows.ingredients.push({ name: 'Portal-only gelatin', category: '', manufacturer: '', supplier: '', certRef: '', certExpiry: '', product: '' }); localStorage.setItem('mock-mye-draft', JSON.stringify(d)); });
const y2 = await runSync();
const it2 = (rid) => y2.job.items.find((i) => i.recordId === rid);
const after = await ev((id) => ({ same: JSON.stringify(rsApp(id)), text: document.querySelector('main').innerText }), AP.id);
check('BCP-022 Connector → Sync: the saved mock draft is compared with the canonical application as a local simulated reconciliation (matched fields, a changed field and a portal-only row are reported; MERANTI is not overwritten)',
  y1.has && y1.job.system === 'mock' && y1.job.simulated === true && /local simulated reconciliation/.test(y1.job.scope) && it1(AP.id + ' · Company')?.type === 'Matched' && it1(AP.id + ' · Application reference')?.type === 'Matched'
  && it2(AP.id + ' · Company')?.type === 'Different value' && it2('Portal-only gelatin')?.type === 'External simulation only' && after.same === snapA && /SIMULATED · NON-LIVE/.test(after.text), JSON.stringify({ n1: y1.job.items.length, c2: it2(AP.id + ' · Company'), p: it2('Portal-only gelatin')?.type }));
await ev(() => localStorage.removeItem('mock-mye-draft'));
const y3 = await runSync();
check('INT-06 Sync without a saved mock draft reports a failed comparison instead of inventing data', y3.job.items.length === 1 && y3.job.items[0].type === 'Failed' && /Save a draft/.test(y3.job.items[0].proposed), JSON.stringify(y3.job.items));
// ---------- INT-07 Sync → Activity history
await ev(() => { S.as = { view: 'activity' }; render(); });
const act = await main();
check('INT-07 Activity history lists the import, renewal, apply, connector and sync workflows, the recorded (simulated) transfer and audit events',
  ['Historical import', 'Renew', 'Apply', 'Browser connector', 'Sync', 'Browser connector transfers (simulated)', 'Audit events'].every((w) => act.includes(w)), act.slice(0, 120).replace(/\n/g, ' '));
const trn = await ev(() => cnStore().transfers.filter((t) => t.org === 'BUY-A').map((t) => t.id));
check('INT-07b the recorded simulated transfer appears in the activity history', trn.length > 0 && trn.every((id) => act.includes(id)), JSON.stringify(trn));
// ---------- INT-08 permissions: contextual actions respect roles and organizations
const p8 = await ev(([rsid, app]) => { v02Role('nora', 'BUY-A'); asOpen('renew', rsid); const nora = document.querySelector('main').innerText.includes('Prepare Browser Connector Transfer'); const n = asStore().sessions.length; cnStart(app); const t = S.toast, made = asStore().sessions.length - n;
  v02Role('farah', 'BUY-A'); asOpen('renew', rsid); const qa = document.querySelector('main').innerText.includes('Prepare Browser Connector Transfer');
  v02Role('aina', 'BUY-A'); return { nora, t, made, qa }; }, [ren.sid, ren.appId]);
check('INT-08 permissions: Procurement sees no connector action and cannot start one; Quality Assurance may preview (fill approval stays with the Halal Executive)', !p8.nora && p8.made === 0 && /cannot prepare/.test(p8.t) && p8.qa, JSON.stringify(p8));
// ---------- INT-09 Data Management: the import is visible in Import History and staged rows in the Review Inbox (one canonical database)
const dm = await ev((sid) => { const s = asSession(sid), m = v07Model(); return { job: !!m.jobs.find((j) => j.id === s.data.jobId), rows: (s.data.rowIds || []).filter((id) => m.drafts.some((r) => r.id === id)).length, apps: v02().applications.filter((a) => a.id === s.data.appId).length, second: Object.keys(asStore()).filter((k) => /applications/i.test(k)) }; }, SID);
check('INT-09 Data Management: the historical import is an Import History job with its staged rows; the application exists once in the canonical store (no second application database)', dm.job && dm.apps === 1 && dm.second.length === 0, JSON.stringify(dm));
// ---------- INT-10 other modules still open: Data Management, Connect, Applications, onboarding studio
const mods = [];
for (const tab of ['onboarding', 'reviewinbox', 'importhistory', 'request', 'inbox', 'apps', 'home']) { const ok = await ev((t) => { try { v06Navigate(t); return v02().tab === t && document.querySelector('main')?.innerText.length > 50; } catch (e) { return 'ERR ' + e.message; } }, tab); mods.push([tab, ok]); }
check('INT-10 regression: Data Management, MERANTI Connect, Applications, onboarding and home still render after the integration', mods.every(([, ok]) => ok !== false && !String(ok).startsWith('ERR')), JSON.stringify(mods));
// ---------- INT-11 languages: the new actions are translated in Japanese and Malay
const lang = {};
for (const lg of ['ja', 'ms', 'en']) { lang[lg] = await ev(([lg, rsid]) => { setLanguage(lg); v06Navigate('assistant'); asOpen('renew', rsid); return document.querySelector('main').innerText; }, [lg, ren.sid]); }
check('INT-11 EN / JA / BM: the contextual connector action is shown in each language', /ブラウザコネクタ転送を準備/.test(lang.ja) && /Sedia Pemindahan Penyambung Pelayar/.test(lang.ms) && /Prepare Browser Connector Transfer/.test(lang.en), '');
const sc = await ev(() => { const codes = RS_SCHEMES.map((x) => x.code), M = MerantiConnectorMaps.FORMS; return { codes, v1: codes.filter((c) => !M.v1.fields.find((f) => f.key === 'app.scheme').options.includes(c)), v2: codes.filter((c) => !M.v2.fields.find((f) => f.key === 'app.scheme').options.includes(c)) }; });
check('INT-13 all nine MERANTI scheme codes can be carried to both mock form versions (no scheme is silently dropped)', sc.codes.length === 9 && !sc.v1.length && !sc.v2.length, JSON.stringify(sc));
check('INT-12 no page errors during the integration scenarios', !errs.length, errs.slice(0, 3).join(' | '));
