// Header -> canonical field mapping, and entity derivation rules.
import { normName } from './util.js';

export const CANONICAL_FIELDS = {
  supplierName: ['supplier name', 'supplier', 'pembekal', 'nama pembekal', '仕入先', 'サプライヤー', 'サプライヤー名'],
  productName: ['product name', 'product', 'produk', 'nama produk', '製品名', '品名'],
  issuer: ['halal cert issuer', 'issuer', 'certification body', 'badan pensijilan', '認証機関', '発行機関'],
  certNumber: ['cert no', 'certificate no', 'certificate number', 'cert number', 'no sijil', '証明書番号'],
  scope: ['cert scope', 'scope', 'skop', '認証範囲'],
  validFrom: ['valid from', 'issue date', 'tarikh mula', '有効開始日', '発行日'],
  validUntil: ['valid until', 'expiry date', 'expiry', 'tarikh tamat', '有効期限'],
  ingredientName: ['ingredient name', 'ingredient', 'bahan', 'nama bahan', '原材料名', '原材料'],
  skuCode: ['sku code', 'sku', 'kod sku', '製品コード'],
  notes: ['notes', 'remarks', 'catatan', '備考'],
};

export const ENTITY_TYPES = ['supplier', 'supplier_product', 'certificate', 'buyer_ingredient', 'bom_link'];

export const REQUIRED = {
  supplier: ['supplierName'],
  supplier_product: ['supplierName', 'productName'],
  certificate: ['supplierName', 'productName', 'issuer', 'certNumber', 'scope', 'validFrom', 'validUntil'],
  buyer_ingredient: ['ingredientName', 'supplierName', 'productName'],
  bom_link: ['ingredientName', 'skuCode'],
};

export const FIELDS_OF = {
  supplier: ['supplierName'],
  supplier_product: ['supplierName', 'productName'],
  certificate: ['supplierName', 'productName', 'issuer', 'certNumber', 'scope', 'validFrom', 'validUntil'],
  buyer_ingredient: ['ingredientName', 'supplierName', 'productName', 'notes'],
  bom_link: ['ingredientName', 'skuCode'],
};

/** Reference-type entities that collapse when every raw value is identical. Certificates never collapse. */
export const COLLAPSIBLE = new Set(['supplier', 'supplier_product', 'buyer_ingredient', 'bom_link']);

export function proposeMapping(header) {
  const out = {};
  const used = new Set();
  for (const h of header) {
    const k = h.trim().toLowerCase();
    let hit = null;
    for (const [field, syn] of Object.entries(CANONICAL_FIELDS)) {
      if (!used.has(field) && syn.includes(k)) { hit = field; break; }
    }
    out[h] = hit;
    if (hit) used.add(hit);
  }
  return out;
}

/** Which entity types does one mapped row produce? (classification rules) */
export function classifyRow(v) {
  const types = [];
  if (v.supplierName) types.push('supplier');
  if (v.supplierName && v.productName) types.push('supplier_product');
  if (v.certNumber || v.issuer || v.validUntil || v.validFrom) types.push('certificate');
  if (v.ingredientName) types.push('buyer_ingredient');
  if (v.ingredientName && v.skuCode) types.push('bom_link');
  return types;
}

export function identityKey(type, f) {
  switch (type) {
    case 'supplier': return normName(f.supplierName);
    case 'supplier_product': return `${normName(f.supplierName)}|${normName(f.productName)}`;
    case 'certificate': return String(f.certNumber || '').trim().toUpperCase();
    case 'buyer_ingredient': return normName(f.ingredientName);
    case 'bom_link': return `${normName(f.ingredientName)}|${String(f.skuCode || '').trim().toUpperCase()}`;
    default: return '';
  }
}
