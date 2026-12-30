/* MERANTI Assistant — Browser Connector Demo (Mode A: in-app simulator). M1211 Appendix B Part B.
   Uses the canonical application in D.v02.applications (no second application store), builds a versioned
   synthetic transfer package, previews it against the MOCK MYeHALAL training form, fills only what a
   Halal Executive approved, re-reads the form to verify, supports recovery, and records the result.
   Nothing leaves the browser. This simulates the connector experience; the real extension is Mode B. */
'use strict';
const CN_STEPS = [['Select application', '申請の選択'], ['Prepare mapping', '対応付けの準備'], ['Preview differences', '差分の確認'], ['Human approval', '人による承認'], ['Assisted fill', '補助入力'], ['Verify', '検証'], ['Recover', '復旧'], ['Save result', '結果の保存']];
const CN_JA = { 'Ready': '入力可能', 'Missing in MERANTI': 'MERANTIに無し', 'Missing in Portal': 'ポータルに無し', 'Different Value': '値が異なる', 'Requires Review': '要確認', 'Unsupported Field': '非対応項目', 'Already Matched': '一致済み', 'Blocked': 'ブロック', 'Success': '成功', 'Skipped': 'スキップ', 'Failed': '失敗', 'Verified': '検証済み', 'Mismatch': '不一致', 'Not applicable': '対象外' };
const CN_INJECT = [['prefill', 'Existing different values in the portal', 'ポータルに異なる既存値'], ['invalidExpiry', 'Invalid certificate expiry in the package', '不正な証明書有効期限'], ['duplicate', 'Duplicate ingredient in the package', '原材料の重複'], ['portalOnly', 'Ingredient that exists only in the portal', 'ポータルにだけある原材料'], ['renamed', 'Target field renamed (facility address)', '入力先の項目名変更（施設住所）'], ['removed', 'Target field removed (facility)', '入力先の項目削除（施設）'], ['readonly', 'Read-only target field (legal name)', '読み取り専用の項目（法人名）'], ['interrupt', 'Interrupt the transfer after 8 fields', '8項目で転送を中断'], ['v2', 'Open form version v2 (version mismatch)', 'フォームv2を開く（版の不一致）']];
const cnPortals = new Set();
function cnT(en) { return L(en, CN_JA[en] || en); }
function cnPill(st) { const good = ['Ready', 'Already Matched', 'Success', 'Verified']; const bad = ['Blocked', 'Failed', 'Mismatch', 'Missing in Portal']; return `<span class="pill ${good.includes(st) ? 'ok' : bad.includes(st) ? 'bad' : 'warn'}">${X(cnT(st))}</span>`; }
function cnHash(o) { const s = JSON.stringify(o); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return 'fnv1a-' + h.toString(16); }
function cnStore() { const st = asStore(); if (!st.transfers) st.transfers = []; return st; }
function cnCanTransfer() { return asMember() && mxCan('connector.transfer').ok; }
function cnApps(org) { return v02().applications.filter((a) => a.buyer === org); }
function cnKind(a) { return a.provenance?.renewalOf || a.type === 'Renewal' ? L('Renewal', '更新') : asIsHist(a) ? L('Historical record', '過去記録') : a.provenance?.sessionId ? L('Prepared with the Assistant', 'Assistantで準備') : L('Existing application', '既存の申請'); }
function cnPortalKey(s) { return 'cn-portal-' + s.id; }

