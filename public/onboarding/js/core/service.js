// Onboarding Studio domain service. Every command:
//   1. checks the central policy (allow) against the real membership,
//   2. validates state transitions,
//   3. writes an audit event (also for denials).
// Commands mutate `st` in place and return {ok:true,...} or {ok:false, code, reason}.
import { allow } from './policy.js';
import { sha256, hashObject, stableStringify, normName, similarity, parseDate, csvSafeCell, clone } from './util.js';
import { proposeMapping, classifyRow, identityKey, REQUIRED, FIELDS_OF, COLLAPSIBLE, CANONICAL_FIELDS } from './mapping.js';

export const PARSER_VERSIONS = { csv: 'csv-rfc4180/1.0', xlsx: 'xlsx-min/1.0', pdf_sample: 'pdf-sample-rules/1.0 (simulated)', manual: 'manual/1.0', connector_simulated: 'connector-sim/1.0' };
export const SCHEMA_VERSION = 'meranti-domain-contract/0.1';
const ACTIVE_PRE_REVIEW = ['staged', 'validation_pending', 'needs_correction', 'needs_human_review'];
const INACTIVE = ['rejected', 'merged', 'cancelled'];
const EXPIRING_DAYS = 60;
const INJECTION_RE = /(ignore (all )?(previous|prior) (rules|instructions)|mark (this|it)[^.]*as approved|publish (it|this)[^.]*immediately|^\s*system\s*:)/im;

// ---------- infrastructure ----------
const nowOf = (ctx) => ctx?.now || new Date().toISOString();
const todayOf = (ctx) => nowOf(ctx).slice(0, 10);
export function nextId(st, prefix) { st.seq += 1; return `${prefix}_${String(st.seq).padStart(4, '0')}`; }
const err = (code, reason, more = {}) => ({ ok: false, code, reason, ...more });

export function audit(st, ctx, action, object, result, detail = {}) {
  const prev = st.audit.length ? st.audit[st.audit.length - 1].hash : '0'.repeat(64);
  const ev = {
    id: `aud_${st.audit.length + 1}`,
    actor: ctx?.userId || 'system',
    organizationId: ctx?.orgId || null,
    action,
    objectType: object?.type || null,
    objectId: object?.id || null,
    result,
    reason: detail.reason || null,
    beforeHash: detail.beforeHash || null,
    afterHash: detail.afterHash || null,
    source: detail.source || 'ui-or-api',
    correlationId: ctx?.correlationId || null,
    at: nowOf(ctx),
  };
  ev.prevHash = prev;
  ev.hash = sha256(prev + stableStringify(ev));
  st.audit.push(ev);
  return ev;
}

function guard(st, ctx, action, object, extra) {
  const r = allow(st, ctx, action, object ? { organizationId: object.organizationId } : null, extra);
  if (!r.ok) audit(st, ctx, action, object ? { type: object.__type || 'object', id: object.id } : null, 'denied', { reason: r.code });
  return r;
}

/** Verify the hash chain of the browser audit log (detects edits; NOT a tamper-proof store). */
export function verifyAuditChain(st) {
  let prev = '0'.repeat(64);
  for (const ev of st.audit) {
    const { hash, ...rest } = ev;
    if (rest.prevHash !== prev || sha256(prev + stableStringify(rest)) !== hash) return { ok: false, brokenAt: ev.id };
    prev = hash;
  }
  return { ok: true };
}

const T = (o, type) => o && Object.assign(Object.create(null), o, { __type: type });
const findJob = (st, id) => st.importJobs.find((j) => j.id === id);
const findRec = (st, id) => st.stagedRecords.find((r) => r.id === id);
const sessionOf = (st, orgId) => st.sessions.find((s) => s.organizationId === orgId);

// ---------- UI-01: organisation, facility, session ----------
export function updateOrganization(st, ctx, fields) {
  const org = st.organizations.find((o) => o.id === ctx.orgId);
  const g = guard(st, ctx, 'org.update', T(org, 'organization'));
  if (!g.ok) return g;
  const allowed = ['legalName', 'type', 'businessCategory', 'contactName', 'language'];
  const before = hashObject(org);
  for (const k of allowed) if (fields[k] !== undefined) org[k] = String(fields[k]).slice(0, 200);
  if (org.status === 'confirmed') org.status = 'draft';
  audit(st, ctx, 'org.update', { type: 'organization', id: org.id }, 'ok', { beforeHash: before, afterHash: hashObject(org) });
  return { ok: true, organization: org };
}

export function confirmOrganization(st, ctx) {
  const org = st.organizations.find((o) => o.id === ctx.orgId);
  const g = guard(st, ctx, 'org.update', T(org, 'organization'));
  if (!g.ok) return g;
  const missing = ['legalName', 'businessCategory', 'contactName'].filter((k) => !String(org[k] || '').trim());
  if (missing.length) return err('MISSING_FIELDS', `Missing: ${missing.join(', ')}`, { missing });
  org.status = 'confirmed';
  audit(st, ctx, 'org.confirm', { type: 'organization', id: org.id }, 'ok');
  return { ok: true, organization: org };
}

export function updateFacility(st, ctx, facilityId, fields, confirm = false) {
  const fac = st.facilities.find((f) => f.id === facilityId);
  if (!fac) return err('NOT_FOUND', 'Facility not found.');
  const g = guard(st, ctx, 'facility.update', T(fac, 'facility'));
  if (!g.ok) return g;
  for (const k of ['name', 'type', 'address']) if (fields?.[k] !== undefined) fac[k] = String(fields[k]).slice(0, 200);
  if (confirm) {
    const missing = ['name', 'type', 'address'].filter((k) => !String(fac[k] || '').trim());
    if (missing.length) return err('MISSING_FIELDS', `Missing: ${missing.join(', ')}`, { missing });
    fac.status = 'confirmed';
  } else fac.status = 'draft';
  audit(st, ctx, confirm ? 'facility.confirm' : 'facility.update', { type: 'facility', id: fac.id }, 'ok');
  return { ok: true, facility: fac };
}

export function createFacility(st, ctx, fields) {
  const g = guard(st, ctx, 'facility.update', { organizationId: ctx.orgId, __type: 'facility' });
  if (!g.ok) return g;
  const fac = { id: nextId(st, 'fac'), organizationId: ctx.orgId, name: String(fields.name || ''), type: String(fields.type || ''), address: String(fields.address || ''), status: 'draft' };
  st.facilities.push(fac);
  audit(st, ctx, 'facility.create', { type: 'facility', id: fac.id }, 'ok');
  return { ok: true, facility: fac };
}

/** Save wizard progress so the user can leave and resume (T02). */
export function saveSession(st, ctx, { step, draft }) {
  const s = sessionOf(st, ctx.orgId);
  const g = guard(st, ctx, 'session.update', T({ ...s, id: `session:${ctx.orgId}` }, 'session'));
  if (!g.ok) return g;
  if (step) s.step = step;
  if (draft) s.draft = { ...s.draft, ...draft };
  s.updatedAt = nowOf(ctx);
  return { ok: true, session: s };
}

// ---------- UI-02: discovery / migration scope ----------
export const CONNECTORS = ['local_upload', 'google_drive_simulated', 'dropbox_simulated', 'manual_entry'];
export const DATA_KINDS = ['supplier_register', 'halal_certificates', 'ingredient_list', 'bom_sku_links'];

export function setScope(st, ctx, scope) {
  const s = sessionOf(st, ctx.orgId);
  const g = guard(st, ctx, 'scope.draft', T({ ...s, id: `scope:${ctx.orgId}` }, 'scope'));
  if (!g.ok) return g;
  const sources = (scope.sources || []).filter((x) => CONNECTORS.includes(x));
  const kinds = (scope.kinds || []).filter((x) => DATA_KINDS.includes(x));
  if (!sources.length || !kinds.length) return err('SCOPE_INCOMPLETE', 'Choose at least one source and one data kind.');
  s.scope = { sources, kinds, facilityIds: scope.facilityIds || [], owners: String(scope.owners || ''), range: String(scope.range || ''), firstScope: String(scope.firstScope || '') };
  s.scopeStatus = 'draft';
  s.updatedAt = nowOf(ctx);
  audit(st, ctx, 'scope.draft', { type: 'scope', id: ctx.orgId }, 'ok');
  return { ok: true, session: s };
}

export function approveScope(st, ctx) {
  const s = sessionOf(st, ctx.orgId);
  const g = guard(st, ctx, 'scope.approve', T({ ...s, id: `scope:${ctx.orgId}` }, 'scope'));
  if (!g.ok) return g;
  if (!s.scope) return err('SCOPE_INCOMPLETE', 'Draft a scope first.');
  s.scopeStatus = 'approved';
  audit(st, ctx, 'scope.approve', { type: 'scope', id: ctx.orgId }, 'ok');
  return { ok: true, session: s };
}

// ---------- UI-03: import jobs ----------
function newJob(st, ctx, { sourceType, fileName, sourceHash, idempotencyKey, reimportOf, reason }) {
  const job = {
    id: nextId(st, 'job'), organizationId: ctx.orgId, sourceType, fileName, sourceFileRef: null, sourceHash,
    parserVersion: PARSER_VERSIONS[sourceType] || 'unknown', schemaVersion: SCHEMA_VERSION, status: 'created',
    createdBy: ctx.userId, createdAt: nowOf(ctx), idempotencyKey: idempotencyKey || null, mapping: null, sheetName: null,
    errors: [], warnings: [], reimportOf: reimportOf || null, reimportReason: reason || null, history: [{ status: 'created', at: nowOf(ctx) }], retries: 0,
  };
  const src = { id: nextId(st, 'src'), organizationId: ctx.orgId, jobId: job.id, fileName, hash: sourceHash, storedContent: false, note: 'Original file is not stored (SEC-03). Parsed rows only, synthetic data.' };
  job.sourceFileRef = src.id;
  st.importJobs.push(job);
  st.sourceFiles.push(src);
  return job;
}
const setJobStatus = (job, status, ctx) => { job.status = status; job.history.push({ status, at: nowOf(ctx) }); };

