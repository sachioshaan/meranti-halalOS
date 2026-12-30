// Onboarding Studio v0.1 UI. Renders from state; every action goes through the
// domain service (which re-checks the policy), never straight into state.
import * as S from '../core/service.js';
import { allow, orgsForUser, roleOf } from '../core/policy.js';
import { escapeHtml as h } from '../core/util.js';
import { ingestFile } from '../core/importers.js';
import { buildXlsx } from '../core/xlsx.js';
import { load, save, reset as resetStore } from '../core/storage.js';
import { SAMPLE_CSV, SAMPLE_CSV_NAME, SAMPLE_XLSX_NAME, SAMPLE_XLSX_SHEETS, SAMPLE_PDFS } from '../core/fixtures.js';
import { FIELDS_OF, CANONICAL_FIELDS } from '../core/mapping.js';
import { makeT } from './i18n.js';

const UI_KEY = 'meranti.onboardingStudio.v0_1.ui';
const SCREENS = ['UI-01', 'UI-02', 'UI-03', 'UI-04', 'UI-05', 'UI-06', 'UI-07', 'UI-08'];
let st = load();
let ui = Object.assign({ screen: 'UI-01', userId: 'u_admin', orgId: 'org_a', lang: 'en', jobId: null, filter: 'open', editing: null, flash: null, resetArmed: false }, safeParse(localStorage.getItem(UI_KEY)));
let t = makeT(ui.lang);

function safeParse(s) { try { return JSON.parse(s) || {}; } catch { return {}; } }
const ctx = () => ({ userId: ui.userId, orgId: ui.orgId, correlationId: `ui-${Date.now().toString(36)}` });
const can = (action, orgId = ui.orgId) => allow(st, { userId: ui.userId, orgId }, action, { organizationId: orgId }).ok;
const persist = () => { save(st); localStorage.setItem(UI_KEY, JSON.stringify({ ...ui, flash: null, editing: null, resetArmed: false })); };
const inflateRaw = async (bytes) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
const $ = (id) => document.getElementById(id);
const val = (id) => ($(id)?.value ?? '').trim();
const chip = (s) => `<span class="chip s-${h(s)}">${h(t.status(s))}</span>`;
const btn = (act, label, { cls = '', action = null, data = {}, disabled = false, title = '' } = {}) => {
  const denied = action && !can(action);
  const dis = disabled || denied;
  const ttl = denied ? `${t('denied')} (${t.role(roleOf(st, ui.userId, ui.orgId) || '—')})` : title;
  return `<button class="btn ${cls}" data-act="${h(act)}" ${Object.entries(data).map(([k, v]) => `data-${k}="${h(v)}"`).join(' ')} ${dis ? 'disabled' : ''} ${ttl ? `title="${h(ttl)}"` : ''}>${h(label)}</button>`;
};
const orgJobs = () => st.importJobs.filter((j) => j.organizationId === ui.orgId);
const orgRecs = () => st.stagedRecords.filter((r) => r.organizationId === ui.orgId);
const recsOfJob = (id) => st.stagedRecords.filter((r) => r.jobId === id);

function flash(res, okMsg) {
  if (res && res.ok === false) ui.flash = { kind: 'err', text: t.error(res), detail: res.dependents ? res.nextSteps : res.job?.errors?.map((e) => `${e.code}${e.line ? ` (line ${e.line})` : ''}: ${e.detail}`) };
  else ui.flash = { kind: 'ok', text: okMsg || t('saved') };
}
function act(fn, okMsg) { const r = fn(); flash(r, okMsg); persist(); render(); return r; }

// ---------- guidance ----------
function guide() {
  const p = S.progressSummary(st, ui.orgId);
  const role = roleOf(st, ui.userId, ui.orgId);
  const ja = t.lang === 'ja';
  const g = (screen, next, why, fix, need) => ({ screen, next, why, fix: need && role !== need ? `${fix} ${ja ? `（${t.role(need)} に切り替えてください）` : `(switch to ${t.role(need)})`}` : fix });
  const open = p.needsCorrection + p.needsReview + p.qaVerified + p.heApproved + p.openTasks + p.parsedAwaitingMapping + p.failedJobs;
  let r;
  if (!role) r = g(ui.screen, ja ? '所属している組織を選ぶ' : 'Pick an organisation you belong to', ja ? 'この利用者はこの組織のメンバーではありません' : 'This user is not a member of this organisation', ja ? '上の切替で別の利用者か組織を選びます' : 'Use the switcher above');
  else if (!p.orgConfirmed || !p.facilityConfirmed) r = g('UI-01', ja ? '会社と施設を確定する' : 'Confirm company and facility', ja ? '会社または施設が下書きのままです' : 'Company or facility is still a draft', ja ? '必須項目を入力し「確定」を押す' : 'Fill the required fields and press Confirm', 'org_admin');
  else if (!p.scopeApproved) r = g('UI-02', ja ? '移行スコープを決めて承認する' : 'Define and approve the migration scope', ja ? 'スコープが未承認です' : 'Scope not approved', ja ? '保管元とデータ種類を選び、Org Adminが承認' : 'Choose sources and data kinds; Org Admin approves', 'org_admin');
  else if (!p.jobs) r = g('UI-03', ja ? 'ファイル・PDFサンプル・手入力で取り込む' : 'Import a file, a PDF sample, or enter data manually', ja ? '取込ジョブがまだありません' : 'No import job yet', ja ? '「内蔵サンプルCSVを取り込む」が最短です' : '"Import built-in sample CSV" is the quickest start', 'procurement');
  else if (p.parsedAwaitingMapping) r = g('UI-04', ja ? '項目マッピングを確定する' : 'Confirm the field mapping', ja ? `${p.parsedAwaitingMapping}件のジョブがマッピング待ち` : `${p.parsedAwaitingMapping} job(s) wait for mapping`, ja ? '列と項目の対応を確認して確定' : 'Check the column mapping and confirm', 'procurement');
  else if (p.needsCorrection) r = g('UI-05', ja ? 'データの誤りを修正する' : 'Correct data errors', ja ? `${p.needsCorrection}件が要修正（必須欠落・日付・SKUなど）` : `${p.needsCorrection} record(s) need correction`, ja ? '原本と見比べて「修正」、不要なら「却下」' : 'Compare with the source and Edit, or Reject', 'procurement');
  else if (p.needsReview) r = g('UI-05', ja ? '重複・期限切れなどを判断しQA検証する' : 'Decide duplicates/expiry and QA-verify', ja ? `${p.needsReview}件がQAの判断待ち` : `${p.needsReview} record(s) wait for QA`, ja ? '各検出事項で「判断」し「QA検証」' : 'Resolve each issue, then QA verify', 'qa');
  else if (p.qaVerified) r = g('UI-07', ja ? 'HEが公開を承認する' : 'HE approves for publishing', ja ? `${p.qaVerified}件がHE承認待ち` : `${p.qaVerified} record(s) wait for HE`, ja ? '差分を確認して「HE承認」' : 'Review the diff and approve', 'he');
  else if (p.heApproved) r = g('UI-07', ja ? '公開（Publish）する' : 'Publish', ja ? `${p.heApproved}件が公開待ち` : `${p.heApproved} record(s) ready to publish`, ja ? '「公開」を押す。依存先が未公開のものは保留されます' : 'Press Publish; records with unpublished dependencies are held', 'he');
  else if (p.openTasks && !p.activated) r = g('UI-07', ja ? '最初のタスク（期限確認）を完了する' : 'Complete the first task (expiry check)', ja ? 'タスクを完了するまで有効化されません' : 'Not activated until the task is done', ja ? '各証明書の期限を確認してチェックし「完了」' : 'Check each certificate expiry and Complete', 'he');
  else if (p.activated) r = g('UI-08', ja ? '再取込・訂正・取消を試す' : 'Try re-import, corrections and reversal', ja ? '—' : '—', ja ? '移行コンソールから操作できます' : 'Use the Migration Console');
  else r = g('UI-05', '—', '—', '—');
  return { ...r, open, p };
}

