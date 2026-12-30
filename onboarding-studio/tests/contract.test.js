// Validates the adapter payload against DOMAIN_CONTRACT.schema.json (minimal draft 2020-12 subset:
// type, required, const, enum, pattern, minimum, minLength, items, properties, $ref) + referential integrity.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { happyPath, HE, S, SAMPLE_PDFS, PROC, reviewAll, approveAll, as } from './helpers.js';
import { buildAdapterPayload } from '../../public/onboarding/js/core/adapter.js';

const schema = JSON.parse(fs.readFileSync(new URL('../DOMAIN_CONTRACT.schema.json', import.meta.url)));
const resolve = (s) => (s.$ref ? resolve(s.$ref.split('/').slice(1).reduce((o, k) => o[k], schema)) : s);
const typeOk = (t, v) => [].concat(t).some((x) => (x === 'integer' ? Number.isInteger(v) : x === 'null' ? v === null : x === 'array' ? Array.isArray(v) : x === 'object' ? v && typeof v === 'object' && !Array.isArray(v) : typeof v === x));
function validate(s, v, p = '$', errs = []) {
  s = resolve(s);
  if (s.type && !typeOk(s.type, v)) { errs.push(`${p}: type`); return errs; }
  if ('const' in s && v !== s.const) errs.push(`${p}: const`);
  if (s.enum && !s.enum.includes(v)) errs.push(`${p}: enum ${v}`);
  if (s.pattern && typeof v === 'string' && !new RegExp(s.pattern).test(v)) errs.push(`${p}: pattern`);
  if (s.minimum !== undefined && v < s.minimum) errs.push(`${p}: minimum`);
  if (s.minLength !== undefined && String(v).length < s.minLength) errs.push(`${p}: minLength`);
  for (const k of s.required || []) if (!(k in v)) errs.push(`${p}.${k}: required`);
  for (const [k, sub] of Object.entries(s.properties || {})) if (v && v[k] !== undefined) validate(sub, v[k], `${p}.${k}`, errs);
  if (s.items && Array.isArray(v)) v.forEach((x, i) => validate(s.items, x, `${p}[${i}]`, errs));
  return errs;
}

test('CONTRACT adapter payload validates against DOMAIN_CONTRACT.schema.json, incl. revision and reversal', async () => {
  const { st } = await happyPath();
  const r = S.createPdfSampleJob(st, PROC, SAMPLE_PDFS[1]);
  reviewAll(st, r.job.id); approveAll(st, r.job.id); S.publish(st, HE, r.job.id);
  const bom = st.domain.bomLinks.find((b) => b.organizationId === 'org_a');
  const q = S.requestReversal(st, as('u_qa'), bom.id, 'test'); S.approveReversal(st, HE, q.reversal.id, 'ok');
  const { payload } = buildAdapterPayload(st, HE);
  assert.deepEqual(validate(schema, payload), []);
  // Tenant isolation and referential integrity.
  const all = Object.values(payload.entities).flat();
  assert.ok(all.every((e) => e.organizationId === 'org_a'));
  const ids = new Set(all.map((e) => e.id));
  for (const c of payload.entities.Certificate) { assert.ok(ids.has(c.supplierProductId)); assert.ok(ids.has(c.documentVersionId)); }
  for (const i of payload.entities.BuyerIngredient) assert.ok(ids.has(i.supplierProductRef));
  for (const b of payload.entities.BOMLink) { assert.ok(ids.has(b.ingredientId)); assert.ok(ids.has(b.skuId)); }
  assert.equal(new Set(payload.events.map((e) => e.idempotencyKey)).size, payload.events.length, 'idempotency keys unique');
});

test('CONTRACT committed sample payload is valid', () => {
  const sample = JSON.parse(fs.readFileSync(new URL('../samples/adapter_payload_sample.json', import.meta.url)));
  assert.deepEqual(validate(schema, sample), []);
});

test('CONTRACT adapter export is tenant-scoped by policy', () => {
  assert.equal(buildAdapterPayload({ ...JSON.parse('{}'), users: [], organizations: [], memberships: [] }, as('u_x')).ok, false);
});
