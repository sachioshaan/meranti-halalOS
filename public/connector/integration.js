/* MERANTI Assistant — M1211 G5 integration of Historical Import and the Browser Connector into the four
   Assistant functions. Renew → "Prepare Browser Connector Transfer"; Apply → "Preview Mock Portal Form";
   Sync → local simulated reconciliation of the SAVED MOCK DRAFT (this browser's localStorage) against the
   canonical application. Nothing is read from or sent to any real system. */
'use strict';
AS_SYS.mock = 'Mock MYeHALAL training form (saved draft)';
AS_EXT.mock = [];
function cnMockDraftAt() { const dr = MockPortal.savedDraft(localStorage); return dr ? String(dr.savedAt || '').slice(0, 16).replace('T', ' ') + ' (local mock draft)' : 'no saved mock draft'; }
Object.defineProperty(AS_EXT_AT, 'mock', { get: cnMockDraftAt, enumerable: true, configurable: true });

function cnSyncMock(org) {
  const out = [], add = (o) => { o.fp = ['mock', o.entity, o.recordId, o.type, o.ext].join('|'); o.review = ['Matched', 'MERANTI only'].includes(o.type) ? 'Not required' : o.type === 'Failed' ? 'Failed' : 'Open'; o.resolution = ''; o.needsReview = ['Different value', 'External simulation only', 'Conflict', 'Mapping required'].includes(o.type); out.push(o); };
  const dr = MockPortal.savedDraft(localStorage), MAP = MerantiConnectorMaps;
  if (!dr) { add({ entity: 'Mock draft', recordId: '(none)', meranti: '—', ext: '—', version: '—', type: 'Failed', proposed: 'Save a draft in the mock portal (Browser Connector Demo) first', role: 'Halal Executive', prov: 'Local mock draft' }); return out; }
  const form = MAP.FORMS[dr.formVersion]; if (!form) { add({ entity: 'Mock draft', recordId: '(unknown form)', meranti: '—', ext: String(dr.formVersion), version: '—', type: 'Failed', proposed: 'Unsupported mock form version; nothing compared', role: 'Halal Executive', prov: 'Local mock draft' }); return out; }
  const refF = form.fields.find((f) => f.key === 'app.ref'), ref = String(dr.values?.[refF.name] || '').trim(), a = ref && v02().applications.find((x) => x.id === ref);
  const prov = 'Mock draft ' + dr.formVersion + ' saved ' + String(dr.savedAt || '').slice(0, 16);
  if (!a) { add({ entity: 'Application', recordId: ref || '(no reference)', meranti: '—', ext: ref || '—', version: dr.formVersion, type: 'Mapping required', proposed: 'The saved mock draft does not reference an application of MERANTI; identify it manually', role: 'Halal Executive', prov }); return out; }
  if (a.buyer !== org) { v02Audit('CONNECTOR_CROSS_ORG_DENIED', a.id, 'Sync refused a mock draft of another organization', false); add({ entity: 'Application', recordId: a.id, meranti: '—', ext: ref, version: dr.formVersion, type: 'Conflict', proposed: 'The mock draft belongs to another organization; nothing compared', role: 'Halal Executive', prov }); return out; }
  const pv = cnPackageValues(a), norm = (v) => (v == null ? '' : String(v).trim());
  for (const f of form.fields) {
    if (f.portalOwned || f.unsupported) continue; const pf = pv.fields.find((x) => x.key === f.key); if (!pf) continue;
    const m = norm(pf.value), e = norm(dr.values?.[f.name]);
    const type = m === e ? (m ? 'Matched' : 'Matched') : !e ? 'MERANTI only' : !m ? 'External simulation only' : 'Different value';
    if (!m && !e) continue;
    add({ entity: 'Form field', recordId: a.id + ' · ' + f.label, meranti: m || '—', ext: e || '—', version: 'MERANTI v' + (a.version || 1) + ' / mock ' + dr.formVersion, type, proposed: type === 'Matched' ? '—' : type === 'MERANTI only' ? 'Not yet filled in the mock draft; use the connector to fill after approval' : 'Keep MERANTI value; correct the mock draft through the connector or by hand', role: 'Halal Executive', prov });
  }
  for (const [sec, def] of Object.entries(form.sections)) {
    const mine = pv.rows[sec] || [], theirs = dr.rows?.[sec] || [], idc = def.idCol, seen = new Set();
    for (const r of mine) { const id = norm(r.cells[idc]); if (!id) continue; seen.add(id.toLowerCase()); const t = theirs.find((x) => norm(x[idc]).toLowerCase() === id.toLowerCase());
      if (!t) { add({ entity: def.title, recordId: id, meranti: id, ext: '—', version: '—', type: 'MERANTI only', proposed: 'Row not in the mock draft', role: '—', prov }); continue; }
      const diff = def.cols.filter((c) => !c.unsupported && c.col !== idc && norm(r.cells[c.col]) && norm(r.cells[c.col]) !== norm(t[c.col])).map((c) => c.label + ': ' + norm(r.cells[c.col]) + ' ≠ ' + (norm(t[c.col]) || '—'));
      add({ entity: def.title, recordId: id, meranti: id, ext: diff.length ? diff.join('; ') : id, version: 'mock ' + dr.formVersion, type: diff.length ? 'Different value' : 'Matched', proposed: diff.length ? 'Keep MERANTI values; correct the mock draft' : '—', role: diff.length ? 'Halal Executive' : '—', prov }); }
    for (const t of theirs) { const id = norm(t[idc]); if (!id || seen.has(id.toLowerCase())) continue; seen.add(id.toLowerCase());
      add({ entity: def.title, recordId: id, meranti: '—', ext: id, version: 'mock ' + dr.formVersion, type: 'External simulation only', proposed: 'Row exists only in the mock draft; MERANTI is not changed — investigate', role: 'Halal Executive', prov }); }
  }
  return out;
}
const cnSyncCompareBase = asSyncCompare;
asSyncCompare = function (sys, org) { return sys === 'mock' ? cnSyncMock(org) : cnSyncCompareBase(sys, org); };
const cnSyncRunBase = asSyncRun;
asSyncRun = function (sid) {
  const sys = document.getElementById('as-y-sys')?.value; cnSyncRunBase(sid);
  if (sys === 'mock') { const s = asSession(sid), j = s && asJob(s.data.jobId); if (j && j.system === 'mock' && !j.scope) { j.scope = 'Saved mock draft vs canonical application (local simulated reconciliation)'; j.local = true; persist(); render(); } }
};

