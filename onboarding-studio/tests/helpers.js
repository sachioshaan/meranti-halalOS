import zlib from 'node:zlib';
import { seedState, SAMPLE_CSV, SAMPLE_CSV_NAME, SAMPLE_PDFS, SAMPLE_XLSX_SHEETS } from '../../public/onboarding/js/core/fixtures.js';
import * as S from '../../public/onboarding/js/core/service.js';
import { ingestFile } from '../../public/onboarding/js/core/importers.js';
import { crc32 } from '../../public/onboarding/js/core/zip.js';

export { S, seedState, SAMPLE_CSV, SAMPLE_CSV_NAME, SAMPLE_PDFS, SAMPLE_XLSX_SHEETS, ingestFile };
export const NOW = '2026-12-07T09:00:00.000Z';
export const as = (userId, orgId = 'org_a') => ({ userId, orgId, now: NOW });
export const ADMIN = as('u_admin'), PROC = as('u_proc'), QA = as('u_qa'), QA2 = as('u_qa2'), HE = as('u_he');
export const inflateRaw = async (b) => new Uint8Array(zlib.inflateRawSync(b));
export const enc = (s) => new TextEncoder().encode(s);

export async function importCsv(st, text, name = 'test.csv', ctx = PROC, opts = {}) {
  return ingestFile(st, ctx, { fileName: name, bytes: enc(text), inflateRaw, ...opts });
}
export const recsOf = (st, jobId) => st.stagedRecords.filter((r) => r.jobId === jobId);
export const rec = (st, jobId, type, pred = () => true) => recsOf(st, jobId).find((r) => r.entityType === type && pred(r));

/** Resolve every human-decision issue the "sensible" way, then QA verify everything verifiable. */
export function reviewAll(st, jobId, { qa = QA } = {}) {
  for (let pass = 0; pass < 6; pass++) {
    for (const r of recsOf(st, jobId)) {
      if (r.status !== 'needs_human_review') continue;
      for (const is of r.issues.filter((i) => i.blocking)) {
        const map = { DUPLICATE_IN_JOB: 'merge_into', FUZZY_MATCH: 'merge_into', DUPLICATE_MASTER: 'merge_into_existing', REVISION_CANDIDATE: 'treat_as_revision', MATCHES_REVERSED: 'treat_as_revision', CERT_EXPIRED: 'acknowledge_expired', PROVENANCE_MISSING: 'source_confirmed' };
        let resolution = map[is.code];
        if (is.code === 'FUZZY_MATCH' && is.subject.startsWith('sup_')) resolution = 'merge_into_existing';
        if (!resolution) continue;
        S.resolveIssue(st, qa, r.id, is.key, resolution, { reason: 'test review', location: 'page 1, title' });
        break;
      }
    }
  }
  for (const r of recsOf(st, jobId)) if (r.status === 'needs_human_review' && !S.openBlocking(r).length) S.qaDecide(st, qa, r.id, 'qa_verify', 'ok');
}
export function approveAll(st, jobId, he = HE) {
  return S.heApprove(st, he, recsOf(st, jobId).filter((r) => r.status === 'qa_verified').map((r) => r.id), 'approve');
}

/** Org setup + sample CSV through to publish. Returns { st, job }. */
export async function happyPath({ st = seedState() } = {}) {
  S.updateOrganization(st, ADMIN, { businessCategory: 'food_manufacturer', contactName: 'Aida' });
  S.confirmOrganization(st, ADMIN);
  S.updateFacility(st, ADMIN, 'fac_a1', {}, true);
  S.setScope(st, ADMIN, { sources: ['local_upload'], kinds: ['supplier_register', 'halal_certificates'] });
  S.approveScope(st, ADMIN);
  const r = await importCsv(st, SAMPLE_CSV, SAMPLE_CSV_NAME);
  S.confirmMapping(st, PROC, r.job.id);
  // Fix data problems the way a user would.
  const coconut = rec(st, r.job.id, 'certificate', (x) => x.fields.certNumber === 'DEMO-IF-2202');
  S.editRecord(st, PROC, coconut.id, { issuer: 'IFANCA (sample)' }, 'Issuer confirmed from certificate copy');
  const badBom = rec(st, r.job.id, 'bom_link', (x) => x.fields.skuCode === 'SKU-XXX-999');
  S.editRecord(st, PROC, badBom.id, { skuCode: 'SKU-SMB-250' }, 'Typo in ledger');
  reviewAll(st, r.job.id);
  approveAll(st, r.job.id);
  const pub = S.publish(st, HE, r.job.id, { idempotencyKey: `pub-${r.job.id}-1` });
  return { st, job: r.job, pub };
}

/** Deflate-compressed zip writer (like Excel output) for parser tests. */
export function writeZipDeflate(files) {
  const parts = []; const central = []; let offset = 0;
  for (const f of files) {
    const name = enc(f.name); const data = typeof f.data === 'string' ? enc(f.data) : f.data;
    const comp = zlib.deflateRawSync(data); const crc = crc32(data);
    const lh = Buffer.alloc(30 + name.length);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(8, 8); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(name.length, 26); Buffer.from(name).copy(lh, 30);
    const ch = Buffer.alloc(46 + name.length);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(8, 10); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(name.length, 28); ch.writeUInt32LE(offset, 42); Buffer.from(name).copy(ch, 46);
    parts.push(lh, comp); central.push(ch); offset += lh.length + comp.length;
  }
  const cd = Buffer.concat(central);
  const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return new Uint8Array(Buffer.concat([...parts, cd, end]));
}
