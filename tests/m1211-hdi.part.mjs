// HDI-001…018 (+ HDI-X*) — Historical Data Import, run inside tests/m1211.e2e.mjs (shares its page and helpers).
import { fileURLToPath } from 'node:url';
const { page, ev, fresh, check } = globalThis.__m1211;
const pub = (p) => fileURLToPath(new URL('../public/' + p, import.meta.url));
const A = ['Previous_Halal_Application.pdf', 'Raw_Material_List.xlsx', 'Product_SKU_List.xlsx', 'BOM_Formulation.xlsx', 'Supplier_List.xlsx', 'Halal_Certificates.pdf'].map((f) => pub('samples/hdi/A/' + f));
const main = () => ev(() => document.querySelector('main').innerText);
const sess = (sid) => ev((sid) => { const s = asSession(sid); return s && JSON.parse(JSON.stringify({ step: s.step, status: s.status, docs: s.data.docs, items: s.data.items, review: s.data.review, appId: s.data.appId, jobId: s.data.jobId, rowIds: s.data.rowIds, log: s.log, fields: (s.data.fields || []).length })); }, sid);
const upload = async (files) => { const before = await ev(() => asSession(S.as.sid).data.docs.length); await page.setInputFiles('#hdi-file', files); await page.waitForFunction((n) => asSession(S.as.sid).data.docs.length >= n, before + (Array.isArray(files) ? files.length : 1)); };
const read = async () => { await page.click('button:has-text("Read the files")'); await page.waitForFunction(() => { const s = asSession(S.as.sid); return s.step === 2 && !S.hdiBusy && !s.data.docs.some((d) => ['Uploaded', 'Reading'].includes(d.status)); }); };
const DEC = { 'SKU-A07': 'Record as historical product only (no master change)', 'Vanilla Blend Natural': 'Stage as a new ingredient for review', 'Coconut Cream': 'Stage as a new ingredient for review', 'Cane Sugar': 'Keep source value as a remark', 'Wafer Flour Blend': 'Request additional evidence', 'HC-DEMO-SUG-21': 'Record as expired historical evidence (remark)', 'HC-DEMO-WF-22': 'Request additional evidence', 'SKU-Z99': 'Mark as unknown', 'Rice Flour': 'Mark as unknown', 'Palm Shortening': 'Request additional evidence', 'Vanilla Ingredient': 'Mark as unknown', 'Pandan Extract': 'Request additional evidence' };
const decideAll = (sid, fallback = 'Mark as unknown') => ev(([sid, DEC, fb]) => { const s = asSession(sid); for (const i of s.data.items.filter((x) => x.needsReview && !x.decision)) { const want = DEC[i.label]; hdiDecide(sid, i.key, i.options.includes(want) ? want : i.options.includes(fb) ? fb : i.options.find((o) => !/stop/.test(o)) || i.options[0]); } return asOpenItems(s).length; }, [sid, DEC, fallback]);

await fresh('aina');
await ev(() => v06Navigate('assistant'));
await page.click('#cx-retrieve-start'); // Ver 2.2 (PM-201): documents route is in the Retrieve method chooser
await page.click('button:has-text("Import Historical Application from Documents")');
const SID = await ev(() => S.as.sid);
await upload(A);
const u1 = await ev(() => { const s = asSession(S.as.sid); return { docs: s.data.docs.map((d) => [d.name, d.status, d.size > 0, d.sha256.length]), stored: localStorage.getItem('ai-halal-v06-data') || '', t: document.querySelector('main').innerText }; });
check('HDI-001 uploading the six scenario-A documents through the file picker lists name, type, size, status and extraction support; file content is not written to browser storage',
 u1.docs.length === 6 && u1.docs.every((d) => d[1] === 'Uploaded' && d[2] && d[3] === 64) && !u1.stored.includes('Vanilla Blend Natural') && ['Previous_Halal_Application.pdf', 'Supported for text-based PDF only', 'Supported (XLSX parser)', 'Synthetic data only.', 'Sample Documents library'].every((w) => u1.t.includes(w)), JSON.stringify(u1.docs));
