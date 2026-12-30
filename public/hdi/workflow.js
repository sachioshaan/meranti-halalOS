/* MERANTI — Historical Data Import workflow (M1211, Appendix B Part A).
   AI Assistant → MERANTI Assistant → Retrieve → Import Historical Application.
   Upload → Extract → Preview → Match → Human review → Import → Complete.
   Reuses the Retrieve matching (asMatch), human-review gates, Review Inbox staging (v07Stage) and the canonical
   application store. The import session is a workflow record, never a second application database.
   Browser-local synthetic PoC: no network beyond this site, no OCR, no LLM, nothing leaves the browser. */
'use strict';
AS_SRC.docs = 'Uploaded historical documents (read in this browser)';
const HDI_STEPS = [['Upload documents', '書類のアップロード'], ['Extract', '抽出'], ['Preview', 'プレビュー'], ['Match', '照合'], ['Human review', '人による確認'], ['Import', '取込'], ['Complete', '完了']];
const HDI_STATUS = { 'Exact match': 'Exact Match', 'Possible match': 'Possible Match', 'New record': 'New', 'Duplicate candidate': 'Duplicate', 'Conflicting record': 'Conflict', 'Missing information': 'Missing' };
const HDI_JA = { 'Exact Match': '完全一致', 'Possible Match': '一致の可能性', 'New': '新規', 'Duplicate': '重複', 'Conflict': '矛盾', 'Missing': '欠落', 'Invalid': '無効', 'Expired': '期限切れ', 'Needs Review': '要確認', 'Extracted': '抽出済み', 'Ambiguous': '不確定', 'Reviewed': '確認済み', 'Uploaded': 'アップロード済み', 'Unsupported': '非対応', 'Empty': '空', 'Reading': '読み取り中', 'Not kept after reload': '再読み込みで消去', 'Removed': '削除済み' };
const HDI_UNK = 'Mark as unknown', HDI_REM = 'Keep source value as a remark', HDI_EVI = 'Request additional evidence', HDI_STOP = 'Not the same entity — stop';
const hdiBytes = new Map(); // file content stays in memory only (never in localStorage) until it is read
let hdiManifest = null, hdiManifestErr = '';
function hdiT(en) { return L(en, HDI_JA[en] || en); }
function hdiPill(st) { const good = ['Exact Match', 'Extracted', 'Reviewed']; const bad = ['Conflict', 'Invalid', 'Expired', 'Missing', 'Unsupported', 'Empty', 'Duplicate']; return `<span class="pill ${good.includes(st) ? 'ok' : bad.includes(st) ? 'bad' : 'warn'}">${X(hdiT(st))}</span>`; }
function hdiCanImport() { return asMember() && mxCan('history.import').ok; }
function hdiLoc(f) { const l = f.sourceLocation || {}; if (l.path) return l.path; if (l.page) return 'p.' + l.page + (l.line ? ' · ' + L('line', '行') + ' ' + l.line : ''); if (l.sheet) return l.sheet + ' · ' + L('row', '行') + ' ' + l.row + (l.column ? ' · ' + l.column : ''); if (l.row) return L('row', '行') + ' ' + l.row + (l.column ? ' · ' + l.column : ''); return '—'; }
function hdiSrc(f) { return f ? `<span class="hdi-src" title="${X(f.extractionMethod || '')}">${X(f.sourceFileName)} · ${X(hdiLoc(f))}</span>` : '<span class="tiny">—</span>'; }
function hdiActiveDocs(s) { return (s.data.docs || []).filter((d) => d.status !== 'Removed'); }
function hdiNormName(n) { return String(n || '').toLowerCase().replace(/\(fictional\)/g, '').replace(/\b(sdn\.?\s*bhd\.?|berhad|bhd\.?|plc|ltd\.?|inc\.?)\b/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }
function hdiOrgOf(name) { const n = hdiNormName(name); const all = n ? mxOrgsFor().filter((o) => hdiNormName(o.name) === n) : []; return all.find((o) => !o.privateTo) || all[0] || null; }
function hdiLoadManifest() { if (hdiManifest || hdiManifestErr) return; hdiManifestErr = 'loading'; fetch('/samples/hdi/manifest.json', { credentials: 'same-origin' }).then((r) => r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))).then((m) => { hdiManifest = m; hdiManifestErr = ''; render(); }).catch((e) => { hdiManifestErr = String(e.message || e); render(); }); }

// ---------------------------------------------------------------- entry points
function hdiStart() {
  if (!asAvailable()) return asDeny('MERANTI Assistant is available to members of a manufacturer (buyer) organization.');
  if (!hdiCanImport()) return asDeny('Your role cannot import historical applications (Halal Executive, QA or R&D).');
  const s = asNew('import', { source: 'docs', docs: [] }); persist(); asOpen('import', s.id);
}
function hdiNeed(sid, w) { const s = asNeed(sid); if (!s) return null; if (s.kind !== 'import') { asDeny('Not a historical import workflow.', sid); return null; } if (w && !hdiCanImport()) { asDeny('Your role cannot change this import.', sid); return null; } if (s.status !== 'In progress' && w !== 'read') { asDeny('This import is ' + s.status.toLowerCase() + '; start a new import to change anything.', sid); return null; } return s; }

// ---------------------------------------------------------------- step 1: upload (bytes kept in memory only)
async function hdiAddFile(sid, name, bytes, origin) {
  const s = hdiNeed(sid, true); if (!s) return false; const H = window.MerantiHDI, lim = H.LIMITS, docs = hdiActiveDocs(s);
  if (s.step > 2) return asDeny('Files were already read. Start a new import to add files.', sid);
  if (docs.length >= lim.maxFiles) return asDeny('At most ' + lim.maxFiles + ' files per import.', sid);
  const u8 = new Uint8Array(bytes);
  if (u8.length > lim.maxFileBytes) return asDeny(name + ' is larger than ' + lim.maxFileBytes / 1048576 + ' MB and was not added.', sid);
  if (docs.reduce((n, d) => n + d.size, 0) + u8.length > lim.maxTotalBytes) return asDeny('The files together exceed ' + lim.maxTotalBytes / 1048576 + ' MB.', sid);
  const sha = await H.sha256(u8), sn = H.sniff(name, u8), dup = docs.find((d) => d.sha256 === sha);
  const prior = asStore().sessions.find((x) => x.org === s.org && x.kind === 'import' && x.id !== s.id && x.data.appId && (x.data.docs || []).some((d) => d.sha256 === sha));
  const id = asId('DOC'); const doc = { id, name: String(name).slice(0, 160), size: u8.length, sha256: sha, kind: sn.kind, support: H.supportOf(name), status: dup ? 'Duplicate' : 'Uploaded', message: dup ? 'Identical to ' + dup.name + ' already in this upload — it will not be read twice' : '', addedAt: rsNow(), addedBy: S.user, origin: origin || 'local file', previouslyImported: prior ? { session: prior.id, appId: prior.data.appId } : null };
  s.data.docs.push(doc); if (!dup) hdiBytes.set(id, u8);
  asLog(s, 'FILE_ADDED', doc.name + ' (' + doc.size + ' bytes, ' + (origin || 'local file') + ')' + (dup ? ' — duplicate of ' + dup.name : '') + (prior ? ' — already imported in ' + prior.id : ''));
  persist(); render(); return true;
}
async function hdiPick(sid, input) { const files = [...(input.files || [])]; for (const f of files) { const b = await f.arrayBuffer(); await hdiAddFile(sid, f.name, b, 'local file'); } input.value = ''; }
async function hdiAddSample(sid, path) {
  const s = hdiNeed(sid, true); if (!s) return; const f = hdiManifest?.files.find((x) => x.path === path); if (!f) return asDeny('Sample not found in the sample library.', sid);
  try { const r = await fetch('/' + f.path, { credentials: 'same-origin' }); if (!r.ok) throw new Error('HTTP ' + r.status); await hdiAddFile(sid, f.name, await r.arrayBuffer(), 'sample library · scenario ' + f.scenario); }
  catch (e) { asDeny('Could not load the sample file: ' + (e.message || e), sid); }
}
async function hdiAddScenario(sid, scn) { const list = (hdiManifest?.files || []).filter((f) => f.scenario === scn); for (const f of list) await hdiAddSample(sid, f.path); }
function hdiRemove(sid, docId) { const s = hdiNeed(sid, true); if (!s) return; if (s.step > 2) return asDeny('Files were already used for the preview. Go back or start a new import.', sid); const d = s.data.docs.find((x) => x.id === docId); if (!d) return; d.status = 'Removed'; hdiBytes.delete(docId); s.data.fields = null; asLog(s, 'FILE_REMOVED', d.name); persist(); render(); }

