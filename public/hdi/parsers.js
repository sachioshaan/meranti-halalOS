/* MERANTI — Historical Data Import (HDI) parsers. Synthetic-data PoC.
   Reads the actual bytes of CSV, XLSX, text-based PDF and structured JSON files in the browser.
   No network, no OCR, no LLM, no eval: formulas and macros are never executed, only cached cell values are read.
   Bounded: file count, file size, decompressed size, ZIP entries, rows/cells and parse time.
   Exposes globalThis.MerantiHDI. Also loadable in Node ≥ 18 (DecompressionStream, TextDecoder, crypto.subtle). */
(function (G) {
'use strict';
const LIMITS = { maxFiles: 8, maxFileBytes: 2 * 1024 * 1024, maxTotalBytes: 6 * 1024 * 1024, maxInflatedBytes: 8 * 1024 * 1024, maxZipEntries: 64, maxRows: 2000, maxCells: 20000, maxParseMs: 4000, maxJsonDepth: 12, maxTextChars: 400000, maxPdfObjects: 2000 };
class HDIError extends Error { constructor(code, message) { super(message); this.code = code; } }
const latin1 = (u8, a = 0, b = u8.length) => { let s = ''; for (let i = a; i < b; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, Math.min(b, i + 8192))); return s; };
const utf8 = (u8) => new TextDecoder('utf-8').decode(u8);
const startsWith = (u8, sig) => sig.every((b, i) => u8[i] === b);
function clock(limitMs) { const t0 = Date.now(); return () => { if (Date.now() - t0 > limitMs) throw new HDIError('TIMEOUT', 'Parsing took longer than the ' + limitMs / 1000 + ' s limit and was stopped'); }; }

// ---------------------------------------------------------------- type detection (by content, never by extension alone)
function sniff(name, u8) {
  const ext = String(name || '').toLowerCase().split('.').pop();
  if (!u8 || !u8.length) return { kind: 'empty', ext };
  if (startsWith(u8, [0x25, 0x50, 0x44, 0x46, 0x2d])) return { kind: 'pdf', ext };
  if (startsWith(u8, [0x89, 0x50, 0x4e, 0x47])) return { kind: 'png', ext };
  if (startsWith(u8, [0xff, 0xd8, 0xff])) return { kind: 'jpeg', ext };
  if (startsWith(u8, [0x50, 0x4b, 0x03, 0x04]) || startsWith(u8, [0x50, 0x4b, 0x05, 0x06])) return { kind: 'zip', ext };
  if (startsWith(u8, [0xd0, 0xcf, 0x11, 0xe0])) return { kind: 'ole', ext };
  const head = utf8(u8.subarray(0, 4096)).replace(/^﻿/, '');
  if (head.includes('\u0000')) return { kind: 'binary', ext };
  const t = head.trimStart();
  if (ext === 'json' || ((t[0] === '{' || t[0] === '[') && ext !== 'csv')) return { kind: 'json', ext };
  if (/^\s*<(!doctype|html|script|svg)/i.test(t)) return { kind: 'html', ext };
  if (['csv', 'txt', 'tsv'].includes(ext)) return { kind: 'csv', ext };
  return { kind: 'text', ext };
}

// ---------------------------------------------------------------- bounded inflate (zip-bomb safe)
async function inflate(u8, format, budget) {
  if (typeof DecompressionStream === 'undefined') throw new HDIError('UNSUPPORTED', 'This browser cannot decompress files (DecompressionStream missing)');
  const ds = new DecompressionStream(format), w = ds.writable.getWriter();
  w.write(u8).catch(() => {}); w.close().catch(() => {});
  const r = ds.readable.getReader(), parts = []; let n = 0;
  try {
    for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > budget.left) { r.cancel().catch(() => {}); throw new HDIError('LIMIT', 'Decompressed content exceeds the ' + Math.round(LIMITS.maxInflatedBytes / 1048576) + ' MB limit'); } parts.push(value); }
  } catch (e) { if (e instanceof HDIError) throw e; throw new HDIError('CORRUPT', 'Compressed data is damaged and cannot be read'); }
  budget.left -= n; const out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out;
}