await read();
const e1 = await ev(() => { const s = asSession(S.as.sid), F = s.data.fields, f = (k, file) => F.find((x) => x.key === k && (!file || x.sourceFileName === file)); return { st: s.data.docs.map((d) => d.status + '/' + d.method), app: f('appRef'), sub: f('submitted'), raw: F.find((x) => x.key === 'ingredients.manufacturer' && x.value === 'Old Mill Sugar (fictional)'), conf: F.every((x) => x.confidence === null) }; });
check('HDI-003 XLSX content is parsed from the uploaded workbook: value and sheet/row/column of the source cell', e1.raw && e1.raw.extractionMethod === 'xlsx-parser' && e1.raw.sourceLocation.sheet === 'Raw materials' && e1.raw.sourceLocation.row === 5 && e1.raw.sourceLocation.column === 'Manufacturer', JSON.stringify(e1.raw));
check('HDI-004 text-based PDF content is parsed: application reference and dd/mm/yyyy submission date with page and line; no invented confidence', e1.app?.normalizedValue === 'DEMO-HIST-NF-2022-0187' && e1.app.extractionMethod === 'pdf-text' && e1.app.sourceLocation.page === 1 && e1.app.sourceLocation.line === 3 && e1.sub.value === '14/03/2022' && e1.sub.normalizedValue === '2022-03-14' && e1.conf && e1.st.every((x) => x.startsWith('Extracted')), JSON.stringify({ app: e1.app?.sourceLocation, st: e1.st }));
// HDI-002: a CSV built by the test (not a shipped sample) is read byte-for-byte
const s2 = await ev(() => { hdiStart(); return S.as.sid; });
await page.setInputFiles('#hdi-file', { name: 'Edited_Raw_Materials.csv', mimeType: 'text/csv', buffer: Buffer.from('Ingredient,Supplier,Manufacturer,Halal Certificate No,Expiry Date\n"Tamarind Paste, edited",Evergreen Ingredients,Evergreen Ingredients,HC-EDIT-777,09/10/2029\n') });
await page.waitForFunction(() => asSession(S.as.sid).data.docs.length === 1);
await read();
const c2 = await ev(() => { const F = asSession(S.as.sid).data.fields; return { name: F.find((f) => f.key === 'ingredients.ingredient')?.value, exp: F.find((f) => f.key === 'ingredients.expiry'), m: F[0]?.extractionMethod }; });
check('HDI-002 an edited CSV (not a prepared fixture) gives the edited values: quoted comma, certificate and normalised expiry with row/column', c2.name === 'Tamarind Paste, edited' && c2.exp?.normalizedValue === '2029-10-09' && c2.exp.sourceLocation.row === 2 && c2.m === 'csv-parser', JSON.stringify(c2));
await ev((sid) => { asCancel(S.as.sid); asOpen('import', sid); }, SID);
await ev((sid) => { asSession(sid).step = 3; render(); }, SID);
const p1 = await ev(() => { const c = hdiCandidateRaw(asSession(S.as.sid)), t = document.querySelector('main').innerText; return { h: c.header, n: [c.products.length, c.ingredients.length, c.certificates.length, c.bom.length], groups: ['Organization', 'Facility', 'Application', 'Products', 'Ingredients', 'Manufacturers', 'Suppliers', 'Certificates', 'BOM'].every((g) => t.includes(g)), src: t.includes('Previous_Halal_Application.pdf · p.1 · line 3') && t.includes('Raw materials · row 5'), t }; });
check('HDI-005 application fields, products, ingredients, certificates and BOM are extracted and grouped (organization … BOM)', p1.h.appRef === 'DEMO-HIST-NF-2022-0187' && p1.h.scheme === 'PR' && p1.h.company === 'Nusantara Foods Sdn. Bhd.' && p1.n.join() === '3,5,4,3' && p1.groups, JSON.stringify({ h: p1.h, n: p1.n }));
check('HDI-006 every previewed value shows a reproducible source (file · page/line or sheet/row/column)', p1.src, '');
await ev(() => hdiRunMatch(S.as.sid));
const m1 = await sess(SID); const it = (l) => m1.items.find((i) => i.label === l);
check('HDI-007 an exact master match is detected by certificate and supplier product, not by name alone', it('Vanilla Ingredient').hdiStatus === 'Exact Match' && /certificate HC-DEMO-VAN-26/.test(it('Vanilla Ingredient').note) && it('SKU-A01').hdiStatus === 'Exact Match' && it('BUY-A').hdiStatus === 'Exact Match', JSON.stringify([it('Vanilla Ingredient'), it('BUY-A').note]));
check('HDI-008 a possible match is offered for review with link, reject-and-stage, unknown and evidence options (never auto-confirmed)', it('Vanilla Blend Natural').hdiStatus === 'Possible Match' && !it('Vanilla Blend Natural').decision && ['Link to existing I-A1', 'Stage as a new ingredient for review', 'Mark as unknown', 'Request additional evidence'].every((o) => it('Vanilla Blend Natural').options.includes(o)), JSON.stringify(it('Vanilla Blend Natural').options));
check('HDI-009 conflicting supplier, unidentifiable supplier product, expired certificates and a new product are flagged and require decisions',
 it('Cane Sugar').hdiStatus === 'Conflict' && it('Wafer Flour Blend').hdiStatus === 'Missing' && it('HC-DEMO-WF-22').hdiStatus === 'Expired' && it('HC-DEMO-SUG-21').hdiStatus === 'Expired' && it('Coconut Cream').hdiStatus === 'New' && it('SKU-A07').hdiStatus === 'New' && ['Cane Sugar', 'Wafer Flour Blend', 'HC-DEMO-WF-22', 'Coconut Cream'].every((l) => it(l).needsReview && !it(l).decision), JSON.stringify(['Cane Sugar', 'Wafer Flour Blend', 'HC-DEMO-WF-22'].map((l) => [it(l).hdiStatus, it(l).note])));