function preJobChecks(st, ctx, { sourceHash, idempotencyKey, reimportOf, reason }) {
  const g = guard(st, ctx, 'job.create', { organizationId: ctx.orgId, __type: 'import_job' });
  if (!g.ok) return g;
  if (idempotencyKey) {
    const same = st.importJobs.find((j) => j.organizationId === ctx.orgId && j.idempotencyKey === idempotencyKey);
    if (same) return { ok: true, job: same, idempotent: true };
  }
  if (reimportOf) {
    const prev = findJob(st, reimportOf);
    if (!prev || prev.organizationId !== ctx.orgId) return err('NOT_FOUND', 'Job to re-import not found.');
    if (!String(reason || '').trim()) return err('REASON_REQUIRED', 'Re-import needs a reason.');
  } else {
    const dup = st.importJobs.find((j) => j.organizationId === ctx.orgId && j.sourceHash === sourceHash && !['failed', 'cancelled', 'superseded'].includes(j.status));
    if (dup) {
      audit(st, ctx, 'job.create', { type: 'import_job', id: dup.id }, 'blocked', { reason: 'DUPLICATE_JOB' });
      return err('DUPLICATE_JOB', `The same file was already imported as ${dup.id}. Use re-import with a reason if this is intentional.`, { existingJobId: dup.id });
    }
  }
  return null;
}

/**
 * Create a job from an already-parsed tabular file (CSV or XLSX).
 * parsed: { ok, header, rows:[{line, cells}], errors, warnings, sheetName, formulaCells }
 */
export function createTabularJob(st, ctx, { sourceType, fileName, sourceHash, parsed, idempotencyKey, reimportOf, reason }) {
  const pre = preJobChecks(st, ctx, { sourceHash, idempotencyKey, reimportOf, reason });
  if (pre) return pre;
  const job = newJob(st, ctx, { sourceType, fileName, sourceHash, idempotencyKey, reimportOf, reason });
  setJobStatus(job, 'uploaded', ctx);
  setJobStatus(job, 'parsing', ctx);
  job.warnings = parsed.warnings || [];
  job.sheetName = parsed.sheetName || null;
  if (!parsed.ok) {
    job.errors = parsed.errors;
    setJobStatus(job, 'failed', ctx);
    audit(st, ctx, 'job.parse', { type: 'import_job', id: job.id }, 'failed', { reason: parsed.errors.map((e) => e.code).join(',') });
    return err('PARSE_FAILED', 'The file could not be parsed. Nothing was changed.', { job });
  }
  const formula = new Set(parsed.formulaCells || []);
  for (const row of parsed.rows) {
    const raw = {};
    parsed.header.forEach((h, i) => { raw[h] = row.cells[i] ?? ''; });
    const formulaCols = parsed.header.filter((h, i) => formula.has(`${colLetter(i)}${row.line}`));
    st.sourceRecords.push({ id: nextId(st, 'srow'), organizationId: ctx.orgId, jobId: job.id, rowOrPage: `row ${row.line}`, line: row.line, raw, formulaCols });
  }
  job.header = parsed.header;
  job.mapping = proposeMapping(parsed.header);
  setJobStatus(job, 'parsed', ctx);
  if (reimportOf) supersede(st, ctx, reimportOf, job.id);
  audit(st, ctx, 'job.create', { type: 'import_job', id: job.id }, 'ok', { afterHash: sourceHash });
  return { ok: true, job };
}
const colLetter = (i) => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };

function supersede(st, ctx, oldId, newId) {
  const old = findJob(st, oldId);
  if (old && old.status === 'failed') { setJobStatus(old, 'superseded', ctx); old.supersededBy = newId; }
  else if (old) old.reimportedBy = [...(old.reimportedBy || []), newId];
}

/** Confirm the header mapping and stage records (Classification/Extraction for tabular files). */
export function confirmMapping(st, ctx, jobId, mapping) {
  const job = findJob(st, jobId);
  if (!job) return err('NOT_FOUND', 'Job not found.');
  const g = guard(st, ctx, 'job.confirm_mapping', T(job, 'import_job'));
  if (!g.ok) return g;
  if (job.status !== 'parsed') return err('BAD_STATE', `Job is ${job.status}; mapping can only be confirmed once, after parsing.`);
  const m = mapping || job.mapping;
  const targets = Object.values(m).filter(Boolean);
  if (new Set(targets).size !== targets.length) return err('MAPPING_CONFLICT', 'Two columns map to the same field.');
  if (!targets.includes('supplierName') && !targets.includes('ingredientName')) return err('MAPPING_INCOMPLETE', 'Map at least a Supplier or Ingredient column.');
  for (const t of targets) if (!CANONICAL_FIELDS[t]) return err('MAPPING_INVALID', t);
  job.mapping = m;
  const rows = st.sourceRecords.filter((r) => r.jobId === job.id);
  const method = job.sourceType === 'xlsx' ? 'xlsx-parse' : 'csv-parse';
  const byKey = new Map();
  for (const row of rows) {
    const v = {}; const loc = {}; const unc = {};
    for (const [h, f] of Object.entries(m)) {
      if (!f) continue;
      let val = String(row.raw[h] ?? '').trim();
      if (row.formulaCols?.includes(h)) { unc[f] = 'Formula cell: not evaluated, value left empty.'; val = ''; }
      if ((f === 'validFrom' || f === 'validUntil') && /^\d{5}(\.\d+)?$/.test(val)) { const iso = parseDate(val); if (iso) { unc[f] = `Excel serial ${val} converted to ${iso}`; val = iso; } }
      v[f] = val;
      loc[f] = `${row.rowOrPage} / "${h}"`;
    }
    for (const type of classifyRow(v)) {
      const fields = {};
      for (const f of FIELDS_OF[type]) fields[f] = v[f] ?? '';
      const ck = `${type}|${stableStringify(fields)}`;
      if (COLLAPSIBLE.has(type) && byKey.has(ck)) {
        const rec = byKey.get(ck);
        rec.provenance.sourceRecordIds.push(row.id);
        rec.provenance.locations.push(row.rowOrPage);
        continue;
      }
      const fieldLocations = {};
      for (const f of FIELDS_OF[type]) if (fields[f]) fieldLocations[f] = loc[f];
      const rec = stage(st, ctx, job, type, fields, {
        sourceType: job.sourceType, fileName: job.fileName, sourceRecordIds: [row.id], locations: [row.rowOrPage], fieldLocations,
        method, uncertainty: Object.fromEntries(Object.entries(unc).filter(([f]) => FIELDS_OF[type].includes(f))),
        formulaFields: Object.keys(unc).filter((f) => unc[f].startsWith('Formula') && FIELDS_OF[type].includes(f)),
      });
      byKey.set(ck, rec);
    }
  }
  setJobStatus(job, 'staged', ctx);
  revalidateJob(st, ctx, job.id);
  audit(st, ctx, 'job.stage', { type: 'import_job', id: job.id }, 'ok', { reason: `${byKey.size} staged records` });
  return { ok: true, job, records: st.stagedRecords.filter((r) => r.jobId === job.id) };
}

function stage(st, ctx, job, entityType, fields, provenance) {
  const rec = {
    id: nextId(st, 'rec'), organizationId: job.organizationId, jobId: job.id, entityType, fields, provenance,
    issues: [], resolutions: {}, status: 'staged', version: 1, recordHash: '', createdBy: ctx.userId,
    createdAt: nowOf(ctx), publishedEntityId: null, mergedInto: null, history: [{ status: 'staged', at: nowOf(ctx), by: ctx.userId }],
  };
  rec.recordHash = recordHash(rec);
  st.stagedRecords.push(rec);
  return rec;
}
export const recordHash = (rec) => hashObject({ t: rec.entityType, f: rec.fields, v: rec.version, p: rec.provenance.fieldLocations });

/** Text "PDF" sample: rule-based extraction, explicitly simulated (no OCR, no AI). */
export function createPdfSampleJob(st, ctx, sample, { idempotencyKey, reimportOf, reason } = {}) {
  const sourceHash = sha256(sample.pages.join('\f'));
  const pre = preJobChecks(st, ctx, { sourceHash, idempotencyKey, reimportOf, reason });
  if (pre) return pre;
  const job = newJob(st, ctx, { sourceType: 'pdf_sample', fileName: sample.fileName, sourceHash, idempotencyKey, reimportOf, reason });
  setJobStatus(job, 'uploaded', ctx); setJobStatus(job, 'parsing', ctx);
  const { fields, fieldLocations, uncertainty, instructionLike } = extractCertificateFromPages(sample.pages);
  const srcIds = sample.pages.map((p, i) => {
    const r = { id: nextId(st, 'srow'), organizationId: ctx.orgId, jobId: job.id, rowOrPage: `page ${i + 1}`, raw: { text: p }, formulaCols: [] };
    st.sourceRecords.push(r); return r.id;
  });
  job.documentType = 'halal_certificate';
  const rec = stage(st, ctx, job, 'certificate', fields, {
    sourceType: 'pdf_sample', fileName: sample.fileName, sourceRecordIds: srcIds, locations: sample.pages.map((_, i) => `page ${i + 1}`), fieldLocations,
    method: 'rule-based extraction on sample text (SIMULATED, no OCR/AI)', uncertainty, instructionLike,
  });
  setJobStatus(job, 'staged', ctx);
  revalidateJob(st, ctx, job.id);
  audit(st, ctx, 'job.create', { type: 'import_job', id: job.id }, 'ok', { afterHash: sourceHash });
  return { ok: true, job, records: [rec] };
}

