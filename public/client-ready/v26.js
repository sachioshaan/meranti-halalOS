/* MERANTI platform Ver 2.6 candidate — completion of existing functions.
 * External same-origin script loaded after client-ready/v23.js and before `meranti-init` (no new inline code, no new CSP
 * exception). It adds rules to existing screens and functions; it does not add a module or a second store.
 *
 * Boundaries kept here:
 *  - Every mutation re-checks the acting identity when it runs. A hidden button is never the only guard.
 *  - Dates that are not recorded stay "unknown"; unknown is never counted as satisfied.
 *  - Text taken from official procedures is shown with its source and the words VALIDATION REQUIRED. It advises a person;
 *    it does not decide eligibility, certification or an application route.
 * Synthetic data only. Browser simulation, not server-side security. */
(function () {
  'use strict';
  const V = (en, ja, ms) => L3(en, ja, ms);
  const esc = (v) => X(v);
  const js = (v) => esc(String(v).replace(/[^\w:.\- ]/g, ''));
  const frag = (h) => { const t = document.createElement('template'); t.innerHTML = h; return t.content; };
  const html = (f) => { const d = document.createElement('div'); d.appendChild(f); return d.innerHTML; };
  const val = (id) => (document.getElementById(id)?.value || '').trim();
  const org = () => v02().activeOrg;
  const role = () => me().role;
  const who = (id) => person(id)?.name || id || '—';
  const VR = 'VALIDATION REQUIRED';
  const focusId = (id) => setTimeout(() => { const el = document.getElementById(id); if (!el) return; const box = el.closest('details:not([open])'); if (box) box.open = true; el.scrollIntoView({ block: 'center' }); if (!el.matches('input,select,textarea,button')) el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); }, 0);

  /* ---------------------------------------------------------------- messages: one table, three languages */
  const JA = (window.XA_JA = window.XA_JA || {});
  window.xaWords = function (rows) { for (const [en, ja, ms] of rows) { if (ja) JA[en] = ja; if (ms && !Object.prototype.hasOwnProperty.call(MS_DICT, en)) MS_DICT[en] = ms; } };
  const PREFIX = (window.XA_PREFIX = window.XA_PREFIX || []);
  const tr = (s) => window.xaTr(s); window.xaTr = function (s) {
    if (S.lang === 'en' || !s) return s; const dict = S.lang === 'ja' ? JA : MS_DICT; if (Object.prototype.hasOwnProperty.call(dict, s)) return dict[s];
    for (const [en, ja, ms] of PREFIX) if (s.startsWith(en)) return (S.lang === 'ja' ? ja : ms) + s.slice(en.length);
    return s;
  };
  const deny = (en, subject) => v02Fail(en, subject || 'Policy');

  /* ---------------------------------------------------------------- dates (calendar months, Malaysia date) */
  const pad = (n) => String(n).padStart(2, '0');
  // Same day of the target month, or its last day when that day does not exist (31 August - 6 months = 28/29 February).
  window.xaAddMonths = function (iso, n) {
    if (!mxValidDate(iso)) return ''; const [y, m, d] = iso.split('-').map(Number), t = y * 12 + (m - 1) + n, ty = Math.floor(t / 12), tm = t - ty * 12, last = new Date(Date.UTC(ty, tm + 1, 0)).getUTCDate();
    return ty + '-' + pad(tm + 1) + '-' + pad(Math.min(d, last));
  };
  window.xaRenewalWindow = function (expiry, today = rsToday()) {
    if (!expiry) return { code: 'unknown' }; if (!mxValidDate(expiry)) return { code: 'invalid' };
    const opens = xaAddMonths(expiry, -6), closes = xaAddMonths(expiry, -3);
    return { opens, closes, expiry, code: today > expiry ? 'expired' : today > closes ? 'late' : today >= opens ? 'open' : 'early' };
  };
  const WIN = () => ({
    unknown: ['warn', V('Expiry not recorded', '期限が未記録', 'Tarikh luput belum direkod')], invalid: ['bad', V('Expiry is not a valid date', '期限の日付が無効', 'Tarikh luput tidak sah')],
    early: ['info', V('Too early', '時期前', 'Terlalu awal')], open: ['good', V('Renewal period open', '更新期間内', 'Tempoh pembaharuan dibuka')],
    late: ['warn', V('Later than 3 months before expiry', '期限3か月前を過ぎています', 'Lewat daripada 3 bulan sebelum luput')], expired: ['bad', V('Expired', '期限切れ', 'Tamat tempoh')],
  });
  const winPill = (w) => { const [c, t] = WIN()[w.code]; return `<span class="pill ${c}" data-xa-window="${w.code}">${t}</span>`; };

  /* ---------------------------------------------------------------- official sources (register with effective dates) */
  // Only facts read in the documents are listed. "applies" is a pointer for a specialist, not an eligibility rule.
  window.XA_SOURCES = [
    { id: 'MPPHM-2020', name: 'Manual Prosedur Pensijilan Halal Malaysia (Domestik) 2020', issuer: 'JAKIM', from: '', amendedBy: 'PPSHM-1-2026', url: 'https://www.halal.gov.my/', note: ['Base manual. Read together with Circular 1/2026.', '基本マニュアル。通達1/2026と合わせて読みます。', 'Manual asas. Dibaca bersama Pekeliling 1/2026.'] },
    { id: 'PPSHM-1-2025', name: 'Pekeliling Pensijilan Halal Malaysia Bil. 1/2025', issuer: 'JAKIM', from: '2025-11-28', url: 'https://www.halal.gov.my/pdf/pekeliling/PEK.BILANGAN.1.2025.pdf', note: ['Self-monitoring DNA tests for capsules, gelatin and collagen products and marshmallow.', 'カプセル、ゼラチン・コラーゲン製品、マシュマロのDNA自主検査。', 'Ujian DNA pemantauan kendiri bagi kapsul, produk gelatin dan kolagen serta marshmallow.'] },
    { id: 'PPSHM-1-2026', name: 'Pekeliling Pensijilan Halal Malaysia Bil. 1/2026', issuer: 'JAKIM', from: '2026-04-01', url: 'https://www.halal.gov.my/pdf/pekeliling/PPSHMBIL1-2026.pdf', note: ['Amends the manual. Consumer goods use MS 2738:2023; training is recorded as internal or external; clause 37(4) sends product, menu and premises changes to a new application.', 'マニュアルを改正。消費財はMS 2738:2023。研修は社内・社外を区別。37(4)により製品・メニュー・施設の変更は新規申請。', 'Meminda manual. Barang gunaan menggunakan MS 2738:2023; latihan direkod sebagai dalaman atau luaran; klausa 37(4) memerlukan permohonan baharu bagi perubahan produk, menu dan premis.'] },
    { id: 'PPSHM-2-2026', name: 'Pekeliling Pensijilan Halal Malaysia Bil. 2/2026', issuer: 'JAKIM', from: '2022-02-01', url: 'https://www.halal.gov.my/pdf/pekeliling/PPSHMBIL2-2026.pdf', note: ['Withdraws Circular 1/2020 on the Halal Certification Agreement (HCA). The effective date is printed as 1 February 2022.', 'Halal Certification Agreement（HCA）に関する通達1/2020を取り消し。適用日は2022年2月1日と記載。', 'Membatalkan Pekeliling 1/2020 tentang Perjanjian Pensijilan Halal (HCA). Tarikh kuat kuasa dicetak sebagai 1 Februari 2022.'] },
    { id: 'PCB-2026-1', name: 'Pekeliling Pengiktirafan CB 2026-1', issuer: 'JAKIM', from: '2027-06-01', url: 'https://www.halal.gov.my/pdf/plh/PEKELILING_PENGIKTIRAFAN_CB_2026-1.pdf', note: ['New recognition procedure for foreign halal certification bodies. The procedure text itself was not available to read.', '海外認証機関の新しい認定手続き。手続き本文は未入手です。', 'Prosedur pengiktirafan baharu bagi badan pensijilan halal luar negara. Teks prosedur penuh belum diperoleh.'] },
  ];
  window.xaSourceState = function (s, today = rsToday()) { if (s.withdrawn && today >= s.withdrawn) return 'superseded'; if (!s.from) return s.amendedBy ? 'amended' : 'undated'; return today < s.from ? 'future' : 'effective'; };
  const SRC_STATE = () => ({ effective: ['good', V('In force', '適用中', 'Berkuat kuasa')], future: ['info', V('Not yet in force', '適用前', 'Belum berkuat kuasa')], amended: ['warn', V('In force as amended', '改正後の内容で適用', 'Berkuat kuasa seperti dipinda')], superseded: ['bad', V('Superseded', '廃止・置換', 'Digantikan')], undated: ['warn', V('Date not recorded', '日付が未記録', 'Tarikh tidak direkod')] });
  window.xaSourceTable = function () {
    return table([V('Official document', '公式文書', 'Dokumen rasmi'), V('Effective from', '適用開始', 'Berkuat kuasa'), V('State today', '現在の状態', 'Status hari ini'), V('What it covers', '内容', 'Kandungan')], XA_SOURCES.map((s) => { const [c, t] = SRC_STATE()[xaSourceState(s)]; return [`<b>${esc(s.name)}</b><div class="tiny">${esc(s.issuer)} · <a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${V('Official source', '公式ページ', 'Sumber rasmi')}</a></div>`, esc(s.from || '—'), `<span class="pill ${c}" data-xa-source="${esc(s.id)}">${t}</span>`, V(...s.note)]; }));
  };
  const cite = (c) => `<span class="tiny xa-cite">${V('Source', '出典', 'Sumber')}: ${esc(c)} · <b>${VR}</b></span>`;

  /* ---------------------------------------------------------------- additive, idempotent migration */
  function xaMigrate(d) {
    if (!d) return d;
    if (!d.xaSettings) { d.xaSettings = {}; d.xaNoExpiry = d.xaNoExpiry || {}; d.bomHistory = d.bomHistory || []; }
    const lines = d.bom || []; if (lines.some((b) => !b.id)) { const used = new Set(lines.map((b) => b.id).filter(Boolean)); for (const b of lines) if (!b.id) { let n = 1, id; do id = ['BOM', b.buyer, b.sku, n++].join('-'); while (used.has(id)); used.add(id); b.id = id; } }
    return d;
  }
  window.xaMigrate = xaMigrate;
  const xaV02 = v02; v02 = function () { return xaMigrate(xaV02()); };
  const setting = (o, k) => (v02().xaSettings[o] || {})[k];
  window.xaSetting = setting;

  /* ---------------------------------------------------------------- identity: the active membership role decides */
  // Screens read the persona role. If it no longer equals the active membership role, every member action is refused.
  const xaMember = mxMember; mxMember = function (user = S.user, o = v02().activeOrg) { const m = xaMember(user, o) && mxMembership(user, o); return !!m && person(user)?.id === user && person(user).role === m.role; };

  /* ---------------------------------------------------------------- facility scope */
  // A Food Premises PIC works only on the facilities assigned to that person. Other roles see every facility of their
  // organization unless an administrator of that organization narrows them. A missing assignment never opens access.
  const LOCAL_ROLES = ['Food Premises PIC'], WIDE_ROLES = ['Halal Executive', 'Restaurant HQ', 'Administrator', 'Organization Admin'];
  const xaT = mxT; mxT = function () { const t = xaT(); if (!t.xaFacility) { const m = t.memberships.find((x) => x.userId === 'siti' && x.organizationId === 'PREM-A' && x.status === 'active'); if (m) { if (!Array.isArray(m.facilities)) m.facilities = ['FAC-P1', 'FAC-P2']; t.xaFacility = 1; } } return t; };
  window.xaFacilities = function (user = S.user, o = org()) { const m = mxMembership(user, o); if (!m) return []; if (Array.isArray(m.facilities) && !WIDE_ROLES.includes(m.role)) return m.facilities; return LOCAL_ROLES.includes(m.role) ? [] : null; };
  const seesFac = (window.xaSeesFacility = (fac, user = S.user, o = org()) => { const l = xaFacilities(user, o); return l === null || (!!fac && l.includes(fac)); });
  const xaMine = rsMine; rsMine = function (a) { return !!(xaMine(a) && seesFac(a.facility, S.user, a.buyer)); };
  const limited = () => { const o = org(); return !!mxMembership(S.user, o) && xaFacilities(S.user, o) !== null; };
  // Shows only records of allowed facilities while a screen, list, task or export is produced. Records are not changed.
  function scoped(fn) {
    const d = v02(), o = org(); if (!limited() || scoped.on) return fn();
    const hidden = new Set(d.applications.filter((a) => a.buyer === o && !seesFac(a.facility)).map((a) => a.id)), facOk = (x) => (x.org || 'BUY-A') !== o || !x.facility || seesFac(x.facility);
    const keep = { apps: d.applications, tasks: d.tasks, aud: d.rsAudits, capas: D.capas, imp: d.impacts, fac: d.rsFacilities };
    d.applications = keep.apps.filter((a) => !hidden.has(a.id)); d.tasks = (keep.tasks || []).filter((t) => !hidden.has(t.applicationId) && !hidden.has(t.app)); d.rsAudits = (keep.aud || []).filter(facOk); D.capas = (keep.capas || []).filter(facOk);
    d.impacts = (keep.imp || []).filter((i) => i.buyer !== o || !(i.apps || []).length || i.apps.some((id) => !hidden.has(id))); d.rsFacilities = { ...keep.fac, [o]: (keep.fac[o] || []).filter((f) => seesFac(f.id)) };
    const now = { apps: d.applications, tasks: d.tasks, aud: d.rsAudits, capas: D.capas, imp: d.impacts }, was = Object.fromEntries(Object.entries(now).map(([k, l]) => [k, new Set(l)])); scoped.on = true;
    try { return fn(); } finally { scoped.on = false; const back = (k) => (keep[k] || []).concat((now[k] || []).filter((x) => !was[k].has(x))); d.applications = back('apps'); d.tasks = back('tasks'); d.rsAudits = back('aud'); D.capas = back('capas'); d.impacts = back('imp'); d.rsFacilities = keep.fac; }
  }
  window.xaScoped = scoped;
  const xaStudio = v02studio; v02studio = function () { return scoped(() => { const a = S.rsApp && rsApp(S.rsApp); if (S.rsApp && !a) S.rsApp = null; return xaStudio(); }); };
  if (typeof screens === 'object') screens.v02studio = v02studio;
  const xaWork = mxWorkItems; mxWorkItems = function () { return scoped(xaWork); };
  const xaRows = mxLegacyRows; mxLegacyRows = function (key, o = org()) { const r = xaRows(key, o); if (!limited()) return r; if (key === 'applications') return r.filter((x) => { const a = rsApp(x.migratedTo || x.id); return a && seesFac(a.facility); }); return key === 'capas' ? r.filter((x) => !x.facility || seesFac(x.facility)) : key === 'auditLog' ? r.filter((x) => x.user === me().name) : r; };
  const xaExpApps = rsExportApps; rsExportApps = function () { return scoped(xaExpApps); };
  const xaSess = asSession; asSession = function (sid) { const s = xaSess(sid); if (!s || !limited()) return s; const a = rsApp(s.data?.appId || s.data?.baseId); return a && !seesFac(a.facility) ? null : s; };
  window.xaSetFacilities = function (user, list) {
    const o = org(), m = mxMembership(user, o); if (!rsCanAdmin(o)) return deny('Only an Administrator, the Halal Executive or Restaurant HQ can assign facilities.', 'Facility access');
    if (!m) return deny('Choose an active member of this organization.', user); if (WIDE_ROLES.includes(m.role)) return deny('This role works on all facilities and cannot be limited.', user);
    if (list === null) { if (LOCAL_ROLES.includes(m.role)) return deny('A Food Premises PIC needs an explicit list of facilities.', user); delete m.facilities; }
    else { const ids = rsFacilities(o).map((f) => f.id); if (!Array.isArray(list) || list.some((x) => !ids.includes(x))) return deny('Choose facilities of this organization only.', user); m.facilities = [...new Set(list)]; }
    v02Audit('FACILITY_ACCESS_SET', user, who(user) + ': ' + (m.facilities ? m.facilities.join(', ') || 'no facility' : 'all facilities')); persist(); render(); return true;
  };
  window.xaFacBox = function (user, fac, on) { const cur = xaFacilities(user) || rsFacilities(org()).map((f) => f.id); return xaSetFacilities(user, on ? cur.concat(fac) : cur.filter((x) => x !== fac)); };
  function facCard() {
    const o = org(); if (!mxMember(S.user, o)) return ''; const can = rsCanAdmin(o), f = v02().rsFacilities[o] || [], mem = mxT().memberships.filter((m) => m.organizationId === o && m.status === 'active');
    return `<section id="xa-fac-access">${v02Card(V('Who can work on each facility', '施設ごとの担当', 'Siapa boleh bekerja di setiap fasiliti'), `<p class="help">${V('A Food Premises PIC sees only the facilities ticked here. Other roles see every facility unless you limit them. Proposed rule, awaiting confirmation by the company.', '飲食施設PICは、ここでチェックした施設だけを表示できます。他の役割は、制限しない限り全施設を表示できます。会社の確認を待つ提案ルールです。', 'PIC premis makanan hanya melihat fasiliti yang ditanda di sini. Peranan lain melihat semua fasiliti kecuali anda mengehadkannya. Peraturan cadangan, menunggu pengesahan syarikat.')}</p>` + table([V('Member', 'メンバー', 'Ahli'), V('Role', '役割', 'Peranan')].concat(f.map((x) => esc(x.id))), mem.map((m) => { const l = xaFacilities(m.userId, o), wide = WIDE_ROLES.includes(m.role); return [esc(who(m.userId)), esc(tr(m.role)) + (l === null ? `<div class="tiny">${V('All facilities', '全施設', 'Semua fasiliti')}</div>` : '')].concat(f.map((x) => `<input type="checkbox" data-xa-fac="${esc(m.userId + '|' + x.id)}" aria-label="${esc(who(m.userId) + ' · ' + x.id)}" ${l === null || l.includes(x.id) ? 'checked' : ''} ${can && !wide ? '' : 'disabled'} onchange="xaFacBox('${js(m.userId)}','${js(x.id)}',this.checked)">`)); })))}</section>`;
  }
  const xaFacView = rsFacilitiesView; rsFacilitiesView = function () { return xaFacView() + facCard(); };

  /* ---------------------------------------------------------------- readiness: unknown, expired and not applicable are visible */
  const BASIS = { evidenceReviewed: 1, ingredients: 1, training: 1, impact: 1 };
  const rowKey = (a, r) => a.buyer + '|' + r.key;
  const noExp = (a, r) => { const n = v02().xaNoExpiry[rowKey(a, r)]; return !!n && n.version === r.version; };
  const trainOk = (window.xaTrainingState = (t) => !['Valid', 'Verified'].includes(t.status) ? 'unverified' : t.noExpiry ? 'ok' : !mxValidDate(t.expiry) ? 'unknown' : t.expiry < rsToday() ? 'expired' : 'ok');
  const baseOf = (a) => (a && a.parent && v02().applications.find((x) => x.id === a.parent && x.buyer === a.buyer)) || null;
  window.xaBaseExpiry = function (p) { if (!p) return ''; return p.renewalExpiry?.value || (v02().ecerts || []).filter((c) => c.app === p.id).at(-1)?.expiry || ''; };
  // A renewal kept from older data may have no linked application; then the date is recorded on the renewal itself.
  const baseExp = (a, p) => (p ? xaBaseExpiry(p) : a.baseExpiry?.value || '');
  window.xaSetBaseExpiry = function (id) { const a = rsApp(id), c = mxCan('cert.review'); if (!a || !rsMine(a) || a.type !== 'Renewal' || baseOf(a) || !RS_EDITABLE.includes(a.internalStage)) return deny('This application is not a renewal in preparation.', id); if (!c.ok) return deny(c.reason, id); const v = val('xa-base-exp'); if (!mxValidDate(v)) return deny('Enter a real date (YYYY-MM-DD).', id); a.baseExpiry = { value: v, by: S.user, at: rsNow() }; rsTouch(a, 'previous certificate expiry'); rsLog(a, 'EXPIRY_RECORDED', v + ' as stated on the previous certificate (entered by a person, not verified with an authority)'); persist(); render(); return true; };
  const xaReady = rsReadiness;
  rsReadiness = function (a) {
    const out = xaReady(a), at = (id) => out.find((x) => x.id === id); if (!a) return out;
    const ev = at('evidence'); if (ev) { const unk = rsEvidence(a).filter((r) => !r.missing && r.date?.code === 'unknown' && !noExp(a, r)); if (unk.length) { ev.ok = false; ev.state = 'unknown'; ev.fix = 'Expiry not recorded: ' + unk.map((r) => r.name).join(', '); } else if (!ev.ok && /^Expired/.test(ev.fix || '')) ev.state = 'invalid'; }
    const tn = at('training'); if (tn) { const own = (D.training || []).filter((t) => (t.org || 'BUY-A') === a.buyer), st = own.map(trainOk); tn.ok = st.includes('ok'); if (!tn.ok) { tn.state = st.includes('expired') ? 'invalid' : st.includes('unknown') ? 'unknown' : 'missing'; tn.fix = st.includes('expired') ? 'The verified training has expired. Record renewed training' : st.includes('unknown') ? 'The verified training has no expiry date. Record the date, or that none is stated' : 'Record or verify training'; } }
    const p = baseOf(a);
    if (a.type === 'Renewal') { const w = xaRenewalWindow(baseExp(a, p)); out.push({ id: 'renewalExpiry', en: 'Expiry of the previous certificate recorded', ja: '前回の証明書の期限を記録', ok: !['unknown', 'invalid'].includes(w.code), fix: 'Enter the expiry printed on the previous certificate', state: w.code === 'unknown' ? 'unknown' : w.code === 'invalid' ? 'invalid' : '', vr: false }); if (w.code === 'expired') out.push({ id: 'renewalRoute', en: 'Route decided for an expired certificate', ja: '期限切れ証明書の申請方法を決定', ok: a.expiredRoute?.expiry === w.expiry, fix: 'The previous certificate has expired. Switch to a new application, or record why this stays a renewal', state: 'invalid', vr: true }); }
    if (S.lang !== 'en') for (const x of out) if (x.fix) x.fix = tr(x.fix);
    return out;
  };
  window.xaItemState = (x) => (x.ok ? (x.vr ? 'recorded' : BASIS[x.id] ? 'reviewed' : 'present') : x.state || 'missing');
  const ITEM = () => ({ present: ['good', V('Present', '記録あり', 'Ada')], reviewed: ['good', V('Human-reviewed', '人が確認済み', 'Disemak manusia')], recorded: ['info', V('Recorded, rule needs validation', '記録済み・ルールは要確認', 'Direkod, peraturan perlu disahkan')], missing: ['warn', V('Missing', '不足', 'Tiada')], invalid: ['bad', V('Invalid or expired', '無効・期限切れ', 'Tidak sah atau tamat')], unknown: ['warn', V('Unknown', '不明', 'Tidak diketahui')] });
  const AREAS = { products: ['Products / menu', '製品・メニュー', 'Produk / menu'], ingredients: ['Ingredients', '原材料', 'Bahan'], evidence: ['Evidence', '証拠', 'Bukti'], training: ['Training', '研修', 'Latihan'] };
  const xaModel = cxReadyModel; cxReadyModel = function (a) { return xaModel(a).map((x) => (['renewalExpiry', 'renewalRoute'].includes(x.id) && !x.ok ? { ...x, target: { tab: 'overview', focus: 'xa-renewal' }, tab: 'overview', who: { you: rsCanPrepare(a), text: V('Halal Executive or Quality Assurance', 'Halal ExecutiveまたはQA', 'Eksekutif Halal atau Jaminan Kualiti') } } : x)); };
  const xaGoReady = cxGoReady; cxGoReady = function (appId, id) { if (!['renewalExpiry', 'renewalRoute'].includes(id)) return xaGoReady(appId, id); if (!rsMine(rsApp(appId))) return; S.rsApp = appId; S.rsTab = 'overview'; render(); focusId('xa-renewal'); };
  const xaNext = rsNextAction; rsNextAction = function (a) { if (S.lang === 'en' || !RS_EDITABLE.includes(a.internalStage)) return tr(xaNext(a)); const b = rsBlockers(a); return b.length ? L('Resolve: ', '解決: ') + L(b[0].en, b[0].ja) : xaNext(a); };

  /* ---------------------------------------------------------------- documents that state no expiry */
  const canReviewDoc = (o) => mxCan('cert.review', o).ok || (m309Kind(o) === 'premises' && mxMember(S.user, o) && ['Restaurant HQ', 'Food Premises PIC'].includes(role()));
  window.xaNoExpirySet = function (key, reason) {
    const o = org(); if (!canReviewDoc(o)) return deny('Only the people who review evidence can record that a document has no expiry.', key); const r = rsEvRows(o).find((x) => x.key === key); if (!r) return deny('Not a record of your organization.', key);
    if (r.date.code !== 'unknown') return deny('This document already has an expiry date.', key); const why = String(reason ?? val('xa-noexp-' + key)).trim(); if (why.length < 3) return deny('Write where you checked that no expiry is stated.', key);
    v02().xaNoExpiry[o + '|' + key] = { version: r.version, reason: why, by: S.user, at: rsNow() }; v02Audit('NO_EXPIRY_CONFIRMED', key, r.name + ' v' + r.version + ': ' + why); persist(); render(); return true;
  };

  /* ---------------------------------------------------------------- renewal and amendment routes */
  const canRoute = (a) => rsMine(a) && ['Halal Executive', 'Quality Assurance', 'Restaurant HQ'].includes(role());
  window.xaKeepRenewal = function (id) {
    const a = rsApp(id); if (!canRoute(a)) return deny('Only QA / HE (or Restaurant HQ) of this organization can decide the route.', id); if (a.type !== 'Renewal' || !RS_EDITABLE.includes(a.internalStage)) return deny('This application is not a renewal in preparation.', id);
    const w = xaRenewalWindow(baseExp(a, baseOf(a))); if (w.code !== 'expired') return deny('The previous certificate has not expired, so no decision is needed.', id); const why = val('xa-route-why'); if (why.length < 3) return deny('Write the reason and who confirmed it.', id);
    a.expiredRoute = { expiry: w.expiry, decision: 'renewal', reason: why, by: S.user, role: role(), at: rsNow() }; rsTouch(a, 'expired certificate route'); rsLog(a, 'EXPIRED_ROUTE_DECIDED', 'Kept as renewal although the certificate expired on ' + w.expiry + ': ' + why); persist(); render(); return true;
  };
  window.xaToNew = function (id) {
    const a = rsApp(id); if (!a || !rsCanPrepare(a)) return deny('Only preparers of this organization can change the application type.', id); if (a.type === 'New') return deny('This is already a new application.', id); if (!RS_EDITABLE.includes(a.internalStage)) return deny('Only an application in preparation can change its type.', id);
    const from = a.type; a.previousApplication = a.parent || a.previousApplication || ''; a.type = 'New'; delete a.parent; delete a.expiredRoute; rsTouch(a, 'application type'); rsLog(a, 'TYPE_CHANGED', from + ' → New; previous application ' + (a.previousApplication || '—') + ' and its history are kept'); persist(); toast(V('Changed to a new application. The previous application is kept.', '新規申請に変更しました。前回の申請は残っています。', 'Ditukar kepada permohonan baharu. Permohonan terdahulu disimpan.')); render(); return true;
  };
  // What is different from the filed application this one is based on. Facts only; the route is a suggestion.
  window.xaChanges = function (a) {
    const p = baseOf(a); if (!p) return []; const out = [], diff = (k, x, y) => { const add = y.filter((v) => !x.includes(v)), rem = x.filter((v) => !y.includes(v)); if (add.length || rem.length) out.push({ kind: k, added: add, removed: rem }); }, menu = (z) => String(z.fields?.menuItems || z.fields?.legacyMenu || '').split(',').map((s) => s.trim()).filter(Boolean);
    diff('product', p.skus || [], a.skus || []); diff('menu', menu(p), menu(a)); if (p.facility !== a.facility) out.push({ kind: 'facility', added: [a.facility || '—'], removed: [p.facility || '—'] }); if (p.scheme !== a.scheme) out.push({ kind: 'scheme', added: [a.scheme], removed: [p.scheme] }); if (p.buyer !== a.buyer) out.push({ kind: 'applicant', added: [a.buyer], removed: [p.buyer] });
    const src = p.approvedSnapshot?.sources; if (src) { const cur = rsSourceVersions(a), ch = Object.keys(src).filter((k) => cur[k] !== undefined && cur[k] !== src[k]), nw = Object.keys(cur).filter((k) => !(k in src)); if (ch.length || nw.length) out.push({ kind: 'supplier', added: nw, removed: ch }); }
    return out;
  };
  window.xaRoute = function (a) { const k = xaChanges(a).map((c) => c.kind); if (k.some((x) => ['product', 'menu', 'facility', 'scheme', 'applicant'].includes(x))) return 'new'; return k.includes('supplier') ? 'change' : 'amendment'; };
  const KIND = () => ({ product: V('Products', '製品', 'Produk'), menu: V('Menu items', 'メニュー', 'Item menu'), facility: V('Facility', '施設', 'Fasiliti'), scheme: V('Scheme', 'スキーム', 'Skim'), applicant: V('Applicant', '申請者', 'Pemohon'), supplier: V('Supplier evidence', 'サプライヤーの証拠', 'Bukti pembekal') });
  function routeCard(a) {
    const p = baseOf(a), can = rsCanPrepare(a) && RS_EDITABLE.includes(a.internalStage); if ((!p && a.type !== 'Renewal') || !['Renewal', 'Amendment'].includes(a.type)) return a.previousApplication ? `<p class="tiny" data-xa-previous>${V('Previous application', '前回の申請', 'Permohonan terdahulu')}: <b>${esc(a.previousApplication)}</b> (${V('kept with its history', '履歴とともに保存', 'disimpan bersama sejarahnya')})</p>` : '';
    const ch = xaChanges(a), route = xaRoute(a), toNew = can ? `<button class="btn" data-xa-tonew onclick="xaToNew('${js(a.id)}')">${V('Change to a new application', '新規申請に変更', 'Tukar kepada permohonan baharu')}</button>` : ''; let h = '';
    if (a.type === 'Renewal') { const exp = baseExp(a, p), w = xaRenewalWindow(exp), kept = a.expiredRoute?.expiry === w.expiry && a.expiredRoute;
      h += `<div class="mx-kv"><div><span>${V('Previous certificate expires', '前回の証明書の期限', 'Sijil terdahulu luput')}</span><b>${esc(exp || '—')}</b></div><div><span>${V('Renewal period', '更新期間', 'Tempoh pembaharuan')}</span><b>${w.opens ? esc(w.opens + ' – ' + w.closes) : '—'}</b></div><div><span>${V('Today', '本日の状態', 'Hari ini')}</span><b>${winPill(w)}</b></div></div>${cite('MPPHM 22(2), 22(3)')}`;
      if (['unknown', 'invalid'].includes(w.code)) h += can && mxCan('cert.review').ok ? `<div class="field"><label for="${p ? 'cf-exp-' + esc(p.id) : 'xa-base-exp'}">${V('Expiry printed on the previous certificate (YYYY-MM-DD)', '前回の証明書に記載の期限（YYYY-MM-DD）', 'Tarikh luput pada sijil terdahulu (YYYY-MM-DD)')}</label><input id="${p ? 'cf-exp-' + esc(p.id) : 'xa-base-exp'}" placeholder="YYYY-MM-DD"></div><button class="btn primary" data-xa-expiry onclick="${p ? `cfSetExpiry('${js(p.id)}')` : `xaSetBaseExpiry('${js(a.id)}')`}">${V('Record expiry', '期限を記録', 'Rekod tarikh luput')}</button>` : `<p class="tiny">${V('Waiting for the Halal Executive or Quality Assurance to record the expiry.', 'Halal ExecutiveまたはQAによる期限の記録待ちです。', 'Menunggu Eksekutif Halal atau QA merekodkan tarikh luput.')}</p>`;
      if (w.code === 'early') h += `<p class="tiny">${V('You can prepare now. The official renewal period has not started.', '準備は進められます。公式の更新期間はまだ始まっていません。', 'Anda boleh membuat persediaan. Tempoh pembaharuan rasmi belum bermula.')}</p>`;
      if (w.code === 'late') h += `<p class="notice">${V('The recommended period has passed. Ask the authority how to proceed before filing.', '推奨期間を過ぎています。提出前に当局へ進め方を確認してください。', 'Tempoh yang disyorkan telah tamat. Tanya pihak berkuasa sebelum memfailkan.')}</p>`;
      if (w.code === 'expired') h += kept ? `<p class="tiny" data-xa-kept>${V('Kept as a renewal', '更新として継続', 'Kekal sebagai pembaharuan')}: ${esc(kept.reason)} · ${esc(who(kept.by))} · ${esc(kept.at)}</p>${toNew}` : `<div class="mx-blockers">${V('The previous certificate has expired. The procedure treats this as a new application. Decide the route before review.', '前回の証明書は期限切れです。手続き上は新規申請として扱われます。レビュー前に申請方法を決めてください。', 'Sijil terdahulu telah tamat tempoh. Prosedur menganggapnya sebagai permohonan baharu. Tentukan laluan sebelum semakan.')}</div>${toNew}${canRoute(a) && can ? `<div class="field"><label for="xa-route-why">${V('Or keep it as a renewal: reason and who confirmed it', '更新のまま進める場合：理由と確認者', 'Atau kekalkan sebagai pembaharuan: sebab dan siapa mengesahkan')}</label><input id="xa-route-why"></div><button class="btn" data-xa-keep onclick="xaKeepRenewal('${js(a.id)}')">${V('Record and keep as renewal', '記録して更新のまま進める', 'Rekod dan kekalkan pembaharuan')}</button>` : ''}`;
    }
    if (!p) return `<section id="xa-renewal" class="card xa-route" tabindex="-1" aria-labelledby="xa-renewal-h"><h3 id="xa-renewal-h">${V('Renewal check', '更新の確認', 'Semakan pembaharuan')}</h3><p class="notice" data-xa-nolink>${V('No previous application is linked, so changes cannot be compared.', '前回の申請が紐付いていないため、変更点を比較できません。', 'Tiada permohonan terdahulu dipautkan, jadi perubahan tidak dapat dibandingkan.')}</p>${h}</section>`;
    const sug = { new: V('These changes normally need a new application.', 'この変更は通常、新規申請が必要です。', 'Perubahan ini biasanya memerlukan permohonan baharu.'), change: V('Assess the supplier change first and inform the authority in writing where required.', '先にサプライヤー変更の影響を評価し、必要に応じて当局へ書面で通知してください。', 'Nilai perubahan pembekal dahulu dan maklumkan pihak berkuasa secara bertulis jika perlu.'), amendment: V('No change of product, menu, facility, applicant or scheme was found.', '製品・メニュー・施設・申請者・スキームの変更は見つかりませんでした。', 'Tiada perubahan produk, menu, fasiliti, pemohon atau skim ditemui.') }[route];
    h += `<h4>${V('Changes from', '前回申請との違い', 'Perubahan daripada')} ${esc(p.id)}</h4>${ch.length ? `<ul class="xa-changes">${ch.map((c) => `<li data-xa-change="${c.kind}"><b>${KIND()[c.kind]}</b> ${c.added.length ? '+ ' + esc(c.added.join(', ')) : ''} ${c.removed.length ? '− ' + esc(c.removed.join(', ')) : ''}</li>`).join('')}</ul>` : `<p class="tiny">${V('No difference recorded.', '違いは記録されていません。', 'Tiada perbezaan direkodkan.')}</p>`}<p data-xa-route="${route}">${sug} ${cite(route === 'change' ? 'MPPHM 32(1)(a)' : a.type === 'Renewal' ? 'MPPHM 22(4)(a), 37(4)' : 'MPPHM 37(4)')}</p>${route === 'new' && !/data-xa-tonew/.test(h) ? toNew : ''}`;
    return `<section id="xa-renewal" class="card xa-route" tabindex="-1" aria-labelledby="xa-renewal-h"><h3 id="xa-renewal-h">${a.type === 'Renewal' ? V('Renewal check', '更新の確認', 'Semakan pembaharuan') : V('Amendment check', '変更申請の確認', 'Semakan pindaan')}</h3>${h}</section>`;
  }
  const xaRenewals = v05Renewals;
  v05Renewals = function () {
    const o = org(), h = xaRenewals(); if (!mxIsBuyer(o)) return h; const list = cfRenewalCandidates().map((x) => ({ ...x, w: xaRenewalWindow(x.expiry) })); if (!list.length) return h;
    return `<section id="xa-windows">${v02Card(V('Renewal periods', '更新期間', 'Tempoh pembaharuan'), `<p class="help">${V('Renew between 6 and 3 months before expiry. After expiry the procedure treats it as a new application.', '期限の6か月前から3か月前までに更新します。期限後は、手続き上は新規申請として扱われます。', 'Perbaharui antara 6 hingga 3 bulan sebelum luput. Selepas luput, prosedur menganggapnya sebagai permohonan baharu.')} ${cite('MPPHM 22(2), 22(3)')}</p>` + table([V('Application', '申請', 'Permohonan'), V('Expiry', '有効期限', 'Tarikh luput'), V('Period', '更新期間', 'Tempoh'), V('State today', '現在の状態', 'Status hari ini')], list.map((x) => [`<b>${esc(x.app.id)}</b><div class="tiny">${esc(x.app.name)}</div>`, esc(x.expiry || '—'), x.w.opens ? esc(x.w.opens + ' – ' + x.w.closes) : '—', winPill(x.w)])))}</section>` + h;
  };

  /* ---------------------------------------------------------------- creating an application */
  const isBase = (a) => ['Filed (external)', 'Historical record (imported)'].includes(a.internalStage);
  const xaNewForm = rsNewForm;
  rsNewForm = function () {
    const f = frag(xaNewForm()), t = S.rsNewType || 'New', o = org(), sel = f.querySelector('#rs-new-parent');
    for (const id of ['rs-new-name', 'rs-new-scheme', 'rs-new-facility', 'rs-new-type', 'rs-new-parent']) { const l = f.querySelector(`label[for="${id}"]`), i = f.querySelector('#' + id); if (l && i) { l.insertAdjacentHTML('beforeend', ' <span class="xa-req" aria-hidden="true">*</span>'); i.setAttribute('aria-required', 'true'); } }
    f.querySelector('.grid')?.insertAdjacentHTML('beforebegin', `<p class="tiny">* ${V('Required', '必須', 'Wajib')}</p>`);
    if (sel) { for (const op of [...sel.options]) { const a = rsApp(op.value); if (!a || !isBase(a) || a.buyer !== o || !seesFac(a.facility)) op.remove(); } if (!sel.options.length) { sel.insertAdjacentHTML('afterend', `<p class="notice" data-xa-nobase>${V('There is no filed or imported application to base this on. Create a new application, or import the previous one with MERANTI Assistant.', '元にできる提出済み・取込済みの申請がありません。新規申請を作成するか、MERANTIアシスタントで過去の申請を取り込んでください。', 'Tiada permohonan yang difailkan atau diimport sebagai asas. Cipta permohonan baharu, atau import yang terdahulu dengan MERANTI Assistant.')}</p>`); } }
    if (t === 'Amendment') f.querySelector('.grid')?.insertAdjacentHTML('beforebegin', `<p class="notice" data-xa-amend>${V('Changing products, a menu, a facility or the applicant normally needs a new application. A supplier change starts with an impact assessment in Audit & CAPA.', '製品・メニュー・施設・申請者の変更は、通常は新規申請が必要です。サプライヤーの変更は「監査・CAPA」の影響評価から始めます。', 'Perubahan produk, menu, fasiliti atau pemohon biasanya memerlukan permohonan baharu. Perubahan pembekal bermula dengan penilaian kesan dalam Audit & CAPA.')} ${cite('MPPHM 37(4), 32(1)(a)')}</p>`);
    return html(f);
  };
  const xaCreate = rsCreate;
  rsCreate = function () {
    const o = org(), type = val('rs-new-type') || 'New', scheme = val('rs-new-scheme') || 'PR', fac = val('rs-new-facility'), pid = val('rs-new-parent');
    if (mxMember(S.user, o) && RS_PREP_ROLES.includes(role())) {
      if (!['New', 'Renewal', 'Amendment'].includes(type)) return deny('Choose New, Renewal or Amendment.', type); if (!RS_SCHEMES.some((s) => s.code === scheme)) return deny('Choose one of the nine schemes.', scheme);
      if (type !== 'New') { const p = pid && rsApp(pid); if (!p || p.buyer !== o || !isBase(p) || !seesFac(p.facility)) return deny('Choose the filed or imported application that this is based on.', pid || type); }
      else if (fac && !rsFacilities(o).some((f) => f.id === fac && f.status === 'Active')) return deny('Choose an active facility of this organization.', fac); else if (fac && !seesFac(fac)) return deny('You are not assigned to this facility.', fac);
    }
    return xaCreate();
  };
  const xaSave = rsSave; rsSave = function (id) { const a = rsApp(id), f = document.getElementById('rs-facility')?.value; if (a && rsMine(a) && f && f !== a.facility) { if (!rsFacilities(a.buyer).some((x) => x.id === f && x.status === 'Active')) return deny('Choose an active facility of this organization.', f); if (!seesFac(f)) return deny('You are not assigned to this facility.', f); } const r = xaSave(id); return r; };

  /* ---------------------------------------------------------------- approval */
  const DECISIONS = ['Approve', 'Request changes', 'Reject'];
  const activeWith = (o, roles) => mxT().memberships.filter((m) => m.organizationId === o && m.status === 'active' && (roles || []).includes(m.role));
  const gaps = (o, t) => (t?.steps || []).filter((s) => !(s.users || []).length && !activeWith(o, s.roles).length).map((s) => s.name);
  const xaSubmit = rsSubmitReview;
  rsSubmitReview = function (id) {
    const a = rsApp(id), t = a && v02().approvalTemplates?.[a.buyer]?.['application-package']; if (a && rsCanPrepare(a) && RS_EDITABLE.includes(a.internalStage) && !rsBlockers(a).length && t) { const g = gaps(a.buyer, t); if (g.length) return deny('No active member can approve this step: ' + g.join(', '), id); }
    const n = a?.round?.n, r = xaSubmit(id); if (a && a.round && a.round.n !== n) { a.round.submittedBy = S.user; persist(); render(); } return r;
  };
  const xaCanDecide = rsCanDecide; rsCanDecide = function (a) { const c = xaCanDecide(a); if (c.ok && a.round.template.noSelf && a.round.submittedBy === S.user) return { ok: false, why: 'Your company does not allow the submitter to approve' }; return c; };
  const xaDecide = rsDecide; rsDecide = function (id, decision) { if (!DECISIONS.includes(decision)) return deny('Unknown decision. Choose approve, request changes or reject.', id); return xaDecide(id, decision); };
  const xaTpl = rsSaveTemplate; rsSaveTemplate = function () { const o = org(), box = document.getElementById('xa-noself'), prev = v02().approvalTemplates[o]?.['application-package'], r = xaTpl(), t = v02().approvalTemplates[o]?.['application-package']; if (t && t !== prev) { t.noSelf = box ? box.checked : !!prev?.noSelf; persist(); } return r; };
  const xaApprovals = rsApprovalsView;
  rsApprovalsView = function () {
    const o = org(), can = rsCanConfigure(o), t = v02().approvalTemplates?.[o]?.['application-package'], f = frag(xaApprovals()), g = gaps(o, t), b = f.querySelector('[onclick="rsSaveTemplate()"]'), box = `<label class="check"><input type="checkbox" id="xa-noself" ${t?.noSelf ? 'checked' : ''} ${can ? '' : 'disabled'}> ${V('The person who submits an application cannot approve it', '提出した人は承認できないようにする', 'Orang yang menghantar permohonan tidak boleh meluluskannya')}</label>`;
    if (b) b.insertAdjacentHTML('beforebegin', box); else f.querySelector('.card')?.insertAdjacentHTML('beforeend', box);
    if (g.length) f.querySelector('.card')?.insertAdjacentHTML('beforeend', `<p class="mx-blockers" data-xa-gap>${V('No active member can approve', '承認できる在籍メンバーがいないステップ', 'Tiada ahli aktif boleh meluluskan')}: ${esc(g.join(', '))}</p>`);
    if (mxIsBuyer(o)) f.appendChild(frag(`<section id="xa-proc">${v02Card(V('Request progress for Procurement', '調達担当への依頼状況の表示', 'Kemajuan permintaan untuk Perolehan'), `<p class="help">${V('Procurement can create evidence requests. Turn this on to let them follow the status of the requests they created. Certificates, BOM, permissions and approvals stay hidden.', '調達担当は資料依頼を作成できます。オンにすると、自分が作成した依頼の状況を確認できます。証明書・BOM・共有許可・承認は表示されません。', 'Perolehan boleh mencipta permintaan bukti. Hidupkan untuk membolehkan mereka mengikuti status permintaan yang mereka cipta. Sijil, BOM, kebenaran dan kelulusan kekal tersembunyi.')}</p><label class="check"><input type="checkbox" id="xa-proc-on" ${setting(o, 'procurementProgress') ? 'checked' : ''} ${can ? '' : 'disabled'} onchange="xaSetSetting('procurementProgress',this.checked)"> ${V('Show Procurement the progress of its own requests', '調達担当に自分の依頼の状況を表示', 'Tunjukkan kepada Perolehan kemajuan permintaannya sendiri')}</label>`)}</section>`));
    return html(f);
  };
  const SETTINGS = { procurementProgress: (v) => typeof v === 'boolean', companySize: (v) => ['', 'large', 'small', 'micro'].includes(v) };
  window.xaSetSetting = function (k, v) { const o = org(); if (!rsCanConfigure(o)) return deny('Only an Administrator or Halal Executive can change this setting.', k); if (!Object.prototype.hasOwnProperty.call(SETTINGS, k) || !SETTINGS[k](v)) return deny('Unknown setting.', k); (v02().xaSettings[o] = v02().xaSettings[o] || {})[k] = v; v02Audit('SETTING_CHANGED', k, String(v)); persist(); render(); return true; };

  /* ---------------------------------------------------------------- Procurement: progress of its own requests */
  window.xaOwnRequests = function () { const o = org(), m = mxMembership(S.user, o); if (!m || !mxMember(S.user, o) || m.role !== 'Procurement' || !mxIsBuyer(o) || setting(o, 'procurementProgress') !== true) return []; const d = v02(); return d.requests.filter((r) => r.buyer === o && r.createdBy === S.user).map((r) => ({ id: r.id, product: d.products.find((p) => p.id === r.source)?.name || '—', created: r.created, status: r.status, waiting: /Closed|Superseded/.test(r.status) ? '' : ['Requested', 'Extraction discrepancy', 'Evidence review', 'Supplier Responded', 'Source Approved', 'Grant Active', 'Grant Revoked'].includes(r.status) ? 'supplier' : 'buyer' })); };
  const xaReqView = v02RequestView;
  v02RequestView = function () {
    const h = xaReqView(), o = org(); if (role() !== 'Procurement' || !mxIsBuyer(o) || !mxMember(S.user, o)) return h; const on = setting(o, 'procurementProgress') === true, rows = xaOwnRequests(), n = v02().requests.filter((r) => r.buyer === o && r.createdBy === S.user).length;
    return h + `<section id="xa-own">${v02Card(V('My requests', '自分の依頼', 'Permintaan saya'), on ? (rows.length ? table([V('Request', '依頼', 'Permintaan'), V('Product', '製品', 'Produk'), V('Created', '作成日', 'Dicipta'), V('Status', '状態', 'Status'), V('Waiting for', '対応待ち', 'Menunggu')], rows.map((r) => [`<b>${esc(r.id)}</b>`, esc(r.product), esc(String(r.created).slice(0, 10)), badge(r.status), r.waiting === 'supplier' ? V('Supplier or distributor', 'サプライヤー・ディストリビューター', 'Pembekal atau pengedar') : r.waiting ? V('Your QA / Halal Executive', '自社のQA・Halal Executive', 'QA / Eksekutif Halal anda') : '—'])) : `<p class="tiny">${V('You have not created a request yet.', '作成した依頼はまだありません。', 'Anda belum mencipta permintaan.')}</p>`) : `<p class="notice" data-xa-handoff>${V('After you create a request, your Halal Executive and Quality Assurance take it over. Your company has not turned on progress viewing for Procurement; ask them for the status.', '依頼を作成すると、Halal ExecutiveとQAが引き継ぎます。会社は調達担当への状況表示をオンにしていません。状況は両者に確認してください。', 'Selepas anda mencipta permintaan, Eksekutif Halal dan QA akan mengambil alih. Syarikat anda belum menghidupkan paparan kemajuan untuk Perolehan; tanya mereka tentang status.')} ${V('Requests you created', 'あなたが作成した依頼', 'Permintaan yang anda cipta')}: ${n}</p>`)}</section>`;
  };

  /* ---------------------------------------------------------------- BOM: correct a line without losing its identity */
  function bomEffects(o, sku, sources, what) {
    const d = v02(), lines = d.bom.filter((b) => b.buyer === o && b.sku === sku), ver = Math.max(0, ...lines.map((b) => b.version || 1)) + 1; lines.forEach((b) => { b.version = ver; });
    for (const a of d.applications.filter((x) => x.buyer === o && (x.skus || []).includes(sku))) { if (mxActiveApp(a)) { rsTouch(a, 'BOM of ' + sku); rsLog(a, 'BOM_CHANGED', what); } else if (a.internalStage === 'Filed (external)') { (a.changesAfterFiling = a.changesAfterFiling || []).push({ at: rsNow(), by: S.user, what }); rsLog(a, 'CHANGE_AFTER_FILING', what + ' — the filed version is unchanged; assess what must be reported'); } }
    for (const r of d.requests.filter((x) => x.buyer === o && sources.includes(x.source))) { r.mappingChecked = false; r.mappingSignature = ''; if (['Closed', 'QA Verified', 'Impact Review', 'Delivered', 'Mapping Review Required'].includes(r.status)) { r.status = 'Mapping Review Required'; r.needsReReview = true; v03SyncProjection(r, 'Review required'); } }
    return ver;
  }
  const bomLine = (id) => v02().bom.find((b) => b.id === id && b.buyer === org());
  window.xaBomReplace = function (id, ing, reason) {
    const o = org(), c = mxCan('bom.private'); if (!c.ok) return deny(c.reason, 'BOM'); const d = v02(), b = bomLine(id || val('xa-bom-line')), to = ing || val('xa-bom-to'), why = String(reason ?? val('xa-bom-why')).trim(); if (!b) return deny('BOM line not found in your organization.', String(id));
    const n = d.ingredients.find((i) => i.id === to && i.buyer === o), was = d.ingredients.find((i) => i.id === b.ingredient); if (!n) return deny('Choose an ingredient of your organization.', b.sku); if (to === b.ingredient) return deny('Choose a different ingredient.', b.sku); if (d.bom.some((x) => x.buyer === o && x.sku === b.sku && x.ingredient === to)) return deny('This ingredient is already in this product.', b.sku); if (why.length < 3) return deny('Write the reason for the change.', b.sku);
    const from = b.ingredient; b.ingredient = to; const ver = bomEffects(o, b.sku, [was?.source, n.source].filter(Boolean), 'BOM of ' + b.sku + ': ' + (was?.name || from) + ' → ' + n.name + ' (' + why + ')');
    d.bomHistory.unshift({ at: rsNow(), by: S.user, buyer: o, line: b.id, sku: b.sku, action: 'replaced', from, to, reason: why, version: ver }); v02Audit('BOM_LINE_REPLACED', b.sku, b.id + ': ' + from + ' → ' + to + ' · ' + why); persist(); render(); return true;
  };
  window.xaBomRemove = function (id, reason) {
    const o = org(), c = mxCan('bom.private'); if (!c.ok) return deny(c.reason, 'BOM'); const d = v02(), b = bomLine(id || val('xa-bom-line')), why = String(reason ?? val('xa-bom-why')).trim(); if (!b) return deny('BOM line not found in your organization.', String(id));
    if (d.bom.filter((x) => x.buyer === o && x.sku === b.sku).length < 2) return deny('A product needs at least one ingredient. Replace this line instead.', b.sku); if (why.length < 3) return deny('Write the reason for the change.', b.sku);
    const was = d.ingredients.find((i) => i.id === b.ingredient); d.bom.splice(d.bom.indexOf(b), 1); const ver = bomEffects(o, b.sku, [was?.source].filter(Boolean), 'BOM of ' + b.sku + ': ' + (was?.name || b.ingredient) + ' removed (' + why + ')');
    d.bomHistory.unshift({ at: rsNow(), by: S.user, buyer: o, line: b.id, sku: b.sku, action: 'removed', from: b.ingredient, to: '', reason: why, version: ver }); v02Audit('BOM_LINE_REMOVED', b.sku, b.id + ' · ' + why); persist(); render(); return true;
  };
  function bomCard() {
    const o = org(), d = v02(); if (!mxIsBuyer(o) || !mxMember(S.user, o) || !mxCan('bom.private').ok) return ''; const ls = d.bom.filter((b) => b.buyer === o), hist = d.bomHistory.filter((h) => h.buyer === o).slice(0, 10), nm = (i) => d.ingredients.find((x) => x.id === i)?.name || i || '—'; if (!ls.length) return '';
    return `<section id="xa-bom">${v02Card(V('Correct a product BOM', '製品BOMの修正', 'Betulkan BOM produk'), `<p class="help">${V('The line keeps its ID. Applications in preparation or review that use the product go back to preparation, and filed applications get a note.', '行のIDは変わりません。この製品を使う準備中・レビュー中の申請は準備に戻り、提出済みの申請には記録が残ります。', 'ID baris dikekalkan. Permohonan yang sedang disediakan atau disemak kembali ke persediaan, dan permohonan yang difailkan menerima catatan.')}</p><div class="grid g3"><div class="field"><label for="xa-bom-line">${V('BOM line', 'BOM行', 'Baris BOM')}</label><select id="xa-bom-line">${ls.map((b) => `<option value="${esc(b.id)}">${esc(b.sku + ' · ' + nm(b.ingredient) + ' · v' + (b.version || 1))}</option>`).join('')}</select></div><div class="field"><label for="xa-bom-to">${V('Replace with', '置き換える原材料', 'Gantikan dengan')}</label><select id="xa-bom-to">${d.ingredients.filter((i) => i.buyer === o).map((i) => `<option value="${esc(i.id)}">${esc(i.name + ' · ' + i.id)}</option>`).join('')}</select></div><div class="field"><label for="xa-bom-why">${V('Reason', '理由', 'Sebab')} <span class="xa-req" aria-hidden="true">*</span></label><input id="xa-bom-why" aria-required="true"></div></div><div class="actions"><button class="btn primary" onclick="xaBomReplace()">${V('Replace ingredient', '原材料を置き換える', 'Gantikan bahan')}</button><button class="btn" onclick="xaBomRemove()">${V('Remove line', '行を削除', 'Buang baris')}</button></div>${hist.length ? `<h4>${V('BOM change history', 'BOMの変更履歴', 'Sejarah perubahan BOM')}</h4>` + table([V('When', '日時', 'Bila'), 'SKU', V('Change', '変更', 'Perubahan'), V('Reason', '理由', 'Sebab'), V('Who', '担当', 'Siapa')], hist.map((h) => [esc(h.at), esc(h.sku + ' v' + h.version), esc(nm(h.from) + (h.to ? ' → ' + nm(h.to) : ' ×')), esc(h.reason), esc(who(h.by))])) : ''}`)}</section>`;
  }

  /* ---------------------------------------------------------------- CAPA: changed content needs a new verification */
  const CAPA_F = ['rootCause', 'actionPlan', 'evidence', 'effectiveness'];
  const xaSaveCapa = saveCapa08;
  saveCapa08 = function (id) {
    const c = (D.capas || []).find((x) => x.id === id), was = c && CAPA_F.map((k) => c[k] || '').join('\u0001'), v = c?.verifiedBy, r = xaSaveCapa(id);
    if (c && v && c.status !== 'Closed' && was !== CAPA_F.map((k) => c[k] || '').join('\u0001')) { c.verifiedBy = ''; c.status = 'In progress'; (c.history = c.history || []).push({ at: rsNow(), by: S.user, event: 'VERIFICATION_CLEARED', was: v }); v02Audit('CAPA_VERIFICATION_CLEARED', id, 'Content changed after verification by ' + v); persist(); toast(V('Saved. The content changed, so QA must verify it again.', '保存しました。内容が変わったため、QAの再確認が必要です。', 'Disimpan. Kandungan berubah, jadi QA perlu mengesahkannya semula.')); render(); }
    return r;
  };
  window.xaCapaAssign = function (id) {
    const c = capaGuard(id, ['Halal Executive', 'Quality Assurance']); if (!c) return false; if (c.status === 'Closed') return deny('This CAPA is closed.', id); const o = c.org || 'BUY-A', u = val('xa-capa-owner'), due = val('xa-capa-due'); if (!mxMember(u, o)) return deny('Choose an active member of this organization.', id); if (due && !mxValidDate(due)) return deny('Enter a real date (YYYY-MM-DD).', id);
    c.owner = u; c.deadline = due; v02Audit('CAPA_ASSIGNED', id, who(u) + (due ? ', due ' + due : '')); persist(); render(); return true;
  };
  const xaModal = modal;
  modal = function () {
    const h = xaModal(), m = S.modal; if (typeof m !== 'string' || !m.startsWith('capa:')) return h; const c = (D.capas || []).find((x) => x.id === m.slice(5)); if (!c || (c.org || 'BUY-A') !== org() || c.status === 'Closed' || !['Halal Executive', 'Quality Assurance'].includes(role())) return h;
    const f = frag(h), box = f.querySelector('.cf-capa'); if (!box) return h; box.insertAdjacentHTML('afterbegin', `<div class="grid g3 xa-capa"><div class="field"><label for="xa-capa-owner">${V('Assigned to', '担当者', 'Ditugaskan kepada')}</label><select id="xa-capa-owner">${people.filter((p) => mxMember(p.id, org())).map((p) => `<option value="${esc(p.id)}" ${p.id === c.owner ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></div><div class="field"><label for="xa-capa-due">${V('Due date (YYYY-MM-DD)', '期限（YYYY-MM-DD）', 'Tarikh akhir (YYYY-MM-DD)')}</label><input id="xa-capa-due" value="${esc(mxValidDate(c.deadline) ? c.deadline : '')}"></div><div class="field"><button class="btn" onclick="xaCapaAssign('${js(c.id)}')">${V('Save assignment', '担当を保存', 'Simpan tugasan')}</button></div></div>`); return html(f);
  };

  /* ---------------------------------------------------------------- training: internal or external, provider, trainer */
  const canTrain = () => mxMember(S.user, org()) && ['Halal Executive', 'Quality Assurance', 'Restaurant HQ', 'Food Premises PIC'].includes(role());
  const xaVerifyTr = verifyTraining; verifyTraining = function (id) { if (!canTrain()) return deny('Only QA / HE (or the premises PIC / HQ) of the owning organization can verify a training record.', id); return xaVerifyTr(id); };
  const xaTrAdd = rsTrainingAdd;
  rsTrainingAdd = function () { const f = frag(xaTrAdd()), g = f.querySelector('.grid'); if (g) g.insertAdjacentHTML('beforeend', `<div class="field"><label for="xa-tr-kind">${V('Internal or external', '社内・社外', 'Dalaman atau luaran')}</label><select id="xa-tr-kind"><option value="">${V('Not recorded', '未記録', 'Tidak direkod')}</option><option value="internal">${V('Internal', '社内', 'Dalaman')}</option><option value="external">${V('External', '社外', 'Luaran')}</option></select></div><div class="field"><label for="xa-tr-provider">${V('Training provider', '研修機関', 'Penyedia latihan')}</label><input id="xa-tr-provider"></div><div class="field"><label for="xa-tr-trainer">${V('Trainer', '講師', 'Jurulatih')}</label><input id="xa-tr-trainer"></div><div class="field"><label for="xa-tr-date">${V('Training date (YYYY-MM-DD)', '実施日（YYYY-MM-DD）', 'Tarikh latihan (YYYY-MM-DD)')}</label><input id="xa-tr-date"></div><div class="field"><label for="xa-tr-ev">${V('Evidence reference', '証拠の参照番号', 'Rujukan bukti')}</label><input id="xa-tr-ev"></div><label class="check"><input type="checkbox" id="xa-tr-noexp"> ${V('The training record states no expiry', '研修記録に期限の記載がない', 'Rekod latihan tidak menyatakan tarikh luput')}</label>`); return html(f); };
  const xaAddTr = rsAddTraining;
  rsAddTraining = function () {
    const n = (D.training || []).length, x = { kind: val('xa-tr-kind'), provider: val('xa-tr-provider'), trainer: val('xa-tr-trainer'), date: val('xa-tr-date'), evidence: val('xa-tr-ev'), noExpiry: !!document.getElementById('xa-tr-noexp')?.checked };
    if (canTrain()) { if (!['', 'internal', 'external'].includes(x.kind)) return deny('Choose internal or external.', 'Training'); if (x.date && !mxValidDate(x.date)) return deny('Enter a real date (YYYY-MM-DD).', 'Training'); if (x.kind === 'external' && !x.provider) return deny('Enter the training provider for external training.', 'Training'); if (x.noExpiry && val('rs-tr-expiry')) return deny('Enter an expiry or tick that none is stated, not both.', 'Training'); }
    const r = xaAddTr(); if ((D.training || []).length > n) { Object.assign(D.training.at(-1), x); persist(); render(); } return r;
  };
  const xaTraining = training;
  training = function () { const h = xaTraining(), list = D.training || []; if (!list.length) return h; const kind = { internal: V('Internal', '社内', 'Dalaman'), external: V('External', '社外', 'Luaran') }, st = { ok: ['good', V('Counts for readiness', '準備状況に反映', 'Dikira untuk kesediaan')], expired: ['bad', V('Expired', '期限切れ', 'Tamat tempoh')], unknown: ['warn', V('Expiry unknown', '期限不明', 'Tarikh luput tidak diketahui')], unverified: ['warn', V('Not verified', '未確認', 'Belum disahkan')] }; return h + `<section id="xa-training">${v02Card(V('Training details', '研修の詳細', 'Butiran latihan'), table([V('Training', '研修', 'Latihan'), V('Type', '種別', 'Jenis'), V('Provider / trainer', '研修機関・講師', 'Penyedia / jurulatih'), V('Date', '実施日', 'Tarikh'), V('Evidence', '証拠', 'Bukti'), V('Current state', '現在の状態', 'Status semasa')], list.map((t) => { const s = st[trainOk(t)]; return [esc(t.title) + `<div class="tiny">${esc(t.person)}</div>`, kind[t.kind] || V('Not recorded', '未記録', 'Tidak direkod'), esc([t.provider, t.trainer].filter(Boolean).join(' / ') || '—'), esc(t.date || '—'), esc(t.evidence || '—'), `<span class="pill ${s[0]}">${s[1]}</span>`]; })) + cite('MPPHM 17(12), Pekeliling 1/2026'))}</section>`; };
  if (typeof screens === 'object' && screens.training) screens.training = training;

  /* ---------------------------------------------------------------- IHCS / HAS and official references */
  const SIZE = () => ({ large: [V('Large or medium', '大企業・中企業', 'Besar atau sederhana'), 'HAS', V('Halal Executive and an Internal Halal Committee; at least two Muslim employees (Malaysian citizens, permanent) on each shift', 'Halal Executiveと社内ハラール委員会。シフトごとにムスリム従業員（マレーシア国籍・正社員）2名以上', 'Eksekutif Halal dan Jawatankuasa Halal Dalaman; sekurang-kurangnya dua pekerja Muslim (warganegara, tetap) setiap syif')], small: [V('Small', '小企業', 'Kecil'), 'IHCS', V('Halal Supervisor; at least one Muslim employee (Malaysian citizen, permanent) on each shift', 'Halal Supervisor。シフトごとにムスリム従業員（マレーシア国籍・正社員）1名以上', 'Penyelia Halal; sekurang-kurangnya seorang pekerja Muslim (warganegara, tetap) setiap syif')], micro: [V('Micro', '零細企業', 'Mikro'), 'IHCS', V('At least one Muslim employee (Malaysian citizen, permanent) on each shift', 'シフトごとにムスリム従業員（マレーシア国籍・正社員）1名以上', 'Sekurang-kurangnya seorang pekerja Muslim (warganegara, tetap) setiap syif')] });
  function sizeCard() { const o = org(), s = setting(o, 'companySize') || '', can = rsCanConfigure(o), z = SIZE(), r = z[s]; return `<section id="xa-size">${v02Card(V('Which system applies', '適用するシステム', 'Sistem yang terpakai'), `<div class="field"><label for="xa-size-sel">${V('Company size, as confirmed by a person', '企業規模（人が確認したもの）', 'Saiz syarikat, seperti disahkan oleh manusia')}</label><select id="xa-size-sel" ${can ? '' : 'disabled'} onchange="xaSetSetting('companySize',this.value)"><option value="">${V('Not recorded', '未記録', 'Tidak direkod')}</option>${Object.entries(z).map(([k, v]) => `<option value="${k}" ${k === s ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></div>${r ? `<p data-xa-size="${s}"><b>${r[1]}</b> — ${r[2]}</p>` : `<p class="notice" data-xa-size="">${V('Record the company size to see which system applies. It is not guessed.', '企業規模を記録すると、適用するシステムを表示します。推測はしません。', 'Rekodkan saiz syarikat untuk melihat sistem yang terpakai. Ia tidak diteka.')}</p>`}${cite('MPPHM 18(1)(f), Manual MHMS 2020 (SC01)')}`)}</section>`; }
  const xaAssur = assurance; assurance = function () { return xaAssur() + sizeCard(); };
  const xaRegs = regulations; regulations = function () { return `<section id="xa-sources">${v02Card(V('Official references', '公式の参照情報', 'Rujukan rasmi'), `<p class="help">${V('Documents read from official copies, with their effective dates. A halal specialist must confirm how they apply to you.', '公式文書の写しを読み、適用日とともに掲載しています。自社への適用はハラール専門家の確認が必要です。', 'Dokumen dibaca daripada salinan rasmi, berserta tarikh kuat kuasa. Pakar halal perlu mengesahkan cara ia terpakai kepada anda.')} <b>${VR}</b></p>` + xaSourceTable())}</section>` + xaRegs(); };
  if (typeof screens === 'object') { if (screens.assurance) screens.assurance = assurance; if (screens.regulations) screens.regulations = regulations; }

  /* ---------------------------------------------------------------- application screen */
  const xaDetail = rsDetail;
  rsDetail = function (a) {
    if (!rsMine(a)) return v02Card(L('Applications', '申請管理'), `<p class="notice">${V('You are not assigned to the facility of this application.', 'この申請の施設の担当ではありません。', 'Anda tidak ditugaskan kepada fasiliti permohonan ini.')}</p>`);
    const f = frag(xaDetail(a)), t = S.rsTab || 'overview', map = ITEM();
    if (t === 'overview') {
      const items = new Map(rsReadiness(a).map((x) => [x.id, x]));
      f.querySelectorAll('[data-cx-ready]').forEach((li) => { const x = items.get(li.getAttribute('data-cx-ready')); if (!x) return; const [c, l] = map[xaItemState(x)]; const p = li.querySelector(':scope > .pill'); const h = `<span class="pill ${c}" data-xa-state="${xaItemState(x)}">${l}</span>`; if (p) p.outerHTML = h; else (li.querySelector('b') || li).insertAdjacentHTML('afterend', ' ' + h); });
      const na = Object.keys(AREAS).filter((k) => !rsScheme(a.scheme).items.includes(k)); if (na.length) f.querySelector('#cx-ready')?.insertAdjacentHTML('beforeend', `<p class="tiny" data-xa-na>${V('Not applicable in this scheme template', 'このスキームのテンプレートでは対象外', 'Tidak terpakai dalam templat skim ini')}: ${na.map((k) => V(...AREAS[k])).join(', ')} (${VR})</p>`);
      const card = routeCard(a), host = f.querySelector('#cx-ready'); if (card) (host || f.querySelector('.rs-body')).insertAdjacentHTML(host ? 'beforebegin' : 'beforeend', card);
      if ((a.changesAfterFiling || []).length) f.querySelector('.rs-body')?.insertAdjacentHTML('afterbegin', `<div class="notice" data-xa-after>${V('Your records changed after this application was filed. Decide what must be reported.', '提出後に記録が変更されました。報告が必要か判断してください。', 'Rekod anda berubah selepas permohonan ini difailkan. Tentukan apa yang perlu dilaporkan.')}<ul>${a.changesAfterFiling.map((c) => `<li>${esc(c.at)} · ${esc(c.what)}</li>`).join('')}</ul>${cite('MPPHM 32(1), 37(4)')}</div>`);
    }
    // The facility is chosen from the register. The earlier screen fell back to free text while the form was editable.
    if (t === 'applicant') { const i = f.querySelector('input#rs-facility'); if (i) { const s = document.createElement('select'); s.id = 'rs-facility'; if (i.disabled) s.setAttribute('disabled', ''); s.innerHTML = rsFacilities(a.buyer).filter((x) => (x.status === 'Active' && seesFac(x.id)) || x.id === a.facility).map((x) => `<option value="${esc(x.id)}" ${x.id === a.facility ? 'selected' : ''}>${esc(x.id + ' · ' + x.name)}</option>`).join(''); i.replaceWith(s); } }
    if (t === 'evidence' && canReviewDoc(a.buyer)) { const ev = new Map(rsEvidence(a).filter((r) => !r.missing).map((r) => [r.key, r])); f.querySelectorAll('[data-ev-key]').forEach((b) => { const r = ev.get(b.getAttribute('data-ev-key')); if (!r || r.date?.code !== 'unknown') return; const cell = b.closest('tr')?.children[3]; if (!cell) return; const n = v02().xaNoExpiry[rowKey(a, r)]; cell.insertAdjacentHTML('beforeend', noExp(a, r) ? `<div class="tiny">${V('No expiry stated', '期限の記載なし', 'Tiada tarikh luput dinyatakan')}: ${esc(n.reason)} · ${esc(who(n.by))}</div>` : `<div class="tiny">${V('Expiry not recorded', '期限が未記録', 'Tarikh luput belum direkod')}</div><label class="tiny" for="xa-noexp-${esc(r.key)}">${V('No expiry stated? Where did you check', '期限の記載がない場合：確認した箇所', 'Tiada tarikh luput? Di mana anda menyemak')}</label><input id="xa-noexp-${esc(r.key)}"><button class="btn small" onclick="xaNoExpirySet('${js(r.key)}')">${V('Record', '記録', 'Rekod')}</button>`); }); }
    if (t === 'review' && S.lang !== 'en') { const head = L('Blocked until readiness items are done: ', '準備項目の完了が必要: '), b = rsBlockers(a); f.querySelectorAll('.rs-body p.tiny').forEach((p) => { if (b.length && p.textContent.startsWith(head)) p.textContent = head + b.map((x) => L(x.en, x.ja)).join(S.lang === 'ja' ? '、' : '; '); }); }
    if (t === 'review') { const c = a.internalStage === 'In internal review' && rsCanDecide(a); if (c && !c.ok) f.querySelectorAll('.rs-body p.tiny').forEach((p) => { if (p.textContent === c.why) p.textContent = tr(c.why); }); }
    return html(f);
  };

  /* ---------------------------------------------------------------- records screen */
  const xaStudio2 = v02studio; v02studio = function () { const h = xaStudio2(); return v02().tab === 'records' && v06AllowedTab('records') ? h.replace(/<\/main>\s*$/, '') + bomCard() : h; };
  if (typeof screens === 'object') screens.v02studio = v02studio;

  /* ---------------------------------------------------------------- unsaved edits */
  let dirty = null;
  document.addEventListener('input', (e) => { const f = e.target.closest?.('.rs-app .rs-body'); if (!f || !/^rs-(name|facility|resp|f-|d-)/.test(e.target.id || '')) return; dirty = { app: S.rsApp }; if (!f.querySelector('#xa-dirty')) { const n = document.createElement('span'); n.id = 'xa-dirty'; n.className = 'tiny'; n.setAttribute('role', 'status'); n.textContent = V('Not saved yet', '未保存', 'Belum disimpan'); const b = f.querySelector('button[onclick^="rsSave("]'); (b || f).insertAdjacentElement(b ? 'afterend' : 'beforeend', n); } });
  document.addEventListener('click', (e) => {
    if (!dirty) return; const b = e.target.closest?.('button,a[href]'); if (!b || !document.querySelector('.rs-app .rs-body #xa-dirty') || b.closest('.rs-body')) { if (!document.querySelector('#xa-dirty')) dirty = null; return; } if (!b.closest('aside, .mx-reqtabs, .rs-app')) return;
    e.preventDefault(); e.stopPropagation(); let bar = document.getElementById('xa-ask'); if (!bar) { bar = document.createElement('div'); bar.id = 'xa-ask'; bar.className = 'notice'; bar.setAttribute('role', 'alertdialog'); bar.setAttribute('aria-label', V('Unsaved changes', '未保存の変更', 'Perubahan belum disimpan')); document.querySelector('.rs-app .rs-body').prepend(bar); }
    bar.textContent = V('You have changes that are not saved. ', '保存していない変更があります。', 'Anda mempunyai perubahan yang belum disimpan. '); const add = (label, cls, fn) => { const x = document.createElement('button'); x.className = 'btn small ' + cls; x.type = 'button'; x.textContent = label; x.onclick = fn; bar.append(' ', x); return x; };
    add(V('Save and continue', '保存して続ける', 'Simpan dan teruskan'), 'primary', () => { const id = dirty.app; dirty = null; rsSave(id); go(); }).focus(); add(V('Discard', '破棄', 'Buang'), '', () => { dirty = null; go(); }); const act = b.getAttribute('onclick'); function go() { const same = act && [...document.querySelectorAll('button')].find((y) => y.getAttribute('onclick') === act); if (same) same.click(); else render(); }
  }, true);
  window.addEventListener('beforeunload', (e) => { if (dirty && document.getElementById('xa-dirty')) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------------------------------------------------------------- the browser could not save */
  window.xaPersistFail = function () { if (document.getElementById('xa-persist')) return; const b = document.createElement('div'); b.id = 'xa-persist'; b.setAttribute('role', 'alert'); b.textContent = V('This browser could not save your last change. Free some storage or export your records before you close this page.', '直前の変更をブラウザに保存できませんでした。ページを閉じる前に、空き容量を増やすか記録を書き出してください。', 'Pelayar ini tidak dapat menyimpan perubahan terakhir. Kosongkan storan atau eksport rekod sebelum menutup halaman ini.'); document.body.appendChild(b); };
  window.xaPersistOk = function () { document.getElementById('xa-persist')?.remove(); };

  /* ---------------------------------------------------------------- generic English words in Japanese and Malay screens */
  const SKIP = 'script,style,code,textarea,input,[data-no-tr]';
  function translate(root) {
    if (S.lang === 'en' || !root) return; root.querySelectorAll('option:not([value])').forEach((o) => o.setAttribute('value', o.textContent));
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
    for (const n of nodes) { const raw = n.nodeValue, s = raw.trim(); if (!s || !/[A-Za-z]/.test(s) || n.parentElement?.closest(SKIP)) continue; const t = tr(s); if (t !== s) n.nodeValue = raw.replace(s, () => t); }
  }
  window.xaTranslate = translate;
  const xaRender = render; render = function (...a) { const r = xaRender.apply(this, a); try { translate(document.getElementById('app')); } catch (e) { console.warn('translate', e); } return r; };
  window.__xaReady = true;
})();
