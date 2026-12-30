#!/usr/bin/env python3
"""Generate the synthetic Historical Data Import sample library (all names, companies and identifiers are fictional).

Writes public/samples/hdi/<scenario>/... and public/samples/hdi/manifest.json.
Run:  python3 tools/hdi/make_samples.py
PDFs are written by hand (text layer, Helvetica, FlateDecode content streams); XLSX via openpyxl.
"""
import json, os, zlib, hashlib
from openpyxl import Workbook

ROOT = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'samples', 'hdi')
WARN = 'SYNTHETIC DEMO DOCUMENT - fictional data, not an official record'


def pdf(path, pages):
    """pages: list of list[str] lines. Produces a minimal valid PDF with a real text layer."""
    objs = []
    def add(b):
        objs.append(b); return len(objs)
    font = add(b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>')
    pages_id = len(objs) + 1 + 0  # placeholder, fixed below
    page_ids, content_ids = [], []
    objs.append(None)  # Pages placeholder
    pages_id = len(objs)
    for lines in pages:
        ops = ['BT', '/F1 9 Tf', '1 0 0 1 50 780 Tm', '13 TL']
        for i, l in enumerate(lines):
            esc = l.replace('\\', '\\\\').replace('(', '\\(').replace(')', '\\)')
            ops.append(f'({esc}) Tj T*')
        ops.append('ET')
        raw = zlib.compress('\n'.join(ops).encode('cp1252'))
        cid = add(b'<< /Length %d /Filter /FlateDecode >>\nstream\n' % len(raw) + raw + b'\nendstream')
        pid = add(b'<< /Type /Page /Parent %d 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 %d 0 R >> >> /Contents %d 0 R >>' % (pages_id, font, cid))
        page_ids.append(pid)
    objs[pages_id - 1] = b'<< /Type /Pages /Kids [%s] /Count %d >>' % (b' '.join(b'%d 0 R' % p for p in page_ids), len(page_ids))
    cat = add(b'<< /Type /Catalog /Pages %d 0 R >>' % pages_id)
    out = bytearray(b'%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'); offs = []
    for i, o in enumerate(objs, 1):
        offs.append(len(out)); out += b'%d 0 obj\n' % i + o + b'\nendobj\n'
    x = len(out)
    out += b'xref\n0 %d\n0000000000 65535 f \n' % (len(objs) + 1) + b''.join(b'%010d 00000 n \n' % o for o in offs)
    out += b'trailer\n<< /Size %d /Root %d 0 R >>\nstartxref\n%d\n%%%%EOF\n' % (len(objs) + 1, cat, x)
    open(path, 'wb').write(out)


def xlsx(path, sheets):
    wb = Workbook(); wb.remove(wb.active)
    for name, rows in sheets:
        ws = wb.create_sheet(name)
        for r in rows: ws.append(r)
    wb.properties.creator = 'MERANTI synthetic sample generator'
    wb.save(path)


def csv(path, rows):
    import csv as c
    with open(path, 'w', newline='', encoding='utf-8') as f:
        w = c.writer(f); [w.writerow(r) for r in rows]


def main():
    os.makedirs(ROOT, exist_ok=True)
    files = []
    def reg(scn, rel, desc, expect):
        p = os.path.join(ROOT, rel); b = open(p, 'rb').read()
        files.append({'scenario': scn, 'path': 'samples/hdi/' + rel.replace(os.sep, '/'), 'name': os.path.basename(rel), 'bytes': len(b), 'sha256': hashlib.sha256(b).hexdigest(), 'description': desc, 'expected': expect})
    for d in ['A', 'B', 'C', 'E', 'invalid']: os.makedirs(os.path.join(ROOT, d), exist_ok=True)

    # ---------------- Scenario A — historical food manufacturing application (Nusantara Foods, BUY-A)
    pdf(os.path.join(ROOT, 'A', 'Previous_Halal_Application.pdf'), [[
        WARN, 'PREVIOUS HALAL APPLICATION - SUMMARY (fictional)', '',
        'Application Reference: DEMO-HIST-NF-2022-0187',
        'Company Name: Nusantara Foods Sdn. Bhd.',
        'Company Registration No: DEMO-SSM-000123',
        'Facility: FAC-A1 Shah Alam plant',
        'Facility Address: Fictional address',
        'Scheme: Food/Beverage Product',
        'Application Type: New',
        'Application Title: Vanilla Beverage Range 2022',
        'Submission Date: 14/03/2022',
        'Decision Date: 02/06/2022',
        'Historical Status: Certified (as stated in this document)',
    ], [
        WARN, 'Page 2 - Declared products (fictional)', '',
        'SKU | Product Name',
        'SKU-A01 | Vanilla Oat Drink',
        'SKU-A03 | Vanilla Beverage',
        'SKU-A07 | Coconut Vanilla Latte',
    ]])
    reg('A', 'A/Previous_Halal_Application.pdf', 'Text-based PDF: application header (page 1) and declared products (page 2)', {'appRef': 'DEMO-HIST-NF-2022-0187', 'scheme': 'PR', 'submitted': '2022-03-14', 'pages': 2})
    xlsx(os.path.join(ROOT, 'A', 'Raw_Material_List.xlsx'), [('Raw materials', [
        ['Ingredient', 'Supplier', 'Manufacturer', 'Halal Certificate No', 'Expiry Date'],
        ['Vanilla Ingredient', 'Evergreen Ingredients', 'Evergreen Ingredients', 'HC-DEMO-VAN-26', '2027-09-30'],
        ['Vanilla Blend Natural', 'Evergreen Ingredients', 'Evergreen Ingredients', 'HC-DEMO-VAN-26', '2027-09-30'],
        ['Coconut Cream', 'Evergreen Ingredients', 'Evergreen Ingredients', 'HC-DEMO-COCO-26', '2027-08-31'],
        ['Cane Sugar', 'Evergreen Ingredients', 'Old Mill Sugar (fictional)', 'HC-DEMO-SUG-21', ''],
        ['Wafer Flour Blend', 'Tanjung Mills (fictional)', 'Tanjung Mills (fictional)', 'HC-DEMO-WF-22', ''],
    ])])
    reg('A', 'A/Raw_Material_List.xlsx', 'XLSX: 5 raw materials — exact match, possible match, new, supplier conflict, expired certificate', {'ingredients': 5})
    xlsx(os.path.join(ROOT, 'A', 'Product_SKU_List.xlsx'), [('Products', [
        ['SKU', 'Product Name', 'Status'],
        ['SKU-A01', 'Vanilla Oat Drink', 'Active'],
        ['SKU-A03', 'Vanilla Beverage', 'Active'],
        ['SKU-A07', 'Coconut Vanilla Latte', 'Active'],
    ])])
    reg('A', 'A/Product_SKU_List.xlsx', 'XLSX: product SKU list (2 existing SKUs, 1 new)', {'products': 3})
    xlsx(os.path.join(ROOT, 'A', 'BOM_Formulation.xlsx'), [('BOM', [
        ['SKU', 'Ingredient', 'Percentage'],
        ['SKU-A01', 'Vanilla Ingredient', 2.5],
        ['SKU-A03', 'Vanilla Blend Natural', 1.5],
        ['SKU-A03', 'Cane Sugar', 8],
        ['SKU-A07', 'Coconut Cream', 12],
        ['SKU-A07', 'Vanilla Ingredient', 1],
        ['SKU-A07', 'Wafer Flour Blend', 4],
    ])])
    reg('A', 'A/BOM_Formulation.xlsx', 'XLSX: BOM lines per SKU', {'bomSkus': 3})
    xlsx(os.path.join(ROOT, 'A', 'Supplier_List.xlsx'), [('Suppliers', [
        ['Supplier', 'Supplies', 'Country'],
        ['Evergreen Ingredients', 'Vanilla Ingredient', 'Malaysia'],
        ['Evergreen Ingredients', 'Vanilla Blend Natural', 'Malaysia'],
        ['Evergreen Ingredients', 'Coconut Cream', 'Malaysia'],
        ['Old Mill Sugar (fictional)', 'Cane Sugar', 'Malaysia'],
        ['Tanjung Mills (fictional)', 'Wafer Flour Blend', 'Malaysia'],
    ])])
    reg('A', 'A/Supplier_List.xlsx', 'XLSX: supplier list — names a different supplier for Cane Sugar (cross-document conflict)', {'conflicts': ['Cane Sugar']})
    pdf(os.path.join(ROOT, 'A', 'Halal_Certificates.pdf'), [[
        WARN, 'SUPPLIER HALAL CERTIFICATE REGISTER (fictional)', '',
        'Certificate No | Holder | Product | Expiry',
        'HC-DEMO-VAN-26 | Evergreen Ingredients | Vanilla Flavouring | 2027-09-30',
        'HC-DEMO-COCO-26 | Evergreen Ingredients | Coconut Cream | 2027-08-31',
        'HC-DEMO-SUG-21 | Old Mill Sugar (fictional) | Cane Sugar | 2024-01-31',
        'HC-DEMO-WF-22 | Tanjung Mills (fictional) | Wafer Flour Blend | 2023-12-31',
    ]])
    reg('A', 'A/Halal_Certificates.pdf', 'Text-based PDF: certificate register (two certificates already expired)', {'certificates': 4, 'expired': ['HC-DEMO-SUG-21', 'HC-DEMO-WF-22']})

    # ---------------- Scenario B — renewal (structured JSON + CSV), deliberate differences from A
    b = {'format': 'meranti-historical-export', 'version': 1, 'notice': WARN,
         'application': {'applicationReference': 'DEMO-RENEW-NF-2024-0311', 'companyName': 'Nusantara Foods Sdn. Bhd.', 'registrationNo': 'DEMO-SSM-000123', 'facility': 'FAC-A1', 'facilityAddress': 'Fictional address', 'scheme': 'PR', 'type': 'Renewal', 'title': 'Vanilla Beverage Range - renewal 2024', 'submitted': '2024-03-01', 'decided': None, 'status': 'Submitted (as stated in this export)'},
         'products': [{'sku': 'SKU-A01', 'name': 'Vanilla Oat Drink'}, {'sku': 'SKU-A03', 'name': 'Vanilla Beverage'}, {'sku': 'SKU-A07', 'name': 'Coconut Vanilla Latte'}],
         'bom': [{'sku': 'SKU-A01', 'version': 2, 'ingredients': ['Vanilla Ingredient']}, {'sku': 'SKU-A03', 'version': 2, 'ingredients': ['Vanilla Ingredient', 'Pandan Extract']}, {'sku': 'SKU-A07', 'version': 2, 'ingredients': ['Coconut Cream', 'Vanilla Ingredient', 'Wafer Flour Blend']}],
         'certificates': [{'certificateNo': 'HC-DEMO-VAN-26', 'holder': 'Evergreen Ingredients', 'product': 'Vanilla Flavouring', 'expiry': '2027-09-30'}, {'certificateNo': 'HC-DEMO-WF-22', 'holder': 'Tanjung Mills (fictional)', 'product': 'Wafer Flour Blend', 'expiry': '2023-12-31'}, {'certificateNo': 'HC-DEMO-PAN-24', 'holder': 'Meridian Distribution', 'product': 'Pandan Extract', 'expiry': '2026-12-31'}]}
    json.dump(b, open(os.path.join(ROOT, 'B', 'Renewal_Application.json'), 'w'), indent=2)
    reg('B', 'B/Renewal_Application.json', 'Structured JSON export (format meranti-historical-export v1): renewal header, products, BOM v2, certificates', {'appRef': 'DEMO-RENEW-NF-2024-0311', 'type': 'Renewal'})
    csv(os.path.join(ROOT, 'B', 'Renewal_Raw_Materials.csv'), [
        ['Ingredient', 'Supplier', 'Manufacturer', 'Halal Certificate No', 'Expiry Date'],
        ['Vanilla Ingredient', 'Evergreen Ingredients', 'Evergreen Ingredients', 'HC-DEMO-VAN-26', '30/09/2027'],
        ['Coconut Cream', 'Meridian Distribution', 'Evergreen Ingredients', 'HC-DEMO-COCO-26', '31/08/2027'],
        ['Pandan Extract', 'Meridian Distribution', 'Pandan Valley Foods (fictional)', 'HC-DEMO-PAN-24', '31/12/2026'],
        ['Wafer Flour Blend', 'Tanjung Mills (fictional)', 'Tanjung Mills (fictional)', 'HC-DEMO-WF-22', '31/12/2023'],
    ])
    reg('B', 'B/Renewal_Raw_Materials.csv', 'CSV: renewal raw materials — new Pandan Extract, Coconut Cream supplier changed, Cane Sugar removed, expired wafer certificate', {'ingredients': 4})

    # ---------------- Scenario C — incomplete application
    csv(os.path.join(ROOT, 'C', 'Incomplete_Application.csv'), [
        ['Field', 'Value'],
        ['Application Reference', 'DEMO-HIST-NF-2021-0042'],
        ['Company Name', 'Nusantara Foods Sdn. Bhd.'],
        ['Facility', ''],
        ['Scheme', 'PR'],
        ['Application Type', 'New'],
        ['Application Title', 'Snack Range 2021 (incomplete archive)'],
        ['Submission Date', '31/02/2021'],
        ['Historical Status', 'Unknown'],
    ])
    reg('C', 'C/Incomplete_Application.csv', 'CSV key/value: facility missing, impossible submission date (31/02), status unknown', {'missing': ['facility'], 'invalid': ['submitted']})
    csv(os.path.join(ROOT, 'C', 'Incomplete_Raw_Materials.csv'), [
        ['Ingredient', 'Supplier', 'Manufacturer', 'Halal Certificate No', 'Expiry Date'],
        ['Vanilla Ingredient', 'Evergreen Ingredients', 'Evergreen Ingredients', '', ''],
        ['Rice Flour', '', '', 'HC-DEMO-RF-20', ''],
        ['Palm Shortening', 'Unknown', 'Unknown', 'HC-DEMO-PS-20', '2022-05-31'],
    ])
    reg('C', 'C/Incomplete_Raw_Materials.csv', 'CSV: missing certificate number, unknown manufacturer, missing expiry', {'ingredients': 3})
    csv(os.path.join(ROOT, 'C', 'Incomplete_BOM.csv'), [
        ['SKU', 'Ingredient'], ['SKU-Z99', 'Rice Flour'], ['SKU-Z99', 'Palm Shortening'],
    ])
    reg('C', 'C/Incomplete_BOM.csv', 'CSV: BOM for SKU-Z99, which is not mapped to any known product', {'unmappedSku': 'SKU-Z99'})

    # ---------------- Scenario E — another organization's documents
    pdf(os.path.join(ROOT, 'E', 'Other_Company_Application.pdf'), [[
        WARN, 'PREVIOUS HALAL APPLICATION - SUMMARY (fictional)', '',
        'Application Reference: DEMO-HIST-HF-2023-0555',
        'Company Name: Harbor Foods Sdn. Bhd.',
        'Company Registration No: DEMO-SSM-000987',
        'Facility: FAC-B1',
        'Scheme: PR',
        'Application Type: New',
        'Application Title: Harbor Snack Range',
        'Submission Date: 2023-09-01',
        'Historical Status: Certified (as stated in this document)',
        '',
        'SKU | Product Name',
        'SKU-B01 | Harbor Vanilla Snack',
    ]])
    reg('E', 'E/Other_Company_Application.pdf', 'Text-based PDF belonging to a different fictional company (Harbor Foods)', {'company': 'Harbor Foods Sdn. Bhd.'})

    # ---------------- invalid / unsafe files (recovery tests)
    good = open(os.path.join(ROOT, 'A', 'Product_SKU_List.xlsx'), 'rb').read()
    open(os.path.join(ROOT, 'invalid', 'Corrupted_Workbook.xlsx'), 'wb').write(good[: len(good) // 2])
    reg('invalid', 'invalid/Corrupted_Workbook.xlsx', 'Truncated XLSX (must be reported as damaged, never crash)', {'status': 'Invalid'})
    open(os.path.join(ROOT, 'invalid', 'Empty.csv'), 'wb').write(b'')
    reg('invalid', 'invalid/Empty.csv', 'Empty file', {'status': 'Empty'})
    png = bytes.fromhex('89504e470d0a1a0a0000000d4948445200000001000000010806000000') + bytes(20)
    open(os.path.join(ROOT, 'invalid', 'Scanned_Certificate.png'), 'wb').write(png)
    reg('invalid', 'invalid/Scanned_Certificate.png', 'Image (needs OCR, which is not implemented) — reported as unsupported', {'status': 'Unsupported'})
    csv(os.path.join(ROOT, 'invalid', 'Unsafe_Content.csv'), [
        ['Ingredient', 'Supplier', 'Manufacturer', 'Halal Certificate No', 'Expiry Date'],
        ['<img src=x onerror=alert(1)>', '=HYPERLINK("http://example.invalid")', 'Evergreen Ingredients', 'HC-DEMO-VAN-26', '2027-09-30'],
    ])
    reg('invalid', 'invalid/Unsafe_Content.csv', 'Markup and a formula in cells — shown as plain text, never executed or evaluated', {'status': 'Extracted', 'warnings': 1})
    pdf(os.path.join(ROOT, 'invalid', 'Scanned_No_Text.pdf'), [[]])
    reg('invalid', 'invalid/Scanned_No_Text.pdf', 'PDF without a text layer — reported as needing OCR (unsupported)', {'status': 'Unsupported'})

    man = {'format': 'meranti-hdi-samples', 'version': 1, 'notice': 'All companies, people, suppliers, certificates and identifiers are fictional. Synthetic demonstration data only.',
           'scenarios': {'A': 'Historical food manufacturing application (Nusantara Foods)', 'B': 'Renewal with deliberate differences from A', 'C': 'Incomplete historical application', 'D': 'Duplicate import: upload scenario A again', 'E': 'Another organization\'s application (Harbor Foods)', 'invalid': 'Invalid, unsupported and unsafe files'},
           'files': files}
    json.dump(man, open(os.path.join(ROOT, 'manifest.json'), 'w'), indent=2)
    print(len(files), 'files written to', os.path.normpath(ROOT))


if __name__ == '__main__':
    main()
