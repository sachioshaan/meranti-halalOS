/* MERANTI r14: XLSX/ZIP reader reused from PR #1 (Onboarding Studio, public/onboarding/js/core/{zip,xlsx}.js), bundled as a classic script. Formulas are never evaluated; macros and external links are refused. Browser-only, no network. */
(function(){'use strict';
// Minimal ZIP reader/writer for XLSX. The reader enforces entry-count,
// size and compression-ratio limits (zip-bomb guard) before inflating.

const ZIP_LIMITS = { maxEntries: 300, maxTotalUncompressed: 25 * 1024 * 1024, maxRatio: 200 };

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

class ZipError extends Error {
  constructor(code, detail) { super(detail || code); this.code = code; }
}

/** List entries. Throws ZipError. */
function readZipDirectory(bytes, limits = ZIP_LIMITS) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < 22 || dv.getUint32(0, true) !== 0x04034b50) throw new ZipError('NOT_A_ZIP', 'Magic bytes are not PK\\x03\\x04: not an .xlsx file.');
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new ZipError('ZIP_CORRUPT', 'End of central directory not found.');
  const count = dv.getUint16(eocd + 10, true);
  if (count > limits.maxEntries) throw new ZipError('ZIP_TOO_MANY_ENTRIES', `${count} entries`);
  let p = dv.getUint32(eocd + 16, true);
  const entries = [];
  let total = 0;
  for (let n = 0; n < count; n++) {
    if (dv.getUint32(p, true) !== 0x02014b50) throw new ZipError('ZIP_CORRUPT', 'Bad central directory entry.');
    const method = dv.getUint16(p + 10, true);
    const compSize = dv.getUint32(p + 20, true);
    const size = dv.getUint32(p + 24, true);
    const nameLen = dv.getUint16(p + 28, true);
    const extraLen = dv.getUint16(p + 30, true);
    const commentLen = dv.getUint16(p + 32, true);
    const local = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(p + 46, p + 46 + nameLen));
    if (name.includes('..') || name.startsWith('/')) throw new ZipError('ZIP_BAD_PATH', name);
    total += size;
    if (total > limits.maxTotalUncompressed) throw new ZipError('ZIP_TOO_LARGE_UNCOMPRESSED', `> ${limits.maxTotalUncompressed} bytes`);
    if (compSize > 0 && size / compSize > limits.maxRatio) throw new ZipError('ZIP_RATIO_SUSPICIOUS', `${name} ratio ${(size / compSize).toFixed(0)}`);
    entries.push({ name, method, compSize, size, local });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

/** Read one entry's bytes. inflateRaw: async (Uint8Array) => Uint8Array. */
async function readZipEntry(bytes, entry, inflateRaw) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const p = entry.local;
  if (dv.getUint32(p, true) !== 0x04034b50) throw new ZipError('ZIP_CORRUPT', 'Bad local header.');
  const start = p + 30 + dv.getUint16(p + 26, true) + dv.getUint16(p + 28, true);
  const raw = bytes.subarray(start, start + entry.compSize);
  let out;
  if (entry.method === 0) out = raw;
  else if (entry.method === 8) out = await inflateRaw(raw);
  else throw new ZipError('ZIP_UNSUPPORTED_METHOD', String(entry.method));
  if (out.length !== entry.size) throw new ZipError('ZIP_SIZE_MISMATCH', entry.name);
  return out;
}

/** Write a ZIP with stored (uncompressed) entries. files: [{name, data:string|Uint8Array}] */
function writeZipStored(files) {
  const enc = new TextEncoder();
  const parts = [];
  const central = [];
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.name);
    const data = typeof f.data === 'string' ? enc.encode(f.data) : f.data;
    const crc = crc32(data);
    const lh = new Uint8Array(30 + name.length);
    const l = new DataView(lh.buffer);
    l.setUint32(0, 0x04034b50, true); l.setUint16(4, 20, true); l.setUint16(8, 0, true);
    l.setUint32(14, crc, true); l.setUint32(18, data.length, true); l.setUint32(22, data.length, true);
    l.setUint16(26, name.length, true); lh.set(name, 30);
    const ch = new Uint8Array(46 + name.length);
    const c = new DataView(ch.buffer);
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true);
    c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
    c.setUint16(28, name.length, true); c.setUint32(42, offset, true); ch.set(name, 46);
    parts.push(lh, data); central.push(ch);
    offset += lh.length + data.length;
  }
  const cdSize = central.reduce((s, x) => s + x.length, 0);
  const end = new Uint8Array(22);
  const e = new DataView(end.buffer);
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
  e.setUint32(12, cdSize, true); e.setUint32(16, offset, true);
  const all = [...parts, ...central, end];
  const out = new Uint8Array(all.reduce((s, x) => s + x.length, 0));
  let q = 0; for (const x of all) { out.set(x, q); q += x.length; }
  return out;
}
// Real (minimal) XLSX parser: reads workbook, sheets, shared strings and
// inline strings. Formulas are NEVER evaluated, cached results are ignored,
// external links and macros are refused. Dates arrive as serials and are
// converted later by the mapper.