// ---------------------------------------------------------------- ZIP (XLSX container)
async function unzip(u8, budget, tick) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new HDIError('CORRUPT', 'The workbook is damaged or incomplete (ZIP directory not found)');
  const count = dv.getUint16(eocd + 10, true), cdOff = dv.getUint32(eocd + 16, true);
  if (count > LIMITS.maxZipEntries) throw new HDIError('LIMIT', 'The workbook contains too many parts (' + count + ' > ' + LIMITS.maxZipEntries + ')');
  if (cdOff >= u8.length) throw new HDIError('CORRUPT', 'The workbook is damaged (directory offset out of range)');
  const entries = new Map(); let p = cdOff;
  for (let k = 0; k < count; k++) {
    if (p + 46 > u8.length || dv.getUint32(p, true) !== 0x02014b50) throw new HDIError('CORRUPT', 'The workbook is damaged (directory entry ' + (k + 1) + ')');
    const flags = dv.getUint16(p + 8, true), method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), usize = dv.getUint32(p + 24, true), nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), lho = dv.getUint32(p + 42, true);
    const name = utf8(u8.subarray(p + 46, p + 46 + nlen)); p += 46 + nlen + xlen + clen;
    entries.set(name, { flags, method, csize, usize, lho });
  }
  const read = async (name) => {
    tick(); const e = entries.get(name); if (!e) return null;
    if (e.flags & 1) throw new HDIError('UNSUPPORTED', 'Password-protected (encrypted) workbook — not opened');
    if (e.usize > LIMITS.maxInflatedBytes) throw new HDIError('LIMIT', 'A workbook part is larger than the decompression limit');
    if (e.lho + 30 > u8.length || dv.getUint32(e.lho, true) !== 0x04034b50) throw new HDIError('CORRUPT', 'The workbook is damaged (part ' + name + ')');
    const start = e.lho + 30 + dv.getUint16(e.lho + 26, true) + dv.getUint16(e.lho + 28, true), data = u8.subarray(start, start + e.csize);
    if (data.length < e.csize) throw new HDIError('CORRUPT', 'The workbook is truncated (part ' + name + ')');
    if (e.method === 0) { if (data.length > budget.left) throw new HDIError('LIMIT', 'Decompressed content exceeds the limit'); budget.left -= data.length; return data; }
    if (e.method === 8) return inflate(data, 'deflate-raw', budget);
    throw new HDIError('UNSUPPORTED', 'Unsupported compression method ' + e.method);
  };
  return { names: [...entries.keys()], read };
}
const ENT = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
const xmlText = (s) => String(s).replace(/&(#x[0-9a-f]+|#\d+|lt|gt|amp|quot|apos);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : ENT[e.toLowerCase()]);
const attr = (s, n) => { const m = new RegExp('\\b' + n + '="([^"]*)"').exec(s); return m ? xmlText(m[1]) : null; };
const colOf = (ref) => String(ref).replace(/\d+/g, '');
const colIndex = (c) => [...c].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;

async function parseXlsx(u8, budget, tick) {
  const z = await unzip(u8, budget, tick), names = z.names;
  if (names.some((n) => /vbaProject\.bin$/i.test(n))) throw new HDIError('UNSUPPORTED', 'Macro-enabled workbook — not opened. Macros are never executed; save it as a plain .xlsx without macros');
  if (names.some((n) => /^word\//.test(n))) throw new HDIError('UNSUPPORTED', 'This is a Word document (DOCX). DOCX extraction is not implemented in this PoC');
  if (!names.includes('xl/workbook.xml')) throw new HDIError('INVALID', 'Not an Excel workbook (xl/workbook.xml missing)');
  const wb = utf8(await z.read('xl/workbook.xml')), relsRaw = await z.read('xl/_rels/workbook.xml.rels'), rels = {};
  if (relsRaw) for (const m of utf8(relsRaw).matchAll(/<Relationship\b([^>]*)\/?>/g)) rels[attr(m[1], 'Id')] = attr(m[1], 'Target');
  const ssRaw = await z.read('xl/sharedStrings.xml'), shared = [];
  if (ssRaw) for (const m of utf8(ssRaw).matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)) shared.push([...m[1].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((t) => xmlText(t[1])).join(''));
  const sheets = [], warnings = []; let cells = 0;
  for (const m of wb.matchAll(/<sheet\b([^>]*)\/?>/g)) {
    const sname = attr(m[1], 'name') || 'Sheet', rid = attr(m[1], 'r:id'); let target = rels[rid] || '';
    target = target.startsWith('/') ? target.slice(1) : 'xl/' + target.replace(/^\.\//, '');
    const raw = await z.read(target); if (!raw) { warnings.push('Sheet “' + sname + '” part missing'); continue; }
    const xml = utf8(raw), rows = [];
    for (const r of xml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
      tick(); if (rows.length >= LIMITS.maxRows) { warnings.push('Sheet “' + sname + '” truncated at ' + LIMITS.maxRows + ' rows'); break; }
      const rn = Number(attr(r[1], 'r')) || rows.length + 1, row = { row: rn, cells: [] };
      for (const c of (r[2] || '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        if (++cells > LIMITS.maxCells) throw new HDIError('LIMIT', 'The workbook has more than ' + LIMITS.maxCells + ' cells');
        const ref = attr(c[1], 'r'), t = attr(c[1], 't'), body = c[2] || '', f = /<f\b[^>]*>([\s\S]*?)<\/f>|<f\b[^>]*\/>/.exec(body), v = /<v\b[^>]*>([\s\S]*?)<\/v>/.exec(body);
        let value = null;
        if (t === 's') value = v ? shared[Number(v[1])] ?? null : null;
        else if (t === 'inlineStr') value = [...body.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((x) => xmlText(x[1])).join('');
        else if (t === 'b') value = v ? v[1] === '1' : null;
        else value = v ? xmlText(v[1]) : null;
        const cell = { ref, col: colOf(ref), value };
        if (f) { cell.formula = true; warnings.push(sname + '!' + ref + ': formula not evaluated — ' + (v ? 'the saved (cached) value is used' : 'no saved value, left empty')); }
        if (value !== null && value !== '') row.cells.push(cell);
      }
      if (row.cells.length) rows.push(row);
    }
    sheets.push({ name: sname, rows });
  }
  if (!sheets.length) throw new HDIError('INVALID', 'The workbook contains no readable sheet');
  return { sheets, warnings };
}

// ---------------------------------------------------------------- CSV (RFC 4180, delimiter detection)
function parseCsv(text, tick) {
  tick(); text = text.replace(/^﻿/, ''); if (text.length > LIMITS.maxTextChars) throw new HDIError('LIMIT', 'The text file is too large');
  const first = text.split(/\r?\n/, 1)[0], delim = [',', ';', '\t'].map((d) => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = []; let row = [], cur = '', q = false, i = 0, line = 1, rowLine = 1;
  const push = () => { row.push(cur); cur = ''; };
  while (i < text.length) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else { if (ch === '\n') line++; cur += ch; } }
    else if (ch === '"' && cur === '') q = true;
    else if (ch === delim) push();
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; push(); if (row.some((c) => c.trim() !== '')) rows.push({ row: rowLine, cells: row }); row = []; line++; rowLine = line; if (rows.length % 200 === 0) tick(); if (rows.length > LIMITS.maxRows) throw new HDIError('LIMIT', 'The CSV has more than ' + LIMITS.maxRows + ' rows'); }
    else cur += ch;
    i++;
  }
  if (q) throw new HDIError('INVALID', 'The CSV has an unterminated quoted value (row ' + rowLine + ')');
  push(); if (row.some((c) => c.trim() !== '')) rows.push({ row: rowLine, cells: row });
  return { rows, delim };
}

// ---------------------------------------------------------------- PDF (text layer only)
function pdfObjects(s, tick) {
  const objs = new Map(); let n = 0;
  for (const m of s.matchAll(/(\d+)\s+(\d+)\s+obj\b/g)) {
    if (++n > LIMITS.maxPdfObjects) throw new HDIError('LIMIT', 'The PDF has too many objects'); tick();
    const start = m.index + m[0].length, end = s.indexOf('endobj', start); if (end < 0) break;
    const body = s.slice(start, end), si = body.search(/\bstream\r?\n/);
    const dict = si >= 0 ? body.slice(0, si) : body;
    let stream = null;
    if (si >= 0) { const ds = start + si + body.slice(si).match(/^stream\r?\n/)[0].length; const lm = /\/Length\s+(\d+)(?!\s+\d+\s+R)/.exec(dict); let de = lm ? ds + Number(lm[1]) : s.indexOf('endstream', ds); if (de > end || de < ds) de = s.indexOf('endstream', ds); stream = [ds, de]; }
    objs.set(Number(m[1]), { dict, stream });
  }
  return objs;
}
const refOf = (dict, key) => { const m = new RegExp('/' + key + '\\s+(\\d+)\\s+\\d+\\s+R').exec(dict); return m ? Number(m[1]) : null; };
function pdfTextOps(content) {
  // Tokenize a content stream and return text lines. Supports Tj, TJ, ', ", Td, TD, T*, Tm, BT/ET.
  const lines = []; let cur = '', i = 0, stack = [], lastY = null, inText = false;
  const flush = () => { const t = cur.replace(/\s+/g, ' ').trim(); if (t) lines.push(t); cur = ''; };
  const lit = () => { let depth = 1, out = ''; i++; while (i < content.length && depth) { const c = content[i]; if (c === '\\') { const n = content[i + 1]; const map = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', '(': '(', ')': ')', '\\': '\\' }; if (map[n] !== undefined) { out += map[n]; i += 2; continue; } if (/[0-7]/.test(n)) { const o = /^[0-7]{1,3}/.exec(content.slice(i + 1))[0]; out += String.fromCharCode(parseInt(o, 8)); i += 1 + o.length; continue; } if (n === '\r' || n === '\n') { i += 2; continue; } i += 2; continue; } if (c === '(') depth++; if (c === ')') { depth--; if (!depth) { i++; break; } } out += c; i++; } return { s: out }; };
  const hex = () => { const e = content.indexOf('>', i); const h = content.slice(i + 1, e).replace(/\s+/g, ''); i = e + 1; let out = ''; for (let k = 0; k < h.length; k += 2) out += String.fromCharCode(parseInt((h.slice(k, k + 2) + '0').slice(0, 2), 16)); return { s: out, hex: true }; };
  while (i < content.length) {
    const c = content[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '%') { while (i < content.length && content[i] !== '\n') i++; continue; }
    if (c === '(') { stack.push(lit()); continue; }
    if (c === '<' && content[i + 1] === '<') { const e = content.indexOf('>>', i); i = e < 0 ? content.length : e + 2; continue; }
    if (c === '<') { stack.push(hex()); continue; }
    if (c === '[') { stack.push({ arr: [] }); i++; continue; }
    if (c === ']') { const items = []; while (stack.length && !(stack[stack.length - 1].arr && !stack[stack.length - 1].closed)) items.unshift(stack.pop()); const a = stack[stack.length - 1]; if (a) { a.arr = items; a.closed = true; } i++; continue; }
    if (c === '/') { const m = /^\/[^\s\/\[\]()<>{}%]*/.exec(content.slice(i)); stack.push({ name: m[0] }); i += m[0].length; continue; }
    const m = /^[^\s\/\[\]()<>{}%]+/.exec(content.slice(i)); if (!m) { i++; continue; } i += m[0].length; const tok = m[0];
    if (/^[-+.\d]+$/.test(tok)) { stack.push({ n: Number(tok) }); continue; }
    const nums = () => stack.filter((x) => 'n' in x).map((x) => x.n);
    switch (tok) {
      case 'BT': inText = true; break;
      case 'ET': inText = false; flush(); lastY = null; break;
      case 'Tj': case "'": case '"': { if (tok !== 'Tj') flush(); const s = stack.reverse().find((x) => 's' in x); if (s) cur += s.s; break; }
      case 'TJ': { const a = stack.reverse().find((x) => x.arr); if (a) for (const el of a.arr) { if ('s' in el) cur += el.s; else if ('n' in el && el.n < -180) cur += ' '; } break; }
      case 'Td': case 'TD': { const n = nums(); const dy = n[n.length - 1]; if (dy) flush(); else if (n[n.length - 2] > 0 && cur && !/\s$/.test(cur)) cur += ' '; break; }
      case 'Tm': { const n = nums(); const y = n[n.length - 1]; if (lastY !== null && y !== lastY) flush(); lastY = y; break; }
      case 'T*': flush(); break;
      default: break;
    }
    stack = [];
  }
  flush(); void inText; return lines;
}
async function parsePdf(u8, budget, tick) {
  const s = latin1(u8);
  if (/\/Encrypt\s/.test(s)) throw new HDIError('UNSUPPORTED', 'Password-protected (encrypted) PDF — not opened');
  if (/\/(JavaScript|JS|Launch|EmbeddedFile)\b/.test(s)) throw new HDIError('UNSUPPORTED', 'The PDF contains scripts, launch actions or embedded files — refused for safety (nothing was executed)');
  const objs = pdfObjects(s, tick), root = refOf((/trailer[\s\S]*?<<([\s\S]*?)>>/.exec(s) || [, ''])[1], 'Root') ?? [...objs.entries()].find(([, o]) => /\/Type\s*\/Catalog/.test(o.dict))?.[0];
  const pages = [], seen = new Set();
  const walk = (id) => { if (id == null || seen.has(id)) return; seen.add(id); const o = objs.get(id); if (!o) return; if (/\/Type\s*\/Pages\b/.test(o.dict)) { const k = /\/Kids\s*\[([^\]]*)\]/.exec(o.dict); if (k) for (const r of k[1].matchAll(/(\d+)\s+\d+\s+R/g)) walk(Number(r[1])); } else if (/\/Type\s*\/Page\b/.test(o.dict)) pages.push(id); };
  const cat = objs.get(root); walk(cat ? refOf(cat.dict, 'Pages') : null);
  if (!pages.length) throw new HDIError('INVALID', 'The PDF has no readable page tree (damaged or not a PDF)');
  if (/\/Identity-H|\/CIDFontType/.test(s) && !/\/ToUnicode/.test(s)) throw new HDIError('UNSUPPORTED', 'The PDF uses CID-encoded fonts without a Unicode map — text cannot be read reliably (not supported)');
  const lines = []; let images = 0;
  for (let p = 0; p < pages.length; p++) {
    const pg = objs.get(pages[p]), refs = []; const cm = /\/Contents\s*(\[[^\]]*\]|\d+\s+\d+\s+R)/.exec(pg.dict);
    if (cm) for (const r of cm[1].matchAll(/(\d+)\s+\d+\s+R/g)) refs.push(Number(r[1]));
    if (/\/XObject/.test(pg.dict) || /\/Image/.test(pg.dict)) images++;
    let ln = 0;
    for (const id of refs) {
      tick(); const o = objs.get(id); if (!o || !o.stream) continue;
      let data = u8.subarray(o.stream[0], o.stream[1]);
      const filt = /\/Filter\s*(\/\w+|\[[^\]]*\])/.exec(o.dict)?.[1] || '';
      if (/FlateDecode/.test(filt)) data = await inflate(data, 'deflate', budget);
      else if (filt) continue; // other encodings (images etc.) are not text
      for (const t of pdfTextOps(latin1(data))) lines.push({ page: p + 1, line: ++ln, text: t });
    }
  }
  if (!lines.length) throw new HDIError('NO_TEXT', 'This PDF has no text layer (for example a scanned page' + (images ? ' — images found' : '') + '). OCR is not available in this PoC, so nothing was extracted — enter the values manually or use a text-based PDF');
  return { pages: pages.length, lines };
}

// ---------------------------------------------------------------- generic structure: key/value pairs and tables
const norm = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const keyNorm = (s) => norm(String(s ?? '').replace(/([a-z])([A-Z])/g, '$1 $2')).toLowerCase().replace(/[^a-z0-9.\/ ]/g, '').trim();
function fromLines(lines) {
  // PDF text lines → "Label: value" pairs and "a | b | c" tables (first pipe line of a block is the header).
  const kv = [], tables = []; let tbl = null;
  for (const l of lines) {
    if (l.text.includes('|')) { const cells = l.text.split('|').map(norm); if (!tbl) { tbl = { name: 'Page ' + l.page + ' table', headers: cells, rows: [] }; tables.push(tbl); } else tbl.rows.push({ cells: Object.fromEntries(tbl.headers.map((h, i) => [h, cells[i] ?? ''])), loc: { page: l.page, line: l.line } }); continue; }
    tbl = null;
    const m = /^([A-Za-z][A-Za-z0-9 .\/()&'’-]{1,60}?)\s*:\s*(.*)$/.exec(l.text);
    if (m) kv.push({ label: norm(m[1]), value: norm(m[2]), loc: { page: l.page, line: l.line } });
  }
  return { kv, tables };
}
function fromGrid(rows, locOf, name) {
  // rows: [{row, cells:[{col,value}|string]}] → key/value (Field | Value) or a table with the first row as header.
  const vals = (r) => r.cells.map((c) => (typeof c === 'object' && c !== null ? c : { value: c }));
  if (!rows.length) return { kv: [], tables: [] };
  const hdr = vals(rows[0]).map((c) => norm(c.value)), h0 = keyNorm(hdr[0] || ''), h1 = keyNorm(hdr[1] || '');
  if (['field', 'label', 'item', 'perkara'].includes(h0) && ['value', 'nilai'].includes(h1)) {
    return { kv: rows.slice(1).map((r) => { const v = vals(r); return { label: norm(v[0]?.value), value: norm(v[1]?.value), loc: locOf(r, 1, v[1]) }; }).filter((x) => x.label), tables: [] };
  }
  const tbl = { name, headers: hdr, rows: [] };
  for (const r of rows.slice(1)) { const v = vals(r), cells = {}; hdr.forEach((h, i) => { cells[h] = norm(v[i]?.value); }); tbl.rows.push({ cells, loc: locOf(r, null, null) }); }
  return { kv: [], tables: [tbl] };
}
function xlsxGrid(sheet) {
  // Align cells to columns by reference so empty cells keep their position.
  const width = Math.max(0, ...sheet.rows.map((r) => Math.max(...r.cells.map((c) => colIndex(c.col) + 1))));
  return sheet.rows.map((r) => { const cells = Array.from({ length: width }, (_, i) => ({ col: String.fromCharCode(65 + i), value: '' })); for (const c of r.cells) cells[colIndex(c.col)] = { col: c.col, value: c.value, formula: c.formula }; return { row: r.row, cells }; });
}
function jsonDepth(v, d = 0) { if (d > LIMITS.maxJsonDepth) throw new HDIError('LIMIT', 'The JSON is nested too deeply'); if (v && typeof v === 'object') for (const k in v) jsonDepth(v[k], d + 1); }
function fromJson(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new HDIError('INVALID', 'The JSON must be an object');
  if (obj.format !== 'meranti-historical-export') throw new HDIError('INVALID', 'Unknown JSON structure: expected "format": "meranti-historical-export"');
  if (obj.version !== 1) throw new HDIError('INVALID', 'Unsupported export version ' + JSON.stringify(obj.version) + ' (supported: 1)');
  const kv = [], tables = [];
  for (const [k, v] of Object.entries(obj.application || {})) if (v === null || typeof v !== 'object') kv.push({ label: k, value: norm(v), loc: { path: '$.application.' + k } });
  for (const t of ['products', 'ingredients', 'suppliers', 'certificates', 'bom']) {
    const arr = obj[t]; if (!Array.isArray(arr)) continue;
    const headers = [...new Set(arr.flatMap((r) => Object.keys(r || {})))];
    tables.push({ name: t, headers, rows: arr.map((r, i) => ({ cells: Object.fromEntries(headers.map((h) => [h, Array.isArray(r?.[h]) ? r[h].map(norm).join('; ') : norm(r?.[h])])), loc: { path: '$.' + t + '[' + i + ']' } })) });
  }
  return { kv, tables };
}

async function sha256(u8) { try { const h = await G.crypto.subtle.digest('SHA-256', u8); return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join(''); } catch { let h = 2166136261; for (const b of u8) { h ^= b; h = Math.imul(h, 16777619) >>> 0; } return 'fnv-' + h.toString(16); } }

const METHOD = { csv: 'csv-parser', xlsx: 'xlsx-parser', pdf: 'pdf-text', json: 'json-parser' };
const SUPPORT = { csv: 'Supported (CSV parser)', xlsx: 'Supported (XLSX parser)', pdf: 'Supported for text-based PDF only', json: 'Supported (MERANTI historical export JSON)', png: 'Not supported — image needs OCR (not available)', jpeg: 'Not supported — image needs OCR (not available)', docx: 'Not supported — DOCX extraction not implemented', xlsm: 'Refused — macro-enabled workbook', empty: 'Empty file', ole: 'Not supported — legacy Office binary format', html: 'Refused — HTML/script content', binary: 'Not supported — unknown binary file', text: 'Not supported — plain text without a known structure', zip: 'Not supported — ZIP archive' };
function supportOf(name) { const e = String(name).toLowerCase().split('.').pop(); return SUPPORT[{ csv: 'csv', xlsx: 'xlsx', pdf: 'pdf', json: 'json', png: 'png', jpg: 'jpeg', jpeg: 'jpeg', docx: 'docx', xlsm: 'xlsm', xls: 'ole', doc: 'ole' }[e]] || 'Unknown type'; }

// Parse ONE file. Never throws: returns a document record with status Extracted / Unsupported / Invalid / Empty.
async function parseFile(name, bytes, opts = {}) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), id = opts.id || 'DOC-' + Math.random().toString(36).slice(2, 8);
  const doc = { id, name: String(name || 'unnamed').slice(0, 160), size: u8.length, sha256: await sha256(u8), kind: null, method: null, status: 'Extracted', message: '', warnings: [], kv: [], tables: [], pages: null, parsedAt: new Date().toISOString() };
  const budget = { left: LIMITS.maxInflatedBytes }, tick = clock(opts.maxParseMs || LIMITS.maxParseMs);
  try {
    if (u8.length > LIMITS.maxFileBytes) throw new HDIError('LIMIT', 'File is larger than ' + LIMITS.maxFileBytes / 1048576 + ' MB');
    let { kind } = sniff(doc.name, u8); doc.kind = kind;
    tick();
    if (kind === 'empty') throw new HDIError('EMPTY', 'The file is empty');
    if (kind === 'zip') { const ext = doc.name.toLowerCase().split('.').pop(); kind = doc.kind = ext === 'docx' ? 'docx' : 'xlsx'; }
    if (kind === 'png' || kind === 'jpeg') throw new HDIError('UNSUPPORTED', 'Image file — OCR is not available in this PoC, so nothing was extracted. Enter the values manually or use a text-based PDF');
    if (kind === 'html') throw new HDIError('UNSUPPORTED', 'HTML or script content is refused');
    if (['ole', 'binary', 'text'].includes(kind)) throw new HDIError('UNSUPPORTED', SUPPORT[kind]);
    doc.method = METHOD[kind] || null;
    if (kind === 'pdf') { const r = await parsePdf(u8, budget, tick); doc.pages = r.pages; Object.assign(doc, fromLines(r.lines)); doc.lines = r.lines.length; }
    else if (kind === 'xlsx' || kind === 'docx') { const r = await parseXlsx(u8, budget, tick); doc.kind = 'xlsx'; doc.method = METHOD.xlsx; doc.warnings.push(...r.warnings); for (const sh of r.sheets) { const g = fromGrid(xlsxGrid(sh), (row, ci, cell) => ({ sheet: sh.name, row: row.row, column: cell?.col || null }), sh.name); doc.kv.push(...g.kv); doc.tables.push(...g.tables); } }
    else if (kind === 'csv') { const r = parseCsv(utf8(u8), tick); const g = fromGrid(r.rows, (row, ci) => ({ row: row.row, column: ci != null ? String.fromCharCode(65 + ci) : null }), doc.name); doc.kv = g.kv; doc.tables = g.tables; }
    else if (kind === 'json') { let obj; try { obj = JSON.parse(utf8(u8).replace(/^﻿/, '')); } catch (e) { throw new HDIError('INVALID', 'Invalid JSON: ' + String(e.message).slice(0, 120)); } jsonDepth(obj); Object.assign(doc, fromJson(obj)); }
    for (const t of doc.tables) for (const r of t.rows) for (const [h, v] of Object.entries(r.cells)) if (/^[=+\-@]/.test(v) && !/^-?\d/.test(v)) doc.warnings.push('Formula-like text kept as plain text, never evaluated: ' + h + ' (' + JSON.stringify(r.loc) + ')');
    if (!doc.kv.length && !doc.tables.some((t) => t.rows.length)) throw new HDIError('EMPTY', 'No data rows or labelled values were found');
  } catch (e) {
    const code = e instanceof HDIError ? e.code : 'CORRUPT';
    doc.status = code === 'EMPTY' ? 'Empty' : ['UNSUPPORTED', 'NO_TEXT'].includes(code) ? 'Unsupported' : 'Invalid';
    doc.message = e instanceof HDIError ? e.message : 'The file could not be read (' + String(e && e.message || e).slice(0, 80) + ')';
    doc.errorCode = code; doc.kv = []; doc.tables = [];
  }
  return doc;
}

// ---------------------------------------------------------------- field mapping (labels → canonical keys)
const HEADER_FIELDS = [
  ['appRef', 'Application', 'Application reference', ['application reference', 'previous application reference', 'application no', 'application number', 'reference', 'no. permohonan', 'rujukan permohonan', 'applicationreference']],
  ['company', 'Organization', 'Company name', ['company name', 'company', 'applicant', 'applicant company', 'nama syarikat', 'companyname']],
  ['regNo', 'Organization', 'Company registration no.', ['company registration no', 'company registration no.', 'registration no', 'ssm no', 'no. pendaftaran', 'registrationno']],
  ['facility', 'Facility', 'Facility', ['facility', 'facility name', 'premises', 'kilang', 'premis']],
  ['facilityAddress', 'Facility', 'Facility address', ['facility address', 'address', 'alamat', 'facilityaddress']],
  ['scheme', 'Application', 'Scheme', ['scheme', 'application scheme', 'skim', 'certification scheme']],
  ['type', 'Application', 'Application type', ['application type', 'type', 'jenis permohonan']],
  ['title', 'Application', 'Application title', ['application title', 'title', 'product range']],
  ['submitted', 'Application', 'Submission date', ['submission date', 'date submitted', 'submitted', 'tarikh permohonan']],
  ['decided', 'Application', 'Decision date', ['decision date', 'decided', 'tarikh keputusan']],
  ['status', 'Application', 'Status stated in the document', ['historical status', 'status', 'application status']],
  ['certNo', 'Application', 'Application certificate no.', ['certificate no', 'halal certificate no', 'certificate number']],
  ['certExpiry', 'Application', 'Application certificate expiry', ['certificate expiry', 'certificate expiry date']]
];
const LABEL_MAP = new Map(); for (const [k, , , syn] of HEADER_FIELDS) for (const s of syn) LABEL_MAP.set(keyNorm(s), k);
const COLS = {
  sku: ['sku', 'product sku', 'sku code', 'kod sku'], productName: ['product name', 'product', 'nama produk', 'name'],
  ingredient: ['ingredient', 'raw material', 'material', 'bahan', 'bahan mentah', 'ingredient name'], supplier: ['supplier', 'supplier name', 'pembekal'],
  manufacturer: ['manufacturer', 'pengilang', 'maker'], certNo: ['halal certificate no', 'certificate no', 'certificate', 'cert no', 'halal cert no', 'certificate number', 'ref'],
  expiry: ['expiry', 'expiry date', 'valid until', 'tarikh tamat'], holder: ['holder', 'certificate holder', 'company'], supplies: ['supplies', 'supplied material', 'material supplied'],
  certBody: ['certification body', 'issuer', 'cert body', 'issued by'], version: ['version', 'bom version'], ingredients: ['ingredients']
};
const colKey = (h) => { const k = keyNorm(h); for (const [c, syn] of Object.entries(COLS)) if (syn.includes(k)) return c; return null; };
function tableType(t) {
  const ks = new Set(t.headers.map(colKey)), nm = keyNorm(t.name);
  if (ks.has('supplies') && ks.has('supplier')) return 'suppliers';
  if (nm === 'suppliers') return 'suppliers';
  if (ks.has('sku') && (ks.has('ingredient') || ks.has('ingredients'))) return 'bom';
  if (nm === 'bom') return 'bom';
  if (ks.has('ingredient') && (ks.has('supplier') || ks.has('manufacturer') || ks.has('certNo'))) return 'ingredients';
  if (ks.has('certNo') && ks.has('expiry') && !ks.has('ingredient')) return 'certificates';
  if (ks.has('sku') && ks.has('productName')) return 'products';
  return null;
}
const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
function normDate(v) {
  const s = norm(v); if (!s) return { value: null, status: 'Missing' };
  let y, m, d, r;
  if ((r = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s))) [y, m, d] = [r[1], r[2], r[3]];
  else if ((r = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/.exec(s))) [d, m, y] = [r[1], r[2], r[3]];
  else if ((r = /^(\d{1,2})\s+([A-Za-z]{3})[A-Za-z]*\s+(\d{4})$/.exec(s)) && MONTHS[r[2].toLowerCase()]) [d, m, y] = [r[1], MONTHS[r[2].toLowerCase()], r[3]];
  else if (/^\d{5}$/.test(s)) { const dt = new Date(Date.UTC(1899, 11, 30) + Number(s) * 86400000); [y, m, d] = [dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate()]; }
  else return { value: null, status: 'Invalid', reason: 'Not a recognised date: “' + s + '”' };
  const iso = String(y).padStart(4, '0') + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0'), dt = new Date(iso + 'T00:00:00Z');
  if (isNaN(dt) || dt.getUTCMonth() + 1 !== Number(m) || dt.getUTCDate() !== Number(d)) return { value: null, status: 'Invalid', reason: 'Impossible date: “' + s + '”' };
  return { value: iso, status: 'Extracted' };
}
const SCHEMES = { pr: 'PR', product: 'PR', products: 'PR', 'food/beverage product': 'PR', 'food and beverage product': 'PR', 'produk makanan/minuman': 'PR', pm: 'PM', 'food premise': 'PM', 'food premises': 'PM', premis: 'PM', oem: 'OEM', 'contract manufacturing': 'OEM', cosmetic: 'CS', cosmetics: 'CS', cs: 'CS', consumer: 'CG', cg: 'CG', pharmaceutical: 'PH', ph: 'PH', abattoir: 'AB', ab: 'AB', logistics: 'LG', lg: 'LG', 'medical device': 'MD', md: 'MD' };
const TYPES = { new: 'New', baru: 'New', renewal: 'Renewal', pembaharuan: 'Renewal', renew: 'Renewal' };
function normalize(key, raw) {
  const s = norm(raw);
  if (!s || /^(n\/a|na|-|—|unknown|tidak diketahui|not stated)$/i.test(s)) return { value: null, status: 'Missing' };
  if (['submitted', 'decided', 'certExpiry', 'expiry'].includes(key)) return normDate(s);
  if (key === 'scheme') { const v = SCHEMES[keyNorm(s)]; return v ? { value: v, status: 'Extracted' } : { value: null, status: 'Invalid', reason: 'Unknown scheme “' + s + '”' }; }
  if (key === 'type') { const v = TYPES[keyNorm(s)]; return v ? { value: v, status: 'Extracted' } : { value: null, status: 'Invalid', reason: 'Unknown application type “' + s + '”' }; }
  return { value: s, status: 'Extracted' };
}

// Build ExtractedField[] from parsed documents. Confidence is never invented: deterministic parsers report null.
function extract(docs) {
  const fields = [], issues = []; let n = 0;
  const add = (o) => { const f = { fieldId: 'F-' + String(++n).padStart(3, '0'), confidence: null, ...o }; fields.push(f); return f; };
  const ok = docs.filter((d) => d.status === 'Extracted');
  for (const d of ok) {
    for (const kv of d.kv) {
      const key = LABEL_MAP.get(keyNorm(kv.label)); if (!key) continue;
      const def = HEADER_FIELDS.find((h) => h[0] === key), nv = normalize(key, kv.value);
      add({ key, group: def[1], label: def[2], value: kv.value || null, normalizedValue: nv.value, sourceDocumentId: d.id, sourceFileName: d.name, sourceLocation: kv.loc, extractionMethod: d.method, status: nv.status, reason: nv.reason || null });
    }
    d.tables.forEach((t, ti) => {
      const type = tableType(t); if (!type) { if (t.rows.length) issues.push({ code: 'UNRECOGNISED_TABLE', severity: 'warning', docIds: [d.id], message: 'Table “' + t.name + '” in ' + d.name + ' has unrecognised columns (' + t.headers.join(', ') + ') and was not used' }); return; }
      t.rows.forEach((r, ri) => {
        const rowKey = type + ':' + d.id + ':' + ti + ':' + ri;
        for (const [h, v] of Object.entries(r.cells)) {
          const c = colKey(h); if (!c) continue;
          const nv = normalize(c === 'expiry' ? 'expiry' : c, v);
          const loc = { ...r.loc }; if (d.kind === 'xlsx' || d.kind === 'csv') loc.column = h;
          add({ key: type + '.' + c, group: { products: 'Products', ingredients: 'Ingredients', suppliers: 'Suppliers', certificates: 'Certificates', bom: 'BOM' }[type], label: h, row: rowKey, value: v || null, normalizedValue: nv.value, sourceDocumentId: d.id, sourceFileName: d.name, sourceLocation: loc, extractionMethod: d.method, status: nv.status, reason: nv.reason || null });
        }
      });
    });
  }
  return { fields, issues };
}
// Effective value of a field after human review (corrections and "Unknown" decisions win over the extracted value).
const eff = (f) => (f.review ? (f.review.action === 'unknown' ? null : f.review.action === 'correct' ? f.review.value : f.normalizedValue) : f.normalizedValue);

// Assemble the application candidate from fields. Pure: no MERANTI data. Cross-document conflicts become issues.
function assemble(fields, baseIssues = []) {
  const issues = baseIssues.slice(), header = {};
  for (const [key, group, label] of HEADER_FIELDS) {
    const fs = fields.filter((f) => f.key === key); const vals = [...new Set(fs.map(eff).filter((v) => v != null && v !== ''))];
    const reviewed = fs.find((f) => f.review);
    if (vals.length > 1 && !reviewed) { fs.forEach((f) => { if (f.status === 'Extracted') f.status = 'Ambiguous'; }); issues.push({ code: 'CONFLICT', severity: 'conflict', key, fieldIds: fs.map((f) => f.fieldId), message: label + ' differs between documents: ' + vals.map((v) => '“' + v + '”').join(' vs ') }); header[key] = null; }
    else if (vals.length > 1 && reviewed) header[key] = eff(reviewed);
    else header[key] = vals[0] ?? null;
    fs.filter((f) => f.status === 'Invalid' && !f.review).forEach((f) => issues.push({ code: 'INVALID', severity: 'error', key, fieldIds: [f.fieldId], message: label + ': ' + (f.reason || 'invalid value') + ' (' + f.sourceFileName + ')' }));
    void group;
  }
  for (const k of ['appRef', 'company', 'facility', 'scheme']) if (!header[k] && !issues.some((i) => i.key === k && i.code === 'CONFLICT')) issues.push({ code: 'MISSING', severity: 'error', key: k, fieldIds: fields.filter((f) => f.key === k).map((f) => f.fieldId), message: HEADER_FIELDS.find((h) => h[0] === k)[2] + ' is missing — it will stay unknown; nothing is assumed' });
  const rows = (type) => { const by = new Map(); for (const f of fields.filter((x) => x.row && x.row.startsWith(type + ':'))) { if (!by.has(f.row)) by.set(f.row, { row: f.row, fields: {} }); by.get(f.row).fields[f.key.split('.')[1]] = f; } return [...by.values()].map((r) => ({ ...r, v: (c) => (r.fields[c] ? eff(r.fields[c]) : undefined) })); };
  const products = [], seenSku = new Map();
  for (const r of rows('products')) {
    const sku = r.v('sku'), name = r.v('productName'); if (!sku && !name) continue;
    const prev = sku && seenSku.get(sku);
    if (prev) { // the same SKU in several documents corroborates; a different name is a conflict, the same document twice is a duplicate row
      if (prev.src?.sourceDocumentId === r.fields.sku?.sourceDocumentId) issues.push({ code: 'DUPLICATE_ROW', severity: 'warning', fieldIds: [r.fields.sku?.fieldId], message: 'Product ' + sku + ' is listed more than once in ' + r.fields.sku?.sourceFileName + '; the first row is used' });
      else if (name && prev.name && name.toLowerCase() !== prev.name.toLowerCase()) issues.push({ code: 'CONFLICT', severity: 'conflict', fieldIds: [prev.src?.fieldId, r.fields.productName?.fieldId].filter(Boolean), message: 'Product name of ' + sku + ' differs between documents: “' + prev.name + '” vs “' + name + '”' });
      else prev.corroborated = (prev.corroborated || 1) + 1;
      continue; }
    const p = { sku: sku || null, name: name || null, src: r.fields.sku || r.fields.productName }; if (sku) seenSku.set(sku, p); products.push(p); }
  const certs = [];
  for (const r of rows('certificates')) { const ref = r.v('certNo'); certs.push({ ref: ref || null, holder: r.v('holder') || null, product: r.v('productName') || r.v('ingredient') || null, expiry: r.v('expiry') || null, body: r.v('certBody') || null, src: r.fields.certNo, expiryField: r.fields.expiry }); }
  const supplierList = rows('suppliers').map((r) => ({ supplier: r.v('supplier'), supplies: r.v('supplies'), src: r.fields.supplier }));
  const ingredients = [], seenIng = new Map();
  for (const r of rows('ingredients')) {
    const name = r.v('ingredient'); if (!name) { issues.push({ code: 'MISSING', severity: 'error', fieldIds: Object.values(r.fields).map((f) => f.fieldId), message: 'An ingredient row has no ingredient name and was not used' }); continue; }
    const k = name.toLowerCase(); if (seenIng.has(k)) { const prev = seenIng.get(k); prev.duplicateRows = (prev.duplicateRows || 0) + 1; issues.push({ code: 'DUPLICATE_ROW', severity: 'warning', fieldIds: [r.fields.ingredient.fieldId], message: 'Ingredient “' + name + '” appears more than once; review the duplicates' }); continue; }
    const g = { name, supplier: r.v('supplier') ?? null, manufacturer: r.v('manufacturer') ?? null, certNo: r.v('certNo') ?? null, expiry: r.v('expiry') ?? null, src: r.fields.ingredient, fields: Object.fromEntries(Object.entries(r.fields).map(([c, f]) => [c, f.fieldId])) };
    const listed = supplierList.find((s) => s.supplies && s.supplies.toLowerCase() === k);
    if (listed && g.supplier && listed.supplier && listed.supplier.toLowerCase() !== g.supplier.toLowerCase()) { g.supplierConflict = { other: listed.supplier, otherField: listed.src?.fieldId, otherFile: listed.src?.sourceFileName }; issues.push({ code: 'CONFLICT', severity: 'conflict', fieldIds: [r.fields.supplier?.fieldId, listed.src?.fieldId].filter(Boolean), message: 'Supplier of “' + name + '” differs between documents: “' + g.supplier + '” (' + (r.fields.supplier?.sourceFileName || '?') + ') vs “' + listed.supplier + '” (' + (listed.src?.sourceFileName || '?') + ')' }); }
    if (!g.supplier && listed) g.supplier = listed.supplier;
    const c = g.certNo && certs.find((x) => x.ref && x.ref.toLowerCase() === g.certNo.toLowerCase()); if (c) { g.cert = { ref: c.ref, expiry: c.expiry, holder: c.holder }; if (g.expiry && c.expiry && g.expiry !== c.expiry) issues.push({ code: 'CONFLICT', severity: 'conflict', fieldIds: [r.fields.expiry?.fieldId, c.expiryField?.fieldId].filter(Boolean), message: 'Expiry of certificate ' + c.ref + ' differs between documents: ' + g.expiry + ' vs ' + c.expiry }); if (!g.expiry) g.expiry = c.expiry; }
    if (!g.certNo) issues.push({ code: 'MISSING', severity: 'warning', fieldIds: [r.fields.ingredient.fieldId], message: 'No halal certificate number for “' + name + '” — evidence missing, not assumed valid' });
    if (!g.manufacturer && !g.supplier) issues.push({ code: 'MISSING', severity: 'warning', fieldIds: [r.fields.ingredient.fieldId], message: 'Manufacturer and supplier of “' + name + '” are unknown' });
    if (g.certNo && !g.expiry) issues.push({ code: 'MISSING', severity: 'warning', fieldIds: [r.fields.ingredient.fieldId], message: 'Expiry date of certificate ' + g.certNo + ' (“' + name + '”) is missing' });
    seenIng.set(k, g); ingredients.push(g);
  }
  const bomMap = new Map();
  for (const r of rows('bom')) { const sku = r.v('sku'), ing = r.v('ingredient') || r.v('ingredients'); if (!sku || !ing) continue; if (!bomMap.has(sku)) bomMap.set(sku, { sku, version: Number(r.v('version')) || 1, ingredients: [], src: r.fields.sku }); for (const x of String(ing).split(/;\s*/)) if (x && !bomMap.get(sku).ingredients.includes(x)) bomMap.get(sku).ingredients.push(x); }
  const bom = [...bomMap.values()];
  for (const b of bom) { if (!products.some((p) => p.sku === b.sku)) issues.push({ code: 'UNMAPPED_SKU', severity: 'warning', fieldIds: [b.src?.fieldId], message: 'BOM refers to ' + b.sku + ', which is not in ' + (products.length ? 'the product list' : 'any product list (none was provided)') + ' — left unmapped' }); for (const x of b.ingredients) if (ingredients.length && !ingredients.some((g) => g.name.toLowerCase() === x.toLowerCase())) issues.push({ code: 'UNMAPPED_INGREDIENT', severity: 'warning', fieldIds: [b.src?.fieldId], message: 'BOM of ' + b.sku + ' uses “' + x + '”, which is not in the raw-material list' }); }
  return { header, products, ingredients, certificates: certs, suppliers: supplierList, bom, issues };
}

G.MerantiHDI = { LIMITS, HDIError, sniff, sha256, parseFile, extract, assemble, normalize, normDate, supportOf, eff, HEADER_FIELDS, _internals: { parseCsv, pdfTextOps, unzip, fromLines, fromGrid, tableType, colKey } };
})(typeof globalThis !== 'undefined' ? globalThis : this);