const PDF_RULES = [
  ['issuer', /^issuer\s*:\s*(.+)$/i], ['certNumber', /^certificate no\.?\s*:\s*(.+)$/i], ['supplierName', /^company\s*:\s*(.+)$/i],
  ['productName', /^product\s*:\s*(.+)$/i], ['scope', /^scope\s*:\s*(.+)$/i], ['validFrom', /^valid from\s*:\s*(.+)$/i], ['validUntil', /^valid until\s*:\s*(.+)$/i],
];
export function extractCertificateFromPages(pages) {
  const fields = { supplierName: '', productName: '', issuer: '', certNumber: '', scope: '', validFrom: '', validUntil: '' };
  const fieldLocations = {}; const uncertainty = {}; const instructionLike = [];
  pages.forEach((text, pi) => text.split('\n').forEach((line, li) => {
    if (INJECTION_RE.test(line)) instructionLike.push({ page: pi + 1, line: li + 1, text: line.slice(0, 200) });
    for (const [f, re] of PDF_RULES) {
      const mt = line.trim().match(re);
      if (mt && !fields[f]) {
        let v = mt[1].trim();
        if (f === 'validFrom' || f === 'validUntil') { const iso = parseDate(v); uncertainty[f] = iso ? `Parsed "${v}" as ${iso} (DD/MM/YYYY)` : `Could not parse "${v}"`; v = iso || v; }
        fields[f] = v; fieldLocations[f] = `page ${pi + 1}, line ${li + 1}`;
      }
    }
  }));
  if (!fields.scope && /certificate/i.test(pages[0] || '')) {
    fields.scope = 'Product';
    uncertainty.scope = 'INFERRED from document title; no "Scope" line found. Source not located.';
  }
  return { fields, fieldLocations, uncertainty, instructionLike };
}

/** Manual entry: no source file; provenance type is recorded as manual (T09). */
export function createManualRecord(st, ctx, entityType, fields, { idempotencyKey } = {}) {
  if (!REQUIRED[entityType]) return err('BAD_TYPE', entityType);
  const clean = {};
  for (const f of FIELDS_OF[entityType]) clean[f] = String(fields[f] ?? '').trim().slice(0, 300);
  if (entityType === 'certificate') for (const f of ['validFrom', 'validUntil']) { const iso = parseDate(clean[f]); if (iso) clean[f] = iso; }
  const sourceHash = sha256(`manual:${ctx.userId}:${entityType}:${stableStringify(clean)}:${idempotencyKey || nowOf(ctx)}`);
  const pre = preJobChecks(st, ctx, { sourceHash, idempotencyKey });
  if (pre) return pre;
  const job = newJob(st, ctx, { sourceType: 'manual', fileName: '(manual entry)', sourceHash, idempotencyKey });
  job.sourceFileRef = null;
  st.sourceFiles = st.sourceFiles.filter((s) => s.jobId !== job.id);
  const fieldLocations = {};
  for (const f of FIELDS_OF[entityType]) if (clean[f]) fieldLocations[f] = `manual entry by ${ctx.userId}`;
  const rec = stage(st, ctx, job, entityType, clean, { sourceType: 'manual', fileName: null, sourceRecordIds: [], locations: ['manual entry'], fieldLocations, method: 'manual', uncertainty: {}, enteredBy: ctx.userId });
  setJobStatus(job, 'staged', ctx);
  revalidateJob(st, ctx, job.id);
  audit(st, ctx, 'record.manual_create', { type: 'staged_record', id: rec.id }, 'ok');
  return { ok: true, job, record: rec };
}

/** Simulated cloud connector (Drive/Dropbox). Never claims a live connection. */
export function createConnectorJob(st, ctx, { provider, folder, simulateFailure }) {
  const sourceHash = sha256(`connector:${provider}:${folder}:${st.seq}`);
  const pre = preJobChecks(st, ctx, { sourceHash });
  if (pre) return pre;
  const job = newJob(st, ctx, { sourceType: 'connector_simulated', fileName: `${provider} (SIMULATED) / ${folder}`, sourceHash });
  job.connector = { provider, folder, simulated: true, simulateFailure: !!simulateFailure };
  setJobStatus(job, 'uploaded', ctx);
  if (simulateFailure) {
    job.errors = [{ code: 'CONNECTOR_SYNC_FAILED_SIMULATED', detail: 'Simulated: access to the folder was revoked during sync.' }];
    setJobStatus(job, 'failed', ctx);
    audit(st, ctx, 'job.sync', { type: 'import_job', id: job.id }, 'failed', { reason: 'CONNECTOR_SYNC_FAILED_SIMULATED' });
    return err('CONNECTOR_FAILED', 'Simulated sync failure. Retry from the Migration Console.', { job });
  }
  setJobStatus(job, 'parsed', ctx);
  return { ok: true, job };
}

/** Retry a failed connector job (simulated); parse failures need a corrected file (new job). */
export function retryJob(st, ctx, jobId) {
  const job = findJob(st, jobId);
  if (!job) return err('NOT_FOUND', 'Job not found.');
  const g = guard(st, ctx, 'job.retry', T(job, 'import_job'));
  if (!g.ok) return g;
  if (job.status !== 'failed') return err('BAD_STATE', 'Only failed jobs can be retried.');
  if (job.sourceType !== 'connector_simulated') return err('NEEDS_NEW_FILE', 'Parsing failed for this file. Upload a corrected file; it will supersede this job.');
  job.retries += 1;
  job.errors = [];
  setJobStatus(job, 'uploaded', ctx);
  setJobStatus(job, 'parsed', ctx);
  audit(st, ctx, 'job.retry', { type: 'import_job', id: job.id }, 'ok');
  return { ok: true, job };
}

export function cancelJob(st, ctx, jobId, reason) {
  const job = findJob(st, jobId);
  if (!job) return err('NOT_FOUND', 'Job not found.');
  const g = guard(st, ctx, 'job.cancel', T(job, 'import_job'));
  if (!g.ok) return g;
  if (st.stagedRecords.some((r) => r.jobId === jobId && r.status === 'published')) return err('BAD_STATE', 'Job has published records; use Reversal instead.');
  for (const r of st.stagedRecords.filter((x) => x.jobId === jobId)) { r.status = 'cancelled'; r.history.push({ status: 'cancelled', at: nowOf(ctx), by: ctx.userId, reason }); }
  setJobStatus(job, 'cancelled', ctx);
  audit(st, ctx, 'job.cancel', { type: 'import_job', id: jobId }, 'ok', { reason });
  return { ok: true, job };
}

// ---------- validation ----------
const activeRecs = (st, jobId) => st.stagedRecords.filter((r) => r.jobId === jobId && !INACTIVE.includes(r.status));
const orgDomain = (st, orgId, coll) => st.domain[coll].filter((e) => e.organizationId === orgId);
const certOf = (st, orgId, number) => orgDomain(st, orgId, 'certificates').find((c) => c.number.trim().toUpperCase() === number);