// ---------------------------------------------------------------- step 2: extract (actual parsers)
async function hdiExtract(sid) {
  const s = hdiNeed(sid, true); if (!s) return; const H = window.MerantiHDI;
  const todo = hdiActiveDocs(s).filter((d) => ['Uploaded', 'Invalid', 'Unsupported', 'Empty', 'Not kept after reload'].includes(d.status) && d.status !== 'Duplicate');
  if (!hdiActiveDocs(s).length) return asDeny('Add at least one document first.', sid);
  s.step = 2; S.hdiBusy = sid;
  for (const d of todo) {
    const bytes = hdiBytes.get(d.id); if (!bytes) { d.status = 'Not kept after reload'; d.message = 'File content is kept in memory only and was cleared by a page reload — add the file again'; continue; }
    d.status = 'Reading'; render();
    const r = await H.parseFile(d.name, bytes, { id: d.id });
    Object.assign(d, { kind: r.kind, method: r.method, status: r.status, message: r.message, warnings: r.warnings.slice(0, 20), pages: r.pages, counts: { values: r.kv.length, rows: r.tables.reduce((n, t) => n + t.rows.length, 0), tables: r.tables.length }, parsedAt: r.parsedAt, errorCode: r.errorCode || null });
    d._parsed = r; // transient: used below, stripped before persisting
  }
  const s2 = asSession(sid) || s; // the session object is stable; re-resolve defensively
  const parsed = hdiActiveDocs(s2).filter((d) => d.status === 'Extracted' && d._parsed).map((d) => d._parsed);
  const prev = (s2.data.fields || []).filter((f) => hdiActiveDocs(s2).some((d) => d.id === f.sourceDocumentId && d.status === 'Extracted' && !d._parsed));
  const out = H.extract(parsed); let n = prev.length; out.fields.forEach((f) => { f.fieldId = 'F-' + String(++n).padStart(3, '0'); });
  s2.data.fields = prev.concat(out.fields); s2.data.parseIssues = (s2.data.parseIssues || []).filter((i) => !(i.docIds || []).some((id) => parsed.some((p) => p.id === id))).concat(out.issues);
  for (const d of s2.data.docs) { if (d._parsed) { hdiBytes.delete(d.id); delete d._parsed; } }
  S.hdiBusy = null; s2.data.items = null; s2.data.review = null;
  const ok = hdiActiveDocs(s2).filter((d) => d.status === 'Extracted').length;
  asLog(s2, 'EXTRACTED', ok + ' of ' + hdiActiveDocs(s2).filter((d) => d.status !== 'Duplicate').length + ' file(s) read; ' + s2.data.fields.length + ' value(s) found; parsers: ' + [...new Set(hdiActiveDocs(s2).map((d) => d.method).filter(Boolean))].join(', '));
  persist(); render();
}
function hdiCandidateRaw(s) { return window.MerantiHDI.assemble(s.data.fields || [], s.data.parseIssues || []); }

// ---------------------------------------------------------------- step 3: preview + field corrections (human)
function hdiField(s, fid) { return (s.data.fields || []).find((f) => f.fieldId === fid); }
function hdiInvalidate(s, why) { if (s.data.items || s.data.review) { s.data.items = null; if (s.data.review) s.data.review = { ...s.data.review, stale: true }; asLog(s, 'REVIEW_INVALIDATED', why); } if (s.step > 3) s.step = 3; }
function hdiCorrect(sid, fid, val) {
  const s = hdiNeed(sid, true); if (!s) return; if (!asReviewer()) return asDeny('Only QA or the Halal Executive can correct extracted values.', sid); if (s.data.appId) return asDeny('Already imported.', sid);
  const f = hdiField(s, fid); if (!f) return asDeny('Field not found.', sid);
  const v = val !== undefined ? val : document.getElementById('hdi-c-' + fid)?.value; const key = f.key.includes('.') ? f.key.split('.')[1] : f.key, nv = window.MerantiHDI.normalize(key === 'expiry' ? 'expiry' : key, v);
  if (String(v || '').trim() === '') return asDeny('Enter a value, or use “Mark as unknown”.', sid);
  if (nv.status === 'Invalid') return asDeny(nv.reason || 'Invalid value.', sid);
  f.review = { action: 'correct', value: nv.value, original: f.value, by: S.user, role: me().role, at: rsNow() }; f.status = 'Reviewed';
  S.hdiEdit = null; hdiInvalidate(s, 'Field ' + f.label + ' corrected'); asLog(s, 'FIELD_CORRECTED', f.label + ': “' + (f.value ?? '') + '” → “' + nv.value + '” (' + f.sourceFileName + ' ' + hdiLoc(f) + ')'); persist(); render();
}
function hdiUnknown(sid, fid) {
  const s = hdiNeed(sid, true); if (!s) return; if (!asReviewer()) return asDeny('Only QA or the Halal Executive can mark values as unknown.', sid); if (s.data.appId) return asDeny('Already imported.', sid);
  const f = hdiField(s, fid); if (!f) return; f.review = { action: 'unknown', original: f.value, by: S.user, role: me().role, at: rsNow() }; f.status = 'Reviewed';
  hdiInvalidate(s, 'Field ' + f.label + ' marked unknown'); asLog(s, 'FIELD_MARKED_UNKNOWN', f.label + ' (was “' + (f.value ?? '') + '”)'); persist(); render();
}
function hdiBlocking(s, c) {
  // Header-level problems a person must settle before matching: conflicts, invalid values, a missing application reference.
  const out = c.issues.filter((i) => i.key && ['CONFLICT', 'INVALID'].includes(i.code));
  if (!c.header.appRef) out.push({ code: 'MISSING', key: 'appRef', message: 'The application reference is missing. Enter it (Correct) — it is needed to prevent duplicate imports.' });
  return out;
}

