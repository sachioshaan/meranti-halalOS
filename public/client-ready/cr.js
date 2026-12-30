/* MERANTI client-ready stabilization layer (R2 master, 2026-12-21).
 * Loaded after the Modern Light shell and before `meranti-init`, as an external same-origin
 * script (no new inline code, no new CSP exception). Every change here is scoped and listed
 * in docs/client-ready-demo/02_DEFECT_REGISTER.md with its original QA / CTO ID.
 * It does not change approval criteria, the state machine, permissions in MX_MATRIX or data.
 * Synthetic data only; browser simulation, not server-side security. */
(function () {
  'use strict';
  const L3x = (en, ja, ms) => (S.lang === 'ja' ? ja : S.lang === 'ms' ? (ms || (typeof MS_DICT !== 'undefined' && MS_DICT[en]) || en) : en);

  /* ---------------------------------------------------------------- PM-A08 build metadata */
  // One source of truth for the on-screen release identity. Release rule (2026-12-22): every release
  // to production gets its own version number — bump `candidate` (and middleware.js `release`) and add
  // a line to docs/RELEASES.md in the same PR. Earlier labels are history, not the current label.
  const CR_RELEASE = {
    documentation: 'Product Demo Ver 2.0 (documentation baseline)',
    candidate: 'MERANTI platform Ver 2.8',
    history: 'History: Ver 2.2 · Ver 2.1 · Ver 2.0 (Product Demo documentation baseline) · Ver 0.10.0 candidate · Ver 0.9.5 feature bridge · Onboarding r15',
    title: 'MERANTI — Halal OS + Connect · Interactive demo (synthetic data)',
  };
  window.CR_RELEASE = CR_RELEASE;
  MX_BUILD.productDemo = CR_RELEASE.candidate;
  MX_BUILD.documentation = CR_RELEASE.documentation;
  MX_BUILD.onboardingModule = 'Guided onboarding (Studio process integrated)';
  MX_BUILD.baseline = CR_RELEASE.history;
  MX_BUILD.commit = 'unavailable';
  MX_BUILD.environment = 'unavailable';
  MX_BUILD.buildId = 'unavailable';
  MX_BUILD.branch = 'unavailable';
  MX_BUILD.unavailableReason = 'Build endpoint not reached yet';
  document.title = CR_RELEASE.title;
  mxLoadBuild = function () {
    fetch('/__build', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((b) => {
        MX_BUILD.commit = b.commit && b.commit !== 'unknown' ? b.commit : 'unavailable';
        MX_BUILD.environment = b.environment && b.environment !== 'unknown' ? b.environment : 'unavailable';
        MX_BUILD.buildId = b.deployment && b.deployment !== 'unknown' ? b.deployment : 'unavailable';
        MX_BUILD.branch = b.branch && b.branch !== 'unknown' ? b.branch : 'unavailable';
        MX_BUILD.unavailableReason = MX_BUILD.commit === 'unavailable' ? 'The host did not report a commit SHA (not a Vercel deployment, or the variable is not exposed)' : '';
        // Only the panel changes: a full render here would put the sign-in lists back to the first person.
        if (!S.user) document.querySelectorAll('.mx-build').forEach((el) => { el.outerHTML = mxBuildPanel(); });
      })
      .catch((e) => { MX_BUILD.unavailableReason = 'Build endpoint /__build not served by this host (' + (e.message || e) + ')'; });
  };
  mxBuildPanel = function () {
    const sha = String(MX_BUILD.commit);
    return `<div class="mx-build" aria-label="${X(L('Build information', 'ビルド情報'))}"><b>${L('Build information', 'ビルド情報')}</b>`
      + `<div>${L('Product demo', '製品デモ')}: ${X(MX_BUILD.productDemo)}</div>`
      + `<div>${L('Documentation baseline', '仕様書ベースライン')}: ${X(MX_BUILD.documentation)}</div>`
      + `<div>${L('Onboarding module', 'オンボーディング')}: ${X(MX_BUILD.onboardingModule)}</div>`
      + `<div>Git commit: <code data-cr-sha>${X(sha === 'unavailable' ? sha : sha.slice(0, 12))}</code> · ${L('Environment', '環境')}: ${X(MX_BUILD.environment)} · ${L('Branch', 'ブランチ')}: ${X(MX_BUILD.branch)} · Build: ${X(MX_BUILD.buildId)}</div>`
      + (MX_BUILD.unavailableReason && sha === 'unavailable' ? `<div class="tiny">${L('Why unavailable', '不明な理由')}: ${X(MX_BUILD.unavailableReason)}</div>` : '')
      + `<div class="tiny">${X(MX_BUILD.baseline)}</div></div>`;
  };

  /* ---------------------------------------------------------------- PM-A03 one session identity */
  // The organization name shown at login, in the header, account menu, tasks and audit comes from the
  // canonical organization record (v02().orgs) of the identity's active membership. The platform
  // Demo Operator is a platform context, not a company: it no longer inherits the first organization.
  const CR_PLATFORM = 'PLATFORM';
  window.CR_PLATFORM = CR_PLATFORM;
  window.crOrgName = function (id) { if (id === CR_PLATFORM) return L3x('MERANTI platform (demo operator)', 'MERANTIプラットフォーム（デモ運営者）', 'Platform MERANTI (pengendali demo)'); return v02Org(id)?.name || id || '—'; };
  window.crSessionContext = function (user = S.user) {
    if (!user) return null;
    if (mxIsOperator(user)) return { kind: 'platform', id: CR_PLATFORM, name: crOrgName(CR_PLATFORM) };
    const org = v02().activeOrg;
    return { kind: 'organization', id: org, name: crOrgName(org), member: mxMember(user, org) };
  };
  const crHomeBase = v06HomeOrg;
  v06HomeOrg = function (id) { return mxIsOperator(id) ? CR_PLATFORM : crHomeBase(id); };
  // Login role cards read their company label from the same canonical record.
  function crSyncLoginLabels() {
    try {
      const fallback = demoOrganizations.aina;
      for (const p of people) {
        if (mxIsOperator(p.id)) { demoOrganizations[p.id] = ['demo', 'MERANTI platform (no company)', 'Demo only', 'All schemes']; continue; }
        const home = mxHomeOrg(p.id), o = home && v02Org(home);
        if (!o) continue;
        const cur = demoOrganizations[p.id] || fallback;
        if (cur[1] !== o.name) demoOrganizations[p.id] = [cur[0], o.name, cur[2], cur[3]];
      }
    } catch (e) { /* login labels are cosmetic; never block rendering */ }
  }
  window.crSyncLoginLabels = crSyncLoginLabels;
  // Existing sessions saved before this change: move the operator out of a company context.
  try { if (S.user && mxIsOperator(S.user) && v02().activeOrg !== CR_PLATFORM) v02().activeOrg = CR_PLATFORM; } catch (e) { /* first visit */ }

  /* ---------------------------------------------------------------- PM-A05 notification lifecycle */
  // Root cause (F032): toast() stored the message in S (persisted to sessionStorage) and only removed
  // the DOM node after 4 s, so every later render — navigation or reload — showed the old message again.
  let crSeq = 0, crFailing = 0;
  toast = function (message, kind) {
    const id = ++crSeq;
    S.toast = String(message ?? '');
    S.toastKind = kind || (crFailing ? 'error' : 'info');
    S.toastAt = Date.now();
    S.toastId = id;
    S.toastScope = (S.user || '') + '|' + (v02()?.activeOrg || '') + '|' + (v02()?.tab || S.view || '');
    render();
    setTimeout(() => { if (S.toastId === id) crClearToast(); }, S.toastKind === 'error' ? 8000 : 4000);
  };
  window.crClearToast = function () {
    if (!S.toast) return;
    S.toast = ''; S.toastKind = ''; S.toastId = 0;
    const t = document.getElementById('toast'); if (t) t.remove();
    try { persist(); } catch (e) { /* storage full: transient notice only */ }
  };
  // Older than one user action → stale for a new route, identity or organization.
  const crStale = () => S.toast && Date.now() - (S.toastAt || 0) > 400;
  const crFailBase = v02Fail;
  v02Fail = function (reason, subject) { crFailing++; try { return crFailBase(reason, subject); } finally { crFailing--; } };
  const crAuditBase = v02Audit;
  v02Audit = function (event, subject, description, ok = true) {
    const r = crAuditBase(event, subject, description, ok);
    // A successful domain action resolves an earlier error notice (the audit trail keeps the failure).
    if (ok !== false && S.toastKind === 'error' && crStale()) { S.toast = ''; S.toastKind = ''; }
    return r;
  };
  const crGoBase = go;
  go = function (...a) { if (crStale()) { S.toast = ''; S.toastKind = ''; } return crGoBase(...a); };
  for (const fn of ['login', 'logout', 'switchUser']) {
    const base = window[fn];
    if (typeof base === 'function') window[fn] = function (...a) { S.toast = ''; S.toastKind = ''; return base(...a); };
  }
  S.toast = ''; S.toastKind = ''; // never restore a transient notice from sessionStorage on load

  // Successful import staging also clears the ordinary import's remembered parse error.
  const crStageBase = v07Stage;
  v07Stage = function (rows, source) { const ok = crStageBase(rows, source); if (ok) { try { v07Model().lastError = ''; } catch (e) { /* no model */ } } return ok; };

  /* ---------------------------------------------------------------- PM-A02 role-aware work */
  // An item is "Action required" only when the signed-in identity may perform the next step
  // (same mxCan decision as the domain function). Otherwise it is "Waiting for others" with the
  // role that can act. Previously certificate items offered Procurement / R&D a "Start task" for a
  // review only HE/QA may do, and offered QA a renewal request only HE/Procurement may create.
  const crWorkBase = mxWorkItems;
  mxWorkItems = function () {
    const items = crWorkBase(), d = v02(), org = d.activeOrg;
    if (!mxMember(S.user, org)) return items;
    const rows = mxIsBuyer(org) ? mxCertRows(org) : [];
    const out = items.map((i) => {
      if (i.state === 'done') return i;
      if (i.kind === 'cert') {
        const c = rows.find((r) => 'CERT:' + r.key === i.id);
        if (c && !c.ownerView) {
          const n = mxCertNext(c);
          if (n && n.waiting) return { ...i, actionable: false, state: 'waiting' };
          if (n) {
            const perm = /mxRenewal\(/.test(n.go) ? 'request.create' : 'cert.review';
            const can = mxCan(perm, org).ok;
            const owner = perm === 'request.create' ? 'Halal Executive / Procurement' : 'Halal Executive / Quality Assurance';
            return { ...i, ownerRole: owner, actionable: can, state: can ? 'action' : 'waiting', permission: perm };
          }
        }
      }
      if (i.state === 'action' && !i.actionable) i = { ...i, state: 'waiting' };
      if (S.lang === 'ms' && i.kind === 'data') { const m = /(\d+)/.exec(i.title || ''); if (m) { if (window.__mxI18n) window.__mxI18n.delete(i.title); } if (m) i = { ...i, title: /Publish/.test(i.title) ? `Terbitkan ${m[1]} rekod yang disahkan` : `Semak ${m[1]} rekod yang diimport` }; }
      return i;
    });
    return mxRankWork(out);
  };

  /* ---------------------------------------------------------------- shell: identity + accessible notices */
  const crShellBase = shell;
  shell = function (body) {
    const html = crShellBase(body);
    const ctx = crSessionContext();
    const needsOrg = ctx && ctx.kind === 'platform';
    const needsAlert = S.toast && S.toastKind === 'error';
    if (!needsOrg && !needsAlert) return html;
    const f = mlFrag(html);
    if (needsOrg) {
      const w = f.querySelector('.workspace-id');
      if (w) { w.textContent = ctx.name; w.title = L('Platform context — not a company', 'プラットフォーム（企業ではありません）'); w.dataset.crPlatform = '1'; }
      const tinies = f.querySelectorAll('.ml-user .ml-poppanel .tiny');
      if (tinies[1]) tinies[1].textContent = ctx.name;
    }
    if (needsAlert) { const t = f.querySelector('#toast'); if (t) { t.setAttribute('role', 'alert'); t.classList.add('cr-toast-error'); } }
    return mlHtml(f);
  };
  const crRenderBase = render;
  render = function () { crSyncLoginLabels(); return crRenderBase(); };

  /* ---------------------------------------------------------------- PM-A06 capability-specific formats */
  // Truthful, per-route format statements generated from what each parser actually does.
  window.CR_FORMATS = {
    standard: {
      read: ['CSV (pasted or .csv, ≤ 200 KB)', 'XLSX (first sheet; formulas ignored; ≤ 5 MB)'],
      notRead: ['XLSM / XLSB / XLS (macro-enabled or binary workbooks)', 'PDF and images (attach in onboarding document intake; fields entered by hand)', 'DOCX'],
      limits: '1–250 rows per import',
    },
    hdi: {
      read: ['CSV', 'XLSX (formulas ignored)', 'Text-based PDF', 'MERANTI historical-export v1 JSON'],
      notRead: ['Scanned PDF / images (no OCR)', 'DOCX', 'Macro-enabled or binary workbooks'],
      limits: 'max 8 files · 2 MB each · 6 MB total',
    },
    intake: {
      read: ['TXT, CSV and JSON text (read locally)', 'XLSX (rows read and staged for human review; formulas ignored)'],
      notRead: ['PDF and image OCR (switched off in the public demo: fields are entered by hand)', 'DOCX'],
      limits: 'max 5 MB each · 10 per session',
    },
  };
  window.crFormatsHtml = function (route) {
    const f = CR_FORMATS[route]; if (!f) return '';
    return `<div class="cr-formats" data-cr-formats="${route}"><b>${L3x('Read in this demo', 'このデモで読み取る形式', 'Dibaca dalam demo ini')}:</b> ${f.read.map(X).join(' · ')}<br><b>${L3x('Not read', '読み取らない形式', 'Tidak dibaca')}:</b> ${f.notRead.map(X).join(' · ')}<br><span class="tiny">${L3x('Limits', '上限', 'Had')}: ${X(f.limits)} · ${L3x('Manual entry is always available.', '手入力はいつでも可能です。', 'Kemasukan manual sentiasa tersedia.')}</span></div>`;
  };

  Object.assign(MS_DICT, {
    'Read in this demo': 'Dibaca dalam demo ini',
    'Not read': 'Tidak dibaca',
    'Synthetic-only. CSV and XLSX (formulas ignored) are read in this browser. Unsupported: scanned PDF OCR, Drive/Dropbox OAuth, AI model extraction, automatic government submissions.': 'Sintetik sahaja. CSV dan XLSX (formula diabaikan) dibaca dalam pelayar ini. Tidak disokong: OCR PDF imbasan, OAuth Drive/Dropbox, pengekstrakan model AI, penghantaran automatik kepada kerajaan.',
    'Waiting for ': 'Menunggu ',
    'Only these roles can do this step: ': 'Hanya peranan ini boleh melakukan langkah ini: ',
  });
})();
