// Unit tests for public/hdi/parsers.js (Historical Data Import parsers). Run: node --test tests/hdi-parsers.test.mjs
// Uses the shipped sample library and files built here at test time, so the parsers are proven to read real bytes
// (a modified file gives modified results) rather than return prepared extraction results.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import zlib from 'node:zlib';
await import('../public/hdi/parsers.js');
const H = globalThis.MerantiHDI;
const man = JSON.parse(readFileSync(new URL('../public/samples/hdi/manifest.json', import.meta.url)));
const file = (p) => readFileSync(new URL('../public/' + p, import.meta.url));
const parse = (name, bytes, o) => H.parseFile(name, bytes, o);
const scenario = async (s) => Promise.all(man.files.filter((f) => f.scenario === s).map((f) => parse(f.name, file(f.path), { id: f.name })));

// --- tiny writers used only to build modified inputs at test time
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function zip(entries, method = 0) { // entries: [[name, Buffer]]
  const locals = [], central = []; let off = 0;
  for (const [name, raw] of entries) {
    const nb = Buffer.from(name), data = method === 8 ? zlib.deflateRawSync(raw) : raw, h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(method, 8); h.writeUInt32LE(crc32(raw), 14); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(nb.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(method, 10); c.writeUInt32LE(crc32(raw), 16); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(nb.length, 28); c.writeUInt32LE(off, 42);
    locals.push(h, nb, data); central.push(c, nb); off += 30 + nb.length + data.length;
  }
  const cd = Buffer.concat(central), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(entries.length, 8); e.writeUInt16LE(entries.length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat([...locals, cd, e]);
}
const xlsxOf = (rows, extra = []) => zip([
  ['xl/workbook.xml', Buffer.from('<workbook><sheets><sheet name="Raw materials" sheetId="1" r:id="rId1"/></sheets></workbook>')],
  ['xl/_rels/workbook.xml.rels', Buffer.from('<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>')],
  ['xl/worksheets/sheet1.xml', Buffer.from('<worksheet><sheetData>' + rows.map((r, i) => `<row r="${i + 1}">` + r.map((v, j) => typeof v === 'object' ? `<c r="${String.fromCharCode(65 + j)}${i + 1}"><f>${v.f}</f>${v.v != null ? `<v>${v.v}</v>` : ''}</c>` : `<c r="${String.fromCharCode(65 + j)}${i + 1}" t="inlineStr"><is><t>${v}</t></is></c>`).join('') + '</row>').join('') + '</sheetData></worksheet>')],
  ...extra]);
function pdfOf(lines) { // uncompressed content stream; exercises the same object/page-tree reader
  const content = 'BT /F1 9 Tf 50 780 Td 13 TL ' + lines.map((l) => '(' + l.replace(/[()\\]/g, (m) => '\\' + m) + ') Tj T*').join(' ') + ' ET';
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>', `<< /Length ${content.length} >>\nstream\n${content}\nendstream`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  let s = '%PDF-1.4\n'; objs.forEach((o, i) => { s += `${i + 1} 0 obj\n${o}\nendobj\n`; }); return Buffer.from(s + 'trailer\n<< /Root 1 0 R >>\n%%EOF\n', 'latin1');
}

test('HDI-P01 every sample in the library parses to the status declared in the manifest', async () => {
  for (const f of man.files) {
    const d = await parse(f.name, file(f.path)); const want = f.expected.status || 'Extracted';
    assert.equal(d.status, want, f.path + ': ' + d.message);
  }
});
test('HDI-002 CSV: real content, quoted values, BOM, dd/mm/yyyy normalised to ISO, location = row/column', async () => {
  const csv = '﻿Ingredient,Supplier,Manufacturer,Halal Certificate No,Expiry Date\n"Sugar, refined",Evergreen Ingredients,"Mill ""A""",HC-X-1,05/04/2028\n';
  const d = await parse('t.csv', Buffer.from(csv)); assert.equal(d.status, 'Extracted'); assert.equal(d.method, 'csv-parser');
  const { fields } = H.extract([d]); const ing = fields.find((f) => f.key === 'ingredients.ingredient'), exp = fields.find((f) => f.key === 'ingredients.expiry');
  assert.equal(ing.value, 'Sugar, refined'); assert.equal(fields.find((f) => f.key === 'ingredients.manufacturer').value, 'Mill "A"');
  assert.equal(exp.normalizedValue, '2028-04-05'); assert.deepEqual(exp.sourceLocation, { row: 2, column: 'Expiry Date' }); assert.equal(ing.confidence, null);
});
test('HDI-003 XLSX: shared strings, inline strings and cached formula values are read; formulas are never evaluated', async () => {
  const a = await scenario('A'); const raw = a.find((d) => d.name === 'Raw_Material_List.xlsx');
  assert.equal(raw.tables[0].rows.length, 5); assert.equal(raw.tables[0].rows[3].cells.Manufacturer, 'Old Mill Sugar (fictional)'); assert.deepEqual(raw.tables[0].rows[0].loc, { sheet: 'Raw materials', row: 2, column: null });
  const mod = await parse('m.xlsx', xlsxOf([['Ingredient', 'Supplier', 'Halal Certificate No'], ['Changed Ingredient Z', 'Someone Else (fictional)', { f: 'CONCAT("HC-","9")', v: 'HC-9' }]]));
  assert.equal(mod.status, 'Extracted'); assert.equal(mod.tables[0].rows[0].cells.Ingredient, 'Changed Ingredient Z'); assert.equal(mod.tables[0].rows[0].cells['Halal Certificate No'], 'HC-9');
  assert.ok(mod.warnings.some((w) => /formula not evaluated/.test(w)));
  const deflated = await parse('d.xlsx', zip([['xl/workbook.xml', Buffer.from('<workbook><sheets><sheet name="S" r:id="r1"/></sheets></workbook>')], ['xl/_rels/workbook.xml.rels', Buffer.from('<Relationships><Relationship Id="r1" Target="worksheets/s.xml"/></Relationships>')], ['xl/worksheets/s.xml', Buffer.from('<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>SKU</t></is></c><c r="B1" t="inlineStr"><is><t>Product Name</t></is></c></row><row r="2"><c r="A2" t="inlineStr"><is><t>SKU-Q1</t></is></c><c r="B2" t="inlineStr"><is><t>Deflated &amp; read</t></is></c></row></sheetData></worksheet>')]], 8));
  assert.equal(deflated.tables[0].rows[0].cells['Product Name'], 'Deflated & read');
});
test('HDI-004 text PDF: Flate content streams, page tree order, "Label: value" lines and "a | b" tables with page/line locations', async () => {
  const a = await scenario('A'); const app = a.find((d) => d.name === 'Previous_Halal_Application.pdf');
  assert.equal(app.pages, 2); assert.equal(app.kv.find((k) => k.label === 'Application Reference').value, 'DEMO-HIST-NF-2022-0187');
  assert.deepEqual(app.kv.find((k) => k.label === 'Submission Date').loc, { page: 1, line: 11 }); assert.equal(app.tables[0].rows[2].loc.page, 2);
  const mod = await parse('m.pdf', pdfOf(['Application Reference: DEMO-CHANGED-777', 'Company Name: Changed Co (fictional)', 'Scheme: PM']));
  const { fields } = H.extract([mod]); assert.equal(fields.find((f) => f.key === 'appRef').value, 'DEMO-CHANGED-777'); assert.equal(fields.find((f) => f.key === 'scheme').normalizedValue, 'PM');
});
test('HDI-P02 JSON export: schema and version are checked; unknown structures are refused', async () => {
  const b = await scenario('B'); const j = b.find((d) => d.kind === 'json'); assert.equal(j.method, 'json-parser'); assert.equal(j.kv.find((k) => k.label === 'applicationReference').loc.path, '$.application.applicationReference');
  assert.equal((await parse('x.json', Buffer.from('{"hello":1}'))).status, 'Invalid'); assert.equal((await parse('x.json', Buffer.from('{"format":"meranti-historical-export","version":9}'))).status, 'Invalid'); assert.equal((await parse('x.json', Buffer.from('{bad'))).status, 'Invalid');
});
test('HDI-005 application fields, products, ingredients, certificates and BOM are assembled across documents (scenario A)', async () => {
  const { fields, issues } = H.extract(await scenario('A')); const c = H.assemble(fields, issues);
  assert.deepEqual([c.header.appRef, c.header.scheme, c.header.type, c.header.submitted, c.header.decided], ['DEMO-HIST-NF-2022-0187', 'PR', 'New', '2022-03-14', '2022-06-02']);
  assert.equal(c.products.length, 3); assert.equal(c.ingredients.length, 5); assert.equal(c.certificates.length, 4); assert.deepEqual(c.bom.find((b) => b.sku === 'SKU-A03').ingredients, ['Vanilla Blend Natural', 'Cane Sugar']);
  assert.ok(c.products.find((p) => p.sku === 'SKU-A01').corroborated >= 2, 'same SKU in PDF and XLSX corroborates instead of duplicating');
});
test('HDI-009 missing, invalid and conflicting values are detected; nothing is assumed (scenarios A and C)', async () => {
  const a = H.extract(await scenario('A')); const ca = H.assemble(a.fields, a.issues);
  assert.ok(ca.issues.some((i) => i.code === 'CONFLICT' && /Cane Sugar/.test(i.message))); assert.ok(ca.ingredients.find((g) => g.name === 'Cane Sugar').supplierConflict);
  const c = H.extract(await scenario('C')); const cc = H.assemble(c.fields, c.issues);
  assert.equal(cc.header.facility, null); assert.equal(cc.header.submitted, null); const codes = cc.issues.map((i) => i.code + ':' + (i.key || ''));
  for (const k of ['MISSING:facility', 'INVALID:submitted', 'UNMAPPED_SKU:']) assert.ok(codes.includes(k), k + ' in ' + codes);
  assert.ok(cc.issues.some((i) => /No halal certificate number/.test(i.message))); assert.ok(cc.issues.some((i) => /Expiry date of certificate HC-DEMO-RF-20/.test(i.message)));
  const two = H.extract([await parse('a.csv', Buffer.from('Field,Value\nApplication Reference,DEMO-1\nScheme,PR\n'), { id: 'X1' }), await parse('b.csv', Buffer.from('Field,Value\nApplication Reference,DEMO-2\n'), { id: 'X2' })]);
  const ct = H.assemble(two.fields, two.issues); assert.equal(ct.header.appRef, null); assert.ok(two.fields.filter((f) => f.key === 'appRef').every((f) => f.status === 'Ambiguous'));
});
test('HDI-010 unsupported values are rejected: unknown scheme, impossible date, unknown type', () => {
  assert.equal(H.normalize('scheme', 'Spaceships').status, 'Invalid'); assert.equal(H.normalize('submitted', '30/02/2024').status, 'Invalid'); assert.equal(H.normalize('type', 'Maybe').status, 'Invalid'); assert.equal(H.normalize('submitted', '7 Mar 2024').value, '2024-03-07');
});
test('HDI-014 corrupted, empty, image, scanned, macro, encrypted, oversize and zip-bomb files are reported, never crash', async () => {
  const st = async (n, b, o) => (await parse(n, b, o)).status;
  assert.equal(await st('x.xlsx', file('samples/hdi/invalid/Corrupted_Workbook.xlsx')), 'Invalid'); assert.equal(await st('x.csv', Buffer.alloc(0)), 'Empty');
  assert.equal(await st('x.png', file('samples/hdi/invalid/Scanned_Certificate.png')), 'Unsupported'); assert.equal(await st('x.pdf', file('samples/hdi/invalid/Scanned_No_Text.pdf')), 'Unsupported');
  const macro = await parse('m.xlsm', xlsxOf([['SKU', 'Product Name']], [['xl/vbaProject.bin', Buffer.from('VBA')]])); assert.equal(macro.status, 'Unsupported'); assert.match(macro.message, /never executed/);
  assert.equal(await st('e.pdf', Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer << /Root 1 0 R /Encrypt 2 0 R >>')), 'Unsupported');
  assert.equal(await st('j.pdf', Buffer.from('%PDF-1.4\n1 0 obj\n<< /OpenAction << /S /JavaScript /JS (app.alert(1)) >> >>\nendobj')), 'Unsupported');
  assert.match((await parse('big.csv', Buffer.alloc(H.LIMITS.maxFileBytes + 1, 65))).message, /larger than/);
  const bomb = await parse('bomb.xlsx', zip([['xl/workbook.xml', Buffer.from('<workbook><sheets><sheet name="S" r:id="r1"/></sheets></workbook>')], ['xl/_rels/workbook.xml.rels', Buffer.from('<Relationships><Relationship Id="r1" Target="worksheets/s.xml"/></Relationships>')], ['xl/worksheets/s.xml', Buffer.alloc(H.LIMITS.maxInflatedBytes + 1024, 32)]], 8));
  assert.equal(bomb.status, 'Invalid'); assert.match(bomb.message, /limit/i);
  assert.match((await parse('slow.csv', Buffer.from('Field,Value\nScheme,PR\n'), { maxParseMs: -1 })).message, /limit/);
  assert.equal(await st('h.html', Buffer.from('<script>alert(1)</script>')), 'Unsupported');
});
test('HDI-P03 markup and formulas in cells stay inert text with a warning', async () => {
  const d = await parse('u.csv', file('samples/hdi/invalid/Unsafe_Content.csv'));
  assert.equal(d.status, 'Extracted'); assert.equal(d.tables[0].rows[0].cells.Ingredient, '<img src=x onerror=alert(1)>'); assert.ok(d.warnings.some((w) => /never evaluated/.test(w)));
});
test('HDI-P04 human corrections and "Unknown" decisions override extracted values in the assembled candidate', async () => {
  const { fields, issues } = H.extract(await scenario('C')); const f = fields.find((x) => x.key === 'submitted'); f.review = { action: 'correct', value: '2021-02-28' };
  const t = fields.find((x) => x.key === 'title'); t.review = { action: 'unknown' };
  const c = H.assemble(fields, issues); assert.equal(c.header.submitted, '2021-02-28'); assert.equal(c.header.title, null); assert.ok(!c.issues.some((i) => i.code === 'INVALID' && i.key === 'submitted'));
});