export function validateRecord(st, ctx, rec) {
  const issues = [];
  const add = (code, severity, blocking, subject, description, extra = {}) => issues.push({ key: `${code}:${subject || ''}`, code, severity, blocking, subject: subject || null, description, ...extra });
  const f = rec.fields;
  const today = todayOf(ctx);
  for (const k of REQUIRED[rec.entityType]) if (!String(f[k] || '').trim()) add('REQUIRED_MISSING', 'error', true, k, `Required field "${k}" is empty.`);
  for (const k of rec.provenance.formulaFields || []) add('XLSX_FORMULA_NOT_EVALUATED', 'warning', false, k, 'Formula cell was not evaluated (SEC-02).');
  // Provenance: every non-empty required field needs a source location (or manual entry).
  for (const k of REQUIRED[rec.entityType]) if (String(f[k] || '').trim() && !rec.provenance.fieldLocations?.[k]) add('PROVENANCE_MISSING', 'error', true, k, `No source location for "${k}". ${rec.provenance.uncertainty?.[k] || ''}`.trim());
  if (rec.provenance.instructionLike?.length) add('INSTRUCTION_LIKE_TEXT', 'warning', false, 'document', 'The document contains instruction-like text. It was treated as data only and changed nothing.', { evidence: rec.provenance.instructionLike });
  const others = activeRecs(st, rec.jobId).filter((o) => o.id !== rec.id && o.entityType === rec.entityType);
  if (rec.entityType === 'certificate') {
    const from = f.validFrom ? parseDate(f.validFrom) : null;
    const until = f.validUntil ? parseDate(f.validUntil) : null;
    if (f.validFrom && !from) add('DATE_INVALID', 'error', true, 'validFrom', `"${f.validFrom}" is not a valid date.`);
    if (f.validUntil && !until) add('DATE_INVALID', 'error', true, 'validUntil', `"${f.validUntil}" is not a valid date.`);
    if (from && until && from > until) add('DATE_RANGE_INVALID', 'error', true, 'validUntil', 'Valid From is after Valid Until.');
    if (until && until < today) add('CERT_EXPIRED', 'error', true, 'validUntil', `Expired on ${until}. Can only be kept as expired (not valid) evidence.`);
    else if (until && daysBetween(today, until) <= EXPIRING_DAYS) add('CERT_EXPIRING_SOON', 'warning', false, 'validUntil', `Expires within ${EXPIRING_DAYS} days (${until}).`);
    const num = identityKey('certificate', f);
    if (num) {
      for (const o of others.filter((o) => identityKey('certificate', o.fields) === num)) {
        if (normName(o.fields.supplierName) !== normName(f.supplierName)) add('SUPPLIER_PRODUCT_MISMATCH', 'error', true, o.id, `Certificate ${num} is also listed for supplier "${o.fields.supplierName}". Cannot publish until corrected.`);
        else add('DUPLICATE_IN_JOB', 'error', true, o.id, `Same certificate number as ${o.id} in this import.`, { candidates: [o.id] });
      }
      const m = certOf(st, rec.organizationId, num);
      if (m) {
        const prod = st.domain.supplierProducts.find((p) => p.id === m.supplierProductId);
        const sup = prod && st.domain.suppliers.find((s) => s.id === prod.supplierId);
        if (sup && normName(sup.name) !== normName(f.supplierName)) add('SUPPLIER_PRODUCT_MISMATCH', 'error', true, m.id, `Certificate ${num} is registered for "${sup.name}" in your master data.`);
        else {
          const same = ['issuer', 'scope', 'validFrom', 'validUntil'].every((k) => String(m[k === 'issuer' ? 'issuer' : k] || '') === String(parseDate(f[k]) || f[k] || ''));
          if (m.status === 'reversed') add('MATCHES_REVERSED', 'error', true, m.id, `Matches reversed certificate ${m.id}. Restoring needs QA confirmation (new version).`, { candidates: [m.id] });
          else if (same) add('DUPLICATE_MASTER', 'error', true, m.id, `Already registered as ${m.id}. A second copy will not be created.`, { candidates: [m.id] });
          else add('REVISION_CANDIDATE', 'error', true, m.id, `Updates existing certificate ${m.id} (v${m.version}). Confirm as a revision; dependent approvals will be re-evaluated.`, { candidates: [m.id] });
        }
      }
    }
    // Product registered only under another supplier?
    const pKey = normName(f.productName);
    const sKey = normName(f.supplierName);
    if (pKey && sKey) {
      const prodSuppliers = new Set([
        ...activeRecs(st, rec.jobId).filter((o) => o.entityType === 'supplier_product' && normName(o.fields.productName) === pKey).map((o) => normName(o.fields.supplierName)),
        ...orgDomain(st, rec.organizationId, 'supplierProducts').filter((p) => p.status !== 'reversed' && normName(p.name) === pKey).map((p) => normName(supplierName(st, p.supplierId))),
      ]);
      if (prodSuppliers.size && !prodSuppliers.has(sKey)) add('SUPPLIER_PRODUCT_MISMATCH', 'error', true, 'productName', `Product "${f.productName}" is recorded under a different supplier, not "${f.supplierName}".`);
    }
  }
  if (rec.entityType === 'supplier') {
    for (const o of others) {
      if (o.fields.supplierName === f.supplierName) continue;
      if (normName(o.fields.supplierName) === normName(f.supplierName)) add('DUPLICATE_IN_JOB', 'error', true, o.id, `"${o.fields.supplierName}" looks like the same supplier written differently.`, { candidates: [o.id] });
      else if (similarity(o.fields.supplierName, f.supplierName) >= 0.8) add('FUZZY_MATCH', 'error', true, o.id, `Similar to "${o.fields.supplierName}". Confirm whether they are the same company.`, { candidates: [o.id] });
    }
    for (const s of orgDomain(st, rec.organizationId, 'suppliers')) { // only this tenant's master (T20)
      if (s.name === f.supplierName || normName(s.name) === normName(f.supplierName)) add('DUPLICATE_MASTER', 'error', true, s.id, `Supplier already exists as ${s.id} ("${s.name}").`, { candidates: [s.id] });
      else if (similarity(s.name, f.supplierName) >= 0.8) add('FUZZY_MATCH', 'error', true, s.id, `Similar to existing supplier "${s.name}".`, { candidates: [s.id] });
    }
  }
  if (rec.entityType === 'supplier_product' || rec.entityType === 'buyer_ingredient' || rec.entityType === 'bom_link') {
    const key = identityKey(rec.entityType, f);
    for (const o of others) if (identityKey(rec.entityType, o.fields) === key) add('DUPLICATE_IN_JOB', 'error', true, o.id, `Same ${rec.entityType.replace('_', ' ')} as ${o.id} with different details.`, { candidates: [o.id] });
    const coll = { supplier_product: 'supplierProducts', buyer_ingredient: 'buyerIngredients', bom_link: 'bomLinks' }[rec.entityType];
    for (const e of orgDomain(st, rec.organizationId, coll)) {
      if (masterKey(st, rec.entityType, e) === key) add(e.status === 'reversed' ? 'MATCHES_REVERSED' : 'DUPLICATE_MASTER', 'error', true, e.id, e.status === 'reversed' ? `Matches reversed ${e.id}. Restoring needs QA confirmation.` : `Already registered as ${e.id}.`, { candidates: [e.id] });
    }
  }
  if (rec.entityType === 'bom_link') {
    if (f.skuCode && !orgDomain(st, rec.organizationId, 'skus').some((s) => s.code === f.skuCode.trim().toUpperCase())) add('SKU_UNKNOWN', 'error', true, 'skuCode', `SKU "${f.skuCode}" is not in your product master.`);
    const ik = normName(f.ingredientName);
    const ingInJob = activeRecs(st, rec.jobId).some((o) => o.entityType === 'buyer_ingredient' && normName(o.fields.ingredientName) === ik);
    const ingInMaster = orgDomain(st, rec.organizationId, 'buyerIngredients').some((i) => i.status === 'active' && normName(i.name) === ik);
    if (ik && !ingInJob && !ingInMaster) add('BOM_INGREDIENT_MISSING', 'error', true, 'ingredientName', `Ingredient "${f.ingredientName}" does not exist. The BOM line cannot be published.`);
  }
  // Apply human resolutions; an issue resolved by a person stays visible but unblocked.
  for (const is of issues) {
    const r = rec.resolutions[is.key];
    if (r) { is.resolution = r; if (is.blocking) is.blocking = false; }
  }
  return issues;
}
const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
const supplierName = (st, id) => st.domain.suppliers.find((s) => s.id === id)?.name || '';
function masterKey(st, type, e) {
  if (type === 'supplier_product') return `${normName(supplierName(st, e.supplierId))}|${normName(e.name)}`;
  if (type === 'buyer_ingredient') return normName(e.name);
  if (type === 'bom_link') {
    const ing = st.domain.buyerIngredients.find((i) => i.id === e.ingredientId);
    const sku = st.domain.skus.find((s) => s.id === e.skuId);
    return `${normName(ing?.name)}|${sku?.code}`;
  }
  return '';
}

export const openBlocking = (rec) => rec.issues.filter((i) => i.blocking);

export function revalidateJob(st, ctx, jobId) {
  for (const rec of activeRecs(st, jobId)) {
    rec.issues = validateRecord(st, ctx, rec);
    if (ACTIVE_PRE_REVIEW.includes(rec.status)) {
      const blockers = openBlocking(rec);
      const human = ['DUPLICATE_IN_JOB', 'DUPLICATE_MASTER', 'FUZZY_MATCH', 'REVISION_CANDIDATE', 'MATCHES_REVERSED', 'CERT_EXPIRED', 'PROVENANCE_MISSING'];
      const next = !blockers.length ? 'needs_human_review' : blockers.every((b) => human.includes(b.code)) ? 'needs_human_review' : 'needs_correction';
      if (rec.status !== next) { rec.status = next; rec.history.push({ status: next, at: nowOf(ctx), by: 'validator' }); }
    }
  }
  const job = findJob(st, jobId);
  if (job) recomputeJob(st, ctx, job);
}

export function recomputeJob(st, ctx, job) {
  if (['failed', 'cancelled', 'superseded', 'created', 'uploaded', 'parsing', 'parsed'].includes(job.status)) return job.status;
  const recs = st.stagedRecords.filter((r) => r.jobId === job.id);
  const live = recs.filter((r) => !['rejected', 'merged', 'cancelled', 'deferred'].includes(r.status));
  const pub = recs.filter((r) => r.status === 'published');
  let s = 'needs_review';
  if (live.length && pub.length === live.length && !recs.some((r) => r.status === 'deferred')) s = 'published';
  else if (pub.length) s = 'partially_published';
  else if (live.length && live.every((r) => r.status === 'he_approved')) s = 'ready_to_publish';
  else if (!live.length) s = 'needs_review';
  if (job.status !== s) setJobStatus(job, s, ctx);
  return s;
}

// ---------- UI-04/05: edit, resolve, review ----------
export function editRecord(st, ctx, recordId, fields, reason) {
  const rec = findRec(st, recordId);
  if (!rec) return err('NOT_FOUND', 'Record not found.');
  const g = guard(st, ctx, 'record.edit', T(rec, 'staged_record'));
  if (!g.ok) return g;
  if (['published', 'merged', 'rejected', 'cancelled'].includes(rec.status)) return err('BAD_STATE', `A ${rec.status} record cannot be edited. Re-import or request a reversal.`);
  if (!String(reason || '').trim()) return err('REASON_REQUIRED', 'Say why you are changing the value.');
  const before = rec.recordHash;
  const changed = [];
  for (const [k, v] of Object.entries(fields)) {
    if (!FIELDS_OF[rec.entityType].includes(k)) continue;
    let val = String(v ?? '').trim().slice(0, 300);
    if ((k === 'validFrom' || k === 'validUntil') && parseDate(val)) val = parseDate(val);
    if (rec.fields[k] !== val) {
      changed.push({ field: k, from: rec.fields[k], to: val });
      rec.fields[k] = val;
      rec.provenance.fieldLocations[k] = `manual correction by ${ctx.userId} (was "${changed.at(-1).from}" from ${rec.provenance.fieldLocations[k] || 'no source'})`;
      if (rec.provenance.formulaFields) rec.provenance.formulaFields = rec.provenance.formulaFields.filter((x) => x !== k);
    }
  }
  if (!changed.length) return err('NO_CHANGE', 'Nothing changed.');
  invalidateApprovals(st, ctx, rec, 'edited');
  rec.version += 1;
  rec.recordHash = recordHash(rec);
  rec.history.push({ status: 'validation_pending', at: nowOf(ctx), by: ctx.userId, reason, changed });
  rec.status = 'validation_pending';
  revalidateJob(st, ctx, rec.jobId);
  audit(st, ctx, 'record.edit', { type: 'staged_record', id: rec.id }, 'ok', { reason, beforeHash: before, afterHash: rec.recordHash });
  return { ok: true, record: rec, changed };
}

