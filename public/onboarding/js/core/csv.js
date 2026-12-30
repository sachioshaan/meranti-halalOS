// RFC 4180 CSV parser with strict structural checks.
// Never evaluates content: values are kept as plain strings.

export const CSV_LIMITS = { maxBytes: 2 * 1024 * 1024, maxRows: 5000, maxCols: 60 };

/**
 * Decode bytes as UTF-8 (fatal on invalid sequences) and parse.
 * Returns { ok, header, rows:[{line, cells}], errors:[{code, line, detail}] }.
 */
export function parseCsvBytes(bytes, limits = CSV_LIMITS) {
  if (bytes.length > limits.maxBytes) return fail('FILE_TOO_LARGE', 0, `${bytes.length} bytes > ${limits.maxBytes}`);
  let text;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return fail('ENCODING_NOT_UTF8', 0, 'File is not valid UTF-8. Save as "CSV UTF-8" and retry.');
  }
  return parseCsvText(text, limits);
}

function fail(code, line, detail) {
  return { ok: false, header: [], rows: [], errors: [{ code, line, detail }] };
}

export function parseCsvText(text, limits = CSV_LIMITS) {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  if (text.includes('\u0000')) return fail('BINARY_CONTENT', 0, 'NUL byte found: not a text CSV.');
  const records = [];
  const errors = [];
  let field = '';
  let rec = [];
  let inQuotes = false;
  let line = 1;
  let recLine = 1;
  let quotedField = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else {
        if (c === '\n') line++;
        field += c;
      }
      continue;
    }
    if (c === '"') {
      if (field.length === 0 && !quotedField) { inQuotes = true; quotedField = true; }
      else { errors.push({ code: 'QUOTE_IN_UNQUOTED_FIELD', line, detail: 'Stray double quote inside an unquoted field.' }); field += c; }
    } else if (quotedField && c !== ',' && c !== '\n' && c !== '\r') {
      errors.push({ code: 'TEXT_AFTER_CLOSING_QUOTE', line, detail: 'Characters after a closing quote.' });
      field += c;
    } else if (c === ',') {
      rec.push(field); field = ''; quotedField = false;
    } else if (c === '\r' || c === '\n') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      rec.push(field); field = ''; quotedField = false;
      records.push({ line: recLine, cells: rec });
      rec = [];
      line++;
      recLine = line;
      if (records.length > limits.maxRows + 1) return fail('TOO_MANY_ROWS', line, `More than ${limits.maxRows} data rows.`);
    } else {
      field += c;
    }
  }
  if (inQuotes) errors.push({ code: 'UNTERMINATED_QUOTE', line: recLine, detail: 'A quoted field is never closed.' });
  if (field.length || rec.length || quotedField) { rec.push(field); records.push({ line: recLine, cells: rec }); }
  // Drop fully empty trailing lines.
  while (records.length && records[records.length - 1].cells.every((x) => x === '')) records.pop();
  if (!records.length) return { ok: false, header: [], rows: [], errors: [{ code: 'EMPTY_FILE', line: 0, detail: 'No rows found.' }] };
  const header = records[0].cells.map((h) => h.trim());
  if (header.length > limits.maxCols) errors.push({ code: 'TOO_MANY_COLUMNS', line: 1, detail: `${header.length} > ${limits.maxCols}` });
  if (header.some((h) => !h)) errors.push({ code: 'EMPTY_HEADER', line: 1, detail: 'A header cell is empty.' });
  const seen = new Set();
  for (const h of header) {
    if (seen.has(h.toLowerCase())) errors.push({ code: 'DUPLICATE_HEADER', line: 1, detail: h });
    seen.add(h.toLowerCase());
  }
  const rows = [];
  for (const r of records.slice(1)) {
    if (r.cells.length === 1 && r.cells[0] === '') continue; // blank line
    if (r.cells.length !== header.length) {
      errors.push({ code: 'COLUMN_COUNT_MISMATCH', line: r.line, detail: `Expected ${header.length} columns, found ${r.cells.length}.` });
      continue;
    }
    rows.push(r);
  }
  return { ok: errors.length === 0, header, rows, errors };
}