// HDI-011: nothing is imported without the human review; roles are enforced
const r11 = await ev((sid) => { const n = v02().applications.length; hdiImport(sid); const early = v02().applications.length - n;
 login('nora'); const sN = asSession(sid); const can = typeof sN === 'object' && sN ? hdiCanImport() : null; login('farah'); hdiDecide(sid, asSession(sid).data.items.find((i) => i.label === 'Coconut Cream').key, 'Stage as a new ingredient for review'); const qaDecided = asSession(sid).data.items.find((i) => i.label === 'Coconut Cream').decision; login('aina'); asOpen('import', sid); return { early, toast: S.toast, noraCan: can, qaDecided }; }, SID);
await decideAll(SID);
const r11b = await ev((sid) => { login('farah'); asOpen('import', sid); asSession(sid).step = 5; hdiConfirm(sid); const st = asSession(sid).step, n = v02().applications.length; hdiImport(sid); const qaImport = v02().applications.length - n; login('aina'); asOpen('import', sid); return { st, qaImport, by: asSession(sid).data.review?.by }; }, SID);
check('HDI-011 import is refused before the human review; Procurement cannot import; QA can decide and confirm the review but only the Halal Executive can import', r11.early === 0 && r11.noraCan === false && r11.qaDecided === 'Stage as a new ingredient for review' && r11b.st === 6 && r11b.qaImport === 0 && r11b.by === 'farah', JSON.stringify({ r11, r11b }));
// HDI-010 + stale approval: invalid corrections are refused; a later correction invalidates the confirmed review
const r10 = await ev((sid) => { const s = asSession(sid), f = s.data.fields.find((x) => x.key === 'submitted'); hdiCorrect(sid, f.fieldId, '31/02/2022'); const bad = s.data.fields.find((x) => x.key === 'submitted').review; const t1 = S.toast;
 const sc = s.data.fields.find((x) => x.key === 'scheme'); hdiCorrect(sid, sc.fieldId, 'Rocket fuel'); const t2 = S.toast;
 const ti = s.data.fields.find((x) => x.key === 'title'); hdiCorrect(sid, ti.fieldId, 'Vanilla Beverage Range 2022 (reviewed)'); return { bad: bad || null, t1, t2, step: s.step, items: s.data.items, stale: s.data.review?.stale, title: hdiCandidateRaw(s).header.title }; }, SID);
