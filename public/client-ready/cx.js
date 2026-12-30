/* MERANTI client-ready experience layer: MERANTI platform Ver 2.2 candidate (PM master 2026-12-23).
 * External same-origin script loaded after client-ready/cr.js and before `meranti-init`, so no new inline
 * code and no new CSP exception. Every change is listed in docs/client-ready-experience/02_ISSUE_REGISTER.md.
 *
 * Boundaries kept here:
 *  - No change to MX_MATRIX, review predicates, state machines, grant scope or approval rules. The readiness
 *    checklist calls the existing rsReadiness() unchanged, and only links each open item to its existing tab.
 *  - The Assistant chooser only routes to the three existing Retrieve paths. Opening it creates no workflow.
 *  - Data scoping (PM-205) moves legacy checklist answers to their owning organization (BUY-A, the organization
 *    that already owns the Ver 0.7.2 records) without deleting the original values, and scopes the committee,
 *    member and export views to the active organization.
 * Synthetic data only. This is a browser simulation, not server-side security. */
(function () {
  'use strict';
  const T = (en, ja) => L(en, ja);
  const esc = (v) => X(v);
  const frag = (html) => { const t = document.createElement('template'); t.innerHTML = html; return t.content; };
  const html = (f) => { const d = document.createElement('div'); d.appendChild(f); return d.innerHTML; };
  const LEGACY = typeof RS_LEGACY_ORG !== 'undefined' ? RS_LEGACY_ORG : 'BUY-A';

  /* ================================================================ PM-205 scoped data */
  const CX_CHECK_ITEMS = [['Company registration and licence', '会社登録・営業許可'], ['Supplier certificates and expiry', '供給業者証明書・期限'], ['Personnel training evidence', '従業員研修証跡'], ['IHCS / HAS controls', 'IHCS / HAS管理'], ['Audit findings and CAPA closure', '監査指摘とCAPA完了']];
  // Schema-versioned, idempotent: the legacy single-company answers (D.reviews['check-N']) belong to the
  // organization that owns the other Ver 0.7.2 records. They are copied once; the originals are kept untouched
  // as the recovery snapshot. Other organizations start empty (no fabricated answers).
  function cxMigrate(d) {
    if (!d || d.cxScope === 1) return d;
    d.cxChecklist = d.cxChecklist || {};
    const legacy = {}; let n = 0;
    for (let i = 0; i < CX_CHECK_ITEMS.length; i++) { const k = 'check-' + i; if (D.reviews && Object.prototype.hasOwnProperty.call(D.reviews, k)) { legacy[k] = { value: !!D.reviews[k], by: 'legacy', at: 'before migration' }; n++; } }
    if (n && !d.cxChecklist[LEGACY]) d.cxChecklist[LEGACY] = legacy;
    d.cxMigrations = d.cxMigrations || [];
    d.cxMigrations.push({ id: 'cx-scope-1', at: new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Kuala_Lumpur' }), moved: n, from: 'D.reviews (single-company checklist answers)', owner: LEGACY, rule: 'Owner = organization that owns the Ver 0.7.2 records (RS_LEGACY_ORG); original values kept' });
    d.cxScope = 1;
    return d;
  }
  const cxV02 = v02; v02 = function () { return cxMigrate(cxV02()); };
  window.cxMigrate = cxMigrate;

  function cxOrgMember(org) { return !!S.user && org && org !== 'PLATFORM' && mxMember(S.user, org); }
  function cxChecklistOf(org) { return (v02().cxChecklist || {})[org] || {}; }
  window.cxChecklistOf = cxChecklistOf;
  window.cxCheck = function (i, on) {
    const d = v02(), org = d.activeOrg, key = 'check-' + i;
    if (!cxOrgMember(org)) return v02Fail('Only an active member of this organization can change its checklist.', 'CHK-' + (i + 1));
    if (!(i >= 0 && i < CX_CHECK_ITEMS.length)) return v02Fail('Unknown checklist item.', 'CHK');
    const L1 = (d.cxChecklist[org] = d.cxChecklist[org] || {});
    L1[key] = { value: !!on, by: S.user, role: me().role, at: new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Kuala_Lumpur' }) };
    v02Audit('CHECKLIST_ITEM_REVIEWED', 'CHK-' + (i + 1), CX_CHECK_ITEMS[i][0] + ' → ' + (on ? 'checked' : 'unchecked') + ' (' + org + ')');
    persist(); render();
  };
  checklists = function () {
    const org = v02().activeOrg, ans = cxChecklistOf(org), can = cxOrgMember(org), o = v02Org(org);
    return head('Checklists', 'チェックリスト', 'Compliance rules determine requirements; people confirm evidence.', '規制要件はルールで判定し、証跡は担当者が確認します。') + sectionCard(L('Review checklist', '確認チェックリスト') + ' · ' + esc(o?.name || org),
      `<p class="tiny">${T('Answers belong to this organization only. The item list is a shared read-only template.', '回答はこの組織だけのものです。項目の一覧は共通の参照用テンプレートです。')}</p>` +
      CX_CHECK_ITEMS.map((x, i) => { const a = ans['check-' + i]; return `<label class="check"><input type="checkbox" data-cx-check="${i}" ${a?.value ? 'checked' : ''} ${can ? '' : 'disabled'} onchange="cxCheck(${i},this.checked)">${L(x[0], x[1])}${a && a.by !== 'legacy' ? ` <span class="tiny">${esc(person(a.by)?.name || a.by)} · ${esc(a.at)}</span>` : ''}</label>`; }).join('') +
      (can ? '' : `<p class="tiny cx-reason">${T('View only: you are not an active member of this organization.', '閲覧のみ：この組織の有効なメンバーではありません。')}</p>`));
  };
  function cxMembers(org) { return (mxT().memberships || []).filter((m) => m.organizationId === org && m.status === 'active').map((m) => ({ ...(person(m.userId) || { id: m.userId, name: m.userId, initial: '?' }), role: m.role || person(m.userId)?.role })); }
  window.cxMembers = cxMembers;
  committee = function () {
    const org = v02().activeOrg, mem = cxMembers(org);
    return head('Halal committee', 'ハラール委員会', 'People hold accountability for halal control and audit closure.', 'ハラール管理と監査是正の責任は人が負います。') +
      `<p class="tiny">${T('Shows the active members of this organization only.', 'この組織の有効なメンバーのみを表示します。')} ${esc(v02Org(org)?.name || org)}</p>` +
      (mem.length ? `<div class="grid g3">${mem.map((p) => `<div class="card"><div class="avatar">${esc(p.initial || '?')}</div><h2 style="margin-top:15px">${esc(p.name)}</h2><p class="sub">${esc(p.role)}</p><span class="pill good">${L('Demo team member', 'デモ用担当者')}</span></div>`).join('')}</div>` : `<p class="tiny">${T('No active members.', '有効なメンバーはいません。')}</p>`);
  };
  users = function () {
    const org = v02().activeOrg, mem = cxMembers(org);
    return head('Users & roles', 'ユーザー・権限', 'Demonstration role-based actions and handoffs.', '役割別の操作・承認権限を模擬します。') + sectionCard(L('Demo access matrix', 'デモ権限表'), table([L('Member', 'メンバー'), L('Role', '役割'), L('Review evidence', '書類確認'), L('Close CAPA', 'CAPA完了'), L('Approve filing', '申請承認')], mem.map((p) => [esc(p.name), esc(p.role), ['Halal Executive', 'Quality Assurance'].includes(p.role) ? '✓' : '—', p.role === 'Halal Executive' ? '✓' : '—', p.role === 'Halal Executive' ? '✓' : '—'])) + `<div class="notice">${L('In this standalone prototype roles are enforced in UI logic only, not by secure server authorization.', 'このデモの権限は画面の動作制御のみです。本番のサーバー側アクセス制御ではありません。')}</div>`);
  };
  // Exports read the same scoped source as the screens: the active organization's canonical records only.
  function cxExportRows(key) {
    const d = v02(), org = d.activeOrg;
    if (!cxOrgMember(org)) return null;
    if (key === 'applications') return d.applications.filter((a) => a.buyer === org).map((a) => ({ id: a.id, name: a.name, type: a.type, scheme: a.scheme, facility: a.facility, version: a.version, internalStage: a.internalStage, externalStatus: a.externalStatus, organization: a.buyer }));
    if (key === 'ingredients') return d.ingredients.filter((i) => i.buyer === org).map((i) => ({ id: i.id, name: i.name, status: i.status, source: i.source, organization: i.buyer }));
    if (key === 'capas') return (D.capas || []).filter((c) => (c.org || LEGACY) === org);
    if (key === 'auditLog') return (d.audit || []).filter((e) => e.org === org);
    return [];
  }
  window.cxExportRows = cxExportRows;
  window.cxExport = function (key) {
    const rows = cxExportRows(key);
    if (!rows) return v02Fail('Only an active member of this organization can export its records.', 'Export');
    const headers = [...new Set(rows.flatMap((x) => Object.keys(x)))];
    const csv = [headers, ...rows.map((r) => headers.map((k) => (typeof r[k] === 'object' ? JSON.stringify(r[k]) : r[k] ?? '')))].map((r) => r.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(',')).join('\r\n');
    const a = document.createElement('a'), url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }));
    a.href = url; a.download = 'meranti-' + v02().activeOrg + '-' + key + '-synthetic.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    v02Audit('EXPORTED', key, rows.length + ' row(s) of ' + v02().activeOrg + ' (synthetic)');
    persist();
  };
  reports = function () {
    return head('Reports', 'レポート', 'Export demo registers and audit history as CSV.', '架空の台帳と操作履歴をCSVで出力できます。') + `<div class="grid g3">${[['Applications', '申請台帳', 'applications'], ['Ingredients', '原材料台帳', 'ingredients'], ['CAPA', 'CAPA記録', 'capas'], ['Audit log', '操作履歴', 'auditLog']].map((x) => { const n = (cxExportRows(x[2]) || []).length; return `<div class="card"><h2>${L(x[0], x[1])}</h2><p class="help">${T('Synthetic records of this organization', 'この組織の架空データ')} · <span data-cx-count="${x[2]}">${n}</span></p>${button(L('Export CSV ↓', 'CSVを出力 ↓'), `cxExport('${x[2]}')`, 'primary')}</div>`; }).join('')}</div>`;
  };
  rsLegacyNote = function () {
    return `<p class="tiny rs-legacy">${T('Restored from the earlier Halal OS (Ver 0.7.2 base). CAPA, training and checklist answers, the committee and member lists and report exports are scoped to the active organization. Regulatory references and the IHCS / HAS draft templates are shared, read-only training content.', '以前のHalal OS（Ver 0.7.2）から復元。CAPA・研修・チェックリストの回答、委員会とメンバー一覧、レポート出力は現在の組織に限定されます。規制参照とIHCS / HASの下書きテンプレートは共通の閲覧専用の訓練用コンテンツです。')}</p>`;
  };

  /* ================================================================ PM-201 Assistant */
  const CX_STEPS = {
    retrieve: [['Choose source', '取込元の選択'], ['Select record', '記録の選択'], ['Preview', 'プレビュー'], ['Match', '照合'], ['Human review', '人による確認'], ['Controlled import', '管理された取込'], ['Complete', '完了']],
    renew: [['Baseline', '基準の選択'], ['Compare', '比較'], ['Review changes', '変更の確認'], ['Renewal draft', '更新ドラフト'], ['Approve & submit', '承認・提出']],
    apply: [['Scope', '範囲'], ['Records', '記録の選択'], ['Check & create', '確認・作成'], ['Form mapping', 'フォーム対応'], ['Approve & submit', '承認・提出']],
    sync: [['System & scope', 'システム・範囲'], ['Review discrepancies', '差異の確認'], ['Report', 'レポート']],
  };
  function cxStepsOf(kind) { if (kind === 'import' && typeof HDI_STEPS !== 'undefined') return HDI_STEPS; if (kind === 'connector' && typeof CN_STEPS !== 'undefined') return CN_STEPS; return CX_STEPS[kind] || null; }
  function cxStepLabel(s) {
    const steps = cxStepsOf(s.kind), n = Number(s.step) || 0;
    if (!steps || !steps[n - 1]) return { name: T('Step not mapped', '未対応の手順') + ' (' + n + ')', of: '' };
    return { name: L(steps[n - 1][0], steps[n - 1][1]), of: T('Step', '手順') + ' ' + n + ' / ' + steps.length };
  }
  // Derived from the workflow's own data; nothing is guessed. 'review' = a QA/HE decision is pending.
  function cxResumeState(s) {
    const rv = asReviewer();
    let pending = 0;
    if ((s.kind === 'retrieve' || s.kind === 'import') && s.data.items) pending = asOpenItems(s).length;
    if (s.kind === 'renew') pending = (s.data.rows || []).filter((r) => (typeof AS_ACTION !== 'undefined' ? AS_ACTION : []).includes(r.change) && !r.reviewed).length;
    if (s.kind === 'sync' && s.data.jobId) { const j = asJob(s.data.jobId); if (j) pending = asCounts(j).open; }
    if (pending) return rv ? { code: 'review', text: T('Needs your review', 'あなたの確認が必要') + ' · ' + pending } : { code: 'waiting', text: T('Waiting for QA / Halal Executive', 'QA・Halal Executiveの確認待ち') + ' · ' + pending };
    return { code: 'progress', text: T('In progress', '進行中') };
  }
  function cxRecordOf(s) { return s.data.appId || s.data.ref || s.data.baseId || s.data.jobId || ''; }
  window.cxResumeRows = function () {
    const org = asOrg();
    return asStore().sessions.filter((s) => s.org === org && s.status === 'In progress').map((s) => ({ id: s.id, kind: s.kind, step: cxStepLabel(s), state: cxResumeState(s), record: cxRecordOf(s), updated: s.updated }));
  };
  function cxKindName(k) { const f = (typeof AS_FLOWS !== 'undefined' ? AS_FLOWS : []).find((x) => x[0] === k); if (f) return L(f[1], f[2]); return { import: T('Historical import', '過去申請の取込'), connector: T('Browser connector', 'ブラウザコネクタ') }[k] || k; }
  function cxResumeCard() {
    const rows = window.cxResumeRows().sort((a, b) => ({ review: 0, waiting: 1, progress: 2 }[a.state.code] - { review: 0, waiting: 1, progress: 2 }[b.state.code]));
    if (!rows.length) return `<p class="tiny">${L('Nothing in progress. Start one of the four workflows above.', '進行中の作業はありません。上の4つから開始してください。')}</p>`;
    return `<ul class="cx-resume" aria-label="${T('Workflows in progress', '進行中のワークフロー')}">${rows.map((r) => `<li class="cx-resume-row cx-${r.state.code}" data-cx-session="${esc(r.id)}"><div class="cx-resume-main"><b>${esc(cxKindName(r.kind))}</b> <span class="tiny">${esc(r.id)}${r.record ? ' · ' + esc(r.record) : ''}</span><div><span class="cx-step">${esc(r.step.name)}</span> <span class="tiny">${esc(r.step.of)}</span></div><div class="tiny"><span class="pill ${r.state.code === 'review' ? 'warn' : r.state.code === 'waiting' ? 'info' : ''}">${esc(r.state.text)}</span> · ${T('Updated', '更新')} ${esc(r.updated)}</div></div><button class="btn small ${r.state.code === 'review' ? 'primary' : ''}" aria-label="${L('Resume', '再開')} ${esc(r.id)}" onclick="asOpen('${esc(r.kind)}','${esc(r.id)}')">${L('Resume', '再開')}</button></li>`).join('')}</ul>`;
  }
  const CX_ROUTES = [
    { id: 'record', en: 'Retrieve an existing (simulated) previous record', ja: '既存の（模擬）過去記録を取り込む', den: 'Pick a record from MERANTI, a fictional archive or the simulated MYeHALAL source, compare it with your records and review it.', dja: 'MERANTI・架空の保管庫・模擬MYeHALALから記録を選び、自社の記録と照合して確認します。', go: "cxChoose('record')", ok: () => asPrep(), why: 'Your role cannot prepare applications.' },
    { id: 'docs', en: 'Import Historical Application from Documents', ja: '書類から過去申請を取り込む', den: 'Upload the files of one earlier application (CSV, XLSX, text PDF, MERANTI JSON). Values are read by real parsers and reviewed by a person.', dja: '過去の1申請分のファイル（CSV・XLSX・テキストPDF・MERANTI JSON）を読み込み、実際のパーサーで抽出して人が確認します。', go: "cxChoose('docs')", ok: () => (typeof hdiCanImport === 'function' ? hdiCanImport() : false), why: 'Your role cannot import historical applications (Halal Executive, QA or R&D).' },
    { id: 'file', en: 'Import a local file (standard import)', ja: 'ローカルファイルを取り込む（通常の取込）', den: 'Use the ordinary Data Management import for master-data rows (suppliers, ingredients, products). It does not create a historical application.', dja: '通常のデータ管理の取込でマスターデータ行（サプライヤー・原材料・製品）を取り込みます。過去申請は作成しません。', go: "cxChoose('file')", ok: () => asPrep(), why: 'Your role cannot prepare applications.' },
  ];
  window.cxOpenChooser = function () { S.cxChooser = true; render(); (document.querySelector('#cx-chooser [data-cx-route]:not([disabled])') || document.querySelector('#cx-chooser [data-cx-cancel]'))?.focus(); };
  window.cxCloseChooser = function () { if (!S.cxChooser) return; S.cxChooser = false; render(); document.getElementById('cx-retrieve-start')?.focus(); };
  window.cxChoose = function (route) {
    S.cxChooser = false;
    if (route === 'record') return asStart('retrieve');
    if (route === 'docs') return hdiStart();
    if (route === 'file') return asStart('file');
  };
  function cxChooser() {
    return `<div class="cx-backdrop" onclick="if(event.target===this)cxCloseChooser()"><div id="cx-chooser" class="cx-dialog" role="dialog" aria-modal="true" aria-labelledby="cx-ch-h"><h2 id="cx-ch-h">${T('How do you want to bring in a past application?', '過去の申請をどの方法で取り込みますか？')}</h2><p class="tiny">${T('Choosing a method starts that workflow. Opening this window changes nothing.', '方法を選ぶとそのワークフローが始まります。この画面を開くだけでは何も変わりません。')}</p><div class="cx-routes">${CX_ROUTES.map((r) => { const ok = r.ok(); return `<div class="cx-route"><button class="btn ${r.id === 'record' ? 'primary' : ''}" data-cx-route="${r.id}" onclick="${r.go}" ${ok ? '' : 'disabled aria-describedby="cx-why-' + r.id + '"'}>${L(r.en, r.ja)}</button><p class="tiny">${L(r.den, r.dja)}</p>${ok ? '' : `<p class="tiny cx-reason" id="cx-why-${r.id}">${esc(r.why)}</p>`}</div>`; }).join('')}</div><div class="actions"><button class="btn" data-cx-cancel onclick="cxCloseChooser()">${L('Cancel', 'キャンセル')}</button></div><p class="tiny">${T('Simulated and fictional sources only. Rule-based; no AI model; nothing is sent to an external system.', '模擬・架空の取込元のみ。ルールベースでAIモデルは使わず、外部システムへは何も送信しません。')}</p></div></div>`;
  }
  document.addEventListener('keydown', (e) => {
    if (!S.cxChooser) return;
    if (e.key === 'Escape') { e.preventDefault(); window.cxCloseChooser(); return; }
    if (e.key === 'Tab') { const box = document.getElementById('cx-chooser'); if (!box) return; const f = [...box.querySelectorAll('button:not([disabled])')]; if (!f.length) return; const first = f[0], last = f[f.length - 1]; if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } else if (!box.contains(document.activeElement)) { e.preventDefault(); first.focus(); } }
  });
  const cxAsHome = asHome;
  asHome = function () {
    const f = frag(cxAsHome());
    for (const card of f.querySelectorAll('.as-card')) {
      const acts = card.querySelector('.actions'); if (!acts) continue;
      if (acts.querySelector('[onclick*="asStart(\'retrieve\')"]')) {
        acts.innerHTML = `<button id="cx-retrieve-start" class="btn primary" aria-haspopup="dialog" onclick="cxOpenChooser()">${L('Start', '開始')} ${L('Retrieve', '過去申請の取込')}</button>`;
        card.querySelector('h2')?.insertAdjacentHTML('afterend', `<p class="cx-outcome">${T('Bring in past applications', '過去の申請を取り込む')}</p>`);
        acts.insertAdjacentHTML('beforebegin', `<p class="tiny cx-methods">${T('Three methods', '3つの方法')}: ${T('existing record', '既存の記録')} · ${L('Import Historical Application from Documents', '書類から過去申請を取り込む')} · ${T('local file (standard import)', 'ローカルファイル（通常の取込）')}</p>`);
      } else {
        const k = (acts.querySelector('[onclick*="asStart("]')?.getAttribute('onclick') || '').match(/asStart\('(\w+)'\)/)?.[1];
        const out = { renew: T('Prepare a renewal from existing records', '既存の記録から更新を準備する'), apply: T('Prepare a new application', '新しい申請を準備する'), sync: T('Compare MERANTI with simulated external records', 'MERANTIと模擬の外部記録を比較する') }[k];
        if (out) card.querySelector('h2')?.insertAdjacentHTML('afterend', `<p class="cx-outcome">${out}</p>`);
        // exactly one visually primary start action per card
        acts.querySelectorAll('.btn.primary').forEach((b, i) => { if (i > 0) b.classList.remove('primary'); });
      }
    }
    const cont = [...f.querySelectorAll('.card')].find((c) => c.querySelector('h2')?.textContent.trim() === L('Continue your work', '作業を続ける'));
    if (cont) { const h = cont.querySelector('h2'); while (h.nextSibling) h.nextSibling.remove(); h.insertAdjacentHTML('afterend', cxResumeCard()); cont.id = 'cx-continue'; }
    return html(f) + (S.cxChooser ? cxChooser() : '');
  };
  // leaving the Assistant closes the chooser without any mutation
  const cxGo = window.v06Navigate; if (typeof cxGo === 'function') v06Navigate = function (...a) { S.cxChooser = false; return cxGo.apply(this, a); };

  /* ================================================================ PM-202 actionable readiness */
  function cxReadyTarget(x, a) {
    const id = x.id;
    if (id === 'applicant') return { tab: 'applicant', focus: '' };
    if (id === 'facility') return { tab: 'applicant', focus: 'rs-facility' };
    if (id === 'responsible') return { tab: 'applicant', focus: 'rs-resp' };
    if (['products', 'ingredients', 'myhi'].includes(id)) return a.scheme === 'PM' && id === 'products' ? { tab: 'declarations', focus: 'rs-f-menuItems' } : { tab: 'products', focus: '' };
    if (id === 'evidence' || id === 'evidenceReviewed') return { tab: 'evidence', focus: '', who: id === 'evidenceReviewed' ? 'review' : '' };
    if (id === 'training') return { nav: 'training' };
    if (id.startsWith('f:')) return { tab: 'declarations', focus: 'rs-f-' + id.slice(2) };
    if (id.startsWith('d:')) return { tab: 'declarations', focus: 'rs-d-' + id.slice(2) };
    if (id === 'brandSep') return { tab: 'declarations', focus: 'rs-f-brandOwner' };
    if (id === 'versions') return { tab: 'review', focus: '' };
    if (id === 'impact') { const open = (a.impactIds || []).find((i) => (v02().impacts.find((x) => x.id === i) || {}).status !== 'Closed'); return { nav: 'auditboard', impact: open || '' }; }
    return null;
  }
  const CX_TABS = { overview: ['Overview', '概要'], applicant: ['Applicant & facility', '申請者・施設'], products: ['Products & ingredients', '製品・原材料'], evidence: ['Evidence', '証拠'], declarations: ['Declarations', '申告事項'], review: ['Review & approval', 'レビュー・承認'], package: ['Package & handoff', 'パッケージ・引継ぎ'], history: ['History', '履歴'] };
  function cxNavName(t) { if (t.nav === 'training') return T('Training', '研修'); if (t.nav === 'auditboard') return T('Audit & CAPA', '監査・CAPA'); return L(...CX_TABS[t.tab]); }
  window.cxGoReady = function (appId, itemId) {
    const a = rsApp(appId); if (!a) return;
    const x = rsReadiness(a).find((r) => r.id === itemId), t = x && cxReadyTarget(x, a); if (!t) return;
    if (t.nav) { S.cxFrom = { app: appId, item: itemId, label: x.en }; if (t.impact) S.asImpactFocus = t.impact; return v06Navigate(t.nav); }
    S.rsApp = appId; S.rsTab = t.tab; S.cxFrom = { app: appId, item: itemId, label: x.en }; render();
    const el = t.focus && document.getElementById(t.focus); const tgt = el || document.querySelector('.rs-body'); if (!tgt) return; tgt.scrollIntoView({ block: 'center' }); if (el) { el.classList.add('cx-target'); el.focus(); }
  };
  window.cxBackToReadiness = function () { const f = S.cxFrom; S.cxFrom = null; if (f?.app) { S.rsApp = f.app; S.rsTab = 'overview'; if (v02().tab !== 'apps') return v06Navigate('apps'); } render(); setTimeout(() => document.getElementById('cx-ready')?.scrollIntoView({ block: 'start' }), 0); };
  function cxWho(x, t, a) {
    if (t?.who === 'review') return asReviewer() || ['Halal Executive', 'Quality Assurance'].includes(me().role) ? { you: true, text: T('You can review this', 'あなたが確認できます') } : { you: false, text: T('Reviewed by: Quality Assurance or Halal Executive', '確認者：QAまたはHalal Executive') };
    if (t?.nav === 'training') return { you: null, text: T('Recorded and verified in Training', '研修画面で記録・確認') };
    if (t?.nav === 'auditboard') return { you: ['Halal Executive', 'Quality Assurance'].includes(me().role) && mxMember(S.user, a.buyer), text: T('Quality Assurance verifies, then the Halal Executive closes', 'QAが確認し、Halal Executiveがクローズ') };
    if (x.id === 'versions') return { you: null, text: T('Re-review by the configured approvers', '設定された承認者による再確認') };
    if (rsCanPrepare(a)) return { you: true, text: T('You can fix this', 'あなたが対応できます') };
    return { you: false, text: T('Prepared by: ', '担当：') + RS_PREP_ROLES.filter((r) => mxMember(S.user, a.buyer) || true).slice(0, 3).join(' / ') };
  }
  window.cxReadyModel = function (a) {
    const r = rsReadiness(a);
    return r.map((x) => { const t = x.ok ? null : cxReadyTarget(x, a); return { id: x.id, ok: x.ok, en: x.en, fix: x.fix, vr: x.vr, target: t, tab: t?.tab || t?.nav || '', who: x.ok ? null : cxWho(x, t, a) }; });
  };
  function cxReadyHtml(a) {
    const m = window.cxReadyModel(a), open = m.filter((x) => !x.ok), done = m.filter((x) => x.ok), first = open.find((x) => x.target);
    const label = (x) => { const r = rsReadiness(a).find((y) => y.id === x.id); return L(r.en, r.ja); };
    const row = (x) => `<li class="cx-ready-item" data-cx-ready="${esc(x.id)}"><div><b>${label(x)}</b>${x.vr ? ` <span class="tiny">(${RS_VR})</span>` : ''}<div class="tiny">${T('Missing', '不足')}: ${x.fix ? esc(x.fix) : T('Complete the related item above first', '先に上の関連項目を完了してください')}</div><div class="tiny">${esc(x.who?.text || '')}</div></div>${x.target ? `<button class="btn small" aria-label="${T('Go to', '移動')}: ${cxNavName(x.target)} — ${label(x)}" onclick="cxGoReady('${esc(a.id)}','${esc(x.id)}')">${T('Go to', '移動')}: ${cxNavName(x.target)}</button>` : `<span class="tiny">${T('No linked screen: ', '関連画面なし：')}${esc(x.fix || '')}</span>`}</li>`;
    return `<section id="cx-ready" aria-labelledby="cx-ready-h"><h3 id="cx-ready-h">${L('Readiness', '準備状況')} · ${done.length} / ${m.length}</h3><div class="cx-ready-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${m.length}" aria-valuenow="${done.length}" aria-label="${T('Internal readiness items completed', '完了した社内準備項目')}"><span style="width:${m.length ? Math.round((done.length / m.length) * 100) : 0}%"></span></div>
      ${first ? `<div class="cx-next" role="note"><b>${T('Next action', '次の操作')}:</b> ${label(first)} — ${esc(first.fix || '')} <button class="btn primary small" onclick="cxGoReady('${esc(a.id)}','${esc(first.id)}')">${T('Go to', '移動')}: ${cxNavName(first.target)}</button></div>` : open.length ? '' : `<p class="tiny">${T('All internal readiness items are complete. This is not authority acceptance.', '社内の準備項目はすべて完了しました。当局の受理ではありません。')}</p>`}
      ${open.length ? `<h4>${T('Action required', '対応が必要')} (${open.length})</h4><ul class="cx-ready-list">${open.map(row).join('')}</ul>` : ''}
      <details class="cx-ready-done"><summary>${T('Completed', '完了')} (${done.length})</summary><ul class="cx-ready-list">${done.map((x) => `<li class="cx-ready-item ok" data-cx-ready="${esc(x.id)}"><span class="pill good">${L('Done', '完了')}</span> ${label(x)}</li>`).join('')}</ul></details></section>`;
  }
  const cxDetail = rsDetail;
  rsDetail = function (a) {
    let h = cxDetail(a);
    const t = S.rsTab || 'overview';
    if (t === 'overview') h = h.replace(/<h3>[^<]*· \d+ \/ \d+<\/h3><ul class="rs-ready">[\s\S]*?<\/ul>/, cxReadyHtml(a));
    else if (S.cxFrom && S.cxFrom.app === a.id) {
      const n = rsReadiness(a), ok = n.filter((x) => x.ok).length, it = n.find((x) => x.id === S.cxFrom.item);
      h = h.replace('<div class="rs-body">', `<div class="notice cx-from" role="status">${T('Opened from the readiness item', '準備項目から開きました')}: <b>${it ? L(it.en, it.ja) : esc(S.cxFrom.label)}</b> · ${it ? (it.ok ? `<span class="pill good">${L('Done', '完了')}</span>` : `<span class="pill warn">${L('Open', '未完了')}</span>`) : ''} · ${L('Readiness', '準備状況')} ${ok} / ${n.length} <button class="btn small" onclick="cxBackToReadiness()">← ${T('Back to readiness', '準備状況に戻る')}</button></div><div class="rs-body">`);
    }
    return h;
  };
  // leaving the application drops the return link (it never mutates anything)
  const cxRender = render; render = function (...a) { if (S.cxFrom && S.rsApp !== S.cxFrom.app && !['training', 'auditboard', 'certificates', 'records'].includes(v02().tab)) S.cxFrom = null; return cxRender.apply(this, a); };

  // On a screen outside the application (Training, Audit & CAPA) keep a way back to the readiness item.
  const cxStudio = v02studio;
  v02studio = function () {
    const h = cxStudio(), f = S.cxFrom, t = v02().tab;
    if (!f || !['training', 'auditboard'].includes(t)) return h;
    const a = rsApp(f.app); if (!a || a.buyer !== v02().activeOrg) return h;
    const n = rsReadiness(a), it = n.find((x) => x.id === f.item);
    return `<div class="notice cx-from" role="status">${T('Opened from the readiness item', '準備項目から開きました')}: <b>${it ? L(it.en, it.ja) : esc(f.label)}</b> (${esc(a.id)}) · ${L('Readiness', '準備状況')} ${n.filter((x) => x.ok).length} / ${n.length} <button class="btn small" onclick="cxBackToReadiness()">← ${T('Back to readiness', '準備状況に戻る')}</button></div>` + h;
  };
  if (typeof screens !== 'undefined') screens.v02studio = v02studio;

  /* ================================================================ PM-207 brand */
  // Tanggam logo files, used as supplied and never redrawn. Source and sign-off status: docs/client-ready-experience.
  const CX_LOGO = '/brand/MERANTI_horizontal_fullcolour.svg', CX_SYMBOL = '/brand/MERANTI_symbol_fullcolour.svg';
  function cxBrand() {
    const b = document.querySelector('.ml-brand[data-brand-placeholder]');
    if (b) { b.removeAttribute('data-brand-placeholder'); b.setAttribute('data-brand', 'tanggam'); b.removeAttribute('title'); const w = b.querySelector('.ml-wordmark'); if (w) w.outerHTML = `<img class="cx-logo" src="${CX_LOGO}" alt="MERANTI" width="140" height="21">`; const sh = b.querySelector('.ml-wordmark-short'); if (sh) sh.outerHTML = `<img class="cx-symbol ml-wordmark-short" src="${CX_SYMBOL}" alt="" aria-hidden="true" width="26" height="19">`; }
    const lg = document.querySelector('.login-brand-large .ml-wordmark-lg');
    if (lg) lg.outerHTML = `<img class="cx-logo cx-logo-lg" src="${CX_LOGO}" alt="MERANTI" width="220" height="33" data-brand="tanggam">`;
    document.querySelectorAll('.reg-logo').forEach((r) => { const t = r.firstChild; if (t && t.nodeType === 3 && t.nodeValue.trim() === 'MERANTI') { const i = document.createElement('img'); i.className = 'cx-logo'; i.src = CX_LOGO; i.alt = 'MERANTI'; i.width = 140; i.height = 21; i.setAttribute('data-brand', 'tanggam'); r.replaceChild(i, t); r.classList.add('cx-reg-logo'); } });
  }
  window.cxBrand = cxBrand;
  const cxRenderB = render; render = function (...a) { const r = cxRenderB.apply(this, a); try { cxBrand(); } catch (e) { /* presentation only */ } return r; };
  (function () { const l = document.createElement('link'); l.rel = 'icon'; l.type = 'image/svg+xml'; l.href = '/brand/MERANTI_symbol-small-master_fullcolour.svg'; document.head.appendChild(l); })();

  /* ================================================================ PM-203 HDI exception-first review */
  const CX_HDI_FILTERS = [['action', 'Needs a decision', '判断が必要'], ['Conflict', 'Conflict', '矛盾'], ['Missing', 'Missing', '欠落'], ['Expired', 'Expired', '期限切れ'], ['Exact Match', 'Exact match', '完全一致'], ['all', 'All records', 'すべて']];
  function cxHdiMatches(i, f) { if (f === 'all') return true; if (f === 'action') return !!i.needsReview && !i.decision; return i.hdiStatus === f; }
  window.cxHdiCounts = function (s) { const it = s.data.items || [], c = {}; for (const [k] of CX_HDI_FILTERS) c[k] = it.filter((i) => cxHdiMatches(i, k)).length; return c; };
  window.cxHdiFilter = function (sid, f) { S.cxHdi = S.cxHdi || {}; S.cxHdi[sid] = f; render(); document.querySelector(`[data-cx-hdi="${f}"]`)?.focus(); };
  if (typeof hdiMatchView === 'function') {
    const cxHdiBase = hdiMatchView;
    hdiMatchView = function (s, can, rv) {
      const full = cxHdiBase(s, can, rv), all = s.data.items || [], counts = window.cxHdiCounts(s);
      const want = (S.cxHdi || {})[s.id] || (counts.action ? 'action' : 'all'), f = CX_HDI_FILTERS.some((x) => x[0] === want) ? want : 'all';
      const bar = `<div class="cx-hdi-bar" role="group" aria-label="${T('Filter review items', '確認項目の絞り込み')}">${CX_HDI_FILTERS.map(([k, en, ja]) => `<button class="btn small ${k === f ? 'active' : ''}" aria-pressed="${k === f}" data-cx-hdi="${k}" onclick="cxHdiFilter('${esc(s.id)}','${k}')">${L(en, ja)} <span class="e2-tag">${counts[k]}</span></button>`).join('')}</div><p class="tiny cx-hdi-note">${T('One record can appear under several filters (for example expired and needing a decision), so the counts are not added up. Filtering never changes a decision.', '1件が複数の絞り込みに該当することがあるため（例：期限切れかつ判断が必要）、件数は合計しません。絞り込みで判断は変わりません。')} ${T('Decisions still required', '残りの必須判断')}: <b data-cx-open>${counts.action}</b> / ${all.length}</p>`;
      if (f === 'all') return full.replace('<div class="hdi-table">', bar + '<div class="hdi-table">');
      const sub = all.filter((i) => cxHdiMatches(i, f));
      s.data.items = sub; let part; try { part = cxHdiBase(s, can, rv); } finally { s.data.items = all; }
      const cut = (h) => { const i0 = h.indexOf('<div class="hdi-table">'); if (i0 < 0) return null; let i1 = h.indexOf('<p class="notice">', i0); const i2 = h.lastIndexOf('<div class="actions">'); if (i1 < 0 || (i2 > i0 && i2 < i1)) i1 = i2; return [i0, i1]; };
      const a = cut(full), b = cut(part); if (!a || !b) return full;
      const tbl = sub.length ? part.slice(b[0], b[1]) : `<div class="hdi-table"><p class="tiny">${T('No records in this filter.', 'この絞り込みに該当する記録はありません。')} <button class="btn small" onclick="cxHdiFilter('${esc(s.id)}','all')">${T('Show all records', 'すべて表示')}</button></p></div>`;
      return full.slice(0, a[0]) + bar + tbl + full.slice(a[1]);
    };
  }

  /* ================================================================ PM-208 dashboard and Connect */
  const cxDash = mxDashboard;
  mxDashboard = function () {
    const out = cxDash(), top = mxTodayPriority(); const f = frag(out);
    if (top) {
      const work = f.querySelector('#mx-work-h')?.closest('section');
      const first = work?.querySelector('.mx-bucket');
      const dup = first && [...first.querySelectorAll('.mx-item')].find((el) => el.querySelector('.mx-itembtn b')?.textContent === top.title);
      if (dup) { dup.classList.add('cx-dup'); dup.setAttribute('data-cx-task', top.id); dup.innerHTML = `<span class="tiny">↑ ${L("Today's priority", '今日の最優先')}: ${esc(top.title)}</span>`; }
    }
    f.querySelectorAll('.mx-bucket').forEach((b) => { if (!b.querySelector('.mx-item')) b.classList.add('cx-empty'); });
    return html(f);
  };
  const cxReq = mxRequestDetail;
  mxRequestDetail = function () {
    const h = cxReq(); const r = v02Req(); if (!h || !r) return h;
    const org = v02().activeOrg, resp = mxResponsible(r), next = mxNextAction(r), mine = resp.role === me().role && resp.org === org && mxMember(S.user, org), bl = mxRequestBlockers(r).filter((b) => !['Supplier review pending', 'Permission not granted'].includes(b.key)) /* these two mean: waiting for the supplier */, closed = ['Closed', 'Superseded'].includes(r.status);
    const who = esc(resp.role) + (resp.org ? ' · ' + esc(v02Org(resp.org)?.name || resp.org) : '');
    const pos = closed ? `<span class="pill good">${T('Completed — no action needed', '完了 — 対応は不要です')}</span>` : mine ? `<span class="pill warn">${T('You can act now', 'あなたが対応できます')}</span> ${esc(next[0])}` : bl.length ? `<span class="pill bad">${T('Blocked', '停止中')}</span> ${esc(bl[0].why)}` : `<span class="pill info">${T('Waiting for', '待機中：')} ${who}</span> ${T('You can view this request; the next action belongs to them.', 'この依頼は閲覧できます。次の操作は相手側の担当です。')}`;
    return h.replace('<div class="mx-current">', `<div class="cx-position" role="status" data-cx-pos="${closed ? 'done' : mine ? 'mine' : bl.length ? 'blocked' : 'waiting'}">${pos}</div><div class="mx-current">`);
  };

  /* ================================================================ i18n (draft BM, native review pending) */
  Object.assign(MS_DICT, {
    'Bring in past applications': 'Bawa masuk permohonan lepas', 'Prepare a renewal from existing records': 'Sediakan pembaharuan daripada rekod sedia ada', 'Prepare a new application': 'Sediakan permohonan baharu', 'Compare MERANTI with simulated external records': 'Bandingkan MERANTI dengan rekod luaran simulasi',
    'How do you want to bring in a past application?': 'Bagaimana anda mahu membawa masuk permohonan lepas?', 'Choosing a method starts that workflow. Opening this window changes nothing.': 'Memilih kaedah memulakan aliran kerja itu. Membuka tetingkap ini tidak mengubah apa-apa.',
    'Retrieve an existing (simulated) previous record': 'Dapatkan rekod lepas sedia ada (simulasi)', 'Three methods': 'Tiga kaedah', 'existing record': 'rekod sedia ada', 'local file (standard import)': 'fail tempatan (import biasa)', 'Import a local file (standard import)': 'Import fail tempatan (import biasa)',
    'Pick a record from MERANTI, a fictional archive or the simulated MYeHALAL source, compare it with your records and review it.': 'Pilih rekod daripada MERANTI, arkib rekaan atau sumber MYeHALAL simulasi, bandingkan dengan rekod anda dan semak.',
    'Upload the files of one earlier application (CSV, XLSX, text PDF, MERANTI JSON). Values are read by real parsers and reviewed by a person.': 'Muat naik fail satu permohonan terdahulu (CSV, XLSX, PDF teks, JSON MERANTI). Nilai dibaca oleh penghurai sebenar dan disemak oleh seseorang.',
    'Use the ordinary Data Management import for master-data rows (suppliers, ingredients, products). It does not create a historical application.': 'Gunakan import Pengurusan Data biasa untuk baris data induk (pembekal, bahan, produk). Ia tidak mencipta permohonan lepas.',
    'Simulated and fictional sources only. Rule-based; no AI model; nothing is sent to an external system.': 'Sumber simulasi dan rekaan sahaja. Berasaskan peraturan; tiada model AI; tiada apa-apa dihantar ke sistem luaran.',
    'Your role cannot prepare applications.': 'Peranan anda tidak boleh menyediakan permohonan.', 'Your role cannot import historical applications (Halal Executive, QA or R&D).': 'Peranan anda tidak boleh mengimport permohonan lepas (Eksekutif Halal, QA atau R&D).',
    'Workflows in progress': 'Aliran kerja sedang berjalan', 'Needs your review': 'Perlu semakan anda', 'Waiting for QA / Halal Executive': 'Menunggu QA / Eksekutif Halal', 'Updated': 'Dikemas kini', 'Step': 'Langkah', 'Step not mapped': 'Langkah tidak dipetakan', 'Historical import': 'Import sejarah', 'Browser connector': 'Penyambung pelayar',
    'Next action': 'Tindakan seterusnya', 'Go to': 'Pergi ke', 'Missing': 'Tiada', 'Action required': 'Tindakan diperlukan', 'You can fix this': 'Anda boleh membetulkan ini', 'You can review this': 'Anda boleh menyemak ini', 'Reviewed by: Quality Assurance or Halal Executive': 'Disemak oleh: Jaminan Kualiti atau Eksekutif Halal', 'Recorded and verified in Training': 'Direkod dan disahkan dalam Latihan', 'Re-review by the configured approvers': 'Semakan semula oleh pelulus yang ditetapkan', 'Prepared by: ': 'Disediakan oleh: ', 'No linked screen: ': 'Tiada skrin berkaitan: ', 'Training': 'Latihan', 'Audit & CAPA': 'Audit & CAPA', 'Quality Assurance verifies, then the Halal Executive closes': 'Jaminan Kualiti mengesahkan, kemudian Eksekutif Halal menutup', 'Complete the related item above first': 'Lengkapkan item berkaitan di atas dahulu',
    'All internal readiness items are complete. This is not authority acceptance.': 'Semua item kesediaan dalaman lengkap. Ini bukan penerimaan pihak berkuasa.', 'Internal readiness items completed': 'Item kesediaan dalaman selesai', 'Opened from the readiness item': 'Dibuka daripada item kesediaan', 'Back to readiness': 'Kembali ke kesediaan',
    'Filter review items': 'Tapis item semakan', 'Needs a decision': 'Perlu keputusan', 'Conflict': 'Percanggahan', 'Expired': 'Tamat tempoh', 'Exact match': 'Padanan tepat', 'All records': 'Semua rekod', 'No records in this filter.': 'Tiada rekod dalam tapisan ini.', 'Show all records': 'Tunjukkan semua rekod', 'Decisions still required': 'Keputusan yang masih diperlukan',
    'One record can appear under several filters (for example expired and needing a decision), so the counts are not added up. Filtering never changes a decision.': 'Satu rekod boleh muncul di bawah beberapa tapisan (contohnya tamat tempoh dan perlu keputusan), jadi bilangan tidak dijumlahkan. Penapisan tidak pernah mengubah keputusan.',
    'Completed — no action needed': 'Selesai — tiada tindakan diperlukan', 'You can act now': 'Anda boleh bertindak sekarang', 'Blocked': 'Disekat', 'Waiting for': 'Menunggu', 'You can view this request; the next action belongs to them.': 'Anda boleh melihat permintaan ini; tindakan seterusnya milik mereka.',
    'Answers belong to this organization only. The item list is a shared read-only template.': 'Jawapan milik organisasi ini sahaja. Senarai item ialah templat kongsi baca sahaja.', 'View only: you are not an active member of this organization.': 'Lihat sahaja: anda bukan ahli aktif organisasi ini.', 'Shows the active members of this organization only.': 'Menunjukkan ahli aktif organisasi ini sahaja.', 'No active members.': 'Tiada ahli aktif.', 'Synthetic records of this organization': 'Rekod sintetik organisasi ini',
    'Restored from the earlier Halal OS (Ver 0.7.2 base). CAPA, training and checklist answers, the committee and member lists and report exports are scoped to the active organization. Regulatory references and the IHCS / HAS draft templates are shared, read-only training content.': 'Dipulihkan daripada Halal OS terdahulu (asas Ver 0.7.2). Jawapan CAPA, latihan dan senarai semak, senarai jawatankuasa dan ahli serta eksport laporan terhad kepada organisasi aktif. Rujukan peraturan dan templat draf IHCS / HAS ialah kandungan latihan kongsi baca sahaja.',
  });
})();