// ---------------------------------------------------------------- contextual actions in Renew and Apply
function cnContext(s, en, ja, testId) {
  const a = s.data.appId && rsApp(s.data.appId); if (!a || !asPrep()) return '';
  const approved = a.internalStage === 'Approved for filing';
  return v02Card(L('Browser connector (simulated)', 'ブラウザコネクタ（模擬）'), `<p class="help">${approved ? L('This application is approved for filing. You can prepare a simulated transfer to the MOCK MYeHALAL training form; a Halal Executive approves every field before anything is filled.', 'この申請は提出用に承認済みです。模擬MYeHALAL練習フォームへの転送を準備できます。入力前にHalal Executiveが各項目を承認します。') : L('You can preview how this draft would map to the MOCK MYeHALAL training form. Filling stays blocked until the application is approved for filing.', 'このドラフトが模擬MYeHALAL練習フォームにどう対応するかを確認できます。提出用承認までは入力できません。')}</p><button class="btn" data-testid="${testId}" onclick="cnStart('${a.id}')">${L(en, ja)}</button><p class="tiny"><span class="pill warn">SIMULATED</span> ${L('Fictional training form only. No government system is accessed and nothing is submitted.', '架空の練習フォームのみ。政府システムへのアクセス・提出はありません。')}</p>`);
}
const cnRenewViewBase = asRenewView;
asRenewView = function (s) { return cnRenewViewBase(s) + (s.step >= 4 ? cnContext(s, 'Prepare Browser Connector Transfer', 'ブラウザコネクタ転送を準備', 'cn-from-renew') : ''); };
const cnApplyViewBase = asApplyView;
asApplyView = function (s) { return cnApplyViewBase(s) + (s.step >= 4 ? cnContext(s, 'Preview Mock Portal Form', '模擬ポータルフォームを確認', 'cn-from-apply') : ''); };

Object.assign(MS_DICT, { 'Prepare Browser Connector Transfer': 'Sedia Pemindahan Penyambung Pelayar', 'Preview Mock Portal Form': 'Pratonton Borang Portal Olok-olok', 'Browser connector (simulated)': 'Penyambung pelayar (simulasi)' });