check('HDI-010 incorrect values are rejected (impossible date, unknown scheme); a valid correction keeps the original and makes the earlier review stale', !r10.bad && /Impossible date/.test(r10.t1) && /Unknown scheme/.test(r10.t2) && r10.step === 3 && r10.items === null && r10.stale === true && r10.title === 'Vanilla Beverage Range 2022 (reviewed)', JSON.stringify({ t1: r10.t1, t2: r10.t2, step: r10.step, stale: r10.stale }));
await ev((sid) => { hdiRunMatch(sid); asSession(sid).step = 5; }, SID); await decideAll(SID); await ev((sid) => hdiConfirm(sid), SID);
// HDI-X01: all-or-nothing import — an injected failure after the application is created rolls everything back
const x1 = await ev((sid) => { const d = v02(), n = [d.applications.length, v07Model().jobs.length, v07Model().drafts.length, (d.tasks || []).length]; S.hdiFailAt = 'after-publish'; hdiImport(sid); S.hdiFailAt = null; const d2 = v02(), s = asSession(sid);
 return { same: JSON.stringify(n) === JSON.stringify([d2.applications.length, v07Model().jobs.length, v07Model().drafts.length, (d2.tasks || []).length]), step: s.step, appId: s.data.appId || null, review: !!s.data.review, log: s.log[0].event, audit: d2.audit.some((e) => e.event === 'HDI_IMPORT_ROLLED_BACK'), toast: S.toast }; }, SID);
check('HDI-X01 a failure in the middle of the import undoes every change (no application, staged job, row or task is left) and is logged', x1.same && x1.step === 6 && !x1.appId && x1.review && x1.log === 'IMPORT_ROLLED_BACK' && x1.audit && /fully undone/.test(x1.toast), JSON.stringify(x1));
const i12 = await ev((sid) => { const n = v02().applications.length; hdiImport(sid); const s = asSession(sid), a = rsApp(s.data.appId), rows = (s.data.rowIds || []).map((id) => v07Model().drafts.find((r) => r.id === id));
 return { created: v02().applications.length - n, stage: a?.internalStage, filing: a?.filing || null, ext: a?.externalStatus, docs: a?.historical?.sourceDocuments?.length, method: a?.historical?.sourceDocuments?.map((x) => x.method).join(), rev: a?.provenance?.reviewedFields?.length, rows: rows.map((r) => r.status + ':' + r.name), tasks: (s.data.evidenceTasks || []).length, step: s.step, status: s.status, remarks: a?.fields?.historicalRemarks, ref: a?.provenance?.ref, snap: !!a?.provenance?.snapshot }; }, SID);
check('HDI-012 one canonical historical application is created (historical stage, external status unverified, not a filing); new master data waits in the Review Inbox; evidence requests become tasks',
 i12.created === 1 && i12.stage === 'Historical record (imported)' && !i12.filing && /unverified/.test(i12.ext) && i12.docs === 6 && /pdf-text/.test(i12.method) && /xlsx-parser/.test(i12.method) && i12.rev >= 1 && i12.rows.length === 2 && i12.rows.every((r) => r.startsWith('Needs review')) && i12.tasks === 2 && i12.step === 7 && i12.status === 'Completed' && /Old Mill Sugar|Cane Sugar/.test(i12.remarks) && i12.ref === 'DEMO-HIST-NF-2022-0187' && i12.snap, JSON.stringify(i12));
