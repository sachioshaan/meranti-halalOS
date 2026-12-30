/* MOCK MYeHALAL — SIMULATED TRAINING ENVIRONMENT. Fictional form for testing the MERANTI Browser Connector PoC.
   Not affiliated with, endorsed by or modelled on any government system's branding. Six pages, draft save only:
   there is no submission, no account, no network call. Used by the in-app simulator (Mode A) and the standalone
   /mock-portal/ page that the Chrome extension (Mode B) operates on. Requires connector/fieldmaps.js. */
(function (G) {
'use strict';
const M = () => G.MerantiConnectorMaps;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const memory = new Map(); // live (unsaved) form state per mount key — lost on page reload, like a real web form
const DATE = /^\d{4}-\d{2}-\d{2}$/;
function emptyState(version) { const f = M().FORMS[version]; const values = {}; for (const x of f.fields) values[x.name] = x.defaultValue || ''; return { formVersion: version, values, rows: { products: [], ingredients: [], documents: [] }, page: 'overview', savedAt: null, dirty: false }; }
function loadDraft(storage, version) { try { const d = JSON.parse(storage.getItem(M().DRAFT_KEY) || 'null'); if (d && d.formVersion === version && d.simulated === true) return { ...emptyState(version), values: { ...emptyState(version).values, ...d.values }, rows: { products: d.rows?.products || [], ingredients: d.rows?.ingredients || [], documents: d.rows?.documents || [] }, savedAt: d.savedAt }; } catch (e) { /* damaged draft: start empty */ } return null; }
function state(key, version, storage) { let s = memory.get(key); if (!s || s.formVersion !== version) { s = loadDraft(storage, version) || emptyState(version); memory.set(key, s); } return s; }
function review(s, form) {
  const req = form.fields.filter((f) => !f.portalOwned && !f.unsupported);
  const entered = req.filter((f) => String(s.values[f.name] || '').trim()).length + Object.values(s.rows).reduce((n, rs) => n + rs.reduce((m, r) => m + Object.values(r).filter((v) => String(v || '').trim()).length, 0), 0);
  const missing = req.filter((f) => !String(s.values[f.name] || '').trim()).map((f) => f.label);
  const conflicts = [], errors = [];
  for (const [sec, def] of Object.entries(form.sections)) {
    const seen = new Map(); s.rows[sec].forEach((r, i) => { const id = String(r[def.idCol] || '').trim().toLowerCase(); if (!id) { errors.push(def.title + ' row ' + (i + 1) + ': ' + def.cols.find((c) => c.col === def.idCol).label + ' is empty'); return; } if (seen.has(id)) conflicts.push(def.title + ': “' + r[def.idCol] + '” appears in rows ' + (seen.get(id) + 1) + ' and ' + (i + 1)); else seen.set(id, i); });
    for (const c of def.cols.filter((c) => c.type === 'date')) s.rows[sec].forEach((r, i) => { if (r[c.col] && !DATE.test(r[c.col])) errors.push(def.title + ' row ' + (i + 1) + ': ' + c.label + ' is not a valid date'); });
  }
  return { entered, missing, conflicts, errors };
}
function render(root, key, opts) {
  const form = M().FORMS[opts.version], s = state(key, opts.version, opts.storage), inj = opts.inject || {}, rv = review(s, form);
  const nameOf = (n) => (inj.renamed || []).includes(n) ? n + '_renamed' : n, gone = (n) => (inj.removed || []).includes(n), ro = (n) => (inj.readonly || []).includes(n);
  const input = (f) => { if (gone(f.name)) return ''; const n = nameOf(f.name), v = s.values[f.name] ?? '', dis = f.readonly || ro(f.name) ? ' disabled' : '', id = key + '-' + n;
    const ctl = f.type === 'select' ? `<select id="${esc(id)}" name="${esc(n)}"${dis}>${f.options.map((o) => `<option value="${esc(o)}"${o === v ? ' selected' : ''}>${esc(o || '—')}</option>`).join('')}</select>` : f.type === 'textarea' ? `<textarea id="${esc(id)}" name="${esc(n)}" rows="2"${dis}>${esc(v)}</textarea>` : `<input id="${esc(id)}" name="${esc(n)}" value="${esc(v)}"${dis}>`;
    return `<div class="mp-field"><label for="${esc(id)}">${esc(f.label)}${f.unsupported ? ' <small>(no MERANTI data)</small>' : ''}</label>${ctl}</div>`; };
  const section = (sec) => { const def = form.sections[sec], rows = s.rows[sec];
    return `<table class="mp-rows" data-section="${sec}"><thead><tr><th>#</th>${def.cols.map((c) => `<th>${esc(c.label)}</th>`).join('')}<th></th></tr></thead><tbody>${rows.map((r, i) => `<tr data-row="${i}"><td>${i + 1}</td>${def.cols.map((c) => { const n = M().rowName(sec, i, c.col); if (gone(n) || gone(sec + '.' + c.col)) return '<td>—</td>'; return `<td><input aria-label="${esc(c.label + ' ' + (i + 1))}" name="${esc(nameOf(n))}" value="${esc(r[c.col] ?? '')}"${c.type === 'date' ? ' placeholder="YYYY-MM-DD"' : ''}${ro(n) ? ' disabled' : ''}></td>`; }).join('')}<td><button type="button" data-action="del-row" data-section="${sec}" data-row="${i}" aria-label="Remove row ${i + 1}">✕</button></td></tr>`).join('') || `<tr><td colspan="${def.cols.length + 2}"><em>No rows yet.</em></td></tr>`}</tbody></table><button type="button" class="mp-add" data-action="add-row" data-section="${sec}">+ Add ${esc(def.title.toLowerCase().replace(/s$/, ''))} row</button>`; };
  const page = (p) => { let body = '';
    if (p.id === 'review') body = `<dl class="mp-review"><dt>Entered field count</dt><dd data-review="entered">${rv.entered}</dd><dt>Missing fields</dt><dd data-review="missing">${rv.missing.length ? rv.missing.map(esc).join(', ') : 'None'}</dd><dt>Conflicts</dt><dd data-review="conflicts">${rv.conflicts.length ? rv.conflicts.map(esc).join('<br>') : 'None'}</dd><dt>Validation errors</dt><dd data-review="errors">${rv.errors.length ? rv.errors.map(esc).join('<br>') : 'None'}</dd><dt>Local save state</dt><dd data-review="saved">${s.savedAt ? 'Draft saved locally at ' + esc(s.savedAt) : 'Not saved'}${s.dirty ? ' · unsaved changes' : ''}</dd></dl>
      <div class="mp-actions"><button type="button" class="mp-primary" data-action="save-draft">Save draft (simulated, this browser only)</button><button type="button" disabled title="No submission exists in this training environment">Submit — not available in this simulation</button></div>`;
    else if (p.id === 'products' || p.id === 'materials' || p.id === 'documents') body = form.fields.filter((f) => f.page === p.id).map(input).join('') + section({ products: 'products', materials: 'ingredients', documents: 'documents' }[p.id]);
    else body = form.fields.filter((f) => f.page === p.id).map(input).join('');
    return `<section class="mp-page" data-page="${p.id}"${s.page === p.id ? '' : ' hidden'} aria-label="${esc(p.title)}"><h3>${M().PAGES.indexOf(p) + 1}. ${esc(p.title)}</h3>${body}</section>`; };
  root.dataset.mockForm = form.formVersion; root.dataset.mockSystem = M().SYSTEM; root.dataset.simulated = 'true'; root.dataset.page = s.page; root.classList.add('mp-root');
  root.innerHTML = `<div class="mp-banner" role="note"><b>${esc(M().BANNER)}</b><span>Fictional training form · form ${esc(form.formVersion)} · no real submission · not affiliated with any authority</span></div>
   <nav class="mp-tabs" aria-label="Mock form pages">${M().PAGES.map((p, i) => `<button type="button" data-action="page" data-page="${p.id}"${s.page === p.id ? ' aria-current="page"' : ''}>${i + 1}. ${esc(p.title)}</button>`).join('')}</nav>
   <form class="mp-form" onsubmit="return false" autocomplete="off">${M().PAGES.map(page).join('')}</form>`;
}
function mount(root, opts = {}) {
  const key = opts.key || root.id || 'mock-portal', o = { version: opts.version || 'v1', storage: opts.storage || G.localStorage, inject: opts.inject || {}, onEvent: opts.onEvent || (() => {}) };
  root.__mp = { key, o };
  render(root, key, o);
  if (!root.__mpBound) {
    root.__mpBound = true;
    const upd = (e) => { const el = e.target; if (!el.name) return; const { key: k, o: oo } = root.__mp, s = state(k, oo.version, oo.storage); const real = el.name.replace(/_renamed$/, ''); const m = /^(products|ingredients|documents)__(\d+)__(\w+)$/.exec(real);
      if (m) { const r = s.rows[m[1]][Number(m[2])]; if (r) r[m[3]] = el.value; } else s.values[real] = el.value; s.dirty = true; };
    root.addEventListener('input', upd); root.addEventListener('change', upd);
    root.addEventListener('click', (e) => { const b = e.target.closest('[data-action]'); if (!b || !root.contains(b)) return; const { key: k, o: oo } = root.__mp, s = state(k, oo.version, oo.storage), a = b.dataset.action;
      if (a === 'page') s.page = b.dataset.page;
      if (a === 'add-row') { const def = M().FORMS[oo.version].sections[b.dataset.section]; s.rows[b.dataset.section].push(Object.fromEntries(def.cols.map((c) => [c.col, '']))); s.dirty = true; }
      if (a === 'del-row') { s.rows[b.dataset.section].splice(Number(b.dataset.row), 1); s.dirty = true; }
      if (a === 'save-draft') { s.savedAt = new Date().toISOString(); s.dirty = false; oo.storage.setItem(M().DRAFT_KEY, JSON.stringify({ format: 'mock-mye-draft', simulated: true, formVersion: oo.version, savedAt: s.savedAt, values: s.values, rows: s.rows })); oo.onEvent({ type: 'draft-saved', at: s.savedAt }); }
      render(root, k, oo); });
  }
  return root;
}
function snapshot(root) { const { key, o } = root.__mp; return JSON.parse(JSON.stringify(state(key, o.version, o.storage))); }
function reset(key, storage) { memory.delete(key); if (storage) storage.removeItem(M().DRAFT_KEY); }
function savedDraft(storage) { try { const d = JSON.parse((storage || G.localStorage).getItem(M().DRAFT_KEY) || 'null'); return d && d.simulated === true ? d : null; } catch (e) { return null; } }
G.MockPortal = { mount, snapshot, reset, savedDraft, review: (root) => { const { key, o } = root.__mp; return review(state(key, o.version, o.storage), M().FORMS[o.version]); }, forget: (key) => memory.delete(key) };
})(typeof globalThis !== 'undefined' ? globalThis : this);
