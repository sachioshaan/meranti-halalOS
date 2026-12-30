// File intake: type allowlist, magic-byte checks, size limits, then parse and create a job.
import { parseCsvBytes, CSV_LIMITS } from './csv.js';
import { parseXlsx, XLSX_LIMITS } from './xlsx.js';
import { sha256 } from './util.js';
import { createTabularJob } from './service.js';

export const ACCEPTED = {
  csv: { ext: ['.csv'], maxBytes: CSV_LIMITS.maxBytes },
  xlsx: { ext: ['.xlsx'], maxBytes: XLSX_LIMITS.maxBytes },
};

/** Decide the file type from name AND content. Returns {type} or {error}. */
export function sniffType(fileName, bytes) {
  const lower = String(fileName || '').toLowerCase();
  const isZip = bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
  const isPdf = bytes.length >= 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
  if (lower.endsWith('.xlsm') || lower.endsWith('.xls')) return { error: 'TYPE_NOT_ALLOWED', detail: 'Only .xlsx (no macros) and .csv are accepted.' };
  if (lower.endsWith('.xlsx')) return isZip ? { type: 'xlsx' } : { error: 'CONTENT_TYPE_MISMATCH', detail: 'The file is named .xlsx but its content is not an XLSX package.' };
  if (lower.endsWith('.csv')) return isZip || isPdf ? { error: 'CONTENT_TYPE_MISMATCH', detail: 'The file is named .csv but contains binary data.' } : { type: 'csv' };
  if (lower.endsWith('.pdf') || isPdf) return { error: 'PDF_UPLOAD_NOT_SUPPORTED', detail: 'v0.1 does not parse uploaded PDFs. Use a sample PDF (simulated extraction) or Manual Entry.' };
  return { error: 'TYPE_NOT_ALLOWED', detail: 'Allowed: .csv, .xlsx' };
}

/** Parse + create job. inflateRaw: async (Uint8Array) => Uint8Array (needed for compressed XLSX). */
export async function ingestFile(st, ctx, { fileName, bytes, inflateRaw, sheetName, idempotencyKey, reimportOf, reason }) {
  const t = sniffType(fileName, bytes);
  const sourceHash = sha256(bytes);
  if (t.error) {
    const parsed = { ok: false, header: [], rows: [], errors: [{ code: t.error, detail: t.detail }] };
    return createTabularJob(st, ctx, { sourceType: 'rejected_file', fileName, sourceHash, parsed, idempotencyKey, reimportOf, reason });
  }
  if (bytes.length > ACCEPTED[t.type].maxBytes) {
    return createTabularJob(st, ctx, { sourceType: t.type, fileName, sourceHash, parsed: { ok: false, header: [], rows: [], errors: [{ code: 'FILE_TOO_LARGE', detail: `${bytes.length} bytes` }] }, idempotencyKey, reimportOf, reason });
  }
  let parsed;
  if (t.type === 'csv') parsed = parseCsvBytes(bytes);
  else {
    const x = await parseXlsx(bytes, inflateRaw);
    if (!x.ok) parsed = { ok: false, header: [], rows: [], errors: x.errors, warnings: x.warnings };
    else {
      const visible = x.sheets.filter((s) => !s.hidden);
      const sheet = sheetName ? x.sheets.find((s) => s.name === sheetName) : visible[0];
      if (!sheet) parsed = { ok: false, header: [], rows: [], errors: [{ code: 'XLSX_SHEET_NOT_FOUND', detail: sheetName }], warnings: x.warnings };
      else {
        const warnings = [...x.warnings];
        const others = x.sheets.filter((s) => s !== sheet).map((s) => s.name);
        if (others.length) warnings.push({ code: 'XLSX_OTHER_SHEETS_NOT_IMPORTED', detail: others.join(', ') });
        if (sheet.formulaCells.length) warnings.push({ code: 'XLSX_FORMULAS_NOT_EVALUATED', detail: sheet.formulaCells.join(', ') });
        parsed = { ok: true, header: sheet.header, rows: sheet.rows, errors: [], warnings, sheetName: sheet.name, formulaCells: sheet.formulaCells, sheetNames: x.sheets.map((s) => s.name) };
      }
    }
  }
  return createTabularJob(st, ctx, { sourceType: t.type, fileName, sourceHash, parsed, idempotencyKey, reimportOf, reason });
}