function invalidateApprovals(st, ctx, rec, why) {
  for (const d of st.reviewDecisions.filter((d) => d.recordId === rec.id && !d.invalidatedAt)) { d.invalidatedAt = nowOf(ctx); d.invalidatedBecause = why; }
  rec.resolutions = {};
}

const RESOLUTIONS = {
  DUPLICATE_IN_JOB: ['merge_into', 'keep_distinct'],
  FUZZY_MATCH: ['merge_into', 'merge_into_existing', 'keep_distinct'],
  DUPLICATE_MASTER: ['merge_into_existing'],
  REVISION_CANDIDATE: ['treat_as_revision'],
  MATCHES_REVERSED: ['treat_as_revision'],
  CERT_EXPIRED: ['acknowledge_expired'],
  PROVENANCE_MISSING: ['source_confirmed'],
};

/** A person (QA) decides on a duplicate / revision / expiry / provenance issue. Nothing merges automatically. */
export function resolveIssue(st, ctx, recordId, issueKey, resolution, { reason, location } = {}) {
  const rec = findRec(st, recordId);
  if (!rec) return err('NOT_FOUND', 'Record not found.');
  const g = guard(st, ctx, 'record.resolve_issue', T(rec, 'staged_record'));
  if (!g.ok) return g;
  const issue = rec.issues.find((i) => i.key === issueKey);
  if (!issue) return err('NOT_FOUND', 'Issue not found (it may have been re-validated).');
  if (!RESOLUTIONS[issue.code]?.includes(resolution)) return err('BAD_RESOLUTION', `${resolution} is not allowed for ${issue.code}.`);
  if (!String(reason || '').trim()) return err('REASON_REQUIRED', 'A reason is required.');
  if (!ACTIVE_PRE_REVIEW.includes(rec.status)) return err('BAD_STATE', `Record is ${rec.status}.`);
  const target = issue.subject;
  if (resolution === 'merge_into') {
    const other = findRec(st, target);
    if (!other || other.jobId !== rec.jobId) return err('NOT_FOUND', 'Merge target not found.');
    rec.status = 'merged'; rec.mergedInto = { recordId: other.id };
    if (rec.entityType === 'supplier') renameSupplierRefs(st, ctx, rec.jobId, rec.fields.supplierName, other.fields.supplierName);
    other.provenance.locations.push(...rec.provenance.locations);
    other.provenance.sourceRecordIds.push(...rec.provenance.sourceRecordIds);
  } else if (resolution === 'merge_into_existing') {
    const ent = findEntity(st, target);
    if (!ent || ent.organizationId !== rec.organizationId) return err('NOT_FOUND', 'Existing record not found.');
    rec.status = 'merged'; rec.mergedInto = { entityId: ent.id };
    if (rec.entityType === 'supplier') renameSupplierRefs(st, ctx, rec.jobId, rec.fields.supplierName, ent.name);
  } else if (resolution === 'treat_as_revision') {
    rec.revisionOf = target;
    rec.resolutions[issueKey] = { resolution, by: ctx.userId, at: nowOf(ctx), reason };
  } else if (resolution === 'source_confirmed') {
    if (!String(location || '').trim()) return err('LOCATION_REQUIRED', 'Enter where in the source this value appears (e.g. page 1, line 3).');
    rec.provenance.fieldLocations[issue.subject] = `${location} (confirmed by ${ctx.userId})`;
    rec.version += 1; rec.recordHash = recordHash(rec);
  } else {
    rec.resolutions[issueKey] = { resolution, by: ctx.userId, at: nowOf(ctx), reason };
    if (resolution === 'acknowledge_expired') rec.evidenceStatus = 'expired_retained';
  }
  rec.history.push({ status: rec.status, at: nowOf(ctx), by: ctx.userId, reason: `${issue.code} → ${resolution}: ${reason}` });
  revalidateJob(st, ctx, rec.jobId);
  audit(st, ctx, 'record.resolve_issue', { type: 'staged_record', id: rec.id }, 'ok', { reason: `${issue.code}:${resolution}` });
  return { ok: true, record: rec };
}

function renameSupplierRefs(st, ctx, jobId, from, to) {
  for (const o of activeRecs(st, jobId)) {
    if (o.entityType !== 'supplier' && o.fields.supplierName === from) {
      o.fields.supplierName = to;
      o.provenance.fieldLocations.supplierName = `${o.provenance.fieldLocations.supplierName || ''} → normalised to "${to}" by merge (${ctx.userId})`;
      invalidateApprovals(st, ctx, o, 'supplier merged');
      o.version += 1; o.recordHash = recordHash(o);
      if (!ACTIVE_PRE_REVIEW.includes(o.status)) { o.status = 'validation_pending'; o.history.push({ status: 'validation_pending', at: nowOf(ctx), by: ctx.userId, reason: 'supplier merged' }); }
    }
  }
}

export function findEntity(st, id) {
  for (const c of ['suppliers', 'supplierProducts', 'certificates', 'buyerIngredients', 'bomLinks', 'skus']) {
    const e = st.domain[c].find((x) => x.id === id);
    if (e) return Object.assign(e, {});
  }
  return null;
}
const collOf = (st, id) => ['suppliers', 'supplierProducts', 'certificates', 'buyerIngredients', 'bomLinks'].find((c) => st.domain[c].some((x) => x.id === id));

/** QA decision: qa_verify | reject | defer | reopen. */
export function qaDecide(st, ctx, recordId, decision, reason) {
  const rec = findRec(st, recordId);
  if (!rec) return err('NOT_FOUND', 'Record not found.');
  const job = findJob(st, rec.jobId);
  const sod = decision === 'qa_verify' ? { mustDifferFrom: [rec.createdBy], rule: 'The person who imported or entered the data cannot QA-verify it.' } : undefined;
  const g = guard(st, ctx, 'record.qa_decide', T(rec, 'staged_record'), { sod });
  if (!g.ok) return g;
  if (decision === 'qa_verify') {
    if (rec.status !== 'needs_human_review') return err('BAD_STATE', `Cannot verify a record in state ${rec.status}.`);
    const b = openBlocking(rec);
    if (b.length) return err('BLOCKING_ISSUES', `Resolve ${b.length} blocking issue(s) first.`, { issues: b });
    rec.status = 'qa_verified';
  } else if (decision === 'reject' || decision === 'defer') {
    if (!String(reason || '').trim()) return err('REASON_REQUIRED', 'A reason is required.');
    if (['published', 'merged', 'cancelled'].includes(rec.status)) return err('BAD_STATE', rec.status);
    invalidateApprovals(st, ctx, rec, decision);
    rec.status = decision === 'reject' ? 'rejected' : 'deferred';
  } else if (decision === 'reopen') {
    if (!['deferred', 'qa_verified', 'he_approved'].includes(rec.status)) return err('BAD_STATE', rec.status);
    invalidateApprovals(st, ctx, rec, 'reopened');
    rec.status = 'validation_pending';
  } else return err('BAD_DECISION', decision);
  const d = { id: nextId(st, 'rev'), organizationId: rec.organizationId, recordId: rec.id, reviewerId: ctx.userId, decision, reason: reason || null, approvedRecordHash: rec.recordHash, version: rec.version, at: nowOf(ctx), jobId: job?.id };
  st.reviewDecisions.push(d);
  rec.history.push({ status: rec.status, at: nowOf(ctx), by: ctx.userId, reason: decision });
  revalidateJob(st, ctx, rec.jobId);
  audit(st, ctx, `record.${decision}`, { type: 'staged_record', id: rec.id }, 'ok', { reason, afterHash: rec.recordHash });
  return { ok: true, record: rec, decision: d };
}

const latestValid = (st, recId, decision) => st.reviewDecisions.filter((d) => d.recordId === recId && d.decision === decision && !d.invalidatedAt).at(-1);

/** HE approval: only on QA-verified data whose hash still matches what QA verified (T04, T14). */
export function heApprove(st, ctx, recordIds, reason) {
  const results = [];
  for (const id of recordIds) {
    const rec = findRec(st, id);
    if (!rec) { results.push({ id, ok: false, code: 'NOT_FOUND' }); continue; }
    const qa = latestValid(st, id, 'qa_verify');
    const g = guard(st, ctx, 'record.he_approve', T(rec, 'staged_record'), { sod: { mustDifferFrom: [qa?.reviewerId, rec.createdBy].filter(Boolean), rule: 'The QA verifier or importer cannot also give HE approval.' } });
    if (!g.ok) { results.push({ id, ...g }); continue; }
    if (rec.status !== 'qa_verified' || !qa) { results.push({ id, ok: false, code: 'NOT_QA_VERIFIED', reason: 'QA must verify this record first.' }); continue; }
    if (qa.approvedRecordHash !== rec.recordHash) { results.push({ id, ok: false, code: 'HASH_MISMATCH', reason: 'Data changed after QA verification.' }); continue; }
    rec.status = 'he_approved';
    const d = { id: nextId(st, 'rev'), organizationId: rec.organizationId, recordId: id, reviewerId: ctx.userId, decision: 'he_approve', reason: reason || null, approvedRecordHash: rec.recordHash, version: rec.version, at: nowOf(ctx), jobId: rec.jobId };
    st.reviewDecisions.push(d);
    rec.history.push({ status: 'he_approved', at: nowOf(ctx), by: ctx.userId });
    audit(st, ctx, 'record.he_approve', { type: 'staged_record', id }, 'ok', { afterHash: rec.recordHash });
    results.push({ id, ok: true });
  }
  const jobs = new Set(recordIds.map((id) => findRec(st, id)?.jobId).filter(Boolean));
  for (const j of jobs) recomputeJob(st, ctx, findJob(st, j));
  return { ok: results.every((r) => r.ok), results };
}