// ---------- shell ----------
function render() {
  t = makeT(ui.lang);
  document.documentElement.lang = ui.lang;
  const gd = guide();
  const orgs = orgsForUser(st, ui.userId);
  const role = roleOf(st, ui.userId, ui.orgId);
  const counts = navCounts();
  $('app').innerHTML = `
  <div class="banner" role="note"><strong>${h(t('banner'))}</strong><span>${h(t('bannerSub'))}</span></div>
  <header class="top">
    <div class="brand">MERANTI <span>${h(t('title'))}</span> <em>${h(t('version'))}</em></div>
    <div class="sim">
      <label>${h(t('operator'))}
        <select id="persona">${st.users.map((u) => `<option value="${h(u.id)}" ${u.id === ui.userId ? 'selected' : ''}>${h(u.name)}</option>`).join('')}</select></label>
      <label>${h(t('org'))}
        <select id="orgsel">${(orgs.length ? orgs : [{ id: ui.orgId, legalName: '—' }]).map((o) => `<option value="${h(o.id)}" ${o.id === ui.orgId ? 'selected' : ''}>${h(o.legalName)}</option>`).join('')}</select></label>
      <span class="role">${h(t('yourRole'))}: <b>${h(role ? t.role(role) : '—')}</b></span>
      <select id="lang" aria-label="Language"><option value="ja" ${ui.lang === 'ja' ? 'selected' : ''}>日本語</option><option value="en" ${ui.lang === 'en' ? 'selected' : ''}>English</option><option value="ms" ${ui.lang === 'ms' ? 'selected' : ''}>Bahasa Melayu (P1, EN fallback)</option></select>
      ${btn('reset', ui.resetArmed ? t('resetConfirm') : t('reset'), { cls: ui.resetArmed ? 'danger' : 'ghost' })}
    </div>
  </header>
  <div class="layout">
    <nav class="side">${SCREENS.map((s, i) => `<a href="#${s}" class="${ui.screen === s ? 'on' : ''} ${gd.screen === s ? 'next' : ''}" data-act="nav" data-s="${s}"><span class="n">${i + 1}</span><span>${h(t(`nav.${s}`))}</span>${counts[s] ? `<span class="badge">${counts[s]}</span>` : ''}</a>`).join('')}
      <div class="act-state ${gd.p.activated ? 'on' : ''}">${h(gd.p.activated ? t('activated') : t('notActivated'))}</div>
    </nav>
    <main>
      <section class="guide">
        <div><small>${h(t('where'))}</small><b>${h(t(`nav.${ui.screen}`))}</b></div>
        <div><small>${h(t('next'))}</small><b>${h(gd.next)}</b> ${gd.screen !== ui.screen ? btn('nav', `→ ${t(`nav.${gd.screen}`)}`, { cls: 'link', data: { s: gd.screen } }) : ''}</div>
        <div><small>${h(t('open'))}</small><b>${gd.open}</b></div>
        <div><small>${h(t('why'))}</small><span>${h(gd.why)}</span></div>
        <div><small>${h(t('fix'))}</small><span>${h(gd.fix)}</span></div>
      </section>
      ${ui.flash ? `<div class="flash ${ui.flash.kind}" role="status">${h(ui.flash.text)}${ui.flash.detail?.length ? `<ul>${ui.flash.detail.map((d) => `<li>${h(d)}</li>`).join('')}</ul>` : ''}</div>` : ''}
      <h1>${h(t(`nav.${ui.screen}`))} <small>${ui.screen}</small></h1>
      ${role ? SCREEN_RENDER[ui.screen]() : `<p class="muted">${h(t.error({ code: allow(st, ctx(), 'org.read').code, reason: allow(st, ctx(), 'org.read').reason }))}</p>`}
    </main>
  </div>
  <footer>MERANTI Onboarding Studio v0.1 · ${h(st.fixtureVersion)} · ${h(S.SCHEMA_VERSION)} · ${h(t('banner'))}</footer>`;
}

function navCounts() {
  const p = S.progressSummary(st, ui.orgId);
  return { 'UI-04': p.parsedAwaitingMapping, 'UI-05': p.needsCorrection + p.needsReview, 'UI-07': p.qaVerified + p.heApproved + p.openTasks, 'UI-08': p.failedJobs };
}

