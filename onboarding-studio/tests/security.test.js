// Additional security checks beyond T01–T30 (SEC-02, SEC-04, SEC-05).
import test from 'node:test';
import assert from 'node:assert/strict';
import { S, seedState, SAMPLE_PDFS, PROC, QA, HE, inflateRaw, ingestFile, enc } from './helpers.js';
import { readZipDirectory } from '../../public/onboarding/js/core/zip.js';
import { parseCsvText } from '../../public/onboarding/js/core/csv.js';
import { sha256 } from '../../public/onboarding/js/core/util.js';

test('SEC-04 instruction text inside a document is treated as data and approves nothing', () => {
  const st = seedState();
  const r = S.createPdfSampleJob(st, PROC, SAMPLE_PDFS[2]);
  const c = r.records[0];
  assert.ok(c.issues.some((i) => i.code === 'INSTRUCTION_LIKE_TEXT' && !i.blocking));
  assert.equal(c.status, 'needs_human_review');
  assert.equal(st.reviewDecisions.filter((d) => d.recordId === c.id).length, 0);
  assert.equal(st.domain.certificates.filter((x) => x.organizationId === 'org_a').length, 0);
});

test('SEC-02 zip bomb guard: suspicious compression ratio is refused before inflating', () => {
  // Hand-made central directory claiming 100 MB from 10 bytes.
  const buf = new Uint8Array(30 + 1 + 10 + 46 + 1 + 22);
  const dv = new DataView(buf.buffer);
  dv.setUint32(0, 0x04034b50, true);
  const cd = 30 + 1 + 10;
  dv.setUint32(cd, 0x02014b50, true); dv.setUint16(cd + 10, 8, true); dv.setUint32(cd + 20, 10, true); dv.setUint32(cd + 24, 100 * 1024 * 1024, true); dv.setUint16(cd + 28, 1, true); buf[cd + 46] = 0x61;
  const end = cd + 47;
  dv.setUint32(end, 0x06054b50, true); dv.setUint16(end + 10, 1, true); dv.setUint32(end + 16, cd, true);
  assert.throws(() => readZipDirectory(buf), (e) => ['ZIP_TOO_LARGE_UNCOMPRESSED', 'ZIP_RATIO_SUSPICIOUS'].includes(e.code));
});

test('SEC-02 uploaded PDFs and unknown types are refused with a user-facing reason', async () => {
  const st = seedState();
  const pdf = await ingestFile(st, PROC, { fileName: 'real.pdf', bytes: enc('%PDF-1.7 ...'), inflateRaw });
  assert.equal(pdf.job.errors[0].code, 'PDF_UPLOAD_NOT_SUPPORTED');
  const exe = await ingestFile(st, PROC, { fileName: 'x.exe', bytes: enc('MZ'), inflateRaw });
  assert.equal(exe.job.errors[0].code, 'TYPE_NOT_ALLOWED');
  const xlsm = await ingestFile(st, PROC, { fileName: 'x.xlsm', bytes: enc('PK\u0003\u0004'), inflateRaw });
  assert.equal(xlsm.job.errors[0].code, 'TYPE_NOT_ALLOWED');
});

test('SEC-02 CSV parser limits: header problems and stray quotes are reported', () => {
  assert.ok(parseCsvText('a,a\n1,2\n').errors.some((e) => e.code === 'DUPLICATE_HEADER'));
  assert.ok(parseCsvText('a,b\n1,x"y\n').errors.some((e) => e.code === 'QUOTE_IN_UNQUOTED_FIELD'));
  assert.ok(parseCsvText('a,b\n"1"x,2\n').errors.some((e) => e.code === 'TEXT_AFTER_CLOSING_QUOTE'));
  assert.equal(parseCsvText('').errors[0].code, 'EMPTY_FILE');
});

test('SEC-05 browser audit chain detects an edited event (tamper-evident, not tamper-proof)', () => {
  const st = seedState();
  S.updateOrganization(st, { userId: 'u_admin', orgId: 'org_a' }, { contactName: 'A' });
  S.updateOrganization(st, { userId: 'u_admin', orgId: 'org_a' }, { contactName: 'B' });
  assert.equal(S.verifyAuditChain(st).ok, true);
  st.audit[0].actor = 'someone_else';
  assert.equal(S.verifyAuditChain(st).ok, false);
});

test('SHA-256 implementation matches known vectors', () => {
  assert.equal(sha256(''), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  assert.equal(sha256('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(sha256('a'.repeat(1000)), '41edece42d63e8d9bf515a9ba6932e1c20cbc9f5a5d134645adb5db1b9737ea3');
});