const done = await main();
check('HDI-X02 the completion screen lists created, reused, staged, unresolved, missing evidence, remaining review actions, import date/actor and source documents, with the five working actions',
 ['Historical application created', 'Existing records reused', 'New records staged', 'Conflicts left unresolved', 'Missing or expired evidence', 'Review actions still required', 'Source documents', 'Open Application', 'Start Renewal', 'Start New Application', 'View Import History', 'Return to Assistant'].every((w) => done.includes(w)), '');
const APP = (await sess(SID)).appId;
await page.click('button:has-text("View Import History")');
const hist = await main();
await page.click('button:has-text("Assistant home")');
// HDI-013: the same documents again → recognised, no second application and no second staged row
await ev(() => hdiStart());
await upload(A);
const d13a = await ev(() => asSession(S.as.sid).data.docs.map((d) => d.previouslyImported?.appId || null));
await read(); await ev(() => { asSession(S.as.sid).step = 3; hdiRunMatch(S.as.sid); asSession(S.as.sid).step = 5; });
await decideAll(await ev(() => S.as.sid));
const r13 = await ev(() => { const sid = S.as.sid, n = v02().applications.length, rows = v07Model().drafts.length; hdiConfirm(sid); hdiImport(sid); const s = asSession(sid); return { app: s.data.items.find((i) => i.key === 'app').hdiStatus, created: v02().applications.length - n, rows: v07Model().drafts.length - rows, toast: S.toast, audit: v02().audit.some((e) => e.event === 'HDI_DUPLICATE_REFUSED'), staged: s.data.items.filter((i) => /already staged/.test(i.merantiValue)).length }; });
check('HDI-013 re-uploading the same documents is recognised (file hash and application reference): no second application, no second staged row', d13a.every((x) => x === APP) && r13.app === 'Duplicate' && r13.created === 0 && r13.rows === 0 && /Already imported/.test(r13.toast) && r13.audit && r13.staged >= 1, JSON.stringify({ d13a, r13 }));
await ev(() => asCancel(S.as.sid));
// HDI-014: invalid, unsupported and unsafe files are reported; the workflow recovers
await ev(() => hdiStart());
await upload(['Corrupted_Workbook.xlsx', 'Empty.csv', 'Scanned_Certificate.png', 'Scanned_No_Text.pdf', 'Unsafe_Content.csv'].map((f) => pub('samples/hdi/invalid/' + f)));
await read();
const r14 = await ev(() => { const s = asSession(S.as.sid); s.step = 3; render(); return { st: s.data.docs.map((d) => d.status), msg: s.data.docs.map((d) => d.message), injected: !!document.querySelector('main img[src="x"]'), shown: document.querySelector('main').innerText.includes('<img src=x onerror=alert(1)>'), formula: document.querySelector('main').innerText.includes('=HYPERLINK') }; });
check('HDI-014 corrupted, empty, image, scanned and unsafe files are reported in plain words; markup and formulas stay inert text; the session keeps working', r14.st.join() === 'Invalid,Empty,Unsupported,Unsupported,Extracted' && /damaged/.test(r14.msg[0]) && /OCR/.test(r14.msg[2]) && /no text layer/.test(r14.msg[3]) && !r14.injected && r14.shown && r14.formula, JSON.stringify(r14));
await ev(() => asCancel(S.as.sid));
// Scenario C + HDI-015 resume after reload (with a pending correction and an unread file)
await ev(() => hdiStart());
await upload(['Incomplete_Application.csv', 'Incomplete_Raw_Materials.csv', 'Incomplete_BOM.csv'].map((f) => pub('samples/hdi/C/' + f)));
await read();
const SC = await ev(() => S.as.sid);
const c1 = await ev((sid) => { const s = asSession(sid); s.step = 3; render(); hdiRunMatch(sid); return { toast: S.toast, step: s.step, block: hdiBlocking(s, hdiCandidateRaw(s)).map((b) => b.key) }; }, SC);
await ev((sid) => { const s = asSession(sid); hdiCorrect(sid, s.data.fields.find((f) => f.key === 'submitted').fieldId, '2021-02-28'); }, SC);
await page.reload();
await ev(() => v06Navigate('assistant'));
const r15 = await ev((sid) => { const s = asSession(sid); return s && { step: s.step, corr: s.data.fields.find((f) => f.key === 'submitted').review?.value, by: s.data.fields.find((f) => f.key === 'submitted').review?.by, docs: s.data.docs.map((d) => d.status), open: !!document.querySelector('main') }; }, SC);
await ev((sid) => asOpen('import', sid), SC);
const r15t = await main();
check('HDI-015 after a page reload the import resumes at the same step with extracted values and the reviewer’s correction (original kept)', r15 && r15.step === 3 && r15.corr === '2021-02-28' && r15.by === 'aina' && r15.docs.every((x) => x === 'Extracted') && r15t.includes('Original') && r15t.includes('31/02/2021'), JSON.stringify(r15));
await ev((sid) => hdiRunMatch(sid), SC);
const cM = await sess(SC); const ci = (l) => cM.items.find((i) => i.label === l || (i.key === l));
check('HDI-X03 scenario C: an impossible date blocks matching until a person corrects it; missing facility, unknown manufacturer, missing certificate number/expiry and the unmapped SKU are flagged — nothing is assumed',
 /Impossible date/.test(c1.toast) && c1.step === 3 && c1.block.includes('submitted') && ci('fac').hdiStatus === 'Missing' && ci('SKU-Z99').hdiStatus === 'Needs Review' && ci('Rice Flour').hdiStatus === 'Missing' && ci('Palm Shortening').needsReview && !ci('Rice Flour').decision, JSON.stringify(cM.items.map((i) => [i.label, i.hdiStatus, i.decision])));