// ---------------------------------------------------------------- step 4: match against canonical MERANTI data
function hdiResolveProduct(g, org) {
  const mine = mxProducts(org), name = (x) => hdiNormName(v02Org(x)?.name || x);
  if (g.certNo) { const p = mine.find((x) => x.cert && x.cert.toLowerCase() === g.certNo.toLowerCase()); if (p) { const owner = name(p.org), ok = [g.supplier, g.manufacturer].some((x) => x && hdiNormName(x) === owner); return { id: p.id, by: 'certificate ' + p.cert, identityConflict: ok ? null : 'Certificate ' + p.cert + ' belongs to ' + (v02Org(p.org)?.name || p.org) + ' (' + p.name + '), but the document names ' + [g.supplier, g.manufacturer].filter(Boolean).join(' / ') }; } }
  const sup = [g.supplier, g.manufacturer].map(hdiOrgOf).find(Boolean);
  if (sup) { const p = mine.find((x) => x.org === sup.id && x.name.toLowerCase() === g.name.toLowerCase()); if (p) return { id: p.id, by: 'supplier ' + sup.name + ' + product name' }; }
  return { id: null, by: null };
}
function hdiBuildCandidate(s) {
  const c = hdiCandidateRaw(s), hd = c.header, org = s.org, today = v02Now().slice(0, 10), owner = hdiOrgOf(hd.company);
  const facs = rsFacilities(org), fac = hd.facility ? facs.find((f) => hd.facility.split(/\s+/).includes(f.id) || f.name.toLowerCase() === hd.facility.toLowerCase() || hd.facility.toLowerCase().includes(f.name.toLowerCase())) : null;
  const bomSku = (n) => c.bom.find((b) => b.ingredients.some((x) => x.toLowerCase() === n.toLowerCase()))?.sku || null;
  const res = c.ingredients.map((g) => ({ g, r: hdiResolveProduct(g, org) }));
  const certs = []; for (const x of c.certificates.filter((x) => x.ref)) certs.push({ name: (x.product || x.ref) + ' halal certificate', ref: x.ref, source: mxProducts(org).find((p) => p.cert === x.ref)?.id || null, expiry: x.expiry || null, version: 1, holder: x.holder || null });
  for (const { g } of res) if (g.certNo && !certs.some((x) => x.ref.toLowerCase() === g.certNo.toLowerCase())) certs.push({ name: g.name + ' halal certificate', ref: g.certNo, source: mxProducts(org).find((p) => p.cert === g.certNo)?.id || null, expiry: g.expiry || null, version: 1, holder: g.manufacturer || g.supplier || null });
  const products = c.products.map((p) => ({ sku: p.sku, name: p.name || p.sku }));
  for (const b of c.bom) if (!products.some((p) => p.sku === b.sku)) products.push({ sku: b.sku, name: null, unmapped: true });
  const h = { ref: hd.appRef, source: 'docs', org: owner ? owner.id : null, orgName: hd.company || 'Unknown', regNo: hd.regNo || null, facility: fac ? fac.id : hd.facility || null, facilityAddress: hd.facilityAddress || null, type: hd.type || 'Unknown', scheme: hd.scheme || '', title: hd.title || hd.appRef, status: hd.status || 'Unknown', submitted: hd.submitted || null, decided: hd.decided || null,
    products: products.map((p) => ({ sku: p.sku, name: p.name || '(name not in documents)' })),
    ingredients: res.map(({ g, r }) => ({ name: g.name, source: r.id, manufacturer: g.manufacturer || null, sku: bomSku(g.name) })),
    certificates: certs.map((x) => ({ name: x.name, ref: x.ref, source: x.source, expiry: x.expiry || '', version: 1 })),
    bom: c.bom.map((b) => ({ sku: b.sku, version: b.version, ingredients: b.ingredients.slice() })),
    supplierOf: Object.fromEntries(c.ingredients.filter((g) => g.supplier).map((g) => [g.name, g.supplier])),
    remarks: 'Imported from uploaded documents: ' + hdiActiveDocs(s).filter((d) => d.status === 'Extracted').map((d) => d.name).join(', ') + '. Parsed in the browser (deterministic parsers, no OCR, no AI model). Not verified against any official system.' };
  const meta = { today, unmapped: products.filter((p) => p.unmapped).map((p) => p.sku), resolution: res.map(({ g, r }) => ({ name: g.name, product: r.id, by: r.by, identityConflict: r.identityConflict || null, supplierConflict: g.supplierConflict || null, certNo: g.certNo, expiry: g.expiry, src: g.src?.fieldId })), certs, owner: owner ? owner.id : null, facilityRaw: hd.facility };
  return { h, meta };
}
function hdiMatch(s) {
  const { h, meta } = hdiBuildCandidate(s), org = s.org, items = asMatch(h, org), extra = (it, opts) => { it.options = [...new Set([...(it.options || []), ...opts])]; };
  const today = meta.today;
  for (const it of items) {
    it.hdiStatus = HDI_STATUS[it.status] || 'Needs Review';
    if (it.key === 'org') {
      if (meta.owner && meta.owner !== org) { Object.assign(it, { status: 'Conflicting record', hdiStatus: 'Conflict', merantiValue: (v02Org(org)?.name || org) + ' (active organization)', sourceValue: h.orgName + ' — matches another organization (' + (v02Org(meta.owner)?.name || meta.owner) + ')', needsReview: true, options: [HDI_STOP], decision: null, orgMismatch: meta.owner }); }
      else if (meta.owner === org) Object.assign(it, { status: 'Exact match', hdiStatus: 'Exact Match', needsReview: false, options: [], decision: 'Reused', note: 'Legal name matches the active organization (suffixes such as Sdn. Bhd. ignored)' });
      else extra(it, [HDI_STOP]);
    }
    if (it.entity === 'Ingredient') { const r = meta.resolution.find((x) => x.name === it.label);
      if (r?.by) it.note = 'Identified by ' + r.by + ' — not by name alone';
      if (r && (r.supplierConflict || r.identityConflict)) Object.assign(it, { status: 'Conflicting record', hdiStatus: 'Conflict', needsReview: true, decision: null, note: r.supplierConflict ? 'Supplier differs between documents: “' + (h.supplierOf[it.label] || '?') + '” vs “' + r.supplierConflict.other + '” (' + r.supplierConflict.otherFile + ')' : r.identityConflict, options: [HDI_UNK, HDI_REM, HDI_EVI].concat(it.stage ? ['Stage as a new ingredient for review'] : []) });
      else if (it.status === 'Missing information') Object.assign(it, { hdiStatus: 'Missing', needsReview: true, decision: null, options: [HDI_UNK, HDI_REM, HDI_EVI], note: 'The supplier product could not be identified from the certificate number or the supplier — nothing is assumed' });
      else if (it.status === 'Possible match') { const near = v02().ingredients.filter((x) => x.buyer === org && x.source === it.stage?.source); extra(it, near.filter((x) => !it.options.some((o) => o === 'Link to existing ' + x.id)).map((x) => 'Link to existing ' + x.id + ' (' + x.name + ')').concat([HDI_UNK, HDI_EVI])); }
      if (r?.expiry && r.expiry < today && it.hdiStatus !== 'Conflict') { it.note = (it.note ? it.note + '. ' : '') + 'Certificate ' + r.certNo + ' expired on ' + r.expiry; }
    }
    if (it.entity === 'Certificate') { const c = meta.certs.find((x) => x.ref === it.label);
      if (c && c.expiry && c.expiry < today) Object.assign(it, { status: 'Expired', hdiStatus: 'Expired', needsReview: true, decision: null, options: ['Record as expired historical evidence (remark)', HDI_EVI, 'Exclude'], note: 'Expired on ' + c.expiry + ' — never treated as valid evidence' });
      else if (c && !c.expiry) Object.assign(it, { hdiStatus: 'Missing', needsReview: true, decision: null, options: [HDI_UNK, HDI_EVI, 'Exclude'], note: 'No expiry date in the documents' });
    }
    if (it.entity === 'Product / SKU' && meta.unmapped.includes(it.label)) Object.assign(it, { hdiStatus: 'Needs Review', note: 'SKU appears in the BOM only — not in any product list', needsReview: true, decision: null, options: [HDI_UNK, 'Exclude', HDI_EVI] });
    else if (it.entity === 'Product / SKU' && it.needsReview) extra(it, [HDI_UNK]);
    if (it.key === 'fac' && it.status === 'Missing information') { it.hdiStatus = 'Missing'; if (it.needsReview) extra(it, [HDI_EVI]); if (!meta.facilityRaw) it.note = 'No facility in the documents'; }
    if (it.key === 'dates' && h.decided) Object.assign(it, { sourceValue: h.decided, hdiStatus: 'Extracted', decision: 'Recorded as stated in the document (unverified)' });
    if (it.key === 'app' && it.status === 'Duplicate candidate') it.note = 'Already imported — a second application will not be created';
  }
  // Values a person corrected in the preview are listed so the reviewer sees them next to the matches.
  for (const f of (s.data.fields || []).filter((x) => x.review)) items.push({ key: 'rv-' + f.fieldId, entity: 'Reviewed value', label: f.label, sourceValue: String(f.review.original ?? '—'), merantiValue: f.review.action === 'unknown' ? 'Unknown (marked by ' + (person(f.review.by)?.name || f.review.by) + ')' : String(f.review.value) + ' (corrected by ' + (person(f.review.by)?.name || f.review.by) + ')', status: 'Reviewed', hdiStatus: 'Reviewed', decision: 'Human correction', needsReview: false, options: [] });
  s.data.candidate = h; s.data.ref = h.ref; s.data.meta = { owner: meta.owner, unmapped: meta.unmapped };
  return items;
}
function hdiRunMatch(sid) {
  const s = hdiNeed(sid, true); if (!s) return; if (!(s.data.fields || []).length) return asDeny('Nothing was extracted yet.', sid);
  const block = hdiBlocking(s, hdiCandidateRaw(s)); if (block.length) return asDeny('Settle these first in the preview: ' + block.map((b) => b.message).join(' · '), sid);
  s.data.items = hdiMatch(s); s.data.review = null; s.step = 4;
  const by = {}; for (const i of s.data.items) by[i.hdiStatus] = (by[i.hdiStatus] || 0) + 1;
  if (s.data.meta.owner && s.data.meta.owner !== s.org) v02Audit('HDI_ORG_MISMATCH', s.id, 'Uploaded documents name ' + (v02Org(s.data.meta.owner)?.name) + ', not the active organization; import blocked', false);
  asLog(s, 'MATCHED', s.data.candidate.ref + ': ' + Object.entries(by).map(([k, v]) => v + ' ' + k).join(', ')); persist(); render();
}