// ---------------------------------------------------------------- transfer package (versioned, synthetic, allowlisted)
function cnPackageValues(a, inj = {}) {
  const d = v02(), o = v02Org(a.buyer), fac = rsFacilities(a.buyer).find((f) => f.id === a.facility), today = v02Now().slice(0, 10);
  const F = (key, value, source, review) => ({ key, value: value == null || value === '' ? null : String(value), source, review: review || null });
  const fields = [F('app.ref', a.id, 'Application Management · ' + a.id), F('app.type', ['New', 'Renewal'].includes(a.type) ? a.type : null, 'Application type'), F('app.scheme', a.scheme, 'Application scheme'), F('org.name', o?.name, 'Organization & Settings → Company'), F('org.legalName', o?.legalName || o?.name, 'Organization & Settings → Company'), F('org.regNo', o?.regNo || o?.ssm || null, 'Organization & Settings → Company'), F('fac.name', fac?.name, 'Facility register · ' + (a.facility || '—')), F('fac.name2', fac?.name, 'Facility register · ' + (a.facility || '—')), F('fac.address', fac?.address, 'Facility register · ' + (a.facility || '—'))];
  const linked = rsEvidence(a).map((r) => r.key); // Connect receipts are workflow records, not supporting documents
  const bom = d.bom.filter((b) => b.buyer === a.buyer), ev = rsEvRows(a.buyer);
  const products = (a.skus || []).map((sku) => ({ source: 'BOM · ' + sku, cells: { name: bom.find((b) => b.sku === sku)?.product || null, sku, category: null, facility: fac?.name || null, docs: linked.map((k) => ev.find((r) => r.key === k)?.certificate || k).join(', ') || null } }));
  const ingredients = rsIngredients(a).map((i) => { const p = mxKnownProduct(d.products.find((x) => x.id === i.source), a.buyer), sup = p ? v02Org(p.org)?.name : null, skus = bom.filter((b) => b.ingredient === i.id && (a.skus || []).includes(b.sku)).map((b) => b.sku);
    const review = {}; if (!p) review.supplier = 'Unmapped supplier — no supplier product linked in MERANTI'; if (p && p.expiry && p.expiry < today) review.certExpiry = 'Certificate expired on ' + p.expiry;
    return { source: 'Ingredient ' + i.id + (p ? ' · supplier product ' + p.id : ''), review, cells: { name: i.name, category: null, manufacturer: (p && mxMakerOf(p)) || null, supplier: sup || null, certRef: p?.cert || null, certExpiry: p?.expiry || null, product: skus.join(', ') || null } }; });
  const documents = linked.map((k) => { const r = ev.find((x) => x.key === k); return { source: 'Evidence · ' + k, cells: { type: r ? 'Halal certificate' : null, ref: r?.certificate || k, expiry: r?.expiry || null, status: r?.evidence || null, assoc: r?.name || null } }; });
  if (inj.invalidExpiry && ingredients[0]) ingredients[0].cells.certExpiry = '2027-02-30';
  if (inj.duplicate && ingredients[0]) ingredients.push(JSON.parse(JSON.stringify(ingredients[0])));
  return { fields, rows: { products, ingredients, documents } };
}
function cnBuildPackage(s, a) {
  const v = cnPackageValues(a, s.data.inject), snap = cnHash([a.id, a.version, v]);
  return { format: 'meranti-connector-transfer', version: 1, simulated: true, notice: 'Synthetic demonstration package for the MOCK MYeHALAL training form. Not for any real system.', packageId: 'PKG-' + s.id + '-' + String((s.data.pkgSeq = (s.data.pkgSeq || 0) + 1)).padStart(2, '0'), createdAt: rsNow(), createdBy: S.user,
    application: { id: a.id, ref: a.fields?.historicalRef || a.id, version: a.version || 1, snapshot: snap, stage: a.internalStage }, target: { system: 'mock-myehalal', formVersion: s.data.formVersion || 'v1' }, fields: v.fields, rows: v.rows };
}
function cnStale(s) { const a = rsApp(s.data.appId), p = s.data.pkg; if (!a || !p) return 'Package missing'; const now = cnHash([a.id, a.version, cnPackageValues(a, s.data.inject)]); return now !== p.application.snapshot || (a.version || 1) !== p.application.version ? 'The MERANTI application changed after the package was prepared (version ' + p.application.version + ' → ' + (a.version || 1) + '). Prepare the mapping again.' : null; }

