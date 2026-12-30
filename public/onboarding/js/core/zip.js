// Minimal ZIP reader/writer for XLSX. The reader enforces entry-count,
// size and compression-ratio limits (zip-bomb guard) before inflating.

export const ZIP_LIMITS = { maxEntries: 300, maxTotalUncompressed: 25 * 1024 * 1024, maxRatio: 200 };

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
export function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export class ZipError extends Error {
  constructor(code, detail) { super(detail || code); this.code = code; }
}

/** List entries. Throws ZipError. */
export function readZipDirectory(bytes, limits = ZIP_LIMITS) {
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
export async function readZipEntry(bytes, entry, inflateRaw) {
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
export function writeZipStored(files) {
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