// ---------------------------------------------------------------- step 5: human review (reuses the Retrieve decision gate)
function hdiDecide(sid, key, val) { const s = hdiNeed(sid, true); if (!s) return; asRetrieveDecide(sid, key, val); }
function hdiConfirm(sid) {
  const s = hdiNeed(sid, true); if (!s) return; if ((s.data.items || []).some((i) => i.orgMismatch && i.decision === HDI_STOP)) { asLog(s, 'IMPORT_STOPPED', 'Documents belong to another organization'); v02Audit('HDI_ORG_MISMATCH_STOPPED', s.id, 'Reviewer stopped the import: documents belong to another organization', false); s.status = 'Stopped'; persist(); render(); return; }
  asRetrieveConfirm(sid); if (s.data.review && !s.data.review.stale) { s.step = 6; persist(); render(); }
}

// ---------------------------------------------------------------- step 6: import — all-or-nothing
function hdiImport(sid) {
  let s = hdiNeed(sid, true); if (!s) return; const d0 = v02();
  if (!asPublisher()) return asDeny('Only the Halal Executive can import the historical application.', sid);
  if (s.data.meta?.owner && s.data.meta.owner !== s.org) { v02Audit('HDI_ORG_MISMATCH', s.id, 'Import into ' + s.org + ' refused: documents belong to ' + s.data.meta.owner, false); return asDeny('The documents belong to another organization; they cannot be imported into ' + (v02Org(s.org)?.name || s.org) + '.', sid); }
  if (!s.data.review || s.data.review.stale || s.data.review.sig !== asSig(s.data.items.map((i) => [i.key, i.decision]))) return asDeny('Stale review: values or decisions changed after the review. Confirm the review again.', sid);
  const dup = d0.applications.find((a) => a.buyer === s.org && a.provenance?.ref === s.data.candidate?.ref); if (dup) { v02Audit('HDI_DUPLICATE_REFUSED', dup.id, 'Historical import of ' + dup.provenance.ref + ' refused: already imported', false); return asDeny('Already imported as ' + dup.id + '; a duplicate application was not created.', sid); }
  const snap = JSON.stringify(D), ui = JSON.stringify(S.as || null);
  try {
    if (s.data.jobId === undefined) { asRetrieveStage(sid); if (s.data.jobId === undefined) throw new Error(S.toast || 'Staging failed'); }
    if (S.hdiFailAt === 'after-stage') throw new Error('Injected failure after staging (test hook)');
    asRetrievePublish(sid); if (!s.data.appId || !s.data.published) throw new Error(S.toast || 'The application record could not be created');
    const a = rsApp(s.data.appId), docs = hdiActiveDocs(s).filter((x) => x.status === 'Extracted');
    a.historical.sourceLabel = AS_SRC.docs; a.historical.verificationNote = 'No independent verification. Values were read from uploaded documents in this browser and reviewed by a person; the documents are not official records.';
    a.historical.sourceDocuments = docs.map((x) => ({ id: x.id, name: x.name, sha256: x.sha256, kind: x.kind, method: x.method, pages: x.pages || null, size: x.size }));
    a.provenance.documents = a.historical.sourceDocuments; a.provenance.unknown = Object.entries({ 'decision date': a.provenance.snapshot.decided, 'submission date': a.provenance.snapshot.submitted, facility: a.facility, 'facility address': a.provenance.snapshot.facilityAddress, 'application type': a.provenance.snapshot.type !== 'Unknown' }).filter(([, v]) => !v).map(([k]) => k);
    a.provenance.reviewedFields = (s.data.fields || []).filter((f) => f.review).map((f) => ({ fieldId: f.fieldId, label: f.label, action: f.review.action, original: f.review.original ?? null, value: f.review.value ?? null, by: f.review.by, at: f.review.at, file: f.sourceFileName, location: hdiLoc(f) }));
    const evid = s.data.items.filter((i) => i.decision === HDI_EVI); s.data.evidenceTasks = [];
    for (const i of evid) { const t = { id: mxUid('TASK'), org: s.org, buyer: s.org, kind: 'evidence', applicationId: a.id, item: i.entity + ': ' + i.label, name: 'Request evidence: ' + i.entity + ' ' + i.label, reason: 'Historical import ' + s.id + ' — ' + (i.note || i.status), status: 'Open', assignee: S.user }; v02().tasks.push(t); s.data.evidenceTasks.push(t.id); }
    if (S.hdiFailAt === 'after-publish') throw new Error('Injected failure after creating the application (test hook)');
    rsLog(a, 'HDI_IMPORTED', 'From ' + docs.length + ' uploaded document(s) via ' + s.id + '; ' + (s.data.rowIds || []).length + ' new master-data row(s) sent to the Review Inbox; ' + evid.length + ' evidence request(s)');
    s.step = 7; s.status = 'Completed'; asLog(s, 'IMPORT_COMPLETED', a.id + ' created (historical record, external status unverified)');
    persist(); render();
  } catch (e) {
    D = JSON.parse(snap); S.as = JSON.parse(ui); s = asSession(sid);
    if (s) { asLog(s, 'IMPORT_ROLLED_BACK', 'Nothing was kept: ' + (e.message || e)); }
    v02Audit('HDI_IMPORT_ROLLED_BACK', sid, 'All changes of the failed import were undone: ' + (e.message || e), false);
    persist(); toast(L('Import failed and was fully undone: ', '取込に失敗したため、すべて元に戻しました：') + (e.message || e)); render();
  }
}