await ev((sid) => asCancel(sid), SC);
// HDI-016: another organization's documents cannot be imported into the active company
await ev(() => hdiStart());
await upload(pub('samples/hdi/E/Other_Company_Application.pdf'));
await read();
const SE = await ev(() => S.as.sid);
const r16 = await ev((sid) => { const s = asSession(sid); s.step = 3; hdiRunMatch(sid); const org = s.data.items.find((i) => i.key === 'org'); const audit = v02().audit.some((e) => e.event === 'HDI_ORG_MISMATCH');
 const n = v02().applications.length; s.data.review = { by: 'aina', at: 'x', sig: asSig(s.data.items.map((i) => [i.key, i.decision])) }; hdiImport(sid); const forged = v02().applications.length - n; const t = S.toast; s.data.review = null;
 asSession(sid).step = 5; hdiDecide(sid, 'org', 'Not the same entity — stop'); hdiConfirm(sid); const st = asSession(sid).status;
 login('hana'); const other = asSession(sid); login('aina'); return { org: org.hdiStatus, opts: org.options, audit, forged, t, st, other }; }, SE);
check('HDI-016 documents of another organization are flagged as a conflict, can only be stopped, and a forged review cannot import them; the session is invisible to the other organization', r16.org === 'Conflict' && r16.opts.join() === 'Not the same entity — stop' && r16.audit && r16.forged === 0 && /another organization/.test(r16.t) && r16.st === 'Stopped' && r16.other === null, JSON.stringify(r16));
// HDI-017: start a renewal from the imported record
const r17 = await ev((app) => { asRenewFrom(app); const s = asSession(S.as.sid); const rows = s.data.rows || (asRenewCompare(rsApp(app))); return { kind: s.kind, base: s.data.baseId, rows: (rows || []).length, changes: (rows || []).filter((r) => r.change !== 'Unchanged').map((r) => r.area + ':' + r.item + ':' + r.change).slice(0, 8) }; }, APP);
check('HDI-017 a renewal starts from the imported historical record and compares its snapshot with current master data', r17.kind === 'renew' && r17.base === APP && r17.rows > 0 && r17.changes.length > 0, JSON.stringify(r17));
await ev(() => asCancel(S.as.sid));
const r18 = await ev(([sid, app]) => { const s = asSession(sid), a = rsApp(app), ev = s.log.map((l) => l.event); return { ev, hist: a.history.map((h) => h.event), audit: ['ASSISTANT_FILE_ADDED', 'ASSISTANT_EXTRACTED', 'ASSISTANT_FIELD_CORRECTED', 'ASSISTANT_MATCHED', 'ASSISTANT_ITEM_RESOLVED', 'ASSISTANT_HUMAN_REVIEW_CONFIRMED', 'ASSISTANT_IMPORT_ROLLED_BACK', 'ASSISTANT_IMPORT_COMPLETED', 'APP_HDI_IMPORTED'].filter((e) => !v02().audit.some((x) => x.event === e)), who: s.log.every((l) => l.by && l.role) }; }, [SID, APP]);
check('HDI-018 audit history: every step (files, extraction, corrections, matching, decisions with reviewer, confirmation, rollback, import) is in the session log, the application history and the audit trail; the import history lists the session',
 ['FILE_ADDED', 'EXTRACTED', 'FIELD_CORRECTED', 'MATCHED', 'ITEM_RESOLVED', 'HUMAN_REVIEW_CONFIRMED', 'IMPORT_ROLLED_BACK', 'IMPORT_COMPLETED', 'REVIEW_INVALIDATED'].every((e) => r18.ev.includes(e)) && r18.hist.includes('RETRIEVED') && r18.hist.includes('HDI_IMPORTED') && r18.audit.length === 0 && r18.who && hist.includes(SID) && hist.includes(APP), JSON.stringify({ missing: r18.audit, ev: r18.ev.slice(0, 30) }));
