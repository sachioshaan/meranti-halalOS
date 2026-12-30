/* Fictional companies for the schemes that the first demo companies do not cover, and sample records for all nine schemes.
 * The companies are added the first time one of their people is chosen, so the original fifteen identities stay as they were.
 * Every name, number, date and document here is invented. No real person, company, product, licence or batch is used. */
(function () {
  'use strict';
  const { HE, QA, RD, OQ, BQ, LC, SV } = RG.ROLES;
  // [user, name, role, organization]
  const PEOPLE = (RG.PEOPLE = [
    ['hayati', 'Hayati Zain', HE, 'COS-A'], ['imran', 'Imran Yusof', QA, 'COS-A'], ['suri', 'Suri Latif', RD, 'COS-A'],
    ['kamal', 'Kamal Rosman', HE, 'PHA-A'], ['laila', 'Laila Hamid', QA, 'PHA-A'], ['nizam', 'Nizam Fuad', RD, 'PHA-A'],
    ['mira', 'Mira Jalil', HE, 'CGD-A'], ['osman', 'Osman Hakim', QA, 'CGD-A'], ['putri', 'Putri Salleh', RD, 'CGD-A'],
    ['qadir', 'Qadir Mansor', HE, 'LOG-A'], ['rina', 'Rina Shukri', QA, 'LOG-A'], ['samad', 'Samad Karim', LC, 'LOG-A'],
    ['tariq', 'Tariq Basri', HE, 'SLH-A'], ['ummi', 'Ummi Noordin', QA, 'SLH-A'], ['wafi', 'Wafi Daud', SV, 'SLH-A'],
    ['fauzi', 'Fauzi Ghani', HE, 'OEM-A'], ['gita', 'Gita Ramli', BQ, 'BRAND-B'],
    ['yasmin', 'Yasmin Halim', HE, 'MED-A'], ['zaid', 'Zaid Anuar', QA, 'MED-A'], ['dewi', 'Dewi Kassim', RD, 'MED-A'],
  ]);
  const ORG = {
    'COS-A': ['Kencana Rupa Cosmetics', 'Cosmetics Manufacturer', 'SC03', [['FAC-C1', 'Kencana Rupa plant']], [['COS-FC01', 'Rice Bran Face Cream', ['I-C1', 'I-C2']], ['COS-LT01', 'Pandan Body Lotion', ['I-C1', 'I-C3']]], [['I-C1', 'Plant Glycerin', 'SP-201'], ['I-C2', 'Rice Bran Extract', 'SP-202'], ['I-C3', 'Emulsifier Blend', 'SP-203'], ['I-C4', 'Shea Butter', 'SP-204']]],
    'PHA-A': ['Sinar Bakti Pharma', 'Pharmaceutical Manufacturer', 'SC04', [['FAC-H1', 'Sinar Bakti plant']], [['PHA-TB01', 'Demo Tablet A (fictional)', ['I-H1', 'I-H2']]], [['I-H1', 'Demo Active Material (fictional)', 'SP-205'], ['I-H2', 'Maize Starch', 'SP-206'], ['I-H3', 'Plant Cellulose', 'SP-207']]],
    'CGD-A': ['Rumah Damai Goods', 'Consumer Goods Manufacturer', 'SC05', [['FAC-G1', 'Rumah Damai workshop']], [['CGD-BR01', 'Kitchen Brush', ['I-G1', 'I-G2']]], [['I-G1', 'Plant Fibre Bristle', 'SP-208'], ['I-G2', 'Recycled Handle Resin', 'SP-209'], ['I-G3', 'Unlabelled Bristle', 'SP-210', 'Needs review']]],
    'LOG-A': ['Lintas Amanah Logistics', 'Logistics Provider', 'SC06', [['FAC-L1', 'Lintas Amanah warehouse'], ['FAC-L2', 'Lintas Amanah transport depot']], [], []],
    'SLH-A': ['Padang Sentosa Abattoir', 'Slaughterhouse', 'SC07', [['FAC-S1', 'Padang Sentosa site']], [['SLH-BF01', 'Chilled Beef Quarters', ['I-S1']]], [['I-S1', 'Livestock (own intake)', 'SP-211']]],
    'MED-A': ['Cahaya Nadi Devices', 'Medical Device Manufacturer', 'SC09', [['FAC-M1', 'Cahaya Nadi clean room']], [['MED-GS01', 'Demo Hydrogel Pad (fictional)', ['I-M1', 'I-M2']]], [['I-M1', 'Seaweed Hydrogel', 'SP-212'], ['I-M2', 'Woven Backing', 'SP-213'], ['I-M3', 'Collagen Layer', 'SP-214', 'Needs review']]],
  };
  const SOURCE = [['SP-201', 'Plant Glycerin', 'PG'], ['SP-202', 'Rice Bran Extract', 'RB'], ['SP-203', 'Emulsifier Blend', 'EB'], ['SP-204', 'Shea Butter', 'SB'], ['SP-205', 'Demo Active Material', 'AM'], ['SP-206', 'Maize Starch', 'MS'], ['SP-207', 'Plant Cellulose', 'PC'], ['SP-208', 'Plant Fibre Bristle', 'PF'], ['SP-209', 'Recycled Handle Resin', 'HR'], ['SP-210', 'Unlabelled Bristle', 'UB'], ['SP-211', 'Livestock intake', 'LV'], ['SP-212', 'Seaweed Hydrogel', 'SH'], ['SP-213', 'Woven Backing', 'WB'], ['SP-214', 'Collagen Layer', 'CL']];
  const template = () => ({ 'application-package': { mode: 'sequential', steps: [{ name: 'QA review', roles: [QA, OQ], quorum: 1 }, { name: 'Halal Executive approval', roles: [HE], quorum: 1 }] } });
  const doc = (d, o, id, name, ref) => { d.premDocs = d.premDocs || []; if (!d.premDocs.some((x) => x.id === id)) d.premDocs.push({ id, org: o, name, ref, version: 1, expiry: '2028-06-30', reviewed: false }); };
  const training = (o, id, title, ja, who, status = 'Verified') => { D.training = D.training || []; if (!D.training.some((t) => t.id === id)) D.training.push({ id, title, ja, person: who, expiry: '2028-03-31', status, org: o, kind: 'internal', provider: 'Fictional training provider' }); };
  const material = (d, o, id, name, source, status = 'Verified') => { if (!d.ingredients.some((i) => i.id === id)) d.ingredients.push({ id, buyer: o, name, source, status }); };
  const product = (d, o, sku, name, list) => { if (d.bom.some((b) => b.buyer === o && b.sku === sku)) return; list.forEach((i, n) => d.bom.push({ id: ['BOM', o, sku, n + 1].join('-'), buyer: o, sku, ingredient: i, product: name, version: 1 })); };

  // The factory and the food premises exist from the start. They get the facility, products and materials that their schemes
  // need when somebody first opens a screen that uses them. Choosing the company alone changes no data.
  const RECORDS = ['rgrules', 'rgcontrol', 'rgind'], NEEDS = { 'PREM-A': RECORDS, 'OEM-A': [...RECORDS, 'apps', 'facilities'] };
  let loading = false; const base = RG.migrate; RG.migrate = function (d) {
    base(d); const o = d?.activeOrg; if (!d || !d.rsFacilities || !(NEEDS[o]?.includes(d.tab) || (NEEDS[o] && loading)) || d.rg.base?.[o]) return d; d.rg.base = { ...d.rg.base, [o]: 1 };
    if (o === 'OEM-A') {
      if (!(d.rsFacilities['OEM-A'] || []).length) d.rsFacilities['OEM-A'] = [{ id: 'FAC-O1', name: 'Fictional OEM plant', address: 'Fictional address', schemes: ['OEM'], status: 'Active' }];
      material(d, 'OEM-A', 'I-O1', 'Oat Base', 'SP-102'); material(d, 'OEM-A', 'I-O2', 'Vanilla Extract', 'SP-101'); product(d, 'OEM-A', 'OEM-OT01', 'Oat Drink Base', ['I-O1', 'I-O2']); product(d, 'OEM-A', 'OEM-OT02', 'Vanilla Drink Base', ['I-O2']);
      d.approvalTemplates = d.approvalTemplates || {}; if (!d.approvalTemplates['OEM-A']) d.approvalTemplates['OEM-A'] = template(); doc(d, 'OEM-A', 'PD-O1', 'Manufacturer licence', 'DEMO-LIC-O01');
    }
    if (o === 'PREM-A' && !d.ingredients.some((i) => i.buyer === 'PREM-A')) { material(d, 'PREM-A', 'I-P1', 'Coconut Milk', 'SP-102'); material(d, 'PREM-A', 'I-P2', 'Vanilla Syrup', 'SP-101'); material(d, 'PREM-A', 'I-P3', 'House Chilli Paste', '', 'Needs review'); }
    return d;
  };

  const known = new Set(PEOPLE.map((p) => p[0])); RG.isPack = (id) => known.has(id);
  const push = () => { for (const [id, name, role] of PEOPLE) if (!people.some((p) => p.id === id)) people.push({ id, name, role, initial: name.split(' ').map((w) => w[0]).join('') }); };
  // People of the added companies are listed only while their membership exists (after a reload as well, never after a reset).
  const tPrev = mxT; mxT = function () { const t = tPrev(), have = t.memberships.some((m) => m.rgPack); if (have) push(); else if (people.some((p) => known.has(p.id))) for (let i = people.length - 1; i >= 0; i--) if (known.has(people[i].id)) people.splice(i, 1); return t; };
  RG.install = function () {
    const d = v02(), t = tPrev(); if (!d.orgs.some((o) => o.id === 'SUP-B')) d.orgs.push({ id: 'SUP-B', name: 'Selasih Raw Materials', type: 'Ingredient Supplier', kind: 'supplier', facilities: 1 });
    for (const [id, name, code] of SOURCE) if (!d.products.some((p) => p.id === id)) d.products.push({ id, org: 'SUP-B', name, code: 'SEL-' + code, version: 1, cert: 'HC-DEMO-' + code + '-27', expiry: '2028-06-30', approved: false });
    for (const [id, [name, type, scheme, facs, skus, ings]] of Object.entries(ORG)) {
      if (!d.orgs.some((o) => o.id === id)) d.orgs.push({ id, name, type, kind: 'buyer', scheme, facilities: facs.length }); if (!(d.rsFacilities[id] || []).length) d.rsFacilities[id] = facs.map(([f, n]) => ({ id: f, name: n, address: 'Fictional address', schemes: [scheme], status: 'Active' }));
      ings.forEach(([i, n, s, st]) => material(d, id, i, n, s, st)); skus.forEach(([s, n, l]) => product(d, id, s, n, l)); if (!d.approvalTemplates[id]) d.approvalTemplates[id] = template();
      const k = id.slice(0, 3); doc(d, id, 'PD-' + k + '1', 'Business licence', 'DEMO-LIC-' + k); doc(d, id, 'PD-' + k + '2', 'Material and supplier evidence list', 'DEMO-EVI-' + k); training(id, 'TR-' + k + '1', 'Halal awareness training', 'ハラール基礎研修', 'Site team');
    }
    if (!d.orgs.some((o) => o.id === 'BRAND-B')) d.orgs.push({ id: 'BRAND-B', name: 'Fictional Teratai Brand', type: 'Brand Owner', kind: 'brand', facilities: 1 });
    for (const [user, , role, o] of PEOPLE) if (!t.memberships.some((m) => m.userId === user && m.organizationId === o)) t.memberships.push({ id: 'MEM-RG-' + user, userId: user, organizationId: o, role, status: 'active', rgPack: 1 });
    push(); return true;
  };
  RG.packName = (id) => ORG[id]?.[0] || { 'OEM-A': 'Fictional OEM Factory', 'BRAND-B': 'Fictional Teratai Brand' }[id] || id;
  RG.enter = function (id) { if (!known.has(id)) return RG.fail(['Choose a person from the list.', '一覧から選んでください。', 'Pilih seorang daripada senarai.'], 'Identity'); RG.install(); if (S.user) switchUser(id); else login(id); S.demoFirstRun = false; persist(); render(); return true; };
  const resetPrev = resetDemo; resetDemo = function () { const was = S.user; resetPrev(); mxT(); if (known.has(was) && !people.some((p) => p.id === was)) logout(); };

  /* ---------------------------------------------------------------- sample records
   * Clearly marked as samples. They let a presenter start in the middle of the work; the steps that matter (new versions,
   * reviews, sharing) are then done by people on the screen. '@key' refers to another sample record. */
  const day = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString('sv-SE', { timeZone: 'Asia/Kuala_Lumpur' });
  const ev = (ref, n = 400) => [{ ref, expiry: day(n), none: false }];
  const permit = (key, fac, kind, ref, scope) => [key, 'permit', fac, { kind, authority: 'Fictional authority', ref, from: day(-200), to: day(500), scope }, ev(ref)];
  const origin = (key, ing, cat, detail) => [key, 'origin', '', { ing, cat, detail, second: '', judge: '', scope: 'All lots of this material' }, ev('DEMO-ORIGIN-' + ing)];
  const SAMPLES = {
    'BUY-A': () => [
      ['proc', 'process', 'FAC-A1', { sku: 'SKU-A01', line: 'Line 1', steps: [{ name: 'Weighing', equipment: 'Scale 2', control: 'Checked material label' }, { name: 'Mixing', equipment: 'Tank 1', control: 'Cleaned line, halal material only' }], from: day(-90), owner: 'farah' }, ev('DEMO-FLOW-A01')],
      ['aid', 'matuse', 'FAC-A1', { ing: 'I-A2', use: 'aid', sku: ['SKU-A01'], where: 'Mixing', spec: 'DEMO-SPEC-VB', maker: 'Evergreen Ingredients', origin: '' }, ev('DEMO-SPEC-VB')], ['pack', 'pack', 'FAC-A1', { name: 'Drink carton 250 ml', mat: 'Paper laminate', supplier: 'Fictional Packaging House', sku: ['SKU-A01'], contact: 'yes', animal: 'no' }, ev('DEMO-DECL-PKG')],
      ['worker', 'worker', 'FAC-A1', { code: 'WRK-014', role: 'handler', ref: 'DEMO-FH-014', issuer: 'Fictional authority', from: day(-100), to: day(260), training: 'TR-001' }, ev('DEMO-FH-014', 260)], ['clean', 'clean', 'FAC-A1', { area: 'Line 1', kind: 'clean', date: day(-3), next: day(27), by: 'WRK-014', witness: '' }, ev('DEMO-CLEAN-A1', 27)],
      ['lot', 'lot', 'FAC-A1', { no: 'LOT-VOD-001', sku: 'SKU-A01', date: day(-2), process: '@proc', formula: '', inputs: [{ ing: 'I-A1', lot: 'EV-VAN-88' }], uses: ['@aid', '@pack'], from: [], qty: 1200, to: '' }, []],
    ],
    'PREM-A': () => [
      ['rcp', 'recipe', 'FAC-P1', { name: 'Coconut Rice', lines: [{ ing: 'I-P1', qty: 200, unit: 'ml' }], ver: 'R1' }, []], ['rcp2', 'recipe', 'FAC-P2', { name: 'Vanilla Pudding Base', lines: [{ ing: 'I-P2', qty: 30, unit: 'ml' }], ver: 'R1' }, []], ['menu', 'menu', 'FAC-P1', { name: 'Coconut Rice Set', code: 'M-01', recipe: '@rcp', shown: 'yes', scope: 'yes' }, []],
      ['out', 'outlet', 'FAC-P1', { type: 'restaurant', pic: 'siti', size: 'small', menu: ['@menu'] }, []], ['kitchen', 'kitchen', 'FAC-P2', { outlets: ['FAC-P1'], recipes: ['@rcp2'], cert: 'held' }, ev('DEMO-CK-CERT')],
      ['daily', 'daily', 'FAC-P1', { date: day(-1), tpl: 'D1', temp: 'ok', sep: 'ok', sup: 'ok', clean: 'ok', staff: 'ok', note: '' }, []], ['clean', 'clean', 'FAC-P1', { area: 'Main kitchen', kind: 'clean', date: day(-1), next: day(6), by: 'WRK-P02', witness: '' }, ev('DEMO-CLEAN-P1', 60)],
    ],
    'COS-A': () => [origin('o1', 'I-C1', 'plant', 'Palm-free vegetable glycerin'), origin('o2', 'I-C2', 'plant', 'Rice bran'), origin('o3', 'I-C3', 'synthetic', 'Synthetic emulsifier'), origin('o4', 'I-C4', 'plant', 'Shea tree'),
      ['fml', 'formula', 'FAC-C1', { sku: 'COS-FC01', lines: [{ ing: 'I-C1', role: 'Humectant', qty: 12, unit: '%', origin: '@o1' }, { ing: 'I-C2', role: 'Active botanical', qty: 5, unit: '%', origin: '@o2' }], from: day(-120), owner: 'suri' }, []],
      ['reg', 'regref', 'FAC-C1', { sku: 'COS-FC01', kind: 'cosmetic', no: 'DEMO-NOT-0001', variant: '50 ml', status: 'valid', from: day(-300), to: day(420), device: '' }, ev('DEMO-NOT-0001')], ['gmp', 'quality', 'FAC-C1', { ref: 'DEMO-CGMP-01', date: day(-20), next: day(340), sku: ['COS-FC01', 'COS-LT01'], docs: 'ok', materials: 'ok', separation: 'ok', people: 'ok', change: 'ok', finding: '' }, ev('DEMO-CGMP-01')], permit('lic', 'FAC-C1', 'mfr', 'DEMO-LIC-C01', 'Cosmetics manufacture')],
    'PHA-A': () => [origin('o1', 'I-H1', 'synthetic', 'Synthetic, route stated by the supplier'), origin('o2', 'I-H2', 'plant', 'Maize'), origin('o3', 'I-H3', 'plant', 'Wood cellulose'),
      ['api', 'matuse', 'FAC-H1', { ing: 'I-H1', use: 'api', sku: ['PHA-TB01'], where: '', spec: 'DEMO-SPEC-API', maker: 'Fictional API Maker', origin: '@o1' }, ev('DEMO-SPEC-API')], ['exc', 'matuse', 'FAC-H1', { ing: 'I-H2', use: 'excipient', sku: ['PHA-TB01'], where: '', spec: 'DEMO-SPEC-MS', maker: 'Selasih Raw Materials', origin: '@o2' }, ev('DEMO-SPEC-MS')],
      ['fml', 'formula', 'FAC-H1', { sku: 'PHA-TB01', lines: [{ ing: 'I-H1', role: 'Active material', qty: 1, unit: 'pc', origin: '@o1' }, { ing: 'I-H2', role: 'Binder', qty: 1, unit: 'pc', origin: '@o2' }], from: day(-120), owner: 'nizam' }, []], ['reg', 'regref', 'FAC-H1', { sku: 'PHA-TB01', kind: 'medicine', no: 'DEMO-MAL-0001', variant: 'Pack of 10', status: 'valid', from: day(-300), to: day(420), device: '' }, ev('DEMO-MAL-0001')],
      ['gmp', 'quality', 'FAC-H1', { ref: 'DEMO-PGMP-01', date: day(-30), next: day(330), sku: ['PHA-TB01'], docs: 'ok', materials: 'ok', separation: 'ok', people: 'ok', change: 'ok', finding: '' }, ev('DEMO-PGMP-01')], ['proc', 'process', 'FAC-H1', { sku: 'PHA-TB01', line: 'Line T', steps: [{ name: 'Material release check', equipment: 'Store', control: 'Origin and label checked' }], from: day(-60), owner: 'laila' }, ev('DEMO-FLOW-H1')]],
    'CGD-A': () => [origin('o1', 'I-G1', 'plant', 'Coir fibre'), origin('o2', 'I-G2', 'synthetic', 'Recycled polymer'), ['cpn', 'comp', 'FAC-G1', { code: 'CP-100', name: 'Brush head', sku: ['CGD-BR01'], parent: '', ing: 'I-G1', origin: '@o1', supplier: 'Selasih Raw Materials', lot: '' }, ev('DEMO-CPN-100')], ['cpn2', 'comp', 'FAC-G1', { code: 'CP-200', name: 'Handle', sku: ['CGD-BR01'], parent: '', ing: 'I-G2', origin: '@o2', supplier: 'Selasih Raw Materials', lot: '' }, ev('DEMO-CPN-200')],
      ['fml', 'formula', 'FAC-G1', { sku: 'CGD-BR01', lines: [{ ing: 'I-G1', role: 'Bristle', qty: 40, unit: 'g', origin: '@o1' }, { ing: 'I-G2', role: 'Handle', qty: 60, unit: 'g', origin: '@o2' }], from: day(-90), owner: 'putri' }, []], ['proc', 'process', 'FAC-G1', { sku: 'CGD-BR01', line: 'Assembly 1', steps: [{ name: 'Fixing', equipment: 'Press 1', control: 'Separate tray for each material' }], from: day(-90), owner: 'osman' }, ev('DEMO-FLOW-G1')]],
    'LOG-A': () => [permit('lic', 'FAC-L1', 'business', 'DEMO-LIC-L01', 'Warehouse'), permit('trn', 'FAC-L2', 'transport', 'DEMO-TRN-L02', 'Road transport'), ['zone', 'zone', 'FAC-L1', { code: 'Z-01', use: 'halal', service: 'warehouse', permit: '@lic', owner: 'samad' }, ev('DEMO-PLAN-Z01')], ['veh', 'vehicle', 'FAC-L2', { code: 'TRK-01', kind: 'chilled', use: 'halal', permit: '@trn', track: 'DEMO-GPS-01' }, ev('DEMO-VEH-01')], ['veh2', 'vehicle', 'FAC-L2', { code: 'TRK-02', kind: 'dry', use: 'non', permit: '@trn', track: 'DEMO-GPS-02' }, ev('DEMO-VEH-02')],
      ['cln', 'clean', 'FAC-L2', { area: 'TRK-01 cargo area', kind: 'clean', for: '@veh', date: day(-1), next: day(13), by: 'WRK-L01', witness: '' }, ev('DEMO-CLEAN-L1', 60)], ['cln2', 'clean', 'FAC-L1', { area: 'Zone Z-01', kind: 'clean', for: '@zone', date: day(-1), next: day(13), by: 'WRK-L01', witness: '' }, ev('DEMO-CLEAN-Z1', 60)], ['drv', 'worker', 'FAC-L2', { code: 'WRK-031', role: 'driver', ref: 'DEMO-DRV-031', issuer: 'Fictional authority', from: day(-90), to: day(300), training: 'TR-LOG1' }, ev('DEMO-DRV-031', 300)],
      ['con', 'contract', 'FAC-L2', { title: 'Chilled transport for Nusantara Foods', kind: 'transport', party: 'BUY-A', partyName: '', scheme: 'SC06', sku: [], ref: 'DEMO-CON-L01', from: day(-100), to: day(260), duty: 'Halal cargo stays apart from other cargo during transport.' }, ev('DEMO-CON-L01', 260)]],
    'SLH-A': () => [['vet', 'vetdoc', 'FAC-S1', { ref: 'DEMO-VET-01', authority: 'Fictional veterinary office', kind: 'health', from: day(-10), to: day(80), scope: 'Cattle from Fictional Farm One' }, ev('DEMO-VET-01', 80)], ['org', 'aniorigin', 'FAC-S1', { farm: 'Fictional Farm One', region: 'Pahang', src: 'local', vet: '@vet' }, ev('DEMO-FARM-01')], ['liv', 'animal', 'FAC-S1', { no: 'LV-001', sp: 'cattle', count: 20, date: day(-2), origin: '@org', vet: ['@vet'] }, []],
      ['man', 'worker', 'FAC-S1', { code: 'WRK-051', role: 'slaughter', ref: 'DEMO-TAU-051', issuer: 'Fictional authority', from: day(-200), to: day(160), training: 'TR-SLH1' }, ev('DEMO-TAU-051', 160)], ['chk', 'worker', 'FAC-S1', { code: 'WRK-052', role: 'checker', ref: 'DEMO-TAU-052', issuer: 'Fictional authority', from: day(-200), to: day(160), training: 'TR-SLH1' }, ev('DEMO-TAU-052', 160)], permit('lic', 'FAC-S1', 'vet', 'DEMO-VHM-01', 'Site licence')],
    'OEM-A': () => [['con', 'contract', 'FAC-O1', { title: 'Manufacturing agreement 2026', kind: 'oem', party: 'BRAND-A', partyName: '', scheme: 'OEM', sku: ['OEM-OT01'], ref: 'DEMO-OEM-01', from: day(-200), to: day(400), duty: 'The factory keeps material evidence and tells the brand about changes.' }, ev('DEMO-OEM-01')], origin('o1', 'I-O1', 'plant', 'Oats'), origin('o2', 'I-O2', 'plant', 'Vanilla bean'),
      ['proc', 'process', 'FAC-O1', { sku: 'OEM-OT01', line: 'Line O1', steps: [{ name: 'Blending', equipment: 'Tank O1', control: 'One brand per run' }], from: day(-90), owner: 'maya' }, ev('DEMO-FLOW-O1')]],
    'MED-A': () => [origin('o1', 'I-M1', 'plant', 'Seaweed'), origin('o2', 'I-M2', 'synthetic', 'Polyester'), permit('lic', 'FAC-M1', 'establishment', 'DEMO-EST-01', 'Fictional establishment'), ['c1', 'comp', 'FAC-M1', { code: 'MC-10', name: 'Hydrogel layer', sku: ['MED-GS01'], parent: '', ing: 'I-M1', origin: '@o1', supplier: 'Selasih Raw Materials', lot: 'DEMO-LOT-7' }, ev('DEMO-CPN-M10')], ['c2', 'comp', 'FAC-M1', { code: 'MC-20', name: 'Backing', sku: ['MED-GS01'], parent: '', ing: 'I-M2', origin: '@o2', supplier: 'Selasih Raw Materials', lot: 'DEMO-LOT-9' }, ev('DEMO-CPN-M20')],
      ['dev', 'device', 'FAC-M1', { sku: 'MED-GS01', model: 'HGP-1', ver: '1.0', cat: 'Demo category', comps: ['@c1', '@c2'], licence: '@lic' }, ev('DEMO-TF-HGP')], ['reg', 'regref', 'FAC-M1', { sku: 'MED-GS01', kind: 'device', no: 'DEMO-GC-0001', variant: 'HGP-1', status: 'valid', from: day(-300), to: day(420), device: '@dev' }, ev('DEMO-GC-0001')], ['qms', 'quality', 'FAC-M1', { ref: 'DEMO-QMS-01', date: day(-30), next: day(330), sku: ['MED-GS01'], docs: 'ok', materials: 'ok', separation: 'ok', people: 'ok', change: 'ok', finding: '' }, ev('DEMO-QMS-01')]],
  };
  RG.hasSamples = (o = v02().activeOrg) => !!SAMPLES[o] && !(RG.store().samples || {})[o];
  RG.loadSamples = function () {
    const o = v02().activeOrg, st = RG.store(), me = mxMembership(S.user, o); if (!me || !RG.PREP.includes(me.role) || xaFacilities(S.user, o) !== null) return RG.fail(RG.NO.role.words, 'Sample records'); if (!RG.hasSamples(o)) return RG.fail(['Sample records are already loaded.', 'サンプル記録は読み込み済みです。', 'Rekod sampel telah dimuatkan.'], 'Sample records'); loading = true; RG.migrate(v02()); loading = false;
    const ids = {}, sub = (v) => (typeof v === 'string' ? (v[0] === '@' ? ids[v.slice(1)] : v) : Array.isArray(v) ? v.map(sub) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, sub(x)])) : v); st.samples = st.samples || {}; st.samples[o] = 1;
    for (const [key, t, fac, f, evidence] of SAMPLES[o]()) { const d = RG.types[t], ff = sub(f), k = d.key && d.key({ t, org: o, fac, f: ff }), dup = k && st.records.find((x) => x.t === t && x.org === o && x.status !== 'Retired' && d.key(x) === k); if (dup) { ids[key] = dup.id; continue; } const r = { id: d.prefix + '-' + String(++st.seq).padStart(4, '0'), t, org: o, fac, status: 'Accepted', ver: 1, sample: true, hist: [], vers: [], by: 'sample', editedBy: '', evidence: JSON.parse(JSON.stringify(evidence)), f: ff }; ids[key] = r.id; st.records.push(r); if (d.saved) d.saved(r); r.refv = RG.snap(r); r.hist.unshift({ at: rsNow(), by: S.user, role: me.role, org: o, event: 'SAMPLE_LOADED', ver: 1, detail: 'Fictional sample record. No person reviewed it.' }); }
    v02Audit('RG_SAMPLES_LOADED', o, Object.keys(ids).length + ' fictional records'); persist(); toast(L3('Sample records loaded', 'サンプル記録を読み込みました', 'Rekod sampel dimuatkan')); render(); return Object.keys(ids).length;
  };
})();