// ---------------------------------------------------------------- views
function hdiStepView(s) {
  const st = s.step, can = hdiCanImport() && s.status === 'In progress', rv = asReviewer();
  const warn = `<div class="notice hdi-warn" role="note"><b>${L('Synthetic data only.', '架空データのみ。')}</b> ${L('Do not upload real or confidential documents to this public demo. Files are read in this browser only; nothing is sent to another service. A browser demo does not provide production-grade confidentiality or tenant isolation.', 'この公開デモに実在・機密の書類をアップロードしないでください。ファイルはこのブラウザ内でのみ読み取り、外部サービスには送信しません。ブラウザのデモは本番水準の機密性やテナント分離を提供しません。')}</div>${typeof crFormatsHtml === 'function' ? crFormatsHtml('hdi') : ''}`;
  const docs = hdiActiveDocs(s);
  const docTable = () => docs.length ? table([L('Document', '書類'), L('Type', '種類'), L('Size', 'サイズ'), L('Status', '状態'), L('Extraction support', '抽出対応'), ''], docs.map((d) => [X(d.name) + (d.previouslyImported ? `<div class="tiny hdi-prev">${L('Already imported in', '取込済み：')} ${X(d.previouslyImported.session)} → ${X(d.previouslyImported.appId)}</div>` : '') + (d.message ? `<div class="tiny">${X(d.message)}</div>` : ''), X(d.kind || '—') + (d.method ? `<div class="tiny">${X(d.method)}</div>` : ''), X((d.size / 1024).toFixed(1) + ' KB'), hdiPill(d.status === 'Reading' ? 'Reading' : d.status) + (d.counts ? `<div class="tiny">${d.counts.values} ${L('labelled values', '項目値')} · ${d.counts.rows} ${L('table rows', '表の行')}${d.pages ? ' · ' + d.pages + ' ' + L('page(s)', 'ページ') : ''}</div>` : ''), X(L(d.support, d.support)), can && st <= 2 ? `<button class="btn small" onclick="hdiRemove('${s.id}','${d.id}')">${L('Remove', '削除')}</button>${['Invalid', 'Unsupported', 'Empty', 'Not kept after reload'].includes(d.status) && hdiBytes.has(d.id) ? ` <button class="btn small" onclick="hdiExtract('${s.id}')">${L('Retry', '再試行')}</button>` : ''}` : ''])) : `<p class="tiny">${L('No documents added yet.', 'まだ書類がありません。')}</p>`;
  let b = '';
  if (st === 1) {
    hdiLoadManifest(); const lim = window.MerantiHDI?.LIMITS || {};
    b = warn + asExplain(L('Adding the documents of one previous application.', '過去の1申請分の書類を追加します。'), L('MERANTI reads the actual file contents; a changed file gives changed results.', 'MERANTIはファイルの実際の内容を読み取ります。内容を変えれば結果も変わります。'), L('Nothing yet.', 'まだありません。'), L('Nothing yet — files are only read in the next step.', 'まだありません。読み取りは次の手順で行います。'), L('Add files, then read them.', 'ファイルを追加して読み取ります。'), L('At least one supported file is added.', '対応ファイルが1件以上追加されたら完了。')) +
      `<div class="hdi-up"><label class="btn primary" for="hdi-file">${L('Choose files…', 'ファイルを選択…')}</label><input id="hdi-file" type="file" multiple accept=".csv,.xlsx,.pdf,.json,.png,.jpg,.jpeg,.docx,.xlsm" class="sr-only" onchange="hdiPick('${s.id}',this)" ${can ? '' : 'disabled'}><span class="tiny">${L('Supported: CSV, XLSX, text-based PDF, MERANTI JSON export. Not supported (shown truthfully): scanned PDF, images (no OCR), DOCX, macro workbooks.', '対応：CSV、XLSX、テキストPDF、MERANTIのJSONエクスポート。非対応（正直に表示）：スキャンPDF・画像（OCRなし）、DOCX、マクロ付きブック。')} ${L('Limits', '上限')}: ${lim.maxFiles} ${L('files', 'ファイル')}, ${(lim.maxFileBytes || 0) / 1048576} MB ${L('each', '/件')}, ${(lim.maxTotalBytes || 0) / 1048576} MB ${L('total', '合計')}.</span></div>` + docTable() +
      `<details class="hdi-lib" open><summary>${L('Sample Documents library (fictional)', 'サンプル書類ライブラリ（架空）')}</summary>${hdiManifest ? `<p class="tiny">${X(hdiManifest.notice)}</p>` + Object.entries(hdiManifest.scenarios).filter(([k]) => k !== 'D').map(([k, v]) => { const fs = hdiManifest.files.filter((f) => f.scenario === k); return `<div class="hdi-scn"><div class="row between"><b>${k === 'invalid' ? L('Invalid and unsafe files', '不正・危険なファイル') : L('Scenario', 'シナリオ') + ' ' + k}: ${X(v)}</b>${can && k !== 'invalid' ? `<button class="btn small" onclick="hdiAddScenario('${s.id}','${k}')">${L('Add all', 'すべて追加')} (${fs.length})</button>` : ''}</div><ul>${fs.map((f) => `<li><span>${X(f.name)}</span> <span class="tiny">${X(f.description)}</span> ${can ? `<button class="btn small" onclick="hdiAddSample('${s.id}','${X(f.path)}')">${L('Add', '追加')}</button>` : ''} <a class="tiny" href="/${X(f.path)}" download="${X(f.name)}">${L('Download', 'ダウンロード')}</a></li>`).join('')}</ul></div>`; }).join('') + `<p class="tiny">${L('Scenario D (duplicate import): import scenario A, then add the same files again in a new import.', 'シナリオD（重複取込）：シナリオAを取り込んだ後、新しい取込で同じファイルを再度追加します。')}</p>` : `<p class="tiny">${hdiManifestErr && hdiManifestErr !== 'loading' ? L('Sample library unavailable: ', 'サンプルを読み込めません：') + X(hdiManifestErr) : L('Loading…', '読み込み中…')}</p>`}</details>` +
      `<div class="actions"><button class="btn primary" onclick="hdiExtract('${s.id}')" ${docs.length && can ? '' : 'disabled'}>${L('Read the files', 'ファイルを読み取る')}</button></div>`;
  }
  if (st === 2) {
    const ok = docs.filter((d) => d.status === 'Extracted'), warnings = docs.flatMap((d) => (d.warnings || []).map((w) => d.name + ': ' + w));
    b = asExplain(L('Reading each file with a real parser.', '各ファイルを実際のパーサーで読み取ります。'), L('No OCR, no AI model and no network: unsupported files are reported, not guessed.', 'OCR・AIモデル・ネットワークは使いません。非対応ファイルは推測せず、そのまま報告します。'), L('Nothing yet.', 'まだありません。'), L('Files that could not be read.', '読み取れなかったファイル。'), L('Continue to the preview.', 'プレビューに進みます。'), L('Every file was read or reported.', '全ファイルの読み取り・報告が済んだら完了。')) + docTable() +
      (warnings.length ? `<details class="hdi-tech"><summary>${L('Technical notes', '技術的な注記')} (${warnings.length})</summary><ul class="tiny">${warnings.map((w) => `<li>${X(w)}</li>`).join('')}</ul></details>` : '') +
      `<div class="actions"><button class="btn small" onclick="asBack('${s.id}',1)">← ${L('Back', '戻る')}</button>${S.hdiBusy === s.id ? `<span class="tiny">${L('Reading…', '読み取り中…')}</span>` : `<button class="btn" onclick="hdiExtract('${s.id}')" ${can ? '' : 'disabled'}>${L('Read again', '再読み取り')}</button><button class="btn primary" onclick="(function(){const x=asSession('${s.id}');if(x){x.step=3;persist();render()}})()" ${ok.length ? '' : 'disabled'}>${L('Continue to preview', 'プレビューへ')}</button>`}</div>`;
  }
  if (st === 3) b = hdiPreview(s, can, rv);
  if (st >= 4 && st <= 6 && s.data.items) b = hdiMatchView(s, can, rv);
  if (st === 7 || (s.data.appId && s.status === 'Completed')) b = hdiDone(s);
  if (s.status === 'Stopped') b = `<div class="notice">${L('Import stopped by the reviewer: the documents belong to another organization. Nothing was imported. A member of that organization can import them from its own workspace.', '確認者が取込を中止しました：書類は別の組織のものです。何も取り込まれていません。その組織のメンバーが自組織のワークスペースから取り込めます。')}</div><button class="btn" onclick="S.as={view:'home'};render()">${L('Return to Assistant', 'アシスタントに戻る')}</button>`;
  return v02Card('', asHeader(s, L('Import historical application', '過去申請の取込（書類から）'), HDI_STEPS, Math.min(st, 7)) + `<div class="hdi">${b}</div>`);
}
function hdiPreview(s, can, rv) {
  const c = hdiCandidateRaw(s), F = s.data.fields || [], block = hdiBlocking(s, c);
  const fieldRow = (key) => { const fs = F.filter((f) => f.key === key); const def = window.MerantiHDI.HEADER_FIELDS.find((h) => h[0] === key); if (!fs.length) return [X(L(def[2], def[2])), '<span class="tiny">' + L('Not in the documents', '書類にありません') + '</span>', hdiPill(['appRef', 'company', 'facility', 'scheme'].includes(key) ? 'Missing' : 'Needs Review'), '—', ''];
    return [X(L(def[2], def[2])), fs.map((f) => (S.hdiEdit === f.fieldId ? `<input id="hdi-c-${f.fieldId}" aria-label="${X(def[2])}" value="${X(window.MerantiHDI.eff(f) ?? f.value ?? '')}"> <button class="btn small" onclick="hdiCorrect('${s.id}','${f.fieldId}')">${L('Save', '保存')}</button>` : `<b>${X(window.MerantiHDI.eff(f) ?? (f.review?.action === 'unknown' ? L('Unknown', '不明') : '—'))}</b>`) + (f.review ? `<div class="tiny">${L('Original', '元の値')}: “${X(f.review.original ?? '')}” · ${X(person(f.review.by)?.name || f.review.by)}</div>` : f.value !== String(f.normalizedValue ?? '') && f.normalizedValue != null ? `<div class="tiny">${L('As written', '記載どおり')}: “${X(f.value)}”</div>` : '') + (f.reason ? `<div class="tiny">${X(f.reason)}</div>` : '')).join('<hr class="hdi-hr">'), fs.map((f) => hdiPill(f.status)).join(' '), fs.map(hdiSrc).join('<br>'), can && rv && !s.data.appId ? fs.map((f) => `<button class="btn small" onclick="S.hdiEdit='${f.fieldId}';render()">${L('Correct', '修正')}</button> <button class="btn small" onclick="hdiUnknown('${s.id}','${f.fieldId}')">${L('Mark unknown', '不明にする')}</button>`).join('<br>') : '']; };
  const grp = (t, keys) => `<h3 class="as-h3">${t}</h3>` + table([L('Field', '項目'), L('Value', '値'), L('Status', '状態'), L('Source', '出所'), ''], keys.map(fieldRow));
  const rowSrc = (fid) => hdiSrc(F.find((f) => f.fieldId === fid));
  const fEdit = (fid) => { const f = F.find((x) => x.fieldId === fid); if (!f) return ''; return S.hdiEdit === fid ? `<input id="hdi-c-${fid}" aria-label="${X(f.label)}" value="${X(window.MerantiHDI.eff(f) ?? '')}"> <button class="btn small" onclick="hdiCorrect('${s.id}','${fid}')">${L('Save', '保存')}</button>` : can && rv && !s.data.appId ? ` <button class="btn small hdi-mini" aria-label="${L('Correct', '修正')} ${X(f.label)}" onclick="S.hdiEdit='${fid}';render()">✎</button>` : ''; };
  const mfr = [...new Set(c.ingredients.map((g) => g.manufacturer).filter(Boolean))], sups = [...new Set(c.ingredients.map((g) => g.supplier).concat(c.suppliers.map((x) => x.supplier)).filter(Boolean))];
  return asExplain(L('Checking what was read, where each value came from, and correcting it if needed.', '読み取った内容と各値の出所を確認し、必要なら修正します。'), L('Every value shows its file and page, sheet/row or line. Corrections keep the original value and your name.', '各値にはファイルとページ・シート/行・行番号を表示します。修正しても元の値と修正者を残します。'), L('Nothing is written to MERANTI yet.', 'まだMERANTIには書き込みません。'), L(block.length + ' value(s) must be settled before matching.', '照合の前に' + block.length + '件の値を確定する必要があります。'), L('Resolve conflicts and invalid values, then match with MERANTI.', '矛盾・無効な値を解決してから、MERANTIと照合します。'), L('No conflicting or invalid header value remains.', '矛盾・無効なヘッダー値がなくなれば完了。')) +
    (c.issues.length ? `<div class="hdi-issues" role="region" aria-label="${L('Issues found', '検出された問題')}"><b>${L('Issues found', '検出された問題')} (${c.issues.length})</b><ul>${c.issues.map((i) => `<li class="hdi-${X(i.severity || 'warning')}">${hdiPill({ CONFLICT: 'Conflict', INVALID: 'Invalid', MISSING: 'Missing', DUPLICATE_ROW: 'Duplicate', UNMAPPED_SKU: 'Needs Review', UNMAPPED_INGREDIENT: 'Needs Review', UNRECOGNISED_TABLE: 'Needs Review' }[i.code] || 'Needs Review')} ${X(i.message)}</li>`).join('')}</ul></div>` : '') +
    grp(L('Organization', '組織'), ['company', 'regNo']) + grp(L('Facility', '施設'), ['facility', 'facilityAddress']) + grp(L('Application', '申請'), ['appRef', 'scheme', 'type', 'title', 'submitted', 'decided', 'status']) +
    `<h3 class="as-h3">${L('Products', '製品')} (${c.products.length})</h3>` + table(['SKU', L('Name', '名称'), L('Source', '出所')], c.products.map((p) => [X(p.sku || '—'), X(p.name || '—') + (p.corroborated ? ` <span class="tiny">(${L('in', '一致：')} ${p.corroborated} ${L('documents', '書類')})</span>` : ''), hdiSrc(p.src)])) +
    `<h3 class="as-h3">${L('Ingredients', '原材料')} (${c.ingredients.length})</h3>` + table([L('Ingredient', '原材料'), L('Supplier', 'サプライヤー'), L('Manufacturer', '製造者'), L('Certificate no.', '証明書番号'), L('Expiry', '有効期限'), L('Source', '出所')], c.ingredients.map((g) => [X(g.name) + fEdit(g.fields.ingredient), X(g.supplier || L('Unknown', '不明')) + fEdit(g.fields.supplier) + (g.supplierConflict ? `<div>${hdiPill('Conflict')} <span class="tiny">${X(g.supplierConflict.other)} (${X(g.supplierConflict.otherFile)})</span></div>` : ''), X(g.manufacturer || L('Unknown', '不明')) + fEdit(g.fields.manufacturer), X(g.certNo || L('Missing', '欠落')) + fEdit(g.fields.certNo), X(g.expiry || L('Missing', '欠落')) + fEdit(g.fields.expiry) + (g.expiry && g.expiry < v02Now().slice(0, 10) ? ' ' + hdiPill('Expired') : ''), rowSrc(g.fields.ingredient)])) +
    `<div class="grid g2"><div><h3 class="as-h3">${L('Manufacturers', '製造者')}</h3><p>${mfr.map(X).join(', ') || '—'}</p></div><div><h3 class="as-h3">${L('Suppliers', 'サプライヤー')}</h3><p>${sups.map(X).join(', ') || '—'}</p></div></div>` +
    `<h3 class="as-h3">${L('Certificates', '証明書')} (${c.certificates.length})</h3>` + table([L('Certificate no.', '証明書番号'), L('Holder', '保有者'), L('Product', '製品'), L('Expiry', '有効期限'), L('Source', '出所')], c.certificates.map((x) => [X(x.ref || '—'), X(x.holder || '—'), X(x.product || '—'), X(x.expiry || L('Missing', '欠落')) + (x.expiry && x.expiry < v02Now().slice(0, 10) ? ' ' + hdiPill('Expired') : ''), hdiSrc(x.src)])) +
    `<h3 class="as-h3">BOM (${c.bom.length})</h3>` + table(['SKU', L('Version', '版'), L('Ingredients', '原材料'), L('Source', '出所')], c.bom.map((x) => [X(x.sku), String(x.version), X(x.ingredients.join(', ')), hdiSrc(x.src)])) +
    `<details class="hdi-tech"><summary>${L('Technical details', '技術的な詳細')}</summary><p class="tiny">${F.length} ${L('extracted fields', '抽出フィールド')} · ${L('confidence is not reported: the parsers are deterministic', '決定的なパーサーのため信頼度は表示しません')} · ${L('methods', '方式')}: ${X([...new Set(F.map((f) => f.extractionMethod))].join(', '))}</p></details>` +
    (block.length ? `<p class="notice">${L('Before matching, settle', '照合の前に確定が必要')}: ${block.map((x) => X(x.message)).join(' · ')}</p>` : '') +
    `<div class="actions"><button class="btn small" onclick="asBack('${s.id}',2)">← ${L('Back', '戻る')}</button><button class="btn primary" onclick="hdiRunMatch('${s.id}')" ${block.length || !can ? 'disabled' : ''}>${L('Match with MERANTI', 'MERANTIと照合')}</button></div>`;
}
function hdiMatchView(s, can, rv) {
  const it = s.data.items, st = s.step, open = asOpenItems(s), pub = asPublisher(), counts = {}; it.forEach((i) => { counts[i.hdiStatus] = (counts[i.hdiStatus] || 0) + 1; });
  const sum = `<div class="hdi-counts">${Object.entries(counts).map(([k, v]) => `<span>${hdiPill(k)} ${v}</span>`).join('')}</div>`;
  const rows = it.map((i) => [X(L(i.entity, i.entity)), X(i.label), X(i.sourceValue), X(i.merantiValue), hdiPill(i.hdiStatus) + (i.note ? `<div class="tiny">${X(i.note)}</div>` : ''),
    st === 4 ? X(i.needsReview && !i.decision ? L('Needs a decision', '判断が必要') : i.decision || '—') : i.needsReview && !s.data.appId ? (rv && can ? `<select aria-label="${X(i.entity + ' ' + i.label)}" onchange="hdiDecide('${s.id}','${i.key}',this.value)"><option value="">${L('Choose…', '選択…')}</option>${i.options.map((o) => `<option ${i.decision === o ? 'selected' : ''}>${X(o)}</option>`).join('')}</select>` + (i.decidedBy ? `<div class="tiny">${X(person(i.decidedBy)?.name || i.decidedBy)}</div>` : '') : X(i.decision || L('Waiting for QA / HE', 'QA・HEの判断待ち'))) : X(i.decision || '—')]);
  let head = '', act = '';
  if (st === 4) { head = asExplain(L('Comparing every extracted value with MERANTI records.', '抽出した各値をMERANTIの記録と比較します。'), L('Ingredients are identified by certificate number and supplier, not by name alone.', '原材料は名称だけでなく、証明書番号とサプライヤーで識別します。'), L('Exact matches reuse the existing record.', '完全一致は既存レコードを再利用します。'), L(open.length + ' item(s) need a person’s decision.', open.length + '件は人の判断が必要です。'), L('Continue to the human review.', '人による確認に進みます。'), L('Every item has a match result.', '全項目に照合結果が出たら完了。')); act = `<button class="btn small" onclick="asBack('${s.id}',3)">← ${L('Back to preview', 'プレビューに戻る')}</button><button class="btn primary" onclick="(function(){const x=asSession('${s.id}');if(x){x.step=5;asLog(x,'REVIEW_OPENED',x.data.ref);persist();render()}})()">${L('Continue to human review', '人による確認へ')}</button>`; }
  if (st === 5) { head = asExplain(L('Deciding each item that cannot be confirmed automatically.', '自動で確定できない項目を判断します。'), L('Possible matches, conflicts, missing and expired evidence are never accepted automatically.', '一致の可能性・矛盾・欠落・期限切れの証拠は自動では受け入れません。'), L('Exact matches are reused.', '完全一致は再利用します。'), L(open.length + ' item(s) waiting for QA or the Halal Executive.', open.length + '件がQAまたはHalal Executiveの判断待ちです。'), L('Decide every item, then confirm the review.', '全項目を判断し、確認を確定します。'), L('The review is confirmed.', '確認が確定したら完了。')) + `<p class="tiny">${L('Choices', '選択肢')}: ${L('accept or link to an existing record · correct values (in the preview) · mark as unknown · keep the source value as a remark · stage a new master-data candidate · reject a match (stage as new) · request additional evidence', '既存レコードの受け入れ・選択 / 値の修正（プレビュー） / 不明にする / 取込元の値を備考に残す / 新規マスター候補として登録 / 一致を却下（新規登録） / 追加資料を依頼')}</p>`; act = `<button class="btn small" onclick="asBack('${s.id}',4)">← ${L('Back', '戻る')}</button>${rv && can ? `<button class="btn primary" onclick="hdiConfirm('${s.id}')">${L('Confirm review', '確認を確定')}</button>` : ''}`; }
  if (st === 6) { const stage = it.filter((i) => i.stage && /^Stage/.test(i.decision || '')).length, ev = it.filter((i) => i.decision === HDI_EVI).length, reuse = it.filter((i) => /^(Reused|Link to existing)/.test(i.decision || '')).length;
    head = `<div class="as-done"><p><b>${L('Ready to import', '取込の準備ができました')}</b> · ${L('Review confirmed by', '確認者')} ${X(person(s.data.review.by)?.name)} · ${X(s.data.review.at)}</p><div class="mx-kv"><div><span>${L('Application to create', '作成する申請')}</span><b>1 · ${X(L(AS_HIST_STAGE, '取込済みの過去記録'))}</b></div><div><span>${L('Existing records reused', '再利用する既存レコード')}</span><b>${reuse}</b></div><div><span>${L('New master-data rows → Review Inbox', '新規マスター行 → レビュー受信箱')}</span><b>${stage}</b></div><div><span>${L('Evidence requests', '追加資料の依頼')}</span><b>${ev}</b></div></div><p class="tiny">${L('All or nothing: if any step fails, every change of this import is undone. New master data is not published by the import — it waits in the Review Inbox for QA/HE verification and Halal Executive publication.', '全か無か：途中で失敗した場合、この取込の変更はすべて元に戻します。新規マスターデータは取込では公開されず、レビュー受信箱でQA/HEの確認とHalal Executiveの公開を待ちます。')}</p></div>`;
    act = `<button class="btn small" onclick="asBack('${s.id}',5)">← ${L('Back', '戻る')}</button>${pub && can ? `<button class="btn primary" onclick="hdiImport('${s.id}')">${L('Import historical application', '過去申請を取り込む')}</button>` : `<span class="tiny">${L('Waiting for the Halal Executive to import.', 'Halal Executiveによる取込待ちです。')}</span>`}`; }
  return head + sum + `<div class="hdi-table">${table([L('Entity', '種類'), L('Item', '項目'), L('Source value', '取込元の値'), L('MERANTI value', 'MERANTIの値'), L('Result', '結果'), L('Decision', '判断')], rows)}</div>` + (s.data.review?.stale ? `<p class="notice">${L('Stale review — values or decisions changed after the review. Confirm again.', '確認後に値や判断が変わりました。再確認してください。')}</p>` : '') + `<div class="actions">${act}</div>`;
}
function hdiDone(s) {
  const a = rsApp(s.data.appId), it = s.data.items || [], m = v07Model(), rows = (s.data.rowIds || []).map((id) => m.drafts.find((r) => r.id === id)).filter(Boolean);
  const reuse = it.filter((i) => /^(Reused|Link to existing)/.test(i.decision || '')), conflicts = it.filter((i) => i.hdiStatus === 'Conflict'), missing = it.filter((i) => ['Missing', 'Expired'].includes(i.hdiStatus)), tasks = (v02().tasks || []).filter((t) => (s.data.evidenceTasks || []).includes(t.id));
  const li = (xs, f) => xs.length ? `<ul class="tiny">${xs.map((x) => `<li>${f(x)}</li>`).join('')}</ul>` : `<p class="tiny">${L('None', 'なし')}</p>`;
  return `<div class="as-done hdi-done"><p><b>${L('Historical application created', '過去申請を作成しました')}: ${X(a?.id)}</b> · ${X(a?.name)} · ${X(L(AS_HIST_STAGE, '取込済みの過去記録'))} · ${hdiPill('Needs Review')} ${L('External status unverified', '外部ステータス未検証')}</p>
   <div class="mx-kv"><div><span>${L('Imported', '取込日時')}</span><b>${X(a?.historical?.importedAt)} · ${X(person(a?.historical?.importedBy)?.name)}</b></div><div><span>${L('Existing records reused', '再利用した既存レコード')}</span><b>${reuse.length}</b></div><div><span>${L('New records staged', '登録した新規レコード')}</span><b>${rows.length}</b></div><div><span>${L('Conflicts left unresolved', '未解決の矛盾')}</span><b>${conflicts.filter((i) => !/remark|Link|Stage/.test(i.decision || '')).length}</b></div></div>
   <div class="grid g2"><div><h3 class="as-h3">${L('New records staged (Review Inbox)', '登録した新規レコード（レビュー受信箱）')}</h3>${li(rows, (r) => X(r.id + ' · ' + r.type + ' · ' + r.name + ' — ' + r.status))}</div><div><h3 class="as-h3">${L('Missing or expired evidence', '欠落・期限切れの証拠')}</h3>${li(missing, (i) => X(i.entity + ' ' + i.label + ' → ' + (i.decision || '')))}</div>
   <div><h3 class="as-h3">${L('Review actions still required', '残っている確認作業')}</h3>${li(tasks.map((t) => t.name).concat(rows.filter((r) => r.status !== 'Published').map((r) => L('Verify and publish ', '確認・公開: ') + r.id)), X)}</div><div><h3 class="as-h3">${L('Source documents', '取込元の書類')}</h3>${li(a?.historical?.sourceDocuments || [], (d) => X(d.name) + ` <span class="tiny">${X(d.method)} · SHA-256 ${X(String(d.sha256).slice(0, 12))}…</span>`)}</div></div>
   <div class="actions"><button class="btn primary" onclick="S.rsApp='${X(a?.id)}';S.rsTab='overview';v06Navigate('apps')">${L('Open Application', '申請を開く')}</button><button class="btn" onclick="asRenewFrom('${X(a?.id)}')">${L('Start Renewal', '更新を開始')}</button><button class="btn" onclick="asStart('apply')">${L('Start New Application', '新規申請を開始')}</button><button class="btn" onclick="S.as={view:'hdi-history'};render()">${L('View Import History', '取込履歴を見る')}</button><button class="btn" onclick="S.as={view:'home'};render()">${L('Return to Assistant', 'アシスタントに戻る')}</button></div></div>`;
}
function hdiHistory() {
  const org = asOrg(), list = asStore().sessions.filter((s) => s.org === org && s.kind === 'import'), d = v02(), rb = d.audit.filter((e) => e.org === org && /^HDI_/.test(e.event));
  return v02Card(L('Historical import history', '過去申請の取込履歴'), `<button class="btn small" onclick="S.as={view:'home'};render()">← ${L('Assistant home', 'Assistantホーム')}</button>` + (list.length ? table([L('Import', '取込'), L('Status', '状態'), L('Files', 'ファイル'), L('Application', '申請'), L('Started by', '開始者'), L('Updated', '更新'), ''], list.map((s) => [X(s.id), badge(s.status), X(hdiActiveDocs(s).map((x) => x.name + ' (' + x.status + ')').join(', ') || '—'), X(s.data.appId || '—'), X(person(s.user)?.name || s.user), X(s.updated), `<button class="btn small" onclick="asOpen('import','${s.id}')">${L('Open', '開く')}</button>`])) : `<p class="tiny">${L('No historical imports yet.', 'まだ取込はありません。')}</p>`) +
    `<details class="as-history"><summary>${L('Audit events', '監査イベント')} (${rb.length})</summary>${rb.map((e) => `<div class="tiny">${X(e.date)} · ${X(e.event)} · ${X(e.subject)} · ${X(e.description)}</div>`).join('') || '—'}</details><p class="tiny">${L('Staged master-data rows are also listed in Data Management → Import History.', '登録されたマスター行は「データ管理 → 取込履歴」にも表示されます。')}</p>`);
}