// ---------------------------------------------------------------- actions
function cnStart(appId) {
  if (!asAvailable()) return asDeny('MERANTI Assistant is available to members of a manufacturer (buyer) organization.');
  if (!asPrep()) return asDeny('Your role cannot prepare applications.');
  const s = asNew('connector', { formVersion: 'v1', inject: {} }); if (appId) cnSelect(s.id, appId, true); persist(); asOpen('connector', s.id);
}
function cnNeed(sid, w) { const s = asNeed(sid); if (!s || s.kind !== 'connector') return null; if (w && s.status !== 'In progress') { asDeny('This connector session is ' + s.status.toLowerCase() + '.', sid); return null; } if (w && !asPrep()) { asDeny('Your role cannot change this connector session.', sid); return null; } return s; }
function cnSelect(sid, appId, quiet) {
  const s = cnNeed(sid, true); if (!s) return; const a = rsApp(appId || document.getElementById('cn-app')?.value);
  if (!a || a.buyer !== s.org) { v02Audit('CONNECTOR_CROSS_ORG_DENIED', appId || '?', 'Connector refused an application outside the active organization', false); return asDeny('Choose an application of your organization.', sid); }
  Object.assign(s.data, { appId: a.id, pkg: null, preview: null, selection: {}, confirmed: null, results: null, verify: null }); s.step = 2; asLog(s, 'APPLICATION_SELECTED', a.id + ' · ' + a.internalStage); if (!quiet) { persist(); render(); }
}
function cnPortalEl() { return document.getElementById('cn-portal'); }
function cnPortalSet(name, value) { const el = cnPortalEl()?.querySelector('[name="' + name + '"]'); if (el) { el.value = value; el.dispatchEvent(new Event('input', { bubbles: true })); } return !!el; }
function cnInject(sid, k, on) {
  const s = cnNeed(sid, true); if (!s) return; s.data.inject[k] = !!on; if (k === 'v2') s.data.formVersion = on ? 'v2' : 'v1';
  asLog(s, 'SAMPLE_ERROR_' + (on ? 'ON' : 'OFF'), k); s.data.preview = null; s.data.confirmed = null; if (s.step > 2 && !s.data.results) s.step = 2; persist(); render();
  // sample portal states are typed into the mock form exactly as a person would (through its inputs)
  if (on && k === 'prefill') { cnPortalSet('company', 'Nusantara Foods (old trading name)'); cnPortalSet('facility_address', 'Old address recorded in a previous draft'); }
  if (on && k === 'portalOnly') { const root = cnPortalEl(); root?.querySelector('[data-action="add-row"][data-section="ingredients"]')?.click(); const rows = cnPortalEl()?.querySelectorAll('table[data-section="ingredients"] tbody tr[data-row]'); if (rows?.length) cnPortalSet('ingredients__' + (rows.length - 1) + '__name', 'Rose Water (portal only)'); }
}
function cnAdapter() { const el = document.getElementById('cn-portal'); if (!el || !el.__mp) return null; return new MerantiConnector.MockPortalAdapter(el, { now: rsNow }); }
function cnSafe(p) { return JSON.parse(JSON.stringify(p)); }
async function cnPrepare(sid) {
  const s = cnNeed(sid, true); if (!s) return; const a = rsApp(s.data.appId); if (!a) return asDeny('Select an application first.', sid);
  const pkg = cnBuildPackage(s, a), val = MerantiConnector.validatePackage(pkg); s.data.pkgErrors = val.errors;
  if (!val.ok && !(s.data.inject.duplicate || s.data.inject.invalidExpiry)) { asLog(s, 'PACKAGE_REJECTED', val.errors.join('; ')); persist(); render(); return; }
  s.data.pkg = pkg; const ad = cnAdapter(); if (!ad) { persist(); render(); return; }
  const maps = await ad.mapFields(pkg); const pv = await ad.previewChanges(maps); s.data.preview = cnSafe(pv); s.data.detected = await ad.detectPage();
  s.data.selection = Object.fromEntries(pv.filter((x) => ['Ready'].includes(x.state)).map((x) => [x.id, { on: true, overwrite: false }]));
  s.data.confirmed = null; s.data.results = null; s.data.verify = null; s.step = 3;
  asLog(s, 'MAPPING_PREPARED', pkg.packageId + ' · form ' + s.data.detected.formVersion + ' · ' + MerantiConnector.STATES.map((k) => k + ' ' + pv.filter((x) => x.state === k).length).filter((x) => !/ 0$/.test(x)).join(', ')); persist(); render();
}
function cnToggle(sid, id, on, overwrite) { const s = cnNeed(sid, true); if (!s) return; if (s.data.confirmed) return asDeny('Already approved. Change the selection by preparing the mapping again.', sid); const p = (s.data.preview || []).find((x) => x.id === id); if (!p || ['Blocked', 'Unsupported Field', 'Missing in MERANTI', 'Already Matched'].includes(p.state)) return asDeny('This field cannot be selected.', sid); s.data.selection[id] = { on: !!on, overwrite: !!overwrite }; persist(); render(); }
function cnApprove(sid) {
  const s = cnNeed(sid, true); if (!s) return; const a = rsApp(s.data.appId);
  if (!cnCanTransfer()) { v02Audit('CONNECTOR_UNAUTHORIZED', s.data.appId, 'Transfer approval refused for role ' + me().role, false); return asDeny('Only the Halal Executive can approve a transfer to the mock portal.', sid); }
  if (!a || a.internalStage !== 'Approved for filing') { v02Audit('CONNECTOR_BLOCKED', s.data.appId, 'Transfer refused: internal approval not complete (' + (a?.internalStage || '?') + ')', false); return asDeny('Internal approval is not complete (' + (a?.internalStage || '—') + '). The connector cannot bypass the company approval workflow.', sid); }
  const stale = cnStale(s); if (stale) return asDeny(stale, sid);
  const sel = Object.entries(s.data.selection || {}).filter(([, v]) => v.on).map(([id, v]) => ({ id, overwrite: v.overwrite })); if (!sel.length) return asDeny('Select at least one field to transfer.', sid);
  s.data.confirmed = { by: S.user, role: me().role, at: rsNow(), selected: sel, packageId: s.data.pkg.packageId, sig: cnHash(sel) }; s.data.startedAt = s.data.startedAt || rsNow(); s.step = 4;
  asLog(s, 'TRANSFER_APPROVED', sel.length + ' field(s) approved by ' + me().role + (sel.some((x) => x.overwrite) ? ' (including ' + sel.filter((x) => x.overwrite).length + ' overwrite(s))' : '')); persist(); render();
}
async function cnFill(sid) {
  const s = cnNeed(sid, true); if (!s) return; if (!cnCanTransfer()) { v02Audit('CONNECTOR_UNAUTHORIZED', s.data.appId, 'Fill refused for role ' + me().role, false); return asDeny('Only the Halal Executive can run the transfer.', sid); }
  if (!s.data.confirmed) return asDeny('Approve the selected fields first.', sid); const stale = cnStale(s); if (stale) { s.data.blocked = stale; asLog(s, 'TRANSFER_BLOCKED', stale); persist(); render(); return asDeny(stale, sid); }
  const ad = cnAdapter(); if (!ad) return asDeny('The mock form is not open.', sid);
  await ad.mapFields(s.data.pkg); const pv = await ad.previewChanges(ad.mappings); const det = await ad.detectPage();
  if (det.formVersion !== s.data.pkg.target.formVersion) { asLog(s, 'TRANSFER_BLOCKED', 'Form version mismatch'); }
  const res = await ad.applyApprovedFields(s.data.confirmed.selected, { stopAfter: s.data.inject.interrupt && !s.data.resumed ? 8 : null });
  const ver = await ad.verifyAppliedFields(res); s.data.results = cnSafe(ver); s.data.preview = cnSafe(pv); s.data.report = cnSafe(await ad.report()); s.data.interrupted = !!ad.interrupted;
  s.data.checkpoint = ver.filter((x) => x.verification === 'Verified' && x.outcome === 'Success').map((x) => x.id).concat(s.data.checkpoint || []);
  s.step = ad.interrupted || ver.some((x) => x.outcome === 'Failed' || x.verification === 'Mismatch') ? 7 : 6; asLog(s, ad.interrupted ? 'TRANSFER_INTERRUPTED' : 'FILL_COMPLETED', ['Success', 'Failed', 'Skipped', 'Already Matched', 'Blocked'].map((o) => o + ' ' + ver.filter((x) => x.outcome === o).length).join(', ') + ' · verified ' + ver.filter((x) => x.verification === 'Verified' && x.outcome === 'Success').length);
  persist(); render();
}
function cnGoVerify(sid) { const s = cnNeed(sid, true); if (!s) return; s.step = 6; persist(); render(); }
async function cnReverify(sid) { const s = cnNeed(sid, true); if (!s || !s.data.results) return; const ad = cnAdapter(); await ad.mapFields(s.data.pkg); await ad.previewChanges(ad.mappings); const ver = await ad.verifyAppliedFields(s.data.results); s.data.results = cnSafe(ver); s.step = ver.some((x) => x.verification === 'Mismatch' || x.outcome === 'Failed') ? 7 : 6; asLog(s, 'REVERIFIED', ver.filter((x) => x.verification === 'Mismatch').length + ' mismatch(es) after re-reading the form'); persist(); render(); }
async function cnRetry(sid, id) {
  // Retry one failed field, or (no id) resume everything not yet done. Re-reads the portal first, so values that
  // already arrived are "Already Matched" and are never written twice; existing rows are reused, never duplicated.
  const s = cnNeed(sid, true); if (!s) return; if (!cnCanTransfer()) return asDeny('Only the Halal Executive can run the transfer.', sid);
  const stale = cnStale(s); if (stale) return asDeny(stale, sid);
  const ad = cnAdapter(); await ad.mapFields(s.data.pkg); await ad.previewChanges(ad.mappings);
  const sel = s.data.confirmed.selected.filter((x) => !id || x.id === id), skip = new Set(s.data.skipped || []);
  // Retrying one field the connector itself wrote and that now reads differently is the person's explicit re-approval for that field only.
  const prev = id && (s.data.results || []).find((x) => x.id === id), reapprove = !!(prev && prev.outcome === 'Success' && prev.verification === 'Mismatch');
  const res = await ad.applyApprovedFields(sel.filter((x) => !skip.has(x.id)).map((x) => reapprove && x.id === id ? { ...x, overwrite: true } : x), {}); const ver = await ad.verifyAppliedFields(res);
  const merged = (s.data.results || []).map((r) => { const n = ver.find((x) => x.id === r.id); if (!n || (id && r.id !== id)) return r; if (n.outcome === 'Skipped' && n.reason === 'Not selected') return r; return n; });
  s.data.results = cnSafe(merged); s.data.resumed = true; s.step = merged.some((x) => x.outcome === 'Failed' || x.verification === 'Mismatch') ? 7 : 6; s.data.interrupted = false; s.data.recoveries = (s.data.recoveries || 0) + 1;
  asLog(s, id ? 'FIELD_RETRIED' : 'TRANSFER_RESUMED', (id || 'all remaining') + (reapprove ? ' (re-approved overwrite of a value changed after writing)' : '') + ' → ' + ['Success', 'Failed', 'Already Matched'].map((o) => o + ' ' + ver.filter((x) => x.outcome === o && sel.some((y) => y.id === x.id)).length).join(', ')); persist(); render();
}
function cnSkip(sid, id) { const s = cnNeed(sid, true); if (!s) return; s.data.skipped = [...new Set([...(s.data.skipped || []), id])]; const r = (s.data.results || []).find((x) => x.id === id); if (r && r.outcome !== 'Success') { r.outcome = 'Skipped'; r.reason = 'Skipped by ' + (person(S.user)?.name || S.user); r.verification = 'Not applicable'; } asLog(s, 'FIELD_SKIPPED', id); persist(); render(); }
function cnStop(sid) { const s = cnNeed(sid, true); if (!s) return; s.data.stopped = { by: S.user, at: rsNow() }; s.step = 8; asLog(s, 'TRANSFER_STOPPED', 'Stopped by ' + me().role + '; nothing else is written'); persist(); render(); }
function cnSave(sid) {
  const s = cnNeed(sid, true); if (!s) return; if (!s.data.confirmed) return asDeny('Nothing was approved, so there is no transfer to record.', sid); if (s.data.transferId) return asDeny('Already recorded as ' + s.data.transferId + '.', sid);
  const r = s.data.results || [], a = rsApp(s.data.appId), c = (o) => r.filter((x) => x.outcome === o).map((x) => x.id), ok = r.filter((x) => x.outcome === 'Success' && x.verification === 'Verified').map((x) => x.id);
  const draft = MockPortal.savedDraft(localStorage), failed = c('Failed').concat(r.filter((x) => x.verification === 'Mismatch').map((x) => x.id));
  const final = s.data.stopped ? 'Stopped by user (simulated)' : !r.length ? 'Not run' : failed.length || s.data.interrupted ? 'Partially filled — simulated, not submitted' : 'Filled and verified — simulated draft, not submitted';
  const t = { id: asId('TRF'), org: s.org, appId: s.data.appId, session: s.id, actor: S.user, actorRole: me().role, target: 'MOCK MYeHALAL (simulated training form)', system: 'mock-myehalal', formVersion: s.data.detected?.formVersion || s.data.formVersion, packageId: s.data.pkg?.packageId, packageSnapshot: s.data.pkg?.application?.snapshot, appVersion: s.data.pkg?.application?.version,
    startedAt: s.data.startedAt, completedAt: rsNow(), selected: s.data.confirmed.selected.map((x) => x.id), successful: ok, failed, skipped: c('Skipped'), alreadyMatched: c('Already Matched'), blocked: c('Blocked'),
    differences: (s.data.preview || []).filter((x) => x.state === 'Different Value').map((x) => ({ id: x.id, portal: x.current, merantiValue: x.proposed, overwritten: s.data.confirmed.selected.some((y) => y.id === x.id && y.overwrite) })),
    confirmation: { by: s.data.confirmed.by, role: s.data.confirmed.role, at: s.data.confirmed.at }, recoveries: s.data.recoveries || 0, finalStatus: final, draftSavedAt: draft?.savedAt || null, simulated: true, submitted: false };
  cnStore().transfers.unshift(t); s.data.transferId = t.id; s.status = 'Completed'; s.step = 8;
  if (a) rsLog(a, 'CONNECTOR_TRANSFER_RECORDED', t.id + ' · ' + final + ' · ' + ok.length + ' verified field(s) on the mock form ' + t.formVersion + ' (no submission)');
  asLog(s, 'TRANSFER_RECORDED', t.id + ' · ' + final); persist(); render();
}
function cnDownload(sid) {
  const s = cnNeed(sid); if (!s || !s.data.confirmed || !s.data.pkg) return asDeny('Approve the fields first; the package then contains only approved values.', sid);
  const sel = new Set(s.data.confirmed.selected.map((x) => x.id)), p = cnSafe(s.data.pkg);
  p.fields = p.fields.filter((f) => sel.has(f.key)); for (const sec of Object.keys(p.rows)) p.rows[sec] = p.rows[sec].filter((r) => Object.keys(r.cells).some((c) => sel.has(sec + '[' + String(r.cells[sec === 'documents' ? 'ref' : 'name'] || '').replace(/\s+/g, ' ').trim().toLowerCase() + '].' + c)));
  p.approval = { by: s.data.confirmed.by, role: s.data.confirmed.role, at: s.data.confirmed.at, selected: [...sel] };
  const blob = new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' }), url = URL.createObjectURL(blob), el = document.createElement('a'); el.href = url; el.download = p.packageId + '.json'; document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  asLog(s, 'PACKAGE_DOWNLOADED', p.packageId + ' (' + sel.size + ' approved field(s); for the Chrome extension PoC)'); persist(); render();
}