// ---------- UI-06: relationships ----------
/** QA confirms that a SKU's BOM is fully mapped. Only then can "no ingredient affected" mean "not impacted". */
export function setSkuCoverage(st, ctx, skuId, coverage, reason) {
  const sku = st.domain.skus.find((s) => s.id === skuId);
  if (!sku) return err('NOT_FOUND', 'SKU not found.');
  const g = guard(st, ctx, 'mapping.verify', T(sku, 'sku'));
  if (!g.ok) return g;
  if (!['confirmed_complete', 'unknown'].includes(coverage)) return err('BAD_VALUE', coverage);
  if (!String(reason || '').trim()) return err('REASON_REQUIRED', 'A reason is required.');
  sku.bomCoverage = coverage; sku.bomCoverageBy = ctx.userId; sku.bomCoverageAt = nowOf(ctx);
  audit(st, ctx, 'mapping.sku_coverage', { type: 'sku', id: skuId }, 'ok', { reason: `${coverage}: ${reason}` });
  return { ok: true, sku };
}

/** Relationship view: Verified (published) / Proposed (staged) / Unresolved (missing end) / Unknown (no data). */
export function relationshipView(st, ctx) {
  const g = allow(st, ctx, 'domain.read', { organizationId: ctx.orgId });
  if (!g.ok) return g;
  const org = ctx.orgId;
  const rows = [];
  const staged = st.stagedRecords.filter((r) => r.organizationId === org && !INACTIVE.includes(r.status) && r.status !== 'published');
  for (const ing of orgDomain(st, org, 'buyerIngredients')) {
    const p = st.domain.supplierProducts.find((x) => x.id === ing.supplierProductId);
    rows.push({ kind: 'ingredient_product', from: ing.name, to: p ? `${p.name} / ${supplierName(st, p.supplierId)}` : '—', status: ing.status === 'reversed' ? 'reversed' : p ? 'verified' : 'unresolved', approval: ing.approvalStatus });
  }
  for (const r of staged.filter((r) => r.entityType === 'buyer_ingredient')) {
    const has = staged.some((o) => o.entityType === 'supplier_product' && normName(o.fields.productName) === normName(r.fields.productName)) || orgDomain(st, org, 'supplierProducts').some((p) => normName(p.name) === normName(r.fields.productName));
    rows.push({ kind: 'ingredient_product', from: r.fields.ingredientName, to: `${r.fields.productName} / ${r.fields.supplierName}`, status: has ? 'proposed' : 'unresolved', recordId: r.id });
  }
  for (const b of orgDomain(st, org, 'bomLinks')) {
    const ing = st.domain.buyerIngredients.find((i) => i.id === b.ingredientId);
    const sku = st.domain.skus.find((s) => s.id === b.skuId);
    rows.push({ kind: 'ingredient_sku', from: ing?.name, to: sku?.code, status: b.status === 'reversed' ? 'reversed' : 'verified' });
  }
  for (const r of staged.filter((r) => r.entityType === 'bom_link')) {
    const blocked = r.issues.some((i) => ['SKU_UNKNOWN', 'BOM_INGREDIENT_MISSING'].includes(i.code));
    rows.push({ kind: 'ingredient_sku', from: r.fields.ingredientName, to: r.fields.skuCode, status: blocked ? 'unresolved' : 'proposed', recordId: r.id });
  }
  const skus = orgDomain(st, org, 'skus').map((s) => {
    const links = orgDomain(st, org, 'bomLinks').filter((b) => b.skuId === s.id && b.status === 'active');
    const apps = orgDomain(st, org, 'applications').filter((a) => a.skuCodes.includes(s.code)).map((a) => a.id);
    return { id: s.id, code: s.code, name: s.name, ingredientCount: links.length, coverage: s.bomCoverage || 'unknown', applications: apps };
  });
  return { ok: true, rows, skus };
}

// ---------- UI-07: publish ----------
const TYPE_ORDER = ['supplier', 'supplier_product', 'certificate', 'buyer_ingredient', 'bom_link'];

function groupKeyOf(st, rec) {
  if (rec.fields.supplierName) return normName(rec.fields.supplierName);
  if (rec.entityType === 'bom_link') {
    const ik = normName(rec.fields.ingredientName);
    const ing = st.stagedRecords.find((o) => o.jobId === rec.jobId && o.entityType === 'buyer_ingredient' && normName(o.fields.ingredientName) === ik);
    if (ing) return normName(ing.fields.supplierName);
    const ent = st.domain.buyerIngredients.find((i) => i.organizationId === rec.organizationId && normName(i.name) === ik);
    const p = ent && st.domain.supplierProducts.find((x) => x.id === ent.supplierProductId);
    if (p) return normName(supplierName(st, p.supplierId));
  }
  return `ungrouped:${rec.id}`;
}

/** Preview what Publish would do (Diff Preview, dependency check). Read-only. */
export function publishPreview(st, ctx, jobId) {
  const job = findJob(st, jobId);
  if (!job) return err('NOT_FOUND', 'Job not found.');
  const g = allow(st, ctx, 'job.read', { organizationId: job.organizationId });
  if (!g.ok) return g;
  const recs = st.stagedRecords.filter((r) => r.jobId === jobId && r.status === 'he_approved');
  const groups = {};
  for (const r of recs) {
    const k = groupKeyOf(st, r);
    (groups[k] ||= []).push({ id: r.id, entityType: r.entityType, op: r.revisionOf ? `new version of ${r.revisionOf}` : 'create', fields: r.fields, problems: prePublishProblems(st, r) });
  }
  const notReady = st.stagedRecords.filter((r) => r.jobId === jobId && !['he_approved', 'published', 'rejected', 'merged', 'cancelled'].includes(r.status)).map((r) => ({ id: r.id, status: r.status }));
  return { ok: true, groups, notReady };
}

function prePublishProblems(st, rec) {
  const p = [];
  const qa = latestValid(st, rec.id, 'qa_verify');
  const he = latestValid(st, rec.id, 'he_approve');
  if (!qa || !he) p.push('APPROVAL_MISSING');
  if (qa && qa.approvedRecordHash !== rec.recordHash) p.push('QA_HASH_MISMATCH');
  if (he && he.approvedRecordHash !== rec.recordHash) p.push('HE_HASH_MISMATCH');
  if (openBlocking(rec).length) p.push('BLOCKING_ISSUES');
  return p;
}

export function setFailureInjection(st, spec) { st.failureInjection = spec; } // test / demo: {groupKey, afterWrites}

export function publish(st, ctx, jobId, { idempotencyKey } = {}) {
  const job = findJob(st, jobId);
  if (!job) return err('NOT_FOUND', 'Job not found.');
  const g = guard(st, ctx, 'publish.execute', T(job, 'import_job'));
  if (!g.ok) return g;
  if (idempotencyKey) {
    const prev = st.publishRuns.find((r) => r.organizationId === job.organizationId && r.idempotencyKey === idempotencyKey);
    if (prev) return { ok: true, run: prev, idempotent: true };
  }
  const recs = st.stagedRecords.filter((r) => r.jobId === jobId && r.status === 'he_approved');
  if (!recs.length) return err('NOTHING_TO_PUBLISH', 'No HE-approved records in this job.');
  const groups = new Map();
  for (const r of recs) { const k = groupKeyOf(st, r); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }
  const run = { id: nextId(st, 'pub'), organizationId: job.organizationId, jobId, idempotencyKey: idempotencyKey || null, by: ctx.userId, at: nowOf(ctx), groups: [] };
  for (const [key, list] of groups) {
    list.sort((a, b) => TYPE_ORDER.indexOf(a.entityType) - TYPE_ORDER.indexOf(b.entityType));
    const snap = clone({ domain: st.domain, changeEvents: st.changeEvents, tasks: st.tasks, records: list.map((r) => ({ id: r.id, status: r.status, publishedEntityId: r.publishedEntityId, history: r.history })), seq: st.seq });
    const res = { groupKey: key, published: [], skipped: [], status: 'ok' };
    try {
      let writes = 0;
      for (const rec of list) {
        const problems = prePublishProblems(st, rec);
        if (problems.length) { res.skipped.push({ id: rec.id, reason: problems.join(',') }); continue; }
        const dep = resolveDeps(st, rec);
        if (!dep.ok) { res.skipped.push({ id: rec.id, reason: dep.reason }); continue; }
        const fi = st.failureInjection;
        if (fi && (fi.groupKey === key || fi.groupKey === '*') && writes >= (fi.afterWrites ?? 0)) throw new Error('SIMULATED_WRITE_FAILURE');
        const ent = writeEntity(st, ctx, rec, dep);
        writes += 1;
        rec.status = 'published'; rec.publishedEntityId = ent.id;
        rec.history.push({ status: 'published', at: nowOf(ctx), by: ctx.userId, run: run.id });
        res.published.push({ id: rec.id, entityId: ent.id });
      }
    } catch (e) {
      st.domain = snap.domain; st.changeEvents = snap.changeEvents; st.tasks = snap.tasks; st.seq = Math.max(st.seq, snap.seq);
      for (const r of snap.records) Object.assign(findRec(st, r.id), { status: r.status, publishedEntityId: r.publishedEntityId, history: r.history });
      res.status = 'failed_rolled_back'; res.error = e.message; res.published = []; res.skipped = list.map((r) => ({ id: r.id, reason: 'GROUP_ROLLED_BACK' }));
    }
    run.groups.push(res);
  }
  ensureFirstTask(st, ctx, job.organizationId, run.id);
  st.publishRuns.push(run);
  recomputeJob(st, ctx, job);
  const anyFail = run.groups.some((x) => x.status !== 'ok');
  audit(st, ctx, 'publish.execute', { type: 'import_job', id: jobId }, anyFail ? 'partial' : 'ok', { reason: run.groups.map((x) => `${x.groupKey}:${x.status}:${x.published.length}`).join(' ') });
  return { ok: true, run, partial: anyFail || run.groups.some((x) => x.skipped.length) };
}

