// Real (minimal) XLSX parser: reads workbook, sheets, shared strings and
// inline strings. Formulas are NEVER evaluated, cached results are ignored,
// external links and macros are refused. Dates arrive as serials and are
// converted later by the mapper.
import { readZipDirectory, readZipEntry, writeZipStored, ZipError } from './zip.js';

export const XLSX_LIMITS = { maxBytes: 5 * 1024 * 1024, maxRows: 5000, maxCols: 60, maxSheets: 20 };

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
export async function parseXlsx(bytes, inflateRaw, limits = XLSX_LIMITS) {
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
export function buildXlsx(sheets, { externalLink = false, macro = false } = {}) {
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
