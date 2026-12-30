/* MERANTI Browser Connector PoC — field maps for the MOCK MYeHALAL training form (fictional, simulated).
   One map per mock form version. Stable MERANTI keys → target element names. The adapter never hard-codes selectors.
   v2 deliberately renames one field, removes one and adds an unsupported one, to exercise version handling.
   Shared by the in-app simulator, the standalone mock portal and the Chrome extension (byte-identical copy). */
(function (G) {
'use strict';
// Scheme codes of the MERANTI scheme registry (RS_SCHEMES); the mock form accepts all nine.
const SCHEMES = ['', 'PR', 'PM', 'SC03', 'SC04', 'SC05', 'SC06', 'SC07', 'OEM', 'SC09'];
const PAGES = [
  { id: 'overview', title: 'Application Overview' },
  { id: 'company', title: 'Company & Facility' },
  { id: 'products', title: 'Products' },
  { id: 'materials', title: 'Raw Materials' },
  { id: 'documents', title: 'Supporting Documents' },
  { id: 'review', title: 'Review' }
];
// Single-value fields. portalOwned: set by the portal, never written by the connector. unsupported: no MERANTI source.
const BASE_FIELDS = [
  { key: 'app.ref', page: 'overview', label: 'Application reference', name: 'app_ref' },
  { key: 'app.type', page: 'overview', label: 'Application type', name: 'app_type', type: 'select', options: ['', 'New', 'Renewal'] },
  { key: 'app.scheme', page: 'overview', label: 'Certification scheme', name: 'scheme', type: 'select', options: SCHEMES },
  { key: 'org.name', page: 'overview', label: 'Company', name: 'company' },
  { key: 'fac.name', page: 'overview', label: 'Facility', name: 'facility' },
  { key: 'app.portalStatus', page: 'overview', label: 'Application status', name: 'app_status', portalOwned: true, readonly: true, defaultValue: 'Draft (simulated)' },
  { key: 'org.legalName', page: 'company', label: 'Legal company name', name: 'legal_name' },
  { key: 'org.regNo', page: 'company', label: 'Registration reference', name: 'reg_ref' },
  { key: 'fac.name2', page: 'company', label: 'Facility name', name: 'facility_name' },
  { key: 'fac.address', page: 'company', label: 'Facility address', name: 'facility_address', type: 'textarea' },
  { key: 'org.contact', page: 'company', label: 'Contact information', name: 'contact', unsupported: true }
];
// Repeating sections: one row per product / ingredient / document. Rows are identified by their first column (name/ref).
const SECTIONS = {
  products: { page: 'products', title: 'Products', idCol: 'name', cols: [
    { col: 'name', label: 'Product name' }, { col: 'sku', label: 'SKU' }, { col: 'category', label: 'Product category' }, { col: 'facility', label: 'Facility' }, { col: 'docs', label: 'Supporting documents' }] },
  ingredients: { page: 'materials', title: 'Raw materials', idCol: 'name', cols: [
    { col: 'name', label: 'Ingredient name' }, { col: 'category', label: 'Ingredient category' }, { col: 'manufacturer', label: 'Manufacturer' }, { col: 'supplier', label: 'Supplier' }, { col: 'certRef', label: 'Halal certificate reference' }, { col: 'certExpiry', label: 'Certificate expiry', type: 'date' }, { col: 'product', label: 'Related product' }] },
  documents: { page: 'documents', title: 'Supporting documents', idCol: 'ref', cols: [
    { col: 'type', label: 'Document type' }, { col: 'ref', label: 'Document reference' }, { col: 'expiry', label: 'Expiry', type: 'date' }, { col: 'status', label: 'Review status' }, { col: 'assoc', label: 'Associated ingredient / product' }] }
};
function clone(x) { return JSON.parse(JSON.stringify(x)); }
const V1 = { system: 'mock-myehalal', formVersion: 'v1', pages: PAGES, fields: BASE_FIELDS, sections: SECTIONS };
const V2 = clone(V1); V2.formVersion = 'v2';
V2.fields = V2.fields.filter((f) => f.key !== 'org.contact').map((f) => f.key === 'org.regNo' ? { ...f, name: 'ssm_reference', label: 'SSM reference' } : f);
V2.sections.ingredients.cols.push({ col: 'origin', label: 'Country of origin', unsupported: true });
const FORMS = { v1: V1, v2: V2 };
const rowName = (section, idx, col) => section + '__' + idx + '__' + col; // element name of a row cell
G.MerantiConnectorMaps = { FORMS, PAGES, SECTIONS, rowName, VERSIONS: Object.keys(FORMS), SYSTEM: 'mock-myehalal', DRAFT_KEY: 'mock-mye-draft', BANNER: 'MOCK MYeHALAL — SIMULATED TRAINING ENVIRONMENT' };
})(typeof globalThis !== 'undefined' ? globalThis : this);
