# 16 — Document extraction and mapping (as implemented)

All parsing runs **in the browser**, in `public/hdi/parsers.js` (`globalThis.MerantiHDI`). There are no runtime CDN, external OCR or external LLM calls. Test M1211-00 asserts that no request leaves the demo host.

## Actual parser support
| Format | Support | How | Not supported |
|---|---|---|---|
| CSV | IMPLEMENTED · TESTED | RFC 4180 (quoted fields, embedded commas/newlines, BOM). Delimiter detected (`,` `;` tab). | — |
| XLSX | IMPLEMENTED · TESTED | Our own ZIP reader with bounded inflate (`DecompressionStream`). Reads shared strings, inline strings and **cached** formula values. Formulas are never evaluated and produce a warning. | Macro workbooks (`vbaProject.bin`) and encrypted workbooks are refused. XLS (binary) is not supported. |
| PDF (text) | IMPLEMENTED · TESTED | Object parser, page tree order and FlateDecode streams. Text operators Tj/TJ/'/" and line breaks Td/T*/Tm. | Encrypted PDFs, PDFs with JavaScript/Launch/EmbeddedFile, CID fonts without ToUnicode, and scanned PDFs (NO_TEXT → “OCR is not available”). |
| JSON | IMPLEMENTED · TESTED | Only format `meranti-historical-export` v1. Schema and version are checked. Depth is limited to 12. | Any other JSON structure is refused. |
| DOCX / images | NOT IMPLEMENTED | Refused with a clear message. | — |

## Safety bounds (LIMITS)
- Files: 8, at most 2 MB each and 6 MB in total.
- Inflated ZIP data: at most 8 MB. ZIP entries: at most 64.
- Rows: 2,000. Cells: 20,000.
- Parse time: 4,000 ms per file.
- JSON depth: 12.

Breaking any bound gives an `HDIError` with a code and a message, never a crash (HDI-014). All displayed text is escaped. Cell content such as `=HYPERLINK(...)` or `<img onerror>` stays inert text with a warning (HDI-P03).

## ExtractedField
```
{ key, value, normalizedValue, status: Extracted|Missing|Invalid|Ambiguous|Reviewed,
  sourceFileName, sourceLocation: {page,line} | {sheet,row,column}, extractionMethod: csv-parser|xlsx-parser|pdf-text|json-parser,
  confidence: null, warnings[] }
```
- `confidence` is always `null`. No score is invented.
- Dates in dd/mm/yyyy, d-MMM-yyyy and ISO form are normalised to ISO. An impossible date (for example 31/02/2021) gets status `Invalid`.

## Header and table recognition
- Text lines: `Label: value` pairs, and `a | b | c` tables with a header line.
- Sheets and CSV: a two-column Field/Value layout, or a table with a header row.
- Headers are normalised: case, punctuation and camelCase are split. They map to keys through `HEADER_FIELDS`, for example `Halal Certificate No` → `certRef`, `Expiry Date` → `expiry`, `Supplier` → `supplier`.

## Assembly across documents (`assemble`)
- Header fields (appRef, company, facility, scheme, type, dates): if two documents give different values, the field becomes `Ambiguous`.
- If appRef, company, facility or scheme is missing, the field becomes `Missing` and blocks matching.
- Products: corroborated across documents, not treated as duplicates.
- Supplier-list conflict: if the supplier of an ingredient differs between documents, the item becomes Conflict.
- Certificates are linked to ingredients by reference.
- A BOM SKU that is not in the product list → `UNMAPPED_SKU`.
- Human corrections and “Unknown” decisions override extracted values through `eff()` (HDI-P04).

## Mapping to MERANTI entities
| Extracted | MERANTI target | Match rule |
|---|---|---|
| company / regNo | organization | normalised legal name; a different organization is a Conflict |
| facility / address | facility register | facility id or name |
| products (SKU) | BOM SKU | SKU id |
| ingredient + supplier + certRef | supplier product | certificate reference first, then supplier + name; never name alone |
| certificate | supplier product certificate | reference + expiry (expired → `Expired`) |
| application header | canonical application (historical) | appRef duplicate check |