// ---------------------------------------------------------------- views
function cnMount(s) {
  const el = document.getElementById('cn-portal'); if (!el || typeof MockPortal === 'undefined') return;
  const inj = s.data.inject || {}; MockPortal.mount(el, { key: cnPortalKey(s), version: s.data.formVersion || 'v1', inject: { renamed: inj.renamed ? ['facility_address'] : [], removed: inj.removed ? ['facility'] : [], readonly: inj.readonly ? ['legal_name'] : [] } }); cnPortals.add(cnPortalKey(s));
}
function cnView(s) {
  const a = rsApp(s.data.appId), st = s.step, can = s.status === 'In progress' && asPrep(), he = cnCanTransfer(), pv = s.data.preview || [];
  let side = '';
  if (st === 1 || !a) { const apps = cnApps(s.org); side = `<p class="help">${L('Choose the canonical MERANTI application to transfer. The connector reads it from Application Management; it never creates a second application.', '転送するMERANTIの正規の申請を選びます。コネクタは申請管理から読み取り、別の申請を作りません。')}</p><div class="field"><label for="cn-app">${L('Application', '申請')}</label><select id="cn-app">${apps.map((x) => `<option value="${X(x.id)}">${X(x.id + ' · ' + x.name + ' · ' + x.internalStage + ' · ' + cnKind(x))}</option>`).join('')}</select></div><button class="btn primary" onclick="cnSelect('${s.id}')" ${can && apps.length ? '' : 'disabled'}>${L('Select application', '申請を選択')}</button>`; }
  else {
    const bl = rsBlockers(a), ok = a.internalStage === 'Approved for filing';
    side = `<div class="mx-kv"><div><span>${L('Application', '申請')}</span><b>${X(a.id)} · ${X(a.name)}</b></div><div><span>${L('Stage', '段階')}</span><b>${X(a.internalStage)}</b></div><div><span>${L('Kind', '種類')}</span><b>${X(cnKind(a))}</b></div><div><span>${L('Open readiness issues', '未解決の準備課題')}</span><b>${bl.length}</b></div></div>` + (ok ? '' : `<p class="notice">${L('Internal approval is not complete. You can preview the mapping, but approving and filling are blocked until the company approval workflow ends in “Approved for filing”.', '社内承認が完了していません。対応付けは確認できますが、承認と入力は「提出承認済み」になるまでブロックされます。')}</p>`);
    if (st === 2) side += `<details class="cn-inject"${Object.values(s.data.inject).some(Boolean) ? ' open' : ''}><summary>${L('Introduce sample errors (for the demo)', 'サンプルエラーを入れる（デモ用）')}</summary>${CN_INJECT.map(([k, en, ja]) => `<label class="mx-chk"><input type="checkbox" ${s.data.inject[k] ? 'checked' : ''} onchange="cnInject('${s.id}','${k}',this.checked)" ${can ? '' : 'disabled'}> ${L(en, ja)}</label>`).join('')}</details><div class="actions"><button class="btn small" onclick="asBack('${s.id}',1)">← ${L('Back', '戻る')}</button><button class="btn primary" onclick="cnPrepare('${s.id}')" ${can ? '' : 'disabled'}>${L('Prepare field mapping', '項目の対応付けを準備')}</button></div>` + (s.data.pkgErrors?.length ? `<p class="notice">${L('Package checks', 'パッケージの検査')}: ${s.data.pkgErrors.map(X).join(' · ')}</p>` : '');
    if (st >= 3 && pv.length) {
      const counts = MerantiConnector.STATES.map((k) => [k, pv.filter((x) => x.state === k).length]).filter((x) => x[1]);
      const rows = pv.map((x) => { const sel = s.data.selection?.[x.id], selectable = !['Blocked', 'Unsupported Field', 'Missing in MERANTI', 'Already Matched'].includes(x.state) && can && !s.data.confirmed;
        return [X(x.label), X(x.proposed ?? '—') + (x.source ? `<div class="tiny">${X(x.source)}</div>` : ''), X(x.current ?? '—'), cnPill(x.state) + (x.reason ? `<div class="tiny">${X(x.reason)}</div>` : ''), x.state === 'Different Value' ? `<label class="mx-chk"><input type="checkbox" aria-label="${L('Overwrite', '上書き')} ${X(x.label)}" ${sel?.on && sel.overwrite ? 'checked' : ''} ${selectable ? '' : 'disabled'} onchange="cnToggle('${s.id}','${X(x.id)}',this.checked,this.checked)"> ${L('Overwrite', '上書き')}</label>` : `<input type="checkbox" aria-label="${L('Transfer', '転送')} ${X(x.label)}" ${sel?.on ? 'checked' : ''} ${selectable ? '' : 'disabled'} onchange="cnToggle('${s.id}','${X(x.id)}',this.checked,false)">`]; });
      const res = s.data.results || [];
      side += `<div class="hdi-counts">${counts.map(([k, n]) => `<span>${cnPill(k)} ${n}</span>`).join('')}</div>`;
      if (st === 3) side += `<p class="tiny">${L('Matching is deterministic (field map for form ', '対応付けは決定的です（フォーム')}${X(s.data.detected?.formVersion || '')}${L('); no confidence score is shown because none is computed. Unknown values are never invented.', 'の項目定義）。信頼度は計算しないため表示しません。不明な値を作り出すことはありません。')}</p><div class="cn-table">${table([L('Field', '項目'), L('MERANTI value (proposed)', 'MERANTIの値（提案）'), L('Current portal value', '現在のポータルの値'), L('State', '状態'), L('Transfer', '転送')], rows)}</div><div class="actions"><button class="btn small" onclick="asBack('${s.id}',2)">← ${L('Back', '戻る')}</button><button class="btn" onclick="(function(){const x=asSession('${s.id}');x.step=4;persist();render()})()">${L('Continue to approval', '承認へ')}</button></div>`;
      if (st === 4) side += s.data.confirmed ? `<div class="as-done"><p>${L('Approved by', '承認者')} <b>${X(person(s.data.confirmed.by)?.name)}</b> · ${X(s.data.confirmed.at)} · ${s.data.confirmed.selected.length} ${L('field(s)', '項目')}</p><div class="actions"><button class="btn primary" onclick="cnFill('${s.id}')" ${he ? '' : 'disabled'}>${L('Fill approved fields in the mock form', '承認した項目をモックフォームに入力')}</button><button class="btn" onclick="cnDownload('${s.id}')">${L('Download transfer package (for the Chrome extension)', '転送パッケージをダウンロード（Chrome拡張用）')}</button></div></div>`
        : `<p>${L('Selected for transfer', '転送対象')}: <b>${Object.values(s.data.selection || {}).filter((x) => x.on).length}</b> · ${L('overwrites', '上書き')}: <b>${Object.values(s.data.selection || {}).filter((x) => x.on && x.overwrite).length}</b></p><p class="tiny">${L('Nothing is written until you confirm. Existing portal values are kept unless you tick “Overwrite”. Only the Halal Executive can confirm, and only for an application in “Approved for filing”.', '確認するまで何も書き込みません。「上書き」を選ばない限りポータルの既存値は保持します。確認できるのはHalal Executiveのみで、「提出承認済み」の申請に限ります。')}</p><div class="actions"><button class="btn small" onclick="asBack('${s.id}',3)">← ${L('Back', '戻る')}</button><button class="btn primary" onclick="cnApprove('${s.id}')" ${he && can ? '' : 'disabled'}>${L('Confirm transfer of selected fields', '選択した項目の転送を確定')}</button></div>`;
      if (st >= 5 && res.length) { const show = res.filter((r) => s.data.confirmed.selected.some((x) => x.id === r.id) || ['Failed', 'Blocked'].includes(r.outcome));
        side += `${s.data.interrupted ? `<p class="notice">${L('The transfer was interrupted. Values already written stay; resume to continue from the checkpoint.', '転送が中断されました。書き込み済みの値は残ります。チェックポイントから再開してください。')}</p>` : ''}<div class="cn-table">${table([L('Field', '項目'), L('Approved value', '承認した値'), L('Result', '結果'), L('Verification (re-read)', '検証（再読み取り）'), ''], show.map((r) => [X(r.label), X(r.proposed ?? '—'), cnPill(r.outcome) + (r.reason ? `<div class="tiny">${X(r.reason)}</div>` : ''), r.verification ? cnPill(r.verification) + (r.actual != null && r.verification === 'Mismatch' ? `<div class="tiny">${X(r.actual)}</div>` : '') : '—', can && !s.data.transferId && (r.outcome === 'Failed' || r.verification === 'Mismatch') ? `<button class="btn small" onclick="cnRetry('${s.id}','${X(r.id)}')">${L('Retry', '再試行')}</button> <button class="btn small" onclick="cnSkip('${s.id}','${X(r.id)}')">${L('Skip', 'スキップ')}</button>` : '']))}</div>
        <div class="actions">${can && !s.data.transferId ? `<button class="btn" onclick="cnReverify('${s.id}')">${L('Verify again (re-read the form)', '再検証（フォームを再読み取り）')}</button><button class="btn" onclick="cnRetry('${s.id}')">${L('Resume from checkpoint', 'チェックポイントから再開')}</button><button class="btn" onclick="cnStop('${s.id}')">${L('Stop operation', '操作を中止')}</button><button class="btn primary" onclick="cnSave('${s.id}')">${L('Save result', '結果を保存')}</button>` : ''}</div><p class="tiny">${L('Tip: use “Save draft” on the Review page of the mock form so Sync can compare the saved values later.', 'ヒント：モックフォームの確認ページで「下書き保存」すると、後でSyncが保存値を比較できます。')}</p>`; }
      if (s.data.transferId) { const t = cnStore().transfers.find((x) => x.id === s.data.transferId); side += `<div class="as-done"><p><b>${L('Transfer recorded', '転送を記録しました')}: ${X(t.id)}</b> · ${X(t.finalStatus)}</p><div class="mx-kv"><div><span>${L('Verified fields', '検証済み')}</span><b>${t.successful.length}</b></div><div><span>${L('Failed', '失敗')}</span><b>${t.failed.length}</b></div><div><span>${L('Skipped', 'スキップ')}</span><b>${t.skipped.length}</b></div><div><span>${L('Differences', '差異')}</span><b>${t.differences.length}</b></div></div><div class="actions"><button class="btn primary" onclick="S.rsApp='${X(a.id)}';S.rsTab='overview';v06Navigate('apps')">${L('Return to the application', '申請に戻る')}</button><button class="btn" onclick="asStart('sync')">${L('Compare with Sync', 'Syncで比較')}</button><button class="btn" onclick="S.as={view:'activity'};render()">${L('Activity history', '操作履歴')}</button></div></div>`; }
    }
  }
  return v02Card('', asHeader(s, L('Browser Connector Demo', 'ブラウザコネクタ・デモ'), CN_STEPS, Math.min(s.step, 8)) + `<p class="tiny cn-sim"><span class="pill warn">SIMULATED</span> ${L('In-app simulation of the browser connector on a fictional training form. No government system is accessed. The real Chrome extension PoC is in the repository (extension/meranti-connector).', '架空の練習フォーム上でブラウザコネクタを再現したアプリ内シミュレーションです。政府システムには一切アクセスしません。実際のChrome拡張PoCはリポジトリ（extension/meranti-connector）にあります。')} <a href="/mock-portal/?form=${X(s.data.formVersion || 'v1')}" target="_blank" rel="noopener">${L('Open the mock portal in a new tab', 'モックポータルを新しいタブで開く')}</a></p><div class="cn-split"><div class="cn-portal-wrap"><div id="cn-portal"></div></div><aside class="cn-panel" aria-label="${L('Connector side panel', 'コネクタのサイドパネル')}"><h3 class="as-h3">MERANTI Connector</h3>${side}</aside></div>`);
}
function cnActivity() {
  const org = asOrg(), st = asStore(), sessions = st.sessions.filter((s) => s.org === org), tr = cnStore().transfers.filter((t) => t.org === org), d = v02();
  const ev = d.audit.filter((e) => e.org === org && /^(ASSISTANT_|APP_RETRIEVED|APP_HDI|APP_CONNECTOR|HDI_|CONNECTOR_)/.test(e.event)).slice(0, 40);
  const kind = (k) => ({ retrieve: 'Retrieve', renew: 'Renew', apply: 'Apply', sync: 'Sync', import: 'Historical import', connector: 'Browser connector' }[k] || k);
  return v02Card(L('Assistant activity history', 'Assistantの操作履歴'), `<button class="btn small" onclick="S.as={view:'home'};render()">← ${L('Assistant home', 'Assistantホーム')}</button>
   <h3 class="as-h3">${L('Workflows', 'ワークフロー')} (${sessions.length})</h3>${sessions.length ? table([L('Workflow', 'ワークフロー'), L('Kind', '種類'), L('Status', '状態'), L('Record', '記録'), L('Updated', '更新'), ''], sessions.map((s) => [X(s.id), X(L(kind(s.kind), kind(s.kind))), badge(s.status), X(s.data.appId || s.data.jobId || '—'), X(s.updated), `<button class="btn small" onclick="asOpen('${s.kind}','${s.id}')">${L('Open', '開く')}</button>`])) : '<p class="tiny">—</p>'}
   <h3 class="as-h3">${L('Browser connector transfers (simulated)', 'ブラウザコネクタの転送（模擬）')} (${tr.length})</h3>${tr.length ? table([L('Transfer', '転送'), L('Application', '申請'), L('Form', 'フォーム'), L('Result', '結果'), L('Verified / failed / skipped', '検証済み/失敗/スキップ'), L('Approved by', '承認者'), L('Completed', '完了')], tr.map((t) => [X(t.id), X(t.appId), X(t.formVersion), X(t.finalStatus), t.successful.length + ' / ' + t.failed.length + ' / ' + t.skipped.length, X(person(t.confirmation.by)?.name || t.confirmation.by), X(t.completedAt)])) : '<p class="tiny">—</p>'}
   <details class="as-history" open><summary>${L('Audit events', '監査イベント')} (${ev.length})</summary>${ev.map((e) => `<div class="tiny">${X(e.date)} · ${X(e.event)} · ${X(e.subject)} · ${X(e.description)}</div>`).join('') || '—'}</details>`);
}
// ---------------------------------------------------------------- wiring
const cnAsView = asView; asView = function () { if (asAvailable()) { const st = S.as || {}; if (st.view === 'activity') return cnActivity(); if (st.sid) { const s = asSession(st.sid); if (s && s.kind === 'connector') return cnView(s); } } return cnAsView(); };
const cnRenderBase = render; render = function () { const r = cnRenderBase.apply(this, arguments); try { const st = S.as, s = st?.sid && asSession(st.sid); if (s && s.kind === 'connector' && document.getElementById('cn-portal')) cnMount(s); } catch (e) { console.error(e); } return r; };
const cnAsHome = asHome; asHome = function () { return cnAsHome().replace('<details class="as-history">', `<section class="card cn-home" aria-label="${L('Assistant tools', 'Assistantのツール')}"><h3 class="as-h3">${L('Tools', 'ツール')} · ${L('Browser Connector Demo', 'ブラウザコネクタ・デモ')}</h3><p class="help">${L('See how approved MERANTI data could be entered into an application form — on a fictional training form, with your approval for every field.', '承認済みのMERANTIデータを申請フォームに入力する流れを、架空の練習フォームで確認します。すべての項目は承認が必要です。')}</p><span class="pill warn">SIMULATED · ${L('mock form only', 'モックフォームのみ')}</span><div class="actions"><button class="btn primary" onclick="cnStart()">${L('Open Browser Connector Demo', 'ブラウザコネクタ・デモを開く')}</button><button class="btn" onclick="S.as={view:'activity'};render()">${L('Activity history', '操作履歴')}</button></div></section><details class="as-history">`).replace(/ · connector</g, ' · ' + L('Browser connector', 'ブラウザコネクタ') + '<'); };
Object.assign(MS_DICT, { 'Browser Connector Demo': 'Demo Penyambung Pelayar', 'Open Browser Connector Demo': 'Buka Demo Penyambung Pelayar', 'Select application': 'Pilih permohonan', 'Prepare mapping': 'Sedia pemetaan', 'Preview differences': 'Pratonton perbezaan', 'Human approval': 'Kelulusan manusia', 'Assisted fill': 'Isian berbantu', 'Verify': 'Sahkan', 'Recover': 'Pulih', 'Save result': 'Simpan keputusan', 'Prepare field mapping': 'Sedia pemetaan medan', 'Confirm transfer of selected fields': 'Sahkan pemindahan medan terpilih', 'Fill approved fields in the mock form': 'Isi medan diluluskan dalam borang olok-olok', 'Resume from checkpoint': 'Sambung dari titik semak', 'Stop operation': 'Henti operasi', 'Retry': 'Cuba lagi', 'Skip': 'Langkau', 'Activity history': 'Sejarah aktiviti', 'Assistant activity history': 'Sejarah aktiviti Pembantu', 'Ready': 'Sedia', 'Missing in MERANTI': 'Tiada dalam MERANTI', 'Missing in Portal': 'Tiada dalam Portal', 'Different Value': 'Nilai Berbeza', 'Requires Review': 'Perlu Semakan', 'Unsupported Field': 'Medan Tidak Disokong', 'Already Matched': 'Sudah Sepadan', 'Blocked': 'Disekat', 'Success': 'Berjaya', 'Skipped': 'Dilangkau', 'Failed': 'Gagal', 'Verified': 'Disahkan', 'Mismatch': 'Tidak sepadan', 'Transfer recorded': 'Pemindahan direkodkan', 'Return to the application': 'Kembali ke permohonan', 'Compare with Sync': 'Bandingkan dengan Selaras' });