// ---------------------------------------------------------------- wiring into the existing Assistant
const hdiAsHist = asHist; asHist = function (s) { return s && s.kind === 'import' ? s.data.candidate : hdiAsHist(s); };
const hdiAsView = asView; asView = function () { if (asAvailable()) { const st = S.as || {}; if (st.view === 'hdi-history') return hdiHistory(); if (st.sid) { const s = asSession(st.sid); if (s && s.kind === 'import') return hdiStepView(s); } } return hdiAsView(); };
const hdiAsHome = asHome; asHome = function () { return hdiAsHome().replace(`<button class="btn" onclick="asStart('file')">`, `<button class="btn" onclick="hdiStart()">${L('Import Historical Application from Documents', '書類から過去申請を取り込む')}</button><button class="btn" onclick="asStart('file')">`).replace(/ · import</g, ' · ' + L('Historical import', '過去申請の取込') + '<').replace(/\(import\)/g, '(' + L('Historical import', '過去申請の取込') + ')'); };
// Retrieve step 1: choosing "Uploaded historical documents" continues in the import workflow (same session history).
const hdiAsSource = asRetrieveSource; asRetrieveSource = function (sid) { if (document.getElementById('as-r-source')?.value === 'docs') { const s = asNeed(sid, asPrep); if (!s) return; s.status = 'Cancelled'; asLog(s, 'CONTINUED_AS_IMPORT', 'Retrieve source “uploaded documents” continues in the historical import workflow'); return hdiStart(); } return hdiAsSource(sid); };
const hdiAsRetrieveView = asRetrieveView; asRetrieveView = function (s) { const h = hdiAsRetrieveView(s); return s.step === 1 ? h.replace('</h2>', `</h2><div class="notice as-hist"><b>${L('New', '新機能')}:</b> ${L('Import a historical application from its documents (PDF, XLSX, CSV, JSON).', '過去申請を書類（PDF・XLSX・CSV・JSON）から取り込めます。')} <button class="btn small" onclick="asCancel('${s.id}');hdiStart()">${L('Import Historical Application from Documents', '書類から過去申請を取り込む')}</button></div>`) : h; };
Object.assign(MS_DICT, { 'Import historical application': 'Import permohonan terdahulu', 'Import Historical Application from Documents': 'Import Permohonan Terdahulu daripada Dokumen', 'Upload documents': 'Muat naik dokumen', 'Extract': 'Ekstrak', 'Preview': 'Pratonton', 'Match': 'Padanan', 'Human review': 'Semakan manusia', 'Import': 'Import', 'Complete': 'Selesai', 'Choose files…': 'Pilih fail…', 'Read the files': 'Baca fail', 'Sample Documents library (fictional)': 'Perpustakaan Dokumen Contoh (rekaan)', 'Add all': 'Tambah semua', 'Add': 'Tambah', 'Download': 'Muat turun', 'Remove': 'Buang', 'Retry': 'Cuba lagi', 'Continue to preview': 'Teruskan ke pratonton', 'Read again': 'Baca semula', 'Match with MERANTI': 'Padankan dengan MERANTI', 'Correct': 'Betulkan', 'Mark unknown': 'Tandakan tidak diketahui', 'Save': 'Simpan', 'Issues found': 'Isu ditemui', 'Organization': 'Organisasi', 'Facility': 'Kemudahan', 'Application': 'Permohonan', 'Products': 'Produk', 'Ingredients': 'Bahan', 'Manufacturers': 'Pengilang', 'Suppliers': 'Pembekal', 'Certificates': 'Sijil', 'Source': 'Sumber', 'Continue to human review': 'Teruskan ke semakan manusia', 'Confirm review': 'Sahkan semakan', 'Import historical application': 'Import permohonan terdahulu', 'Open Application': 'Buka Permohonan', 'Start Renewal': 'Mula Pembaharuan', 'Start New Application': 'Mula Permohonan Baharu', 'View Import History': 'Lihat Sejarah Import', 'Return to Assistant': 'Kembali ke Pembantu', 'Historical import': 'Import sejarah', 'Synthetic data only.': 'Data sintetik sahaja.', 'Exact Match': 'Padanan Tepat', 'Possible Match': 'Padanan Mungkin', 'New': 'Baharu', 'Duplicate': 'Pendua', 'Conflict': 'Percanggahan', 'Missing': 'Tiada', 'Invalid': 'Tidak sah', 'Expired': 'Tamat tempoh', 'Needs Review': 'Perlu Semakan', 'Extracted': 'Diekstrak', 'Reviewed': 'Disemak', 'Unsupported': 'Tidak disokong', 'Uploaded': 'Dimuat naik', 'Ready to import': 'Sedia untuk import', 'Historical application created': 'Permohonan terdahulu dicipta', 'Historical import history': 'Sejarah import permohonan terdahulu' });