// ---------- UI-01 ----------
function screen01() {
  const org = st.organizations.find((o) => o.id === ui.orgId);
  const facs = st.facilities.filter((f) => f.organizationId === ui.orgId);
  const s = st.sessions.find((x) => x.organizationId === ui.orgId);
  const ed = can('org.update');
  const cats = ['food_manufacturer', 'food_beverage', 'cosmetics', 'pharma', 'logistics', 'food_premises', 'oem'];
  return `
  <p class="muted">${h(t('resumeNote'))} ${s?.updatedAt ? `${h(t('lastSaved'))}: ${h(t.date(s.updatedAt))}` : ''}</p>
  <div class="card"><h2>${h(t('org'))} ${chip(org.status)}</h2>
    <div class="grid2">
      <label>${h(t('legalName'))} *<input id="o_name" value="${h(org.legalName)}" ${ed ? '' : 'disabled'} maxlength="200"></label>
      <label>${h(t('category'))} *<select id="o_cat" ${ed ? '' : 'disabled'}><option value=""></option>${cats.map((c) => `<option ${org.businessCategory === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
      <label>${h(t('contact'))} *<input id="o_contact" value="${h(org.contactName)}" ${ed ? '' : 'disabled'} maxlength="200"></label>
      <label>${h(t('language'))}<select id="o_lang" ${ed ? '' : 'disabled'}>${['en', 'ja', 'ms'].map((l) => `<option ${org.language === l ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    </div>
    <div class="row">${btn('org-save', t('save'), { action: 'org.update' })}${btn('org-confirm', t('confirm'), { cls: 'primary', action: 'org.update' })}</div>
  </div>
  <div class="card"><h2>${h(t('facilities'))}</h2>
    ${facs.map((f) => `<div class="fac"><div class="grid3">
      <label>${h(t('facName'))} *<input id="f_name_${h(f.id)}" value="${h(f.name)}" ${ed ? '' : 'disabled'}></label>
      <label>${h(t('facType'))} *<select id="f_type_${h(f.id)}" ${ed ? '' : 'disabled'}>${['manufacturing_plant', 'warehouse', 'central_kitchen', 'outlet'].map((x) => `<option ${f.type === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label>${h(t('address'))} *<input id="f_addr_${h(f.id)}" value="${h(f.address)}" ${ed ? '' : 'disabled'}></label></div>
      <div class="row">${chip(f.status)} ${btn('fac-save', t('save'), { action: 'facility.update', data: { id: f.id } })}${btn('fac-confirm', t('confirm'), { cls: 'primary', action: 'facility.update', data: { id: f.id } })}</div></div>`).join('')}
    ${btn('fac-add', t('addFacility'), { action: 'facility.update', cls: 'ghost' })}
  </div>`;
}

// ---------- UI-02 ----------
function screen02() {
  const s = st.sessions.find((x) => x.organizationId === ui.orgId);
  const sc = s.scope || s.draft.scope || {};
  const ed = can('scope.draft');
  const cb = (name, v, checked, label) => `<label class="cb"><input type="checkbox" name="${name}" value="${h(v)}" ${checked ? 'checked' : ''} ${ed ? '' : 'disabled'}> ${label}</label>`;
  const srcLabel = { local_upload: 'Local upload (CSV/XLSX)', google_drive_simulated: `Google Drive <span class="sim-tag">${h(t('simulated'))}</span>`, dropbox_simulated: `Dropbox <span class="sim-tag">${h(t('simulated'))}</span>`, manual_entry: h(t('manual')) };
  return `
  <div class="card"><h2>${h(t('sources'))} ${chip(s.scopeStatus === 'none' ? 'draft' : s.scopeStatus)}</h2>
    <div class="cbs">${S.CONNECTORS.map((c) => cb('src', c, sc.sources?.includes(c), srcLabel[c])).join('')}</div>
    <p class="note">${h(t('simulatedNote'))}</p>
    <h3>${h(t('kinds'))}</h3>
    <div class="cbs">${S.DATA_KINDS.map((k) => cb('kind', k, sc.kinds?.includes(k), h(k.replace(/_/g, ' ')))).join('')}</div>
    <div class="grid3">
      <label>${h(t('owners'))}<input id="sc_owners" value="${h(sc.owners || '')}" ${ed ? '' : 'disabled'}></label>
      <label>${h(t('range'))}<input id="sc_range" value="${h(sc.range || '')}" ${ed ? '' : 'disabled'}></label>
      <label>${h(t('firstScope'))}<input id="sc_first" value="${h(sc.firstScope || '')}" ${ed ? '' : 'disabled'}></label>
    </div>
    <div class="row">${btn('scope-save', t('save'), { action: 'scope.draft' })}${btn('scope-approve', t('approveScope'), { cls: 'primary', action: 'scope.approve', disabled: !s.scope })}</div>
  </div>
  <div class="card"><h2>Google Drive / Dropbox <span class="sim-tag">${h(t('simulated'))}</span></h2>
    <p class="note">${h(t('simulatedNote'))}</p>
    <div class="row"><select id="conn_provider"><option value="google_drive">Google Drive (simulated)</option><option value="dropbox">Dropbox (simulated)</option></select>
    <input id="conn_folder" value="/Halal Certificates (demo)"><label class="cb"><input type="checkbox" id="conn_fail" checked> ${h(t('simulateFail'))}</label>
    ${btn('conn-sync', t('simulateSync'), { action: 'job.create' })}</div>
  </div>`;
}

// ---------- UI-03 ----------
function screen03() {
  const jobs = orgJobs();
  const ed = can('job.create');
  return `
  <div class="card"><h2>${h(t('upload'))}</h2>
    <p class="note">${h(t('uploadHint'))}</p>
    <div class="row"><input type="file" id="file" accept=".csv,.xlsx" ${ed ? '' : 'disabled'}>
      ${btn('sample-csv', t('useSample'), { cls: 'primary', action: 'job.create' })}
      ${btn('dl-csv', t('dlCsv'), { cls: 'ghost' })}${btn('dl-xlsx', t('dlXlsx'), { cls: 'ghost' })}</div>
    <div class="row"><label>${h(t('reimportOf'))}<select id="reimp"><option value=""></option>${jobs.filter((j) => j.sourceType !== 'manual').map((j) => `<option value="${h(j.id)}">${h(j.id)} · ${h(j.fileName)}</option>`).join('')}</select></label>
      <label>${h(t('reimportReason'))}<input id="reimp_reason"></label></div>
  </div>
  <div class="card"><h2>${h(t('pdfSamples'))} <span class="sim-tag">${h(t('simulated'))}</span></h2>
    <p class="note">${h(t('pdfNote'))}</p>
    <div class="row"><select id="pdfsel">${SAMPLE_PDFS.map((p) => `<option value="${h(p.id)}">${h(p.fileName)}</option>`).join('')}</select>${btn('pdf-run', t('runExtract'), { action: 'job.create' })}</div>
  </div>
  <div class="card"><h2>${h(t('manual'))}</h2>
    <div class="row"><label>${h(t('entityType'))}<select id="man_type">${Object.keys(FIELDS_OF).map((k) => `<option ${ui.manType === k ? 'selected' : ''}>${k}</option>`).join('')}</select></label></div>
    <div class="grid3">${FIELDS_OF[ui.manType || 'supplier'].map((f) => `<label>${h(f)}<input id="man_${f}" placeholder="${f.startsWith('valid') ? 'YYYY-MM-DD' : ''}"></label>`).join('')}</div>
    ${btn('man-add', t('addManual'), { action: 'job.create' })}
  </div>
  ${jobsTable(jobs)}`;
}

function jobsTable(jobs) {
  if (!jobs.length) return `<p class="muted">${h(t('noJobs'))}</p>`;
  return `<div class="card"><h2>${h(t('jobs'))}</h2><table><thead><tr><th>ID</th><th>Source</th><th>File</th><th>${h(t('status'))}</th><th>Parser</th><th>Rows</th><th>Records</th><th>Errors / warnings</th><th></th></tr></thead><tbody>
  ${jobs.slice().reverse().map((j) => {
    const recs = recsOfJob(j.id);
    const by = recs.reduce((m, r) => ((m[r.status] = (m[r.status] || 0) + 1), m), {});
    return `<tr><td>${h(j.id)}</td><td>${h(j.sourceType)}</td><td>${h(j.fileName)}${j.reimportOf ? `<br><small>re-import of ${h(j.reimportOf)}: ${h(j.reimportReason)}</small>` : ''}</td><td>${chip(j.status)}</td><td><small>${h(j.parserVersion)}</small></td>
    <td>${st.sourceRecords.filter((s) => s.jobId === j.id).length}</td><td><small>${Object.entries(by).map(([k, v]) => `${h(t.status(k))}: ${v}`).join('<br>')}</small></td>
    <td><small>${[...(j.errors || []).map((e) => `❌ ${e.code}${e.line ? ` L${e.line}` : ''}: ${e.detail}`), ...(j.warnings || []).map((w) => `⚠ ${w.code}: ${w.detail}`)].map(h).join('<br>')}</small></td>
    <td>${btn('open-job', t('go'), { cls: 'link', data: { id: j.id } })}</td></tr>`;
  }).join('')}</tbody></table></div>`;
}

// ---------- UI-04 ----------
function jobPicker(filter = () => true) {
  const jobs = orgJobs().filter(filter);
  if (!jobs.length) return { html: `<p class="muted">${h(t('noJobs'))}</p>`, job: null };
  if (!jobs.some((j) => j.id === ui.jobId)) ui.jobId = jobs[jobs.length - 1].id;
  const job = jobs.find((j) => j.id === ui.jobId);
  return { job, html: `<div class="row"><label>${h(t('selectJob'))} <select id="jobsel">${jobs.map((j) => `<option value="${h(j.id)}" ${j.id === ui.jobId ? 'selected' : ''}>${h(j.id)} · ${h(j.fileName)} · ${h(t.status(j.status))}</option>`).join('')}</select></label></div>` };
}

function screen04() {
  const { html, job } = jobPicker((j) => !['failed', 'cancelled'].includes(j.status) && j.sourceType !== 'connector_simulated');
  if (!job) return html;
  let body = '';
  if (job.status === 'parsed') {
    const opts = (cur) => `<option value="">${h(t('unmapped'))}</option>${Object.keys(CANONICAL_FIELDS).map((f) => `<option ${cur === f ? 'selected' : ''}>${f}</option>`).join('')}`;
    const sample = st.sourceRecords.find((s) => s.jobId === job.id);
    body = `<div class="card"><h2>${h(t('mapping'))}</h2><p class="note">Document type: <b>Ingredient &amp; certificate register</b> (classified from headers). ${job.sheetName ? `Sheet: <b>${h(job.sheetName)}</b>` : ''}</p>
      <table><thead><tr><th>${h(t('sourceHeader'))}</th><th>Example (row 2)</th><th>${h(t('target'))}</th></tr></thead><tbody>
      ${job.header.map((hd, i) => `<tr><td>${h(hd)}</td><td><small>${h(sample?.raw[hd] ?? '')}</small></td><td><select class="mapsel" data-h="${h(hd)}" id="map_${i}">${opts(job.mapping[hd])}</select></td></tr>`).join('')}
      </tbody></table>${btn('map-confirm', t('confirmMapping'), { cls: 'primary', action: 'job.confirm_mapping' })}</div>`;
  } else {
    const recs = recsOfJob(job.id);
    const pages = job.sourceType === 'pdf_sample' ? st.sourceRecords.filter((s) => s.jobId === job.id) : [];
    body = `${pages.length ? `<div class="card"><h2>${h(t('original'))}</h2>${pages.map((p) => `<h4>${h(p.rowOrPage)}</h4><pre class="src">${h(p.raw.text)}</pre>`).join('')}</div>` : ''}
    <div class="card"><h2>${recs.length} staged records <small class="muted">(not approved)</small></h2>
    <table><thead><tr><th>ID</th><th>Type</th><th>${h(t('field'))} / ${h(t('value'))} / ${h(t('source'))}</th><th>${h(t('method'))}</th><th>${h(t('status'))}</th></tr></thead><tbody>
    ${recs.map((r) => `<tr><td>${h(r.id)}<br><small>v${r.version}</small></td><td>${h(r.entityType)}</td><td>${fieldTable(r)}</td><td><small>${h(r.provenance.method)}</small>${Object.keys(r.provenance.uncertainty || {}).length ? `<br><small class="warn">${Object.entries(r.provenance.uncertainty).map(([k, v]) => `${h(k)}: ${h(v)}`).join('<br>')}</small>` : ''}</td><td>${chip(r.status)}</td></tr>`).join('')}
    </tbody></table><p class="note">${btn('nav', `→ ${t('nav.UI-05')}`, { cls: 'link', data: { s: 'UI-05' } })}</p></div>`;
  }
  return html + body;
}

function fieldTable(r, editable = false) {
  return `<table class="mini">${FIELDS_OF[r.entityType].map((f) => `<tr><th>${h(f)}</th><td>${editable ? `<input id="ed_${h(r.id)}_${f}" value="${h(r.fields[f])}">` : h(r.fields[f] || '—')}</td><td><small class="muted">${h(r.provenance.fieldLocations?.[f] || '— no source —')}</small></td></tr>`).join('')}</table>`;
}

// ---------- UI-05 ----------
function screen05() {
  const { html, job } = jobPicker((j) => recsOfJob(j.id).length > 0);
  if (!job) return html;
  const filters = { open: ['validation_pending', 'needs_correction', 'needs_human_review'], ready: ['qa_verified', 'he_approved'], closed: ['published', 'rejected', 'merged', 'deferred', 'cancelled'], all: null };
  const recs = recsOfJob(job.id).filter((r) => !filters[ui.filter] || filters[ui.filter].includes(r.status));
  const counts = Object.fromEntries(Object.entries(filters).map(([k, v]) => [k, recsOfJob(job.id).filter((r) => !v || v.includes(r.status)).length]));
  return `${html}<div class="tabs">${Object.keys(filters).map((k) => `<button class="tab ${ui.filter === k ? 'on' : ''}" data-act="filter" data-f="${k}">${h(k === 'all' ? t('all') : k)} (${counts[k]})</button>`).join('')}</div>
  ${recs.map(reviewCard).join('') || `<p class="muted">${h(t('none'))}</p>`}`;
}

function reviewCard(r) {
  const src = st.sourceRecords.filter((s) => r.provenance.sourceRecordIds.includes(s.id));
  const editing = ui.editing === r.id;
  const pre = ['validation_pending', 'needs_correction', 'needs_human_review'].includes(r.status);
  const decisions = st.reviewDecisions.filter((d) => d.recordId === r.id);
  return `<div class="card rec" id="card_${h(r.id)}"><h3>${h(r.id)} · ${h(r.entityType)} · v${r.version} ${chip(r.status)} ${r.evidenceStatus ? chip(r.evidenceStatus) : ''} ${r.revisionOf ? `<span class="chip">revision of ${h(r.revisionOf)}</span>` : ''}${r.mergedInto ? `<span class="chip">→ ${h(r.mergedInto.recordId || r.mergedInto.entityId)}</span>` : ''}</h3>
  <div class="cols"><div>${fieldTable(r, editing)}
    ${editing ? `<label>${h(t('reason'))} *<input id="ed_reason_${h(r.id)}"></label>${btn('edit-save', t('saveEdit'), { cls: 'primary', action: 'record.edit', data: { id: r.id } })}${btn('edit-cancel', '×', { cls: 'ghost' })}` : ''}
    <p class="muted"><small>${h(t('method'))}: ${h(r.provenance.method)} · hash ${h(r.recordHash.slice(0, 12))}…</small></p></div>
    <div><h4>${h(t('original'))}</h4>${src.length ? src.map((s) => `<div class="src"><b>${h(s.rowOrPage)}</b> ${s.raw.text !== undefined ? `<pre>${h(s.raw.text)}</pre>` : `<table class="mini">${Object.entries(s.raw).map(([k, v]) => `<tr><th>${h(k)}</th><td>${h(v)}</td></tr>`).join('')}</table>`}</div>`).join('') : `<p class="muted">${h(r.provenance.sourceType)} (${h(r.provenance.enteredBy || '')})</p>`}</div></div>
  <h4>${h(t('issues'))} (${r.issues.length})</h4>
  <ul class="issues">${r.issues.map((i) => `<li class="${i.blocking ? 'blk' : i.resolution ? 'res' : 'wrn'}"><b>${h(i.code)}</b> ${h(t.issue(i.code, i.description))}
    ${i.resolution ? `<small> ✓ ${h(t.resolution(i.resolution.resolution))} — ${h(i.resolution.by)}: ${h(i.resolution.reason)}</small>` : ''}
    ${i.blocking && pre && RES[i.code] ? `<div class="row">${i.code === 'PROVENANCE_MISSING' ? `<input id="loc_${h(r.id)}_${h(i.key)}" placeholder="${h(t('location'))}">` : ''}<input id="rr_${h(r.id)}_${h(i.key)}" placeholder="${h(t('reason'))} *">${RES[i.code].map((res) => btn('resolve', t.resolution(res), { action: 'record.resolve_issue', data: { id: r.id, key: i.key, res } })).join('')}</div>` : ''}</li>`).join('') || `<li class="ok">✓</li>`}</ul>
  ${decisions.length ? `<details><summary>Review decisions (${decisions.length})</summary><ul>${decisions.map((d) => `<li>${h(d.decision)} · ${h(d.reviewerId)} · v${d.version} · ${h(t.date(d.at))} ${d.invalidatedAt ? `<b class="warn">invalidated (${h(d.invalidatedBecause)})</b>` : ''}</li>`).join('')}</ul></details>` : ''}
  <div class="row">${pre && !editing ? btn('edit', t('edit'), { action: 'record.edit', data: { id: r.id } }) : ''}
    ${!['published', 'merged', 'rejected', 'cancelled'].includes(r.status) ? `<input id="dr_${h(r.id)}" placeholder="${h(t('reason'))}">` : ''}
    ${r.status === 'needs_human_review' ? btn('qa', t('verify'), { cls: 'primary', action: 'record.qa_decide', data: { id: r.id, d: 'qa_verify' }, disabled: S.openBlocking(r).length > 0 }) : ''}
    ${!['published', 'merged', 'rejected', 'cancelled'].includes(r.status) ? btn('qa', t('reject'), { action: 'record.qa_decide', data: { id: r.id, d: 'reject' } }) + (r.status !== 'deferred' ? btn('qa', t('defer'), { action: 'record.qa_decide', data: { id: r.id, d: 'defer' } }) : '') : ''}
    ${['deferred', 'qa_verified', 'he_approved'].includes(r.status) ? btn('qa', t('reopen'), { action: 'record.qa_decide', data: { id: r.id, d: 'reopen' } }) : ''}</div></div>`;
}
const RES = { DUPLICATE_IN_JOB: ['merge_into', 'keep_distinct'], FUZZY_MATCH: ['merge_into', 'merge_into_existing', 'keep_distinct'], DUPLICATE_MASTER: ['merge_into_existing'], REVISION_CANDIDATE: ['treat_as_revision'], MATCHES_REVERSED: ['treat_as_revision'], CERT_EXPIRED: ['acknowledge_expired'], PROVENANCE_MISSING: ['source_confirmed'] };

// ---------- UI-06 ----------
function screen06() {
  const v = S.relationshipView(st, ctx());
  if (!v.ok) return `<p>${h(t.error(v))}</p>`;
  return `<div class="card"><h2>${h(t('rel'))}</h2><p class="note">Supplier Product ↔ Buyer Ingredient ↔ BOM ↔ SKU ↔ Application (internal). ${h(t('unknownNote'))}</p>
  <table><thead><tr><th>Kind</th><th>${h(t('from'))}</th><th>${h(t('to'))}</th><th>${h(t('status'))}</th><th>Approval</th></tr></thead><tbody>
  ${v.rows.map((r) => `<tr><td>${h(r.kind)}</td><td>${h(r.from)}</td><td>${h(r.to)}</td><td>${chip(r.status)}</td><td>${r.approval ? chip(r.approval) : ''}</td></tr>`).join('') || `<tr><td colspan="5" class="muted">${h(t('none'))}</td></tr>`}</tbody></table></div>
  <div class="card"><h2>${h(t('skuCoverage'))}</h2><table><thead><tr><th>SKU</th><th>${h(t('ingredients'))}</th><th>${h(t('apps'))}</th><th>${h(t('coverage'))}</th><th></th></tr></thead><tbody>
  ${v.skus.map((s) => `<tr><td>${h(s.code)}<br><small>${h(s.name)}</small></td><td>${s.ingredientCount}</td><td>${h(s.applications.join(', ') || '—')}</td><td>${chip(s.coverage)}</td><td>${s.coverage !== 'confirmed_complete' ? `<input id="cov_${h(s.id)}" placeholder="${h(t('reason'))} *">${btn('coverage', t('confirmComplete'), { action: 'mapping.verify', data: { id: s.id } })}` : ''}</td></tr>`).join('')}</tbody></table></div>`;
}

// ---------- UI-07 ----------
function screen07() {
  const { html, job } = jobPicker((j) => recsOfJob(j.id).length > 0);
  const tasks = st.tasks.filter((x) => x.organizationId === ui.orgId);
  const sess = st.sessions.find((x) => x.organizationId === ui.orgId);
  let body = '';
  if (job) {
    const prev = S.publishPreview(st, ctx(), job.id);
    const qaV = recsOfJob(job.id).filter((r) => r.status === 'qa_verified');
    body = `<div class="card"><h2>${h(t('heApprove'))}</h2>
      ${qaV.length ? `<table><tbody>${qaV.map((r) => `<tr><td>${h(r.id)}</td><td>${h(r.entityType)}</td><td><small>${h(Object.values(r.fields).filter(Boolean).join(' · '))}</small></td><td>${btn('he', t('heApprove'), { action: 'record.he_approve', data: { id: r.id } })}</td></tr>`).join('')}</tbody></table>` : `<p class="muted">${h(t('none'))}</p>`}
      ${btn('he-all', `${t('heApproveAll')} (${qaV.length})`, { cls: 'primary', action: 'record.he_approve', disabled: !qaV.length })}</div>
    <div class="card"><h2>${h(t('diff'))}</h2><p class="note">${h(t('publishNote'))}</p>
      ${prev.ok ? Object.entries(prev.groups).map(([g, list]) => `<h4>Group: ${h(g)}</h4><ul>${list.map((x) => `<li>${h(x.op)} · ${h(x.entityType)} · ${h(Object.values(x.fields).filter(Boolean).join(' · '))} ${x.problems.length ? `<b class="warn">${h(x.problems.join(', '))}</b>` : ''}</li>`).join('')}</ul>`).join('') || `<p class="muted">${h(t('none'))}</p>` : ''}
      ${prev.ok && prev.notReady.length ? `<p class="warn">${h(t('notReady'))}: ${prev.notReady.length} (${h([...new Set(prev.notReady.map((x) => t.status(x.status)))].join(', '))})</p>` : ''}
      <div class="row"><label class="cb"><input type="checkbox" id="failsim" ${st.failureInjection ? 'checked' : ''}> ${h(t('simulateFailure'))}</label>
      ${btn('publish', t('publish'), { cls: 'primary', action: 'publish.execute', disabled: !prev.ok || !Object.keys(prev.groups).length })}</div>
      ${st.publishRuns.filter((r) => r.jobId === job.id).slice(-1).map(runView).join('')}</div>`;
  }
  const taskHtml = tasks.map((tk) => `<div class="card"><h2>${h(t('tasks'))}: ${h(tk.title)} ${chip(tk.state)}</h2>
    <ul class="checks">${tk.items.map((id) => { const c = st.domain.certificates.find((x) => x.id === id); const i = st.domain.buyerIngredients.find((x) => x.id === id); return `<li><label class="cb"><input type="checkbox" class="tk_${h(tk.id)}" value="${h(id)}" ${tk.state === 'done' ? 'checked disabled' : ''}> ${c ? `${h(c.number)} · ${h(c.issuer)} · valid until <b>${h(t.date(c.validUntil))}</b> ${chip(c.evidenceStatus)}` : i ? `${h(i.name)} ${chip(i.approvalStatus)}` : h(id)}</label></li>`; }).join('')}</ul>
    ${tk.state === 'open' ? btn('task-done', t('completeTask'), { cls: 'primary', action: 'task.complete', data: { id: tk.id } }) : `<p>✓ ${h(tk.completedBy)} · ${h(t.date(tk.completedAt))}</p>`}</div>`).join('');
  return `${html}${body}${taskHtml}<div class="card ${sess.coreActivatedAt ? 'okc' : ''}"><h2>${h(sess.coreActivatedAt ? t('activated') : t('notActivated'))}</h2>${sess.firstValueAt ? `<p>${h(t('firstValue'))}: ${h(t.date(sess.firstValueAt))}</p>` : ''}</div>`;
}
const runView = (run) => `<h4>${h(run.id)} · ${h(t.date(run.at))}</h4><ul>${run.groups.map((g) => `<li>${h(g.groupKey)}: <b>${h(g.status)}</b> · published ${g.published.length}${g.skipped.length ? ` · held ${g.skipped.length} (${h([...new Set(g.skipped.map((s) => s.reason))].join(', '))})` : ''}${g.error ? ` · ${h(g.error)}` : ''}</li>`).join('')}</ul>`;

// ---------- UI-08 ----------
function screen08() {
  const org = ui.orgId;
  const ents = [['suppliers', 'name'], ['supplierProducts', 'name'], ['certificates', 'number'], ['buyerIngredients', 'name'], ['bomLinks', null]].flatMap(([c, k]) => st.domain[c].filter((e) => e.organizationId === org).map((e) => ({ c, e, label: k ? e[k] : `${st.domain.buyerIngredients.find((i) => i.id === e.ingredientId)?.name} → ${st.domain.skus.find((s) => s.id === e.skuId)?.code}` })));
  const revs = (st.reversals || []).filter((r) => r.organizationId === org);
  const chain = S.verifyAuditChain(st);
  const aud = S.getAudit(st, ctx());
  return `${jobsTable(orgJobs()).replace('</h2>', `</h2><div class="row">${orgJobs().filter((j) => j.status === 'failed').map((j) => btn('retry', `${t('retry')} ${j.id}`, { action: 'job.retry', data: { id: j.id } })).join('')}${btn('nav', `${t('reimport')} → ${t('nav.UI-03')}`, { cls: 'ghost', data: { s: 'UI-03' } })}</div>`)}
  <div class="card"><h2>${h(t('published'))} (${ents.length})</h2><table><thead><tr><th>ID</th><th>Type</th><th></th><th>v</th><th>${h(t('status'))}</th><th>${h(t('requestReversal'))}</th></tr></thead><tbody>
  ${ents.map(({ c, e, label }) => `<tr><td>${h(e.id)}</td><td>${h(c)}</td><td>${h(label)}${e.validUntil ? `<br><small>until ${h(e.validUntil)}</small>` : ''}</td><td>${e.version}</td><td>${chip(e.status)} ${e.approvalStatus ? chip(e.approvalStatus) : ''}</td>
  <td>${e.status === 'active' ? `<input id="rv_${h(e.id)}" placeholder="${h(t('reason'))} *">${btn('rev-req', t('requestReversal'), { action: 'reversal.request', data: { id: e.id } })}` : ''}</td></tr>`).join('') || `<tr><td colspan="6" class="muted">${h(t('none'))}</td></tr>`}</tbody></table></div>
  <div class="card"><h2>${h(t('reversals'))}</h2><ul>${revs.map((r) => `<li>${h(r.id)} · ${h(r.entityId)} · ${chip(r.status)} · ${h(r.reason)} (${h(r.requestedBy)}) ${r.status === 'requested' ? btn('rev-ok', t('approveReversal'), { action: 'reversal.approve', data: { id: r.id } }) : ''}</li>`).join('') || `<li class="muted">${h(t('none'))}</li>`}</ul></div>
  <div class="card"><h2>${h(t('changes'))}</h2><table><thead><tr><th>ID</th><th>Entity</th><th>v</th><th>Impact</th><th>At</th></tr></thead><tbody>${st.changeEvents.filter((e) => e.organizationId === org).slice(-40).reverse().map((e) => `<tr><td>${h(e.id)}</td><td>${h(e.entityId)}</td><td>${h(e.oldVersion ?? '—')} → ${h(e.newVersion)}</td><td>${chip(e.impactStatus)}${e.unknownSkus?.length ? `<small> unknown SKUs: ${e.unknownSkus.length}</small>` : ''}</td><td><small>${h(t.date(e.at))}</small></td></tr>`).join('')}</tbody></table></div>
  <div class="card"><h2>${h(t('runs'))}</h2>${st.publishRuns.filter((r) => r.organizationId === org).slice().reverse().map(runView).join('') || `<p class="muted">${h(t('none'))}</p>`}</div>
  <div class="card"><h2>${h(t('audit'))}</h2><div class="row">${btn('export', t('export'), { action: 'export.csv' })}<span>${h(t('verifyChain'))}: <b class="${chain.ok ? 'okt' : 'warn'}">${chain.ok ? 'OK' : `BROKEN at ${h(chain.brokenAt)}`}</b></span></div>
  ${aud.ok ? `<table><thead><tr><th>At</th><th>Actor</th><th>Action</th><th>Object</th><th>Result</th><th>Reason</th></tr></thead><tbody>${aud.events.slice(-60).reverse().map((a) => `<tr><td><small>${h(t.date(a.at))}</small></td><td>${h(a.actor)}</td><td>${h(a.action)}</td><td>${h(a.objectId || '')}</td><td>${h(a.result)}</td><td><small>${h(a.reason || '')}</small></td></tr>`).join('')}</tbody></table>` : `<p>${h(t.error(aud))}</p>`}</div>`;
}

const SCREEN_RENDER = { 'UI-01': screen01, 'UI-02': screen02, 'UI-03': screen03, 'UI-04': screen04, 'UI-05': screen05, 'UI-06': screen06, 'UI-07': screen07, 'UI-08': screen08 };

// ---------- actions ----------
function download(name, data, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const reimportOpts = () => { const r = val('reimp'); return r ? { reimportOf: r, reason: val('reimp_reason') } : {}; };

const ACTIONS = {
  nav: (d) => { ui.screen = d.s; ui.flash = null; saveStep(); persist(); render(); window.scrollTo(0, 0); },
  reset: () => { if (!ui.resetArmed) { ui.resetArmed = true; render(); return; } st = resetStore(); ui = { ...ui, screen: 'UI-01', userId: 'u_admin', orgId: 'org_a', jobId: null, resetArmed: false, flash: { kind: 'ok', text: 'Reset' } }; persist(); render(); },
  'org-save': () => act(() => S.updateOrganization(st, ctx(), { legalName: val('o_name'), businessCategory: val('o_cat'), contactName: val('o_contact'), language: val('o_lang') })),
  'org-confirm': () => act(() => { const r = S.updateOrganization(st, ctx(), { legalName: val('o_name'), businessCategory: val('o_cat'), contactName: val('o_contact'), language: val('o_lang') }); return r.ok ? S.confirmOrganization(st, ctx()) : r; }),
  'fac-save': (d) => act(() => S.updateFacility(st, ctx(), d.id, { name: val(`f_name_${d.id}`), type: val(`f_type_${d.id}`), address: val(`f_addr_${d.id}`) }, false)),
  'fac-confirm': (d) => act(() => S.updateFacility(st, ctx(), d.id, { name: val(`f_name_${d.id}`), type: val(`f_type_${d.id}`), address: val(`f_addr_${d.id}`) }, true)),
  'fac-add': () => act(() => S.createFacility(st, ctx(), { name: '', type: 'warehouse', address: '' })),
  'scope-save': () => act(() => S.setScope(st, ctx(), scopeFromForm())),
  'scope-approve': () => act(() => S.approveScope(st, ctx())),
  'conn-sync': () => act(() => S.createConnectorJob(st, ctx(), { provider: val('conn_provider'), folder: val('conn_folder'), simulateFailure: $('conn_fail').checked })),
  'sample-csv': async () => { const r = await ingestFile(st, ctx(), { fileName: SAMPLE_CSV_NAME, bytes: new TextEncoder().encode(SAMPLE_CSV), inflateRaw, ...reimportOpts() }); afterImport(r); },
  'dl-csv': () => download(SAMPLE_CSV_NAME, SAMPLE_CSV, 'text/csv'),
  'dl-xlsx': () => download(SAMPLE_XLSX_NAME, buildXlsx(SAMPLE_XLSX_SHEETS), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'),
  'pdf-run': () => { const s = SAMPLE_PDFS.find((p) => p.id === val('pdfsel')); afterImport(S.createPdfSampleJob(st, ctx(), s, reimportOpts())); },
  'man-add': () => { const type = val('man_type'); const fields = Object.fromEntries(FIELDS_OF[type].map((f) => [f, val(`man_${f}`)])); const r = S.createManualRecord(st, ctx(), type, fields); if (r.ok) { ui.jobId = r.job.id; ui.screen = 'UI-05'; ui.filter = 'open'; } act(() => r, `${r.record?.id || ''} → ${t('nav.UI-05')}`); },
  'open-job': (d) => { ui.jobId = d.id; const j = st.importJobs.find((x) => x.id === d.id); ui.screen = j?.status === 'parsed' ? 'UI-04' : 'UI-05'; persist(); render(); },
  'map-confirm': () => { const m = {}; document.querySelectorAll('.mapsel').forEach((s) => { m[s.dataset.h] = s.value || null; }); const r = S.confirmMapping(st, ctx(), ui.jobId, m); if (r.ok) { ui.screen = 'UI-04'; } act(() => r, `${r.records?.length || 0} staged`); },
  filter: (d) => { ui.filter = d.f; persist(); render(); },
  edit: (d) => { ui.editing = d.id; render(); },
  'edit-cancel': () => { ui.editing = null; render(); },
  'edit-save': (d) => { const r = st.stagedRecords.find((x) => x.id === d.id); const fields = Object.fromEntries(FIELDS_OF[r.entityType].map((f) => [f, val(`ed_${d.id}_${f}`)])); const res = S.editRecord(st, ctx(), d.id, fields, val(`ed_reason_${d.id}`)); if (res.ok) ui.editing = null; act(() => res); },
  resolve: (d) => act(() => S.resolveIssue(st, ctx(), d.id, d.key, d.res, { reason: val(`rr_${d.id}_${d.key}`), location: val(`loc_${d.id}_${d.key}`) })),
  qa: (d) => act(() => S.qaDecide(st, ctx(), d.id, d.d, val(`dr_${d.id}`) || (d.d === 'qa_verify' ? 'QA verified against source' : ''))),
  coverage: (d) => act(() => S.setSkuCoverage(st, ctx(), d.id, 'confirmed_complete', val(`cov_${d.id}`))),
  he: (d) => act(() => S.heApprove(st, ctx(), [d.id], 'HE approval')),
  'he-all': () => act(() => S.heApprove(st, ctx(), recsOfJob(ui.jobId).filter((r) => r.status === 'qa_verified').map((r) => r.id), 'HE approval (batch)')),
  publish: () => { S.setFailureInjection(st, $('failsim')?.checked ? { groupKey: '*', afterWrites: 1 } : null); const r = act(() => S.publish(st, ctx(), ui.jobId, { idempotencyKey: `ui-${ui.jobId}-${Date.now()}` }), 'Published'); if (r.ok) { S.setFailureInjection(st, null); persist(); } },
  'task-done': (d) => { const checked = [...document.querySelectorAll(`.tk_${CSS.escape(d.id)}:checked`)].map((c) => c.value); act(() => S.completeTask(st, ctx(), d.id, { checkedIds: checked }), t('activated')); },
  retry: (d) => act(() => S.retryJob(st, ctx(), d.id)),
  'rev-req': (d) => act(() => S.requestReversal(st, ctx(), d.id, val(`rv_${d.id}`))),
  'rev-ok': (d) => act(() => S.approveReversal(st, ctx(), d.id, 'approved in console')),
  export: () => { const r = S.exportCsv(st, ctx()); flash(r, 'CSV exported (cells neutralised against formula injection)'); if (r.ok) download(`meranti_onboarding_certificates_SYNTHETIC.csv`, r.csv, 'text/csv'); persist(); render(); },
};

function scopeFromForm() {
  const pick = (n) => [...document.querySelectorAll(`input[name=${n}]:checked`)].map((x) => x.value);
  return { sources: pick('src'), kinds: pick('kind'), owners: val('sc_owners'), range: val('sc_range'), firstScope: val('sc_first') };
}
function afterImport(r) {
  if (r.job) ui.jobId = r.job.id;
  if (r.ok && r.job.status === 'parsed') ui.screen = 'UI-04';
  else if (r.ok) { ui.screen = 'UI-05'; ui.filter = 'open'; }
  flash(r, `${r.job?.id || ''}: ${t.status(r.job?.status)}${r.idempotent ? ' (idempotent)' : ''}`);
  persist(); render();
}
function saveStep() { if (can('session.update')) S.saveSession(st, ctx(), { step: ui.screen }); }

document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  e.preventDefault();
  const fn = ACTIONS[el.dataset.act];
  if (!fn) return;
  if (el.dataset.act !== 'reset') ui.resetArmed = false;
  try { await fn({ ...el.dataset }); } catch (err) { ui.flash = { kind: 'err', text: String(err.message || err) }; render(); }
});
document.addEventListener('change', async (e) => {
  const id = e.target.id;
  if (id === 'persona') { ui.userId = e.target.value; const o = orgsForUser(st, ui.userId); if (o.length && !o.some((x) => x.id === ui.orgId)) ui.orgId = o[0].id; ui.flash = null; persist(); render(); }
  else if (id === 'orgsel') { ui.orgId = e.target.value; ui.jobId = null; persist(); render(); }
  else if (id === 'lang') { ui.lang = e.target.value; persist(); render(); }
  else if (id === 'jobsel') { ui.jobId = e.target.value; persist(); render(); }
  else if (id === 'man_type') { ui.manType = e.target.value; render(); }
  else if (id === 'file' && e.target.files[0]) {
    const f = e.target.files[0];
    const bytes = new Uint8Array(await f.arrayBuffer());
    afterImport(await ingestFile(st, ctx(), { fileName: f.name, bytes, inflateRaw, ...reimportOpts() }));
  }
});
window.addEventListener('hashchange', () => { const s = location.hash.slice(1); if (SCREENS.includes(s) && s !== ui.screen) { ui.screen = s; persist(); render(); } });
const initial = location.hash.slice(1);
if (SCREENS.includes(initial)) ui.screen = initial;
render();