// Scenario B (JSON + CSV) imports as its own record; languages; phone width
await ev(() => hdiStart());
await upload(['Renewal_Application.json', 'Renewal_Raw_Materials.csv'].map((f) => pub('samples/hdi/B/' + f)));
await read();
const rB = await ev(() => { const s = asSession(S.as.sid); s.step = 3; hdiRunMatch(s.id); return { m: s.data.docs.map((d) => d.method).join(), ref: s.data.candidate?.ref, type: s.data.candidate?.type, items: s.data.items.map((i) => i.label + ':' + i.hdiStatus) }; });
check('HDI-X04 scenario B: the structured JSON export and the CSV are parsed together into a renewal candidate (new Pandan Extract certificate staged as new; its supplier product is not in MERANTI so the ingredient is flagged, not assumed; expired wafer certificate)', rB.m === 'json-parser,csv-parser' && rB.ref === 'DEMO-RENEW-NF-2024-0311' && rB.type === 'Renewal' && rB.items.includes('Pandan Extract:Missing') && rB.items.includes('HC-DEMO-PAN-24:New') && rB.items.includes('HC-DEMO-WF-22:Expired'), JSON.stringify(rB));
const lang = await ev(() => { const out = {}; for (const l of ['ja', 'ms', 'en']) { S.lang = l; render(); out[l] = document.querySelector('main').innerText; } return out; });
check('HDI-X05 the import screens work in English, Bahasa Melayu and Japanese', lang.ja.includes('過去申請の取込') && lang.ja.includes('照合') && lang.ms.includes('Import permohonan terdahulu') && lang.ms.includes('Padanan') && lang.en.includes('Import historical application'), '');
await page.setViewportSize({ width: 390, height: 844 });
const over = await ev(() => document.documentElement.scrollWidth - window.innerWidth);
await page.setViewportSize({ width: 1440, height: 900 });
check('HDI-X06 the import workflow has no page-level horizontal overflow at 390 px', over <= 0, String(over));
await ev(() => asCancel(S.as.sid));