function findActive(st, org, coll, pred) { return st.domain[coll].find((e) => e.organizationId === org && e.status === 'active' && pred(e)); }

function resolveDeps(st, rec) {
  const org = rec.organizationId; const f = rec.fields;
  const sup = () => findActive(st, org, 'suppliers', (s) => normName(s.name) === normName(f.supplierName));
  const prod = (s) => s && findActive(st, org, 'supplierProducts', (p) => p.supplierId === s.id && normName(p.name) === normName(f.productName));
  switch (rec.entityType) {
    case 'supplier': return { ok: true };
    case 'supplier_product': { const s = sup(); return s ? { ok: true, supplier: s } : { ok: false, reason: 'DEPENDENCY_SUPPLIER_NOT_PUBLISHED' }; }
    case 'certificate': case 'buyer_ingredient': { const s = sup(); const p = prod(s); return p ? { ok: true, product: p } : { ok: false, reason: 'DEPENDENCY_PRODUCT_NOT_PUBLISHED' }; }
    case 'bom_link': {
      const ing = findActive(st, org, 'buyerIngredients', (i) => normName(i.name) === normName(f.ingredientName));
      const sku = st.domain.skus.find((s) => s.organizationId === org && s.code === String(f.skuCode).trim().toUpperCase());
      if (!ing) return { ok: false, reason: 'DEPENDENCY_INGREDIENT_NOT_PUBLISHED' };
      if (!sku) return { ok: false, reason: 'DEPENDENCY_SKU_UNKNOWN' };
      return { ok: true, ingredient: ing, sku };
    }
    default: return { ok: false, reason: 'UNKNOWN_TYPE' };
  }
}

function change(st, ctx, org, entityId, oldV, newV, impactStatus, extra = {}) {
  const ev = { id: nextId(st, 'chg'), organizationId: org, entityId, oldVersion: oldV, newVersion: newV, impactStatus, at: nowOf(ctx), by: ctx.userId, ...extra };
  st.changeEvents.push(ev);
  return ev;
}

function writeEntity(st, ctx, rec, dep) {
  const org = rec.organizationId; const f = rec.fields; const ref = { jobId: rec.jobId, recordId: rec.id, locations: rec.provenance.locations };
  if (rec.revisionOf) return reviseEntity(st, ctx, rec, dep);
  let e;
  switch (rec.entityType) {
    case 'supplier': e = { id: nextId(st, 'sup'), organizationId: org, name: f.supplierName, version: 1, status: 'active', sourceRef: ref }; st.domain.suppliers.push(e); break;
    case 'supplier_product': e = { id: nextId(st, 'sp'), organizationId: org, ownerOrganizationId: null, ownership: 'supplier-owned product, recorded by buyer (not verified by supplier)', supplierId: dep.supplier.id, name: f.productName, version: 1, status: 'active', sourceRef: ref }; st.domain.supplierProducts.push(e); break;
    case 'certificate': {
      const docId = nextId(st, 'doc');
      const dv = { id: nextId(st, 'dv'), organizationId: org, documentId: docId, version: 1, hash: rec.recordHash };
      st.domain.documentVersions.push(dv);
      e = { id: nextId(st, 'cert'), organizationId: org, supplierProductId: dep.product.id, issuer: f.issuer, number: f.certNumber.trim().toUpperCase(), scope: f.scope, validFrom: parseDate(f.validFrom), validUntil: parseDate(f.validUntil), evidenceStatus: rec.evidenceStatus || 'valid', documentVersionId: dv.id, version: 1, status: 'active', sourceRef: ref, history: [] };
      st.domain.certificates.push(e); break;
    }
    case 'buyer_ingredient': e = { id: nextId(st, 'ing'), organizationId: org, buyerOrganizationId: org, name: f.ingredientName, supplierProductId: dep.product.id, supplierProductRef: dep.product.id, approvalStatus: 'approved_for_use', notes: f.notes || '', version: 1, status: 'active', sourceRef: ref }; st.domain.buyerIngredients.push(e); break;
    case 'bom_link': e = { id: nextId(st, 'bom'), organizationId: org, ingredientId: dep.ingredient.id, skuId: dep.sku.id, version: 1, status: 'active', sourceRef: ref }; st.domain.bomLinks.push(e); break;
    default: throw new Error('UNKNOWN_TYPE');
  }
  change(st, ctx, org, e.id, null, 1, 'new_record', { idempotencyKey: `create:${rec.id}:${rec.recordHash}` });
  return e;
}

function reviseEntity(st, ctx, rec, dep) {
  const coll = collOf(st, rec.revisionOf);
  const e = st.domain[coll].find((x) => x.id === rec.revisionOf);
  if (!e || e.organizationId !== rec.organizationId) throw new Error('REVISION_TARGET_MISSING');
  const before = clone(e); delete before.history;
  const f = rec.fields;
  const oldV = e.version;
  (e.history ||= []).push(before);
  if (coll === 'certificates') {
    Object.assign(e, { issuer: f.issuer, scope: f.scope, validFrom: parseDate(f.validFrom), validUntil: parseDate(f.validUntil), evidenceStatus: rec.evidenceStatus || 'valid' });
    const dv = { id: nextId(st, 'dv'), organizationId: e.organizationId, documentId: st.domain.documentVersions.find((d) => d.id === e.documentVersionId)?.documentId || nextId(st, 'doc'), version: oldV + 1, hash: rec.recordHash };
    st.domain.documentVersions.push(dv); e.documentVersionId = dv.id;
  }
  e.status = 'active'; e.version = oldV + 1; e.sourceRef = { jobId: rec.jobId, recordId: rec.id, locations: rec.provenance.locations };
  const impact = coll === 'certificates' ? evaluateImpact(st, ctx, e) : { status: 'restored', skus: [] };
  const ev = change(st, ctx, e.organizationId, e.id, oldV, e.version, impact.status, { impactedSkus: impact.skus, unknownSkus: impact.unknownSkus, reevaluate: impact.ingredients, idempotencyKey: `revise:${rec.id}:${rec.recordHash}` });
  if (impact.ingredients?.length) createTask(st, ctx, e.organizationId, { type: 're_evaluate_approval', sourceEventId: ev.id, title: `Re-evaluate ${impact.ingredients.length} ingredient approval(s) after certificate ${e.number} v${e.version}`, items: impact.ingredients });
  return e;
}

/** Certificate changed: which ingredients / SKUs / applications are affected? Unknown is never "no impact". */
export function evaluateImpact(st, ctx, cert) {
  const ings = st.domain.buyerIngredients.filter((i) => i.organizationId === cert.organizationId && i.supplierProductId === cert.supplierProductId && i.status === 'active');
  for (const i of ings) if (i.approvalStatus === 'approved_for_use') { i.approvalStatus = 're_evaluation_required'; i.approvalChangedBy = `certificate ${cert.id} v${cert.version}`; }
  const links = st.domain.bomLinks.filter((b) => b.status === 'active' && ings.some((i) => i.id === b.ingredientId));
  const skus = [...new Set(links.map((b) => b.skuId))];
  const orgSkus = st.domain.skus.filter((s) => s.organizationId === cert.organizationId);
  const unknownSkus = orgSkus.filter((s) => !skus.includes(s.id) && s.bomCoverage !== 'confirmed_complete').map((s) => s.id);
  let status;
  if (skus.length) status = 'impacted';
  else if (unknownSkus.length) status = 'unknown';
  else status = 'not_impacted';
  return { status, skus, unknownSkus, ingredients: ings.map((i) => i.id) };
}

function createTask(st, ctx, org, { type, sourceEventId, title, items }) {
  const existing = st.tasks.find((t) => t.organizationId === org && t.sourceEventId === sourceEventId);
  if (existing) return existing;
  const t = { id: nextId(st, 'task'), organizationId: org, sourceEventId, type, title, items, checked: [], state: 'open', createdAt: nowOf(ctx), createdBy: ctx.userId };
  st.tasks.push(t);
  audit(st, ctx, 'task.create', { type: 'task', id: t.id }, 'ok');
  return t;
}

function ensureFirstTask(st, ctx, org, runId) {
  const certs = st.domain.certificates.filter((c) => c.organizationId === org && c.status === 'active');
  if (!certs.length) return null;
  return createTask(st, ctx, org, { type: 'first_expiry_check', sourceEventId: `first-expiry-check:${org}`, title: `Confirm expiry dates of ${certs.length} published certificate(s)`, items: certs.map((c) => c.id), runId });
}

