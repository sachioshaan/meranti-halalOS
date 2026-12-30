/* MERANTI Browser Connector PoC — portal adapter for the MOCK MYeHALAL training form (fictional, simulated).
   Implements the ApplicationPortalAdapter contract: detectPage, readFields, mapFields, previewChanges,
   applyApprovedFields, verifyAppliedFields, report. Deterministic field maps only (connector/fieldmaps.js);
   no AI navigation, no network, no credentials, no cookies, no submission. Also validates transfer packages.
   The same file runs in the MERANTI in-app simulator and in the Chrome extension content script (byte-identical copy). */
(function (G) {
'use strict';
const M = () => G.MerantiConnectorMaps;
const PKG = { format: 'meranti-connector-transfer', version: 1, maxBytes: 200000, maxRows: 200, maxValue: 500 };
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const STATES = ['Ready', 'Missing in MERANTI', 'Missing in Portal', 'Different Value', 'Requires Review', 'Unsupported Field', 'Already Matched', 'Blocked'];
const norm = (v) => String(v ?? '').replace(/\s+/g, ' ').trim();
const same = (a, b) => norm(a).toLowerCase() === norm(b).toLowerCase();
const isDate = (s) => { if (!DATE.test(s)) return false; const d = new Date(s + 'T00:00:00Z'); return !isNaN(d) && d.toISOString().slice(0, 10) === s; };

// ---------------------------------------------------------------- transfer package validation (schema, version, allowlist)
function validatePackage(pkg, opts = {}) {
  const errors = [], form = pkg && pkg.target && M().FORMS[pkg.target.formVersion];
  const str = (v, max = PKG.maxValue) => v === null || (typeof v === 'string' && v.length <= max);
  try { if (JSON.stringify(pkg).length > PKG.maxBytes) errors.push('Package is larger than ' + PKG.maxBytes / 1000 + ' KB'); } catch (e) { errors.push('Package is not serialisable'); }
  if (!pkg || typeof pkg !== 'object' || Array.isArray(pkg)) return { ok: false, errors: ['Package must be a JSON object'] };
  const allowedTop = ['format', 'version', 'simulated', 'notice', 'packageId', 'createdAt', 'createdBy', 'application', 'target', 'fields', 'rows', 'approval'];
  for (const k of Object.keys(pkg)) if (!allowedTop.includes(k)) errors.push('Unexpected property “' + k + '”');
  if (pkg.format !== PKG.format) errors.push('Unknown format (expected ' + PKG.format + ')');
  if (pkg.version !== PKG.version) errors.push('Unsupported package version ' + JSON.stringify(pkg.version) + ' (supported: ' + PKG.version + ')');
  if (pkg.simulated !== true) errors.push('Only simulated (synthetic) packages are accepted');
  if (typeof pkg.packageId !== 'string' || !/^[A-Za-z0-9-]{4,64}$/.test(pkg.packageId)) errors.push('Missing or malformed packageId');
  const a = pkg.application || {};
  if (typeof a.id !== 'string' || !a.id || typeof a.ref !== 'string' || !Number.isInteger(a.version) || typeof a.snapshot !== 'string') errors.push('Application id, reference, version and snapshot are required');
  if (!pkg.target || pkg.target.system !== M().SYSTEM || !form) errors.push('Unknown target form (system ' + JSON.stringify(pkg.target?.system) + ', version ' + JSON.stringify(pkg.target?.formVersion) + ')');
  if (!Array.isArray(pkg.fields)) errors.push('fields must be a list');
  if (form && Array.isArray(pkg.fields)) {
    const allowed = new Set(form.fields.filter((f) => !f.portalOwned && !f.unsupported).map((f) => f.key)), seen = new Set();
    for (const f of pkg.fields) { if (!f || typeof f.key !== 'string' || !allowed.has(f.key)) { errors.push('Field not allowed for form ' + form.formVersion + ': ' + JSON.stringify(f && f.key)); continue; } if (seen.has(f.key)) errors.push('Duplicate field ' + f.key); seen.add(f.key); if (!str(f.value) || !str(f.source ?? null, 200)) errors.push('Invalid value for ' + f.key); }
  }
  const rows = pkg.rows || {};
  if (typeof rows !== 'object' || Array.isArray(rows)) errors.push('rows must be an object');
  else for (const [sec, list] of Object.entries(rows)) {
    const def = form && form.sections[sec]; if (!def) { errors.push('Unknown row section ' + sec); continue; }
    if (!Array.isArray(list) || list.length > PKG.maxRows) { errors.push('Section ' + sec + ' must be a list of at most ' + PKG.maxRows + ' rows'); continue; }
    const cols = new Set(def.cols.filter((c) => !c.unsupported).map((c) => c.col));
    for (const r of list) { if (!r || typeof r.cells !== 'object') { errors.push('Malformed row in ' + sec); continue; } for (const [c, v] of Object.entries(r.cells)) { if (!cols.has(c)) errors.push('Column not allowed in ' + sec + ': ' + c); else if (!str(v)) errors.push('Invalid value in ' + sec + '.' + c); } }
  }
  if (opts.expectApp && a.id !== opts.expectApp) errors.push('Package belongs to application ' + a.id + ', not ' + opts.expectApp);
  return { ok: !errors.length, errors };
}

// ---------------------------------------------------------------- adapter
class MockPortalAdapter {
  constructor(root, opts = {}) { this.root = root; this.log = []; this.run = { startedAt: null, completedAt: null }; this.now = opts.now || (() => new Date().toISOString()); }
  _form() { return M().FORMS[this.root.dataset.mockForm]; }
  _el(name) { return this.root.querySelector('[name="' + CSS.escape(name) + '"]'); }
  _note(type, detail) { this.log.push({ at: this.now(), type, detail }); }
  async detectPage() {
    const r = this.root, ok = r && r.dataset.mockSystem === M().SYSTEM && r.dataset.simulated === 'true';
    const info = { system: ok ? r.dataset.mockSystem : null, formVersion: ok ? r.dataset.mockForm : null, page: ok ? r.dataset.page : null, simulated: ok, supported: ok && !!M().FORMS[r.dataset.mockForm], banner: ok ? (r.querySelector('.mp-banner')?.textContent || '').includes('SIMULATED') : false };
    this._note('DETECT', JSON.stringify(info)); return info;
  }
  _rows(sec) {
    const def = this._form().sections[sec], out = [];
    for (const tr of this.root.querySelectorAll('table[data-section="' + sec + '"] tbody tr[data-row]')) { const i = Number(tr.dataset.row), cells = {}; for (const c of def.cols) { const el = tr.querySelector('[name="' + M().rowName(sec, i, c.col) + '"]') || tr.querySelector('[name="' + M().rowName(sec, i, c.col) + '_renamed"]'); cells[c.col] = el ? el.value : undefined; } out.push({ idx: i, cells }); }
    return out;
  }
  async readFields() {
    const form = this._form(), out = [];
    for (const f of form.fields) { const el = this._el(f.name); out.push({ key: f.key, name: f.name, label: f.label, page: f.page, present: !!el, value: el ? el.value : null, readonly: !!(el && (el.disabled || el.readOnly)), portalOwned: !!f.portalOwned, unsupported: !!f.unsupported }); }
    for (const sec of Object.keys(form.sections)) for (const r of this._rows(sec)) for (const [c, v] of Object.entries(r.cells)) out.push({ key: sec + '#' + r.idx + '.' + c, section: sec, row: r.idx, col: c, present: v !== undefined, value: v ?? null });
    return out;
  }
  async mapFields(pkg) {
    const form = this._form(), out = [], byKey = new Map((pkg.fields || []).map((f) => [f.key, f]));
    for (const f of form.fields) { const p = byKey.get(f.key); out.push({ id: f.key, kind: 'field', key: f.key, label: f.label, page: f.page, target: f.name, merantiValue: p ? p.value : null, source: p ? p.source || '' : '', review: p?.review || null, portalOwned: !!f.portalOwned, unsupported: !!f.unsupported, inPackage: !!p }); }
    for (const [sec, def] of Object.entries(form.sections)) {
      const seen = new Map();
      for (const r of (pkg.rows || {})[sec] || []) {
        const idv = norm(r.cells[def.idCol]), rowKey = idv.toLowerCase(); const dup = seen.has(rowKey); seen.set(rowKey, true);
        for (const c of def.cols) out.push({ id: sec + '[' + rowKey + '].' + c.col, kind: 'row', section: sec, rowKey, rowLabel: idv, col: c.col, isId: c.col === def.idCol, label: def.title + ' · ' + idv + ' · ' + c.label, page: def.page, merantiValue: c.unsupported ? null : (r.cells[c.col] ?? null), source: r.source || '', review: (r.review || {})[c.col] || null, unsupported: !!c.unsupported, date: c.type === 'date', duplicateInPackage: dup, inPackage: true });
      }
    }
    this.pkg = pkg; this.mappings = out; this._note('MAP', out.length + ' mapping item(s) for package ' + pkg.packageId); return out;
  }
  _findRow(sec, rowKey) { const def = this._form().sections[sec]; const hits = this._rows(sec).filter((r) => norm(r.cells[def.idCol]).toLowerCase() === rowKey); return { row: hits[0] || null, count: hits.length }; }
  _current(m) {
    if (m.kind === 'field') { const el = this._el(m.target); return { present: !!el, value: el ? el.value : null, readonly: !!(el && (el.disabled || el.readOnly)) }; }
    const { row, count } = this._findRow(m.section, m.rowKey); if (!row) return { present: true, rowMissing: true, value: '', count: 0 };
    const el = this.root.querySelector('[name="' + M().rowName(m.section, row.idx, m.col) + '"]'); return { present: !!el, value: el ? el.value : null, readonly: !!(el && el.disabled), count, idx: row.idx };
  }
  async previewChanges(mappings) {
    const det = await this.detectPage(), pv = this.pkg?.target?.formVersion, out = [];
    for (const m of mappings) {
      const cur = this._current(m), base = { ...m, current: cur.value, proposed: m.merantiValue };
      let state, reason = '';
      if (!det.supported) [state, reason] = ['Blocked', 'Not the mock training form'];
      else if (pv && pv !== det.formVersion) [state, reason] = ['Blocked', 'Form version mismatch: package is for ' + pv + ', page is ' + det.formVersion];
      else if (m.portalOwned) [state, reason] = ['Unsupported Field', 'Set by the portal, never written by the connector'];
      else if (m.unsupported) [state, reason] = ['Unsupported Field', 'MERANTI holds no value for this portal field'];
      else if (m.duplicateInPackage) [state, reason] = ['Blocked', 'Duplicate row in the MERANTI package — only the first is used'];
      else if (m.merantiValue == null || norm(m.merantiValue) === '') [state, reason] = cur.present && norm(cur.value) ? ['Missing in MERANTI', 'Portal has a value; MERANTI has none — nothing is changed'] : ['Missing in MERANTI', 'Unknown in MERANTI — left empty, never invented'];
      else if (m.date && !isDate(m.merantiValue)) [state, reason] = ['Blocked', 'Invalid date “' + m.merantiValue + '”'];
      else if (!cur.present) [state, reason] = ['Missing in Portal', 'Target field not found on the form (renamed or removed)'];
      else if (cur.count > 1) [state, reason] = ['Requires Review', 'The portal already has ' + cur.count + ' rows for “' + m.rowLabel + '”'];
      else if (same(cur.value, m.merantiValue)) [state, reason] = ['Already Matched', ''];
      else if (m.review) [state, reason] = ['Requires Review', m.review];
      else if (norm(cur.value) === '') [state, reason] = ['Ready', cur.rowMissing ? 'A new row will be added' : ''];
      else [state, reason] = ['Different Value', 'Portal value differs — kept unless you approve an overwrite'];
      out.push({ ...base, state, reason, readonly: !!cur.readonly });
    }
    if (det.supported) for (const [sec, def] of Object.entries(this._form().sections)) { // rows that exist only in the portal are reported, never deleted
      const keys = new Set(mappings.filter((m) => m.section === sec).map((m) => m.rowKey));
      for (const r of this._rows(sec)) { const id = norm(r.cells[def.idCol]); if (id && !keys.has(id.toLowerCase())) out.push({ id: sec + '{portal:' + id.toLowerCase() + '}', kind: 'portal-row', section: sec, label: def.title + ' · ' + id + ' (portal only)', page: def.page, current: id, proposed: null, merantiValue: null, state: 'Missing in MERANTI', reason: 'Row exists only in the portal — reported, never deleted' }); }
    }
    this.preview = out; this._note('PREVIEW', STATES.map((s) => s + ':' + out.filter((x) => x.state === s).length).join(' ')); return out;
  }
  _write(el, v) { const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }
  async applyApprovedFields(changes, ctx = {}) {
    // changes: [{id, overwrite}] for items the person approved. Everything else is reported as Skipped.
    if (!this.run.startedAt) this.run.startedAt = this.now();
    const approved = new Map(changes.map((c) => [c.id, c])), done = new Set(ctx.checkpoint || []), results = []; let writes = 0, interrupted = false;
    const rowItems = this.preview.filter((x) => x.kind === 'row'), groups = [...new Set(rowItems.map((x) => x.section + '\u0000' + x.rowKey))];
    const order = this.preview.filter((x) => x.kind === 'field').concat(groups.flatMap((g) => { const its = rowItems.filter((x) => x.section + '\u0000' + x.rowKey === g); return its.filter((x) => x.isId).concat(its.filter((x) => !x.isId)); }));
    for (const p of order) {
      const res = { id: p.id, label: p.label, state: p.state, proposed: p.proposed, before: p.current, outcome: 'Skipped', reason: '' }; results.push(res);
      const ap = approved.get(p.id);
      if (done.has(p.id)) { res.outcome = 'Success'; res.reason = 'Done before the interruption (checkpoint)'; res.fromCheckpoint = true; continue; }
      if (p.state === 'Already Matched') { res.outcome = 'Already Matched'; continue; }
      if (['Blocked', 'Unsupported Field', 'Missing in MERANTI'].includes(p.state)) { res.outcome = p.state === 'Blocked' ? 'Blocked' : 'Skipped'; res.reason = p.reason; continue; }
      if (!ap) { res.reason = 'Not selected'; continue; }
      if (interrupted) { res.reason = 'Not reached — transfer interrupted'; res.interrupted = true; continue; }
      if (p.state === 'Different Value' && !ap.overwrite) { res.reason = 'Existing portal value kept (overwrite not authorised)'; continue; }
      if (p.state === 'Missing in Portal') { res.outcome = 'Failed'; res.reason = p.reason; continue; }
      if (ctx.stopAfter != null && writes >= ctx.stopAfter) { interrupted = true; res.reason = 'Not reached — transfer interrupted'; res.interrupted = true; continue; }
      try {
        let el;
        if (p.kind === 'field') el = this._el(p.target);
        else {
          let { row, count } = this._findRow(p.section, p.rowKey);
          if (count > 1) { res.outcome = 'Failed'; res.reason = 'Duplicate rows in the portal for “' + p.rowLabel + '” — not changed'; continue; }
          if (!row) { if (!p.isId) { res.outcome = 'Failed'; res.reason = 'Row “' + p.rowLabel + '” does not exist (its name was not transferred)'; continue; }
            const add = this.root.querySelector('[data-action="add-row"][data-section="' + p.section + '"]'); if (!add) { res.outcome = 'Failed'; res.reason = 'The form offers no way to add a row'; continue; }
            add.click(); const rows = this._rows(p.section); row = rows[rows.length - 1]; res.addedRow = true; }
          el = this.root.querySelector('[name="' + M().rowName(p.section, row.idx, p.col) + '"]');
        }
        if (!el) { res.outcome = 'Failed'; res.reason = 'Target field not found (renamed or removed)'; continue; }
        if (el.disabled || el.readOnly) { res.outcome = 'Failed'; res.reason = 'Target field is read-only'; continue; }
        if (p.kind === 'field' && el.tagName === 'SELECT' && ![...el.options].some((o) => o.value === p.proposed)) { res.outcome = 'Failed'; res.reason = 'Value “' + p.proposed + '” is not an option of this field'; continue; }
        this._write(el, p.proposed); writes++; res.outcome = 'Success'; res.written = p.proposed;
      } catch (e) { res.outcome = 'Failed'; res.reason = 'Error: ' + (e.message || e); }
    }
    this.results = results; this.interrupted = interrupted; this._note('APPLY', results.filter((r) => r.outcome === 'Success').length + ' written' + (interrupted ? ' (interrupted)' : ''));
    return results;
  }
  async verifyAppliedFields(results) {
    const out = [];
    for (const r of results) {
      if (r.outcome !== 'Success') { out.push({ ...r, verification: r.outcome === 'Already Matched' ? 'Verified' : 'Not applicable' }); continue; }
      const p = (this.preview || []).find((x) => x.id === r.id) || {}, cur = this._current(p);
      const ok = cur.present && same(cur.value, r.proposed);
      out.push({ ...r, actual: cur.value, verification: ok ? 'Verified' : 'Mismatch', reason: ok ? r.reason : 'Portal shows “' + (cur.value ?? 'nothing') + '” instead of “' + r.proposed + '”' });
    }
    this.verified = out; this.run.completedAt = this.now(); this._note('VERIFY', out.filter((x) => x.verification === 'Verified').length + ' verified, ' + out.filter((x) => x.verification === 'Mismatch').length + ' mismatch');
    return out;
  }
  async report() {
    const v = this.verified || [], c = (o) => v.filter((x) => x.outcome === o).length;
    return { system: M().SYSTEM, formVersion: this.root.dataset.mockForm, packageId: this.pkg?.packageId || null, applicationId: this.pkg?.application?.id || null, startedAt: this.run.startedAt, completedAt: this.run.completedAt, interrupted: !!this.interrupted,
      counts: { success: c('Success'), verified: v.filter((x) => x.verification === 'Verified' && x.outcome === 'Success').length, mismatch: v.filter((x) => x.verification === 'Mismatch').length, failed: c('Failed'), skipped: c('Skipped'), alreadyMatched: c('Already Matched'), blocked: c('Blocked') },
      items: v.map((x) => ({ id: x.id, label: x.label, outcome: x.outcome, verification: x.verification, reason: x.reason || '', before: x.before ?? null, proposed: x.proposed ?? null, actual: x.actual ?? null })), log: this.log.slice() };
  }
}
G.MerantiConnector = { PKG, STATES, validatePackage, MockPortalAdapter, isDate };
})(typeof globalThis !== 'undefined' ? globalThis : this);