const XLSX_LIMITS = { maxBytes: 5 * 1024 * 1024, maxRows: 5000, maxCols: 60, maxSheets: 20 };

const unxml = (s) => s.replace(/&(lt|gt|quot|apos|amp|#\d+|#x[0-9a-f]+);/gi, (m, e) => {
  const map = { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' };
  if (map[e.toLowerCase()]) return map[e.toLowerCase()];
  return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
});
const attr = (s, name) => { const m = s.match(new RegExp(`(?:^|\\s)${name}="([^"]*)"`)); return m ? unxml(m[1]) : null; };
const colIndex = (ref) => { const l = ref.match(/^[A-Z]+/)[0]; let n = 0; for (const ch of l) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
const textOf = (xml) => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => unxml(m[1])).join('');

/**
 * @returns {Promise<{ok, sheets:[{name, header, rows:[{line, cells}], formulaCells:[ref]}], warnings, errors}>}
 */
async function parseXlsx(bytes, inflateRaw, limits = XLSX_LIMITS) {
  const errors = [], warnings = [];
  if (bytes.length > limits.maxBytes) return { ok: false, sheets: [], warnings, errors: [{ code: 'FILE_TOO_LARGE', detail: `${bytes.length} bytes` }] };
  let entries;
  try { entries = readZipDirectory(bytes); } catch (e) { return { ok: false, sheets: [], warnings, errors: [{ code: e.code || 'ZIP_CORRUPT', detail: e.message }] }; }
  const byName = new Map(entries.map((e) => [e.name, e]));
  if (byName.has('xl/vbaProject.bin')) return { ok: false, sheets: [], warnings, errors: [{ code: 'XLSX_MACRO_REFUSED', detail: 'Workbook contains macros (vbaProject.bin). Macro-enabled files are not accepted.' }] };
  if (!byName.has('xl/workbook.xml')) return { ok: false, sheets: [], warnings, errors: [{ code: 'XLSX_NOT_WORKBOOK', detail: 'xl/workbook.xml missing.' }] };
  if (entries.some((e) => e.name.startsWith('xl/externalLinks/'))) warnings.push({ code: 'XLSX_EXTERNAL_LINKS_IGNORED', detail: 'External workbook links exist and were not followed.' });
  const read = async (name) => new TextDecoder().decode(await readZipEntry(bytes, byName.get(name), inflateRaw));
  try {
    const wb = await read('xl/workbook.xml');
    const rels = byName.has('xl/_rels/workbook.xml.rels') ? await read('xl/_rels/workbook.xml.rels') : '';
    const relMap = new Map([...rels.matchAll(/<Relationship\b([^>]*)\/?>/g)].map((m) => [attr(m[1], 'Id'), attr(m[1], 'Target')]));
    const shared = byName.has('xl/sharedStrings.xml') ? [...(await read('xl/sharedStrings.xml')).matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textOf(m[1])) : [];
    const sheetDefs = [...wb.matchAll(/<sheet\b([^>]*)\/?>/g)].map((m) => ({ name: attr(m[1], 'name'), rid: attr(m[1], 'r:id'), state: attr(m[1], 'state') }));
    if (sheetDefs.length > limits.maxSheets) return { ok: false, sheets: [], warnings, errors: [{ code: 'XLSX_TOO_MANY_SHEETS', detail: String(sheetDefs.length) }] };
    const sheets = [];
    for (const sd of sheetDefs) {
      let target = relMap.get(sd.rid) || '';
      target = target.startsWith('/') ? target.slice(1) : `xl/${target}`;
      if (!byName.has(target)) { warnings.push({ code: 'XLSX_SHEET_MISSING', detail: sd.name }); continue; }
      const xml = await read(target);
      const grid = [];
      const formulaCells = [];
      for (const rm of xml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
        const rnum = Number(attr(rm[1], 'r')) || grid.length + 1;
        if (rnum > limits.maxRows + 1) { errors.push({ code: 'TOO_MANY_ROWS', detail: sd.name }); break; }
        const cells = [];
        for (const cm of (rm[2] || '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
          const ref = attr(cm[1], 'r');
          const t = attr(cm[1], 't');
          const inner = cm[2] || '';
          const idx = ref ? colIndex(ref) : cells.length;
          if (idx >= limits.maxCols) continue;
          if (/<f[\s>/]/.test(inner)) { formulaCells.push(ref); cells[idx] = ''; continue; }
          const v = (inner.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
          let val = '';
          if (t === 's') val = shared[Number(v)] ?? '';
          else if (t === 'inlineStr') val = textOf(inner);
          else if (t === 'b') val = v === '1' ? 'TRUE' : 'FALSE';
          else if (t === 'e') val = '';
          else val = v !== undefined ? unxml(v) : '';
          cells[idx] = val;
        }
        grid.push({ line: rnum, cells: Array.from(cells, (x) => x ?? '') });
      }
      const nonEmpty = grid.filter((r) => r.cells.some((c) => String(c).trim() !== ''));
      const header = (nonEmpty[0]?.cells || []).map((h) => String(h).trim());
      const rows = nonEmpty.slice(1).map((r) => ({ line: r.line, cells: header.map((_, i) => String(r.cells[i] ?? '')) }));
      sheets.push({ name: sd.name, hidden: sd.state === 'hidden' || sd.state === 'veryHidden', header, rows, formulaCells });
    }
    return { ok: errors.length === 0, sheets, warnings, errors };
  } catch (e) {
    return { ok: false, sheets: [], warnings, errors: [{ code: e instanceof ZipError ? e.code : 'XLSX_PARSE_ERROR', detail: e.message }] };
  }
}

const xesc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const colName = (i) => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };

/**
 * Build a small XLSX (stored zip). sheets: [{name, rows: [[cell]]}] where a cell is
 * a string, a number, or {f:'FORMULA', v:cached}. Used for sample downloads and tests.
 */
function buildXlsx(sheets, { externalLink = false, macro = false } = {}) {
  const files = [
    { name: '[Content_Types].xml', data: `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>` },
    { name: '_rels/.rels', data: `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { name: 'xl/workbook.xml', data: `<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${xesc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>` },
    { name: 'xl/_rels/workbook.xml.rels', data: `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}</Relationships>` },
  ];
  sheets.forEach((s, i) => {
    const rows = s.rows.map((r, ri) => `<row r="${ri + 1}">${r.map((c, ci) => {
      const ref = `${colName(ci)}${ri + 1}`;
      if (c === '' || c === null || c === undefined) return '';
      if (typeof c === 'number') return `<c r="${ref}"><v>${c}</v></c>`;
      if (typeof c === 'object') return `<c r="${ref}"><f>${xesc(c.f)}</f><v>${xesc(c.v ?? '')}</v></c>`;
      return `<c r="${ref}" t="inlineStr"><is><t>${xesc(c)}</t></is></c>`;
    }).join('')}</row>`).join('');
    files.push({ name: `xl/worksheets/sheet${i + 1}.xml`, data: `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows}</sheetData></worksheet>` });
  });
  if (externalLink) files.push({ name: 'xl/externalLinks/externalLink1.xml', data: '<externalLink/>' });
  if (macro) files.push({ name: 'xl/vbaProject.bin', data: 'not-really-vba' });
  return writeZipStored(files);
}
async function inflateRaw(data){if(typeof DecompressionStream!=='function')throw new Error('Compressed XLSX needs a browser with DecompressionStream');const s=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));return new Uint8Array(await new Response(s).arrayBuffer())}
window.MXXlsx=Object.freeze({parseXlsx:(bytes,limits)=>parseXlsx(bytes,inflateRaw,limits),buildXlsx:typeof buildXlsx==='function'?buildXlsx:null,LIMITS:XLSX_LIMITS});
})();