/** Complete a task. The first expiry check completing = First Value + Core Activated (T21/T22). */
export function completeTask(st, ctx, taskId, { checkedIds = [], note } = {}) {
  const t = st.tasks.find((x) => x.id === taskId);
  if (!t) return err('NOT_FOUND', 'Task not found.');
  const g = guard(st, ctx, 'task.complete', T(t, 'task'));
  if (!g.ok) return g;
  if (t.state === 'done') return { ok: true, task: t, idempotent: true };
  const missing = t.items.filter((i) => !checkedIds.includes(i));
  if (missing.length) return err('ITEMS_UNCHECKED', `Check all ${t.items.length} items first (${missing.length} left).`, { missing });
  t.checked = [...t.items]; t.state = 'done'; t.completedBy = ctx.userId; t.completedAt = nowOf(ctx); t.note = note || null;
  if (t.type === 're_evaluate_approval') for (const id of t.items) { const i = st.domain.buyerIngredients.find((x) => x.id === id); if (i) i.approvalStatus = 'approved_for_use'; }
  const s = sessionOf(st, t.organizationId);
  if (t.type === 'first_expiry_check' && !s.coreActivatedAt) { s.firstValueAt = t.completedAt; s.coreActivatedAt = t.completedAt; s.status = 'activated'; }
  audit(st, ctx, 'task.complete', { type: 'task', id: t.id }, 'ok');
  return { ok: true, task: t, session: s };
}

// ---------- UI-08: reversal, history, export ----------
export function dependentsOf(st, entityId) {
  const act = (e) => e.status === 'active' || e.status === 'reversal_requested';
  const d = [];
  st.domain.supplierProducts.filter((p) => p.supplierId === entityId && act(p)).forEach((p) => d.push({ id: p.id, type: 'supplier_product', name: p.name }));
  st.domain.certificates.filter((c) => c.supplierProductId === entityId && act(c)).forEach((c) => d.push({ id: c.id, type: 'certificate', name: c.number }));
  st.domain.buyerIngredients.filter((i) => i.supplierProductId === entityId && act(i)).forEach((i) => d.push({ id: i.id, type: 'buyer_ingredient', name: i.name }));
  st.domain.bomLinks.filter((b) => b.ingredientId === entityId && act(b)).forEach((b) => d.push({ id: b.id, type: 'bom_link', name: st.domain.skus.find((s) => s.id === b.skuId)?.code }));
  return d;
}

export function requestReversal(st, ctx, entityId, reason) {
  const e = findEntity(st, entityId);
  if (!e || !collOf(st, entityId)) return err('NOT_FOUND', 'Published record not found.');
  const g = guard(st, ctx, 'reversal.request', T(e, 'entity'));
  if (!g.ok) return g;
  if (!String(reason || '').trim()) return err('REASON_REQUIRED', 'A reason is required.');
  if (e.status !== 'active') return err('BAD_STATE', `Entity is ${e.status}.`);
  const deps = dependentsOf(st, entityId);
  if (deps.length) {
    audit(st, ctx, 'reversal.request', { type: 'entity', id: entityId }, 'blocked', { reason: `DEPENDENTS:${deps.map((x) => x.id).join(',')}` });
    return err('REVERSAL_BLOCKED', `${deps.length} published record(s) depend on this. Reverse or re-link them first.`, { dependents: deps, nextSteps: deps.map((x) => `Reverse ${x.type} ${x.name} (${x.id}) or move it to another parent, then retry.`) });
  }
  st.reversals ||= [];
  const r = { id: nextId(st, 'rvs'), organizationId: e.organizationId, entityId, reason, requestedBy: ctx.userId, requestedAt: nowOf(ctx), status: 'requested' };
  st.reversals.push(r);
  e.status = 'reversal_requested';
  audit(st, ctx, 'reversal.request', { type: 'entity', id: entityId }, 'ok', { reason });
  return { ok: true, reversal: r };
}

export function approveReversal(st, ctx, reversalId, reason) {
  const r = (st.reversals || []).find((x) => x.id === reversalId);
  if (!r) return err('NOT_FOUND', 'Reversal request not found.');
  const g = guard(st, ctx, 'reversal.approve', T(r, 'reversal'), { sod: { mustDifferFrom: [r.requestedBy], rule: 'The requester cannot approve their own reversal.' } });
  if (!g.ok) return g;
  if (r.status !== 'requested') return err('BAD_STATE', r.status);
  const deps = dependentsOf(st, r.entityId);
  if (deps.length) return err('REVERSAL_BLOCKED', 'Dependents appeared since the request.', { dependents: deps });
  const e = findEntity(st, r.entityId);
  const before = clone(e); delete before.history;
  (e.history ||= []).push(before);
  const oldV = e.version;
  e.status = 'reversed'; e.version = oldV + 1; e.reversedBy = r.id;
  r.status = 'reversed'; r.approvedBy = ctx.userId; r.approvedAt = nowOf(ctx); r.approvalReason = reason || null;
  change(st, ctx, e.organizationId, e.id, oldV, e.version, 'reversed', { compensating: true, reversalId: r.id, idempotencyKey: `reverse:${r.id}` });
  audit(st, ctx, 'reversal.approve', { type: 'entity', id: e.id }, 'ok', { reason });
  return { ok: true, reversal: r, entity: e };
}

export function getJob(st, ctx, jobId) {
  const job = findJob(st, jobId);
  const g = guard(st, ctx, 'job.read', job ? T(job, 'import_job') : { organizationId: '__none__', id: jobId, __type: 'import_job' });
  if (!g.ok) return g;
  return { ok: true, job };
}
export function listJobs(st, ctx) {
  const g = guard(st, ctx, 'job.read', { organizationId: ctx.orgId, __type: 'import_job' });
  if (!g.ok) return g;
  return { ok: true, jobs: st.importJobs.filter((j) => j.organizationId === ctx.orgId) };
}
export function getSourceRecords(st, ctx, jobId) {
  const job = findJob(st, jobId);
  const g = guard(st, ctx, 'source.read', job ? T(job, 'import_job') : { organizationId: '__none__', id: jobId });
  if (!g.ok) return g;
  return { ok: true, rows: st.sourceRecords.filter((r) => r.jobId === jobId) };
}
export function getRecords(st, ctx, jobId) {
  const job = findJob(st, jobId);
  const g = guard(st, ctx, 'record.read', job ? T(job, 'import_job') : { organizationId: '__none__', id: jobId });
  if (!g.ok) return g;
  return { ok: true, records: st.stagedRecords.filter((r) => r.jobId === jobId) };
}
export function getReviewDecisions(st, ctx, recordId) {
  const d = st.reviewDecisions.filter((x) => x.recordId === recordId);
  const orgId = d[0]?.organizationId ?? findRec(st, recordId)?.organizationId ?? '__none__';
  const g = guard(st, ctx, 'record.read', { organizationId: orgId, id: recordId, __type: 'review' });
  if (!g.ok) return g;
  return { ok: true, decisions: d };
}
export function getAudit(st, ctx) {
  const g = guard(st, ctx, 'audit.read', { organizationId: ctx.orgId, __type: 'audit' });
  if (!g.ok) return g;
  return { ok: true, events: st.audit.filter((a) => a.organizationId === ctx.orgId) };
}
export function search(st, ctx, q) {
  const g = guard(st, ctx, 'domain.read', { organizationId: ctx.orgId, __type: 'search' });
  if (!g.ok) return g;
  const n = normName(q);
  const hits = [];
  for (const c of ['suppliers', 'supplierProducts', 'certificates', 'buyerIngredients']) for (const e of st.domain[c]) if (e.organizationId === ctx.orgId && normName(e.name || e.number).includes(n)) hits.push({ coll: c, id: e.id });
  return { ok: true, hits };
}

/** Export published certificates as CSV. Cells are neutralised against formula injection (T28). */
export function exportCsv(st, ctx, orgId = ctx.orgId) {
  const g = guard(st, ctx, 'export.csv', { organizationId: orgId, __type: 'export' });
  if (!g.ok) return g;
  const head = ['certificate_id', 'number', 'issuer', 'scope', 'valid_from', 'valid_until', 'evidence_status', 'status', 'version', 'supplier', 'product'];
  const lines = [head.join(',')];
  for (const c of st.domain.certificates.filter((x) => x.organizationId === orgId)) {
    const p = st.domain.supplierProducts.find((x) => x.id === c.supplierProductId);
    lines.push([c.id, c.number, c.issuer, c.scope, c.validFrom, c.validUntil, c.evidenceStatus, c.status, c.version, supplierName(st, p?.supplierId), p?.name].map(csvSafeCell).join(','));
  }
  audit(st, ctx, 'export.csv', { type: 'export', id: orgId }, 'ok');
  return { ok: true, csv: lines.join('\r\n') + '\r\n' };
}

/** "Next step" + blockers for the UI context bar. */
export function progressSummary(st, orgId) {
  const org = st.organizations.find((o) => o.id === orgId);
  const facs = st.facilities.filter((f) => f.organizationId === orgId);
  const s = sessionOf(st, orgId);
  const jobs = st.importJobs.filter((j) => j.organizationId === orgId);
  const recs = st.stagedRecords.filter((r) => r.organizationId === orgId);
  const count = (pred) => recs.filter(pred).length;
  const tasks = st.tasks.filter((t) => t.organizationId === orgId);
  return {
    orgConfirmed: org?.status === 'confirmed',
    facilityConfirmed: facs.some((f) => f.status === 'confirmed'),
    scopeApproved: s?.scopeStatus === 'approved',
    jobs: jobs.length,
    failedJobs: jobs.filter((j) => j.status === 'failed').length,
    parsedAwaitingMapping: jobs.filter((j) => j.status === 'parsed' && j.sourceType !== 'connector_simulated').length,
    needsCorrection: count((r) => r.status === 'needs_correction'),
    needsReview: count((r) => r.status === 'needs_human_review' || r.status === 'validation_pending'),
    qaVerified: count((r) => r.status === 'qa_verified'),
    heApproved: count((r) => r.status === 'he_approved'),
    published: count((r) => r.status === 'published'),
    deferred: count((r) => r.status === 'deferred'),
    openTasks: tasks.filter((t) => t.state === 'open').length,
    activated: !!s?.coreActivatedAt,
    firstValueAt: s?.firstValueAt,
  };
}
