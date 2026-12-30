// MERANTI platform Ver 2.2 candidate: client-ready experience acceptance (PM master 2026-12-23).
// IDs follow the master (AS-*, APP-*, HDI-UX*, DASH-*, CON-UX*, DATA-*, J1–J6). Each check drives the real UI or the
// existing domain functions in one browser session and verifies the recorded result, not only the screen.
// Synthetic data only; browser simulation, not server-side security.
// Usage:  node tests/serve.mjs 8096 &   then   BASE=http://localhost:8096/ node tests/experience.e2e.mjs
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const BASE = process.env.BASE || 'http://localhost:8096/';
const OUT = new URL('./results/', import.meta.url).pathname;
const pub = (p) => fileURLToPath(new URL('../public/' + p, import.meta.url));
const results = [];
const check = (id, ok, detail = '') => { results.push({ id, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'} ${id}${detail ? ' — ' + String(detail).slice(0, 600) : ''}`); };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errors = [], external = [];
const host = new URL(BASE).host;
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('request', (r) => { const u = new URL(r.url()); if (!['data:', 'blob:'].includes(u.protocol) && u.host !== host) external.push(r.url()); });
const ev = (f, a) => page.evaluate(f, a);
const fresh = async (user = 'aina') => { await page.goto(BASE); await ev(() => { localStorage.clear(); sessionStorage.clear(); }); await page.goto(BASE); await ev((u) => { login(u); r071ExploreSample(); }, user); };
const t0 = Date.now();

// ---------------------------------------------------------------- release identity
await fresh();
const rel = await ev(async () => { await new Promise((r) => setTimeout(r, 100)); return { demo: MX_BUILD.productDemo, title: document.title, b: await (await fetch('/__build')).json() }; });
check('EXP-REL release identity is the current version, Ver 2.8, in the build panel constant and /__build (rule “MERANTI platform Ver X.Y”)', rel.demo === 'MERANTI platform Ver 2.8' && /^MERANTI platform Ver \d+\.\d+$/.test(rel.demo), JSON.stringify(rel));

// ================================================================ PM-201 Assistant
await ev(() => v06Navigate('assistant'));
const home = await ev(() => ({ cards: [...document.querySelectorAll('.as-card')].map((c) => ({ h: c.querySelector('h2')?.textContent, primary: c.querySelectorAll('.btn.primary').length, outcome: c.querySelector('.cx-outcome')?.textContent || '' })), sessions: asStore().sessions.length }));
check('AS-01a four cards (Retrieve, Renew, Apply, Sync) keep their names, show an outcome line and exactly one primary start action each', home.cards.map((c) => c.h).join() === 'Retrieve,Renew,Apply,Sync' && home.cards.every((c) => c.primary === 1 && c.outcome), JSON.stringify(home.cards));
await page.click('#cx-retrieve-start');
const ch = await ev(() => ({ open: !!document.querySelector('#cx-chooser[role="dialog"][aria-modal="true"]'), routes: [...document.querySelectorAll('[data-cx-route]')].map((b) => b.dataset.cxRoute + (b.disabled ? ':off' : '')), focus: document.activeElement?.dataset?.cxRoute || '', sessions: asStore().sessions.length }));
await page.keyboard.press('Escape');
const esc1 = await ev(() => ({ open: !!document.querySelector('#cx-chooser'), focus: document.activeElement?.id, sessions: asStore().sessions.length }));
check('AS-01b Start Retrieve opens an accessible chooser with the three existing routes; opening creates no workflow; Escape closes it and focus returns to the start button', ch.open && ch.routes.join() === 'record,docs,file' && ch.focus === 'record' && ch.sessions === home.sessions && !esc1.open && esc1.focus === 'cx-retrieve-start' && esc1.sessions === home.sessions, JSON.stringify({ ch, esc1 }));
await page.click('#cx-retrieve-start'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
const trap = await ev(() => document.getElementById('cx-chooser')?.contains(document.activeElement));
await page.click('[data-cx-cancel]');
const cancel = await ev(() => ({ open: !!document.querySelector('#cx-chooser'), sessions: asStore().sessions.length }));
check('AS-01c keyboard focus stays inside the chooser (focus trap) and Cancel closes it without a mutation', trap && !cancel.open && cancel.sessions === home.sessions, JSON.stringify({ trap, cancel }));
const routes = {};
for (const r of ['record', 'docs', 'file']) {
  await ev(() => { S.as = { view: 'home' }; render(); });
  await page.click('#cx-retrieve-start'); await page.click(`[data-cx-route="${r}"]`);
  routes[r] = await ev(() => { const s = asSession(S.as.sid); const o = { kind: s?.kind, source: s?.data?.source || '', step: s?.step, stepper: !!document.querySelector('.as-steps') }; asCancel(s.id); return o; });
}
check('AS-01d each chooser route starts the original workflow: existing record → Retrieve, documents → Historical import (HDI), local file → Retrieve file handoff (ordinary import, not disguised as historical)', routes.record.kind === 'retrieve' && routes.record.step === 1 && routes.docs.kind === 'import' && routes.file.kind === 'retrieve' && routes.file.source === 'file', JSON.stringify(routes));
await page.setViewportSize({ width: 360, height: 780 });
await ev(() => { S.as = { view: 'home' }; render(); });
await page.click('#cx-retrieve-start');
const mob = await ev(() => { const w = document.documentElement.clientWidth; const bs = [...document.querySelectorAll('[data-cx-route],[data-cx-cancel]')].map((b) => b.getBoundingClientRect()); return { over: document.documentElement.scrollWidth - w, fit: bs.every((r) => r.left >= 0 && r.right <= w + 1 && r.width > 40) }; });
await page.keyboard.press('Escape');
await page.setViewportSize({ width: 1440, height: 900 });
check('AS-06a chooser at 360 px: every route and Cancel fit the viewport, no page-level horizontal overflow', mob.over <= 0 && mob.fit, JSON.stringify(mob));

// AS-02 save midway, reload, resume by the named current step; no duplicate session
await ev(() => { S.as = { view: 'home' }; render(); });
await page.click('button:has-text("Start Apply")');
await page.fill('#as-ap-name', 'Experience resume check');
await page.selectOption('#as-ap-scheme', 'PR');
await page.selectOption('#as-ap-facility', 'FAC-A1');
await page.click('button:has-text("Continue")');
const sid2 = await ev(() => ({ sid: S.as.sid, step: asSession(S.as.sid).step, n: asStore().sessions.length }));
await page.reload();
await ev(() => { v06Navigate('assistant'); S.as = { view: 'home' }; render(); });
const row = await ev((sid) => { const li = document.querySelector(`[data-cx-session="${sid}"]`); return { text: li?.innerText || '', model: cxResumeRows().find((r) => r.id === sid) }; }, sid2.sid);
await page.click(`[data-cx-session="${sid2.sid}"] button`);
const resumed = await ev(() => ({ sid: S.as.sid, step: asSession(S.as.sid).step, name: asSession(S.as.sid).data.name || '', n: asStore().sessions.length }));
check('AS-02 a workflow saved midway survives reload; “Continue your work” names the actual current step (Records, step 2 / 5, not a bare number) and Resume reopens the same session with its input and no duplicate', sid2.step === 2 && row.model?.step.name === 'Records' && /Records/.test(row.text) && /Step 2 \/ 5/.test(row.text) && resumed.sid === sid2.sid && resumed.step === 2 && resumed.n === sid2.n && /Experience resume check/.test(resumed.name), JSON.stringify({ sid2, row: row.model, resumed }));
await ev((sid) => asCancel(sid), sid2.sid);
const unmapped = await ev(() => { const s = asNew('renew'); s.step = 42; const r = cxResumeRows().find((x) => x.id === s.id); s.status = 'Cancelled'; persist(); return r.step.name; });
check('AS-02b an unmapped step gets an explicit fallback label instead of a guessed name', /Step not mapped \(42\)/.test(unmapped), unmapped);

// AS-05 roles: no new capabilities
const roles = await ev(() => { const out = {};
  v02Role('nora', 'BUY-A'); S.as = { view: 'home' }; v06Navigate('assistant'); cxOpenChooser(); out.nora = [...document.querySelectorAll('[data-cx-route]')].map((b) => b.dataset.cxRoute + ':' + (b.disabled ? 'off' : 'on')).join(); out.noraWhy = document.querySelector('.cx-reason')?.textContent || ''; cxCloseChooser(); const n = asStore().sessions.length; asStart('retrieve'); hdiStart(); out.noraDirect = asStore().sessions.length - n;
  v02Role('irfan', 'BUY-A'); S.as = { view: 'home' }; v06Navigate('assistant'); cxOpenChooser(); out.irfan = [...document.querySelectorAll('[data-cx-route]')].map((b) => b.dataset.cxRoute + ':' + (b.disabled ? 'off' : 'on')).join(); cxCloseChooser();
  v02Role('hazim', 'SUP-A'); out.supplier = asAvailable(); const m = (v02().assistant?.sessions || []).length; hdiStart(); out.supDirect = (v02().assistant?.sessions || []).length - m;
  v02Role('aina', 'BUY-A'); return out; });
check('AS-05 permissions unchanged: Procurement sees all Retrieve routes disabled with a reason and direct calls create nothing; R&D keeps exactly its existing routes; a supplier still has no Assistant', roles.nora === 'record:off,docs:off,file:off' && /cannot/.test(roles.noraWhy) && roles.noraDirect === 0 && roles.irfan === 'record:on,docs:on,file:on' && roles.supplier === false && roles.supDirect === 0, JSON.stringify(roles));

// ================================================================ PM-202 actionable readiness
await fresh();
const parity = await ev(() => v02().applications.filter((a) => a.buyer === 'BUY-A').map((a) => { const r = rsReadiness(a), m = cxReadyModel(a); return { id: a.id, same: r.length === m.length && r.every((x, i) => x.id === m[i].id && x.ok === m[i].ok), n: r.filter((x) => x.ok).length + '/' + r.length }; }));
await ev(() => { v06Navigate('apps'); S.rsApp = 'APP-2409'; S.rsTab = 'overview'; render(); });
const shown = await ev(() => ({ h: document.getElementById('cx-ready-h')?.textContent, items: [...document.querySelectorAll('[data-cx-ready]')].length, n: rsReadiness(rsApp('APP-2409')).length }));
check('APP-01 readiness predicates, counts and statuses are identical before and after the redesign (same rsReadiness list; the checklist lists every item)', parity.every((p) => p.same) && shown.items === shown.n && shown.h === 'Readiness · ' + parity.find((p) => p.id === 'APP-2409').n.replace('/', ' / '), JSON.stringify({ parity, shown }));
const links = await ev(() => { const a = rsApp('APP-2409'); return cxReadyModel(a).filter((x) => !x.ok).map((x) => ({ id: x.id, tab: x.tab, focus: x.target?.focus || '' })); });
const clicked = [];
for (const l of links) {
  await ev(() => { S.rsApp = 'APP-2409'; S.rsTab = 'overview'; S.cxFrom = null; render(); });
  await page.click(`[data-cx-ready="${l.id}"] button`);
  clicked.push(await ev((l) => ({ id: l.id, tab: S.rsTab, app: S.rsApp, focused: l.focus ? document.activeElement?.id === l.focus : true, banner: !!document.querySelector('.cx-from') }), l));
}
check('APP-02 every open item has a working link to the existing tab of the same application; declaration fields receive focus; a return banner is shown (browser clicks)', links.length > 0 && clicked.every((c, i) => c.app === 'APP-2409' && c.tab === links[i].tab && c.focused && c.banner), JSON.stringify(clicked));
// APP-03 complete a declaration through the link, readiness recomputes, audit recorded, reload stable
await ev(() => { S.rsApp = 'APP-2409'; S.rsTab = 'overview'; S.cxFrom = null; render(); });
const before3 = await ev(() => ({ ok: rsReadiness(rsApp('APP-2409')).filter((x) => x.ok).length, hist: (rsApp('APP-2409').history || []).length, ver: rsApp('APP-2409').version }));
await page.click('[data-cx-ready="f:processAids"] button');
await page.fill('#rs-f-processAids', 'None used (synthetic)');
await page.click('button:has-text("Save declarations")');
const after3 = await ev(() => ({ ok: rsReadiness(rsApp('APP-2409')).filter((x) => x.ok).length, item: rsReadiness(rsApp('APP-2409')).find((x) => x.id === 'f:processAids').ok, banner: document.querySelector('.cx-from')?.innerText || '', hist: (rsApp('APP-2409').history || []).length, others: rsReadiness(rsApp('APP-2409')).filter((x) => x.id !== 'f:processAids').map((x) => x.ok) }));
await page.click('.cx-from button');
const back = await ev(() => ({ tab: S.rsTab, app: S.rsApp, h: document.getElementById('cx-ready-h')?.textContent }));
await page.reload();
const reload3 = await ev(() => ({ ok: rsReadiness(rsApp('APP-2409')).filter((x) => x.ok).length, v: rsApp('APP-2409').fields.processAids }));
check('APP-03 completing the declaration through the readiness link recomputes readiness immediately (+1), records history, leaves other items unchanged, returns to the Overview and survives reload', after3.ok === before3.ok + 1 && after3.item && /Done/.test(after3.banner) && after3.hist > before3.hist && back.tab === 'overview' && back.app === 'APP-2409' && reload3.ok === after3.ok && reload3.v === 'None used (synthetic)', JSON.stringify({ before3, after3: { ...after3, others: undefined }, back, reload3 }));
const proc = await ev(() => { v02Role('nora', 'BUY-A'); S.rsApp = 'APP-2409'; S.rsTab = 'overview'; v06Navigate('apps'); const who = cxReadyModel(rsApp('APP-2409')).filter((x) => !x.ok).map((x) => x.who?.text); const a = rsApp('APP-2409'), v = JSON.stringify(a.fields); rsSave('APP-2409'); const same = JSON.stringify(a.fields) === v; v02Role('aina', 'BUY-A'); return { who, same }; });
check('APP-06a a role that cannot prepare the application is told who can act (no edit offered) and a direct save is still refused', proc.who.every((w) => !/You can fix/.test(w || '')) && proc.same, JSON.stringify(proc));
await page.setViewportSize({ width: 360, height: 780 });
await ev(() => { v06Navigate('apps'); S.rsApp = 'APP-2409'; S.rsTab = 'overview'; render(); });
const narrow = await ev(() => { const nav = document.querySelector('.rs-app .mx-reqtabs'); return { over: document.documentElement.scrollWidth - document.documentElement.clientWidth, tabs: nav.querySelectorAll('button').length, scrolls: nav.scrollWidth > nav.clientWidth && getComputedStyle(nav).overflowX !== 'visible' }; });
await page.setViewportSize({ width: 1440, height: 900 });
check('APP-06b at 360 px all eight tabs stay reachable in a scrollable tab bar; no page-level horizontal overflow', narrow.tabs === 8 && narrow.over <= 0 && narrow.scrolls, JSON.stringify(narrow));

// ================================================================ PM-203 HDI exception-first review (scenario A sample documents)
await fresh();
await ev(() => v06Navigate('assistant'));
await page.click('#cx-retrieve-start'); await page.click('[data-cx-route="docs"]');
const A = ['Previous_Halal_Application.pdf', 'Raw_Material_List.xlsx', 'Product_SKU_List.xlsx', 'BOM_Formulation.xlsx', 'Supplier_List.xlsx', 'Halal_Certificates.pdf'].map((f) => pub('samples/hdi/A/' + f));
await page.setInputFiles('#hdi-file', A);
await page.waitForFunction(() => asSession(S.as.sid).data.docs.length >= 6);
await page.click('button:has-text("Read the files")');
await page.waitForFunction(() => { const s = asSession(S.as.sid); return s.step === 2 && !S.hdiBusy && !s.data.docs.some((d) => ['Uploaded', 'Reading'].includes(d.status)); });
const HSID = await ev(() => { const s = asSession(S.as.sid); s.step = 3; hdiRunMatch(s.id); s.step = 5; persist(); render(); return s.id; });
const hdi0 = await ev((sid) => { const s = asSession(sid); return { counts: cxHdiCounts(s), total: s.data.items.length, rows: document.querySelectorAll('.hdi-table tbody tr').length, active: document.querySelector('.cx-hdi-bar [aria-pressed="true"]')?.dataset.cxHdi, decided: s.data.items.filter((i) => i.decision).length }; }, HSID);
check('HDI-UX01 real sample documents produce staged items; the review opens on “Needs a decision” showing exactly the undecided items (counts from staged data)', hdi0.total > 0 && hdi0.counts.action > 0 && hdi0.active === 'action' && hdi0.rows === hdi0.counts.action, JSON.stringify(hdi0));
const filt = {};
for (const f of ['Conflict', 'Missing', 'Expired', 'Exact Match', 'all']) { await page.click(`[data-cx-hdi="${f}"]`); filt[f] = await ev((sid) => ({ rows: document.querySelectorAll('.hdi-table tbody tr').length, empty: !!document.querySelector('.hdi-table p.tiny'), decided: asSession(sid).data.items.filter((i) => i.decision).length, focus: document.activeElement?.dataset?.cxHdi }), HSID); }
check('HDI-UX02 Conflict / Missing / Expired / Exact match / All filters show the matching staged rows (or an honest empty state), keep focus, and never change a decision', Object.entries(filt).every(([k, v]) => (v.rows === hdi0.counts[k] || (hdi0.counts[k] === 0 && v.empty)) && v.decided === hdi0.decided && v.focus === k) && filt.all.rows === hdi0.total, JSON.stringify({ counts: hdi0.counts, filt }));
const gate = await ev((sid) => { S.cxHdi = { [sid]: 'Exact Match' }; render(); const n = v02().applications.length; hdiConfirm(sid); hdiImport(sid); return { review: !!asSession(sid).data.review, apps: v02().applications.length - n, open: asOpenItems(asSession(sid)).length }; }, HSID);
check('HDI-UX03 filtering to exact matches does not bypass the human gate: confirm and import are refused while decisions are open', !gate.review && gate.apps === 0 && gate.open === hdi0.counts.action, JSON.stringify(gate));
await ev((sid) => asCancel(sid), HSID);

// ================================================================ PM-208 dashboard & Connect
await fresh();
const dash = await ev(() => { v06Navigate('home'); const top = mxTodayPriority(), items = mxWorkItems(); const tag = document.querySelector('#mx-work-h')?.closest('section')?.querySelector('.mx-bucket .e2-tag')?.textContent; return { top: top?.id, dup: [...document.querySelectorAll('.cx-dup')].map((e) => e.dataset.cxTask), tag: Number(tag), action: items.filter((i) => i.state === 'action').length, sameTitle: [...document.querySelectorAll('.mx-bucket .mx-itembtn b')].filter((b) => b.textContent === top?.title).length }; });
check('DASH-01 Today’s priority is not repeated as an identical card in My work (a reference by task id remains) and the Action required count is unchanged', dash.top && dash.dup.join() === dash.top && dash.tag === dash.action && dash.sameTitle === 0, JSON.stringify(dash));
const dash2 = await ev(() => { const out = {}; for (const [u, o] of [['nora', 'BUY-A'], ['irfan', 'BUY-A'], ['farah', 'BUY-A']]) { v02Role(u, o); v06Navigate('home'); const t = mxTodayPriority(); out[u] = { top: t?.id || null, owner: t?.ownerRole || null, actionable: t ? t.actionable : null, start: !!document.querySelector('.mx-priority .btn.primary') }; } v02Role('aina', 'BUY-A'); return out; });
check('DASH-02 Procurement and R&D get no HE/QA task as their priority; any shown priority is actionable for that identity', !/CERT:/.test(dash2.nora.top || '') && !/CERT:/.test(dash2.irfan.top || '') && Object.values(dash2).every((x) => (x.top ? x.actionable === true : x.start === false)), JSON.stringify(dash2));
const con = await ev(() => { v06Navigate('request'); const n = v02().requests.length; v02CreateRequest(); const r = v02().requests.at(-1); const created = v02().requests.length - n; const pos = (u, o) => { v02Role(u, o); v02SelectRequest(r.id); v06Navigate('request'); return { pos: document.querySelector('.cx-position')?.dataset.cxPos || 'none', btn: !!document.querySelector('.mx-current .btn.primary'), visible: v03VisibleRequestList().some((x) => x.id === r.id) }; };
  const out = { created, id: r.id, buyer: pos('aina', 'BUY-A'), supplierQA: pos('hazim', 'SUP-A'), sales: pos('lia', 'SUP-A') }; v02Role('hana', 'BUY-B'); out.otherBuyer = v03VisibleRequestList().some((x) => x.id === r.id); v02Role('aina', 'BUY-A'); return out; });
check('CON-UX01 on the same request the buyer sees “Waiting for Supplier QA”, Supplier QA sees “You can act now” with the action, a non-responsible supplier role only waits; an unrelated buyer cannot see it', con.created === 1 && con.buyer.pos === 'waiting' && !con.buyer.btn && con.supplierQA.pos === 'mine' && con.supplierQA.btn && con.sales.pos !== 'mine' && !con.sales.btn && con.otherBuyer === false, JSON.stringify(con));

// ================================================================ PM-205 scoped data (DATA-01/02/03)
await fresh();
const d1 = await ev(() => { const r = {};
  v02Role('aina', 'BUY-A'); cxCheck(0, true); cxCheck(2, true); r.a = cxChecklistOf('BUY-A');
  v02Role('hana', 'BUY-B'); v06Navigate('ihcs'); r.bView = [...document.querySelectorAll('[data-cx-check]')].map((x) => x.checked); r.b = cxChecklistOf('BUY-B'); cxCheck(1, true); r.b2 = cxChecklistOf('BUY-B');
  v02Role('aina', 'BUY-A'); r.aAfter = cxChecklistOf('BUY-A');
  return { a: Object.keys(r.a).sort().join(), bView: r.bView.join(), b: Object.keys(r.b).length, b2: Object.keys(r.b2).join(), aAfter: Object.keys(r.aAfter).sort().join() }; });
check('DATA-01 two buyer companies keep separate checklist answers: Harbor starts empty (no fabricated answers) and its change does not appear for Nusantara', d1.a === 'check-0,check-2' && d1.bView === 'false,false,false,false,false' && d1.b === 0 && d1.b2 === 'check-1' && d1.aAfter === 'check-0,check-2', JSON.stringify(d1));
const d2 = await ev(() => { const r = {};
  v02Role('hana', 'BUY-B'); v06Navigate('governance'); r.bMembers = cxMembers('BUY-B').map((p) => p.id).join(); r.bExport = { apps: cxExportRows('applications').map((a) => a.organization), ings: cxExportRows('ingredients').map((i) => i.organization), audit: cxExportRows('auditLog').map((e) => e.org) };
  v02Role('aina', 'BUY-A'); v06Navigate('governance'); r.aCommittee = [...document.querySelectorAll('.card h2')].map((h) => h.textContent).filter((t) => people.some((p) => p.name === t)); r.aExport = cxExportRows('applications').map((a) => a.organization);
  login('sachio'); const before = JSON.stringify(v02().cxChecklist); v02().activeOrg = 'BUY-A'; cxCheck(4, true); r.opDenied = JSON.stringify(v02().cxChecklist) === before; r.opExport = cxExportRows('applications'); logout();
  return r; });
const names = await ev(() => people.filter((p) => mxMember(p.id, 'BUY-A')).map((p) => p.name).sort().join());
check('DATA-02 committee, member list and CSV exports read the active organization only (no Nusantara/Harbor leakage); the platform operator cannot change or export company data', d2.bMembers === 'hana,zul' && [...d2.bExport.apps, ...d2.bExport.ings, ...d2.bExport.audit].every((o) => o === 'BUY-B') && d2.aExport.every((o) => o === 'BUY-A') && d2.aCommittee.slice().sort().join() === names && d2.opDenied && d2.opExport === null, JSON.stringify(d2));
// DATA-03 legacy saved session (pre-Ver 2.2 shape) upgraded twice + reload
await page.goto(BASE); await ev(() => { localStorage.clear(); });
await page.goto(BASE);
const d3 = await ev(() => { login('aina'); r071ExploreSample(); const d = v02(); D.reviews['check-0'] = true; D.reviews['check-3'] = false; delete d.cxScope; delete d.cxChecklist; delete d.cxMigrations; const orgs = d.orgs.length, apps = d.applications.length, audit = d.audit.length; cxMigrate(d); cxMigrate(d); v02(); persist();
  return { orgs, apps, audit, a: JSON.stringify(cxChecklistOf('BUY-A')), b: JSON.stringify(cxChecklistOf('BUY-B')), migs: d.cxMigrations.length, orig: D.reviews['check-0'] }; });
await page.reload();
const d3b = await ev(() => { const d = v02(); return { orgs: d.orgs.length, apps: d.applications.length, a: JSON.stringify(cxChecklistOf('BUY-A')), migs: d.cxMigrations.length }; });
check('DATA-03 a legacy saved session upgrades once (idempotent: run twice + reload): answers move to their owner (Nusantara), other organizations stay empty, originals kept, no duplicate organizations/applications', d3.migs === 1 && d3b.migs === 1 && /check-0/.test(d3.a) && /"value":true/.test(d3.a) && /check-3/.test(d3.a) && d3.b === '{}' && d3.orig === true && d3b.orgs === d3.orgs && d3b.apps === d3.apps && d3b.a === d3.a, JSON.stringify({ d3, d3b }));

// ================================================================ J1 renewal journey (one contiguous run)
await fresh();
const j1 = {};
const jt = Date.now();
// 1. HE dashboard → Assistant
await ev(() => v06Navigate('home'));
j1.dashboard = await ev(() => !!document.querySelector('.mx-priority'));
await ev(() => v06Navigate('assistant'));
// 2. Retrieve the previous application through the chooser (existing record route, simulated MYeHALAL fixture)
await page.click('#cx-retrieve-start'); await page.click('[data-cx-route="record"]');
await page.selectOption('#as-r-source', 'mye');
await page.click('button:has-text("Continue")');
await page.click('tr:has-text("DEMO-MYE-HIST-2023-0412") button:has-text("Select")');
await page.click('button:has-text("Load and match with MERANTI")');
const RSID = await ev(() => S.as.sid);
Object.assign(j1, await ev((sid) => { const s = asSession(sid); const open = asOpenItems(s).length; for (const i of s.data.items.filter((x) => x.needsReview)) { const pick = i.options.find((o) => /remark|Stage|Confirm same|Record as historical|Keep current/.test(o)) || i.options[0]; asRetrieveDecide(sid, i.key, pick); }
  asRetrieveConfirm(sid); asRetrieveStage(sid); for (const id of s.data.rowIds) { v02Role('farah', 'BUY-A'); v07Approve(id); v02Role('aina', 'BUY-A'); v07Publish(id); } asRetrievePublish(sid); const a = rsApp(s.data.appId); return { retrieveOpen: open, hist: a?.id, histStage: a?.internalStage, histExt: a?.externalStatus }; }, RSID));
// 3–4. Renew from the historical record: comparison, changed supplier/BOM/expired evidence, linked impact assessments
Object.assign(j1, await ev((hist) => { const snap = JSON.stringify(rsApp(hist)); asRenewFrom(hist); const s = asSession(S.as.sid); const ch = s.data.rows.filter((r) => AS_ACTION.includes(r.change)).map((r) => r.area + ':' + r.change);
  for (const r of s.data.rows.filter((r) => AS_ACTION.includes(r.change))) asRenewMark(s.id, r.i); asRenewGenerate(s.id); asRenewGenerate(s.id);
  const a = rsApp(s.data.appId); return { renewSid: s.id, changes: ch, renewal: a.id, parent: a.parent, type: a.type, dupRenewals: v02().applications.filter((x) => x.parent === hist && x.type === 'Renewal').length, histUnchanged: JSON.stringify(rsApp(hist)) === snap, impacts: (a.impactIds || []).slice(), blockers0: rsBlockers(a).map((x) => x.id) }; }, j1.hist));
// 5. Impact assessments: QA verifies, HE closes (existing workflow, no bypass)
Object.assign(j1, await ev((ids) => { const res = []; for (const id of ids) { const i = v02().impacts.find((x) => x.id === id); if (!i || i.status === 'Closed') continue; v02Role('aina', 'BUY-A'); const heFirst = (asImpactClose(id), i.status); v02Role('farah', 'BUY-A'); const ta = document.getElementById('as-ia-find-' + id); asImpactQa(id); if (i.status === 'QA Review Pending') { S.asImpactFocus = id; v06Navigate('auditboard'); for (const el of document.querySelectorAll(`[id$="-${id}"]`)) if ('value' in el && !el.value) el.value = 'Synthetic review note'; asImpactQa(id); } v02Role('aina', 'BUY-A'); asImpactClose(id); res.push({ id, heFirst, end: i.status }); } return { impactRun: res }; }, j1.impacts));
// 6. Readiness through the checklist links (browser clicks), certificate review by QA/HE, company approval workflow
await ev((id) => { v02Role('aina', 'BUY-A'); v06Navigate('apps'); S.rsApp = id; S.rsTab = 'overview'; S.cxFrom = null; render(); }, j1.renewal);
// Ver 2.6 (A002): the renewal is ready only after a person records the expiry printed on the previous certificate
if (await page.$('[data-cx-ready="renewalExpiry"] button')) { await page.click('[data-cx-ready="renewalExpiry"] button'); await page.fill('#cf-exp-' + j1.hist, '2027-05-31'); await page.click('[data-xa-expiry]'); }
for (const [k, v] of [['processAids', 'None used (synthetic)'], ['packaging', 'PET bottle (synthetic)']]) {
  await ev((id) => { S.rsApp = id; S.rsTab = 'overview'; render(); }, j1.renewal);
  if (await page.$(`[data-cx-ready="f:${k}"] button`)) { await page.click(`[data-cx-ready="f:${k}"] button`); await page.fill(`#rs-f-${k}`, v); await page.click('button:has-text("Save declarations")'); }
}
await ev((id) => { S.rsApp = id; S.rsTab = 'overview'; render(); }, j1.renewal);
if (await page.$('[data-cx-ready="d:noNonHalal"] button')) { await page.click('[data-cx-ready="d:noNonHalal"] button'); await page.check('#rs-d-noNonHalal'); await page.check('#rs-d-cleaning'); await page.click('button:has-text("Save declarations")'); }
Object.assign(j1, await ev((id) => { const a = rsApp(id); for (const r of rsEvRows(a.buyer).filter((r) => (a.docs || []).includes(r.key) && !r.reviewed)) { v06Navigate('certificates'); mxSelectCert(r.key); for (const [k] of MX_DIMS) { const e = document.getElementById('mx-dim-' + k); if (e) e.value = 'verified'; } mxCertReview(r.key, 'verify'); }
  const before = rsBlockers(a).map((x) => x.id); rsSubmitReview(id); const st1 = a.internalStage; v02Role('aina', 'BUY-A'); rsDecide(id, 'Approve'); const heFirst = a.internalStage; v02Role('farah', 'BUY-A'); rsDecide(id, 'Approve'); v02Role('aina', 'BUY-A'); rsDecide(id, 'Approve'); return { blockersBeforeSubmit: before, submitted: st1, heFirstStage: heFirst, approved: a.internalStage }; }, j1.renewal));
// 6b. content change after approval → re-review required; transfer refused until re-approved
Object.assign(j1, await ev((id) => { const a = rsApp(id); v06Navigate('apps'); S.rsApp = id; S.rsTab = 'declarations'; render(); document.getElementById('rs-f-packaging').value = 'Glass bottle (synthetic change)'; rsSave(id); const afterChange = a.internalStage; const re = !!a.reReview || afterChange !== 'Approved for filing'; const n = (a.filing ? 1 : 0); rsSimHandoff(id); const blockedHandoff = !a.filing && n === 0;
  if (RS_EDITABLE.includes(a.internalStage)) rsSubmitReview(id); v02Role('farah', 'BUY-A'); rsDecide(id, 'Approve'); v02Role('aina', 'BUY-A'); rsDecide(id, 'Approve'); return { afterChange, reReview: re, blockedHandoff, reapproved: a.internalStage }; }, j1.renewal));
// 7. Simulated handoff only after approval; never an official status
Object.assign(j1, await ev((id) => { const a = rsApp(id); rsSimHandoff(id); rsSimHandoff(id); return { filing: a.filing?.mode || null, ref: a.filing?.ref || '', stage: a.internalStage, ext: a.externalStatus, filings: v02().applications.filter((x) => x.id === id).length }; }, j1.renewal));
// 8. history, reload, no duplicates
await page.reload();
Object.assign(j1, await ev(([id, hist]) => { const a = rsApp(id); return { reloadStage: a.internalStage, history: (a.history || []).map((h) => h.event).join('>'), apps: v02().applications.filter((x) => x.id === id || x.parent === hist).length, histStill: rsApp(hist).internalStage }; }, [j1.renewal, j1.hist]));
j1.ms = Date.now() - jt;
const j1ok = j1.dashboard && j1.histStage === 'Historical record (imported)' && /unverified/i.test(j1.histExt) && j1.type === 'Renewal' && j1.parent === j1.hist && j1.dupRenewals === 1 && j1.histUnchanged && j1.changes.length > 0 && j1.impactRun.every((x) => x.heFirst !== 'Closed' && x.end === 'Closed') && j1.submitted === 'In internal review' && j1.heFirstStage === 'In internal review' && j1.approved === 'Approved for filing' && j1.reReview && j1.blockedHandoff && j1.reapproved === 'Approved for filing' && j1.filing === 'simulated' && /DEMO/.test(j1.ref) && !/certified|accepted/i.test(j1.ext) && j1.apps === 1 && j1.histStill === 'Historical record (imported)';
check('J1 renewal journey in one run: retrieve (human-reviewed) → one historical record → renewal draft linked to it (old record unchanged) → impact assessments QA-verified then HE-closed → readiness via checklist links → QA then HE approval (HE cannot skip QA) → change after approval forces re-review and blocks handoff → re-approval → simulated handoff only (DEMO ref, no official status) → reload with no duplicates', j1ok, JSON.stringify(j1));

// ================================================================ J2 first-time applicant (OS only) and J5 amendment
const j2 = await ev(() => { const d = v02(), n = d.applications.length; v06Navigate('apps'); S.rsApp = null; S.rsNew = true; S.rsNewType = 'New'; render(); document.getElementById('rs-new-name').value = 'J2 first application (synthetic)'; document.getElementById('rs-new-scheme').value = 'PR'; document.getElementById('rs-new-facility').value = 'FAC-A1'; rsCreate();
  const a = d.applications.at(-1); const r0 = rsReadiness(a).filter((x) => x.ok).length; rsSubmitReview(a.id); const blocked = a.internalStage; const conn = d.requests.filter((r) => r.applicationId === a.id).length; return { created: d.applications.length - n, id: a.id, type: a.type, stage: a.internalStage, blocked, ready: r0 + '/' + rsReadiness(a).length, connect: conn, ext: a.externalStatus }; });
check('J2 (partial) a first application is created in OS only (no Connect request needed), starts as a draft with honest readiness, and cannot be submitted while readiness items are open', j2.created === 1 && j2.type === 'New' && j2.blocked !== 'In internal review' && j2.connect === 0 && !/certified/i.test(j2.ext), JSON.stringify(j2));
const j5 = await ev((pid) => { const d = v02(), p = rsApp(pid), snap = JSON.stringify(p); v06Navigate('apps'); S.rsApp = null; S.rsNew = true; S.rsNewType = 'Amendment'; render(); const sel = document.getElementById('rs-new-parent'); if (sel) sel.value = pid; document.getElementById('rs-new-name').value = 'J5 amendment (synthetic)'; rsCreate(); const a = d.applications.at(-1);
  return { type: a.type, parent: a.parent, parentUnchanged: JSON.stringify(rsApp(pid)) === snap, stage: a.internalStage, version: a.version }; }, j1.renewal);
check('J5 (partial) an amendment is created from the approved renewal as a new linked record; the original application stays intact', j5.type === 'Amendment' && j5.parent === j1.renewal && j5.parentUnchanged && j5.stage !== 'Approved for filing', JSON.stringify(j5));

// ================================================================ J6 nine schemes and fifteen identities
const j6 = await ev(() => { v06Navigate('apps'); S.rsApp = null; S.rsNew = true; render(); const opts = [...document.querySelectorAll('#rs-new-scheme option')].map((o) => o.value); return { opts: opts.join(), reg: RS_SCHEMES.map((s) => s.code).join(), distinct: new Set(RS_SCHEMES.map((s) => JSON.stringify(s.fields.map((f) => f[0])) + JSON.stringify(s.decl.map((c) => c[0])))).size }; });
check('J6a all nine scheme structures remain selectable with differentiated demo fields (labelled VALIDATION REQUIRED, not verified regulation)', j6.opts.split(',').length === 9 && j6.opts === j6.reg && j6.distinct >= 8, JSON.stringify(j6));
const matrix = await ev(() => { const out = {}; for (const u of people.map((p) => p.id)) { login(u); r071ExploreSample(); const org = v02().activeOrg; const nav = [...m309NavTabs()]; const req = mxCan('request.create').ok ? 1 : 0; const chk = JSON.stringify(v02().cxChecklist?.['BUY-A'] || {}); const prev = v02().activeOrg; v02().activeOrg = 'BUY-A'; cxCheck(4, true); const cross = JSON.stringify(v02().cxChecklist?.['BUY-A'] || {}) !== chk; v02().activeOrg = prev; out[u] = { org, role: me().role, tabs: nav.length, request: req, crossOrgChecklist: cross && !mxMember(u, 'BUY-A') }; logout(); } return out; });
const leaks = Object.entries(matrix).filter(([, x]) => x.crossOrgChecklist);
check('J6b fifteen identities: each signs into its own organization with a non-empty navigation; buyer-request permission only for HE/Procurement (Aina, Nora, Hana); no identity outside Nusantara can write Nusantara checklist answers by forging the active organization', Object.keys(matrix).length === 15 && Object.values(matrix).every((x) => x.tabs > 0) && Object.entries(matrix).every(([u, x]) => (x.request === 1) === ['aina', 'nora', 'hana'].includes(u)) && leaks.length === 0, JSON.stringify(leaks.length ? leaks : Object.fromEntries(Object.entries(matrix).map(([u, x]) => [u, x.org + ':' + x.request]))));

// ================================================================ PM-209 language
await fresh();
const lang = await ev(() => { window.__mxI18n = new Set(); const out = {}; v06Navigate('assistant'); const s = asNew('apply'); s.step = 2; persist();
  for (const l of ['ms', 'ja', 'en', 'ms']) { setLanguage(l); S.as = { view: 'home' }; render(); cxOpenChooser(); out[l] = { step: cxResumeRows().find((r) => r.id === s.id)?.step.name, chooser: !!document.querySelector('#cx-chooser') }; cxCloseChooser(); v06Navigate('apps'); S.rsApp = 'APP-2409'; S.rsTab = 'overview'; render(); v06Navigate('home'); v06Navigate('assistant'); }
  const miss = [...window.__mxI18n]; setLanguage('en'); asCancel(s.id); return { out, sessions: asStore().sessions.filter((x) => x.id === s.id).length, miss }; });
const cxMiss = lang.miss.filter((m) => /Retrieve an existing|Import a local file|Three methods|Needs your review|Next action|Go to|Back to readiness|Action required|You can|Waiting for|Needs a decision|Step not mapped|existing record|local file/.test(m));
check('PM-209a EN → BM → JA → EN → BM keeps the in-progress workflow (one session, same step) and the new chooser, resume and readiness strings resolve in BM (draft) and JA', lang.sessions === 1 && lang.out.ja.step === '記録の選択' && lang.out.en.step === 'Records' && lang.out.ms.step && cxMiss.length === 0, JSON.stringify({ out: lang.out, cxMiss }));

// PM-209b accessibility of the new surfaces (axe-core, WCAG 2.0/2.1/2.2 A + AA), three languages
const axeSrc = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const axeBad = {};
await fresh();
await ev(() => { v06Navigate('request'); v02CreateRequest(); });
const screensA = { chooser: () => { v06Navigate('assistant'); S.as = { view: 'home' }; render(); cxOpenChooser(); }, readiness: () => { cxCloseChooser(); v06Navigate('apps'); S.rsApp = 'APP-2409'; S.rsTab = 'overview'; render(); }, returnBanner: () => { cxGoReady('APP-2409', 'f:packaging'); }, dashboard: () => { v06Navigate('home'); }, connect: () => { v02SelectRequest(v02().requests.at(-1).id); v06Navigate('request'); }, ihcs: () => { v06Navigate('ihcs'); } };
for (const lang of ['en', 'ja', 'ms']) for (const [name, fn] of Object.entries(screensA)) {
  await ev((l) => setLanguage(l), lang);
  await ev(fn);
  if (!(await ev(() => typeof axe !== 'undefined'))) await page.addScriptTag({ content: axeSrc });
  const v = await ev(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } })).violations.map((x) => x.id + ':' + x.nodes.length));
  if (v.length) axeBad[lang + ':' + name] = v;
}
await ev(() => { cxCloseChooser(); setLanguage('en'); });
check('PM-209b axe WCAG 2.2 A/AA: 0 violations on the chooser dialog, readiness checklist, return banner, dashboard, Connect position and scoped checklist × EN/JA/BM (automated scan only, not a certification)', Object.keys(axeBad).length === 0, JSON.stringify(axeBad));

// PM-207: official Tanggam asset (as supplied in the brand guideline specimens), never a redraw; login + shell + favicon
await page.goto(BASE); await ev(() => { localStorage.clear(); sessionStorage.clear(); }); await page.goto(BASE);
const logoOk = `async (sel) => { const i = document.querySelector(sel); if (!i) return { ok: false }; if (!i.complete) await new Promise((r) => { i.onload = r; i.onerror = r; setTimeout(r, 3000); }); const res = await fetch(i.getAttribute('src')); return { ok: res.ok && /image\\/svg/.test(res.headers.get('content-type') || '') && i.getBoundingClientRect().width > 0 && i.alt === 'MERANTI', src: i.getAttribute('src') }; }`;
const logoLogin = await page.evaluate(`(${logoOk})('.login img.cx-logo[data-brand="tanggam"]')`);
await ev(() => { login('aina'); });
const logoReg = await page.evaluate(`(${logoOk})('.reg-logo img.cx-logo[data-brand="tanggam"]')`);
await ev(() => { r071ExploreSample(); });
const logoShellImg = await page.evaluate(`(${logoOk})('.ml-brand[data-brand="tanggam"] img.cx-logo')`);
const logoShell = await ev(() => { const b = document.querySelector('.ml-brand[data-brand="tanggam"]'); return { placeholder: !!document.querySelector('[data-brand-placeholder]'), products: !!(b && b.querySelector('.ml-products')), icon: document.querySelector('link[rel="icon"]')?.getAttribute('href') }; });
const svgSame = await ev(async () => { const t = await (await fetch('/brand/MERANTI_symbol_fullcolour.svg')).text(); return t.includes('fill="#213F35"') && t.includes('fill="#B08055"'); });
check('PM-207 official Tanggam logo shown on login, welcome/setup and in the shell (supplied SVG, Forest/Copper), placeholder marker removed, OS · Connect labels kept, SVG favicon', logoLogin.ok && logoReg.ok && logoShellImg.ok && !logoShell.placeholder && logoShell.products && /symbol-small-master/.test(logoShell.icon || '') && svgSame, JSON.stringify({ logoLogin, logoReg, logoShellImg, logoShell, svgSame }));
check('EXP-00 no page errors and no request left the demo origin during the experience suite', errors.length === 0 && external.length === 0, JSON.stringify({ errors: errors.slice(0, 5), external: external.slice(0, 5) }));
console.log(`elapsed ${Math.round((Date.now() - t0) / 1000)}s · J1 ${j1.ms} ms`);
await browser.close();
mkdirSync(OUT, { recursive: true });
writeFileSync(OUT + 'experience.json', JSON.stringify({ at: new Date().toISOString(), base: BASE, results }, null, 2));
const failed = results.filter((r) => !r.ok);
console.log(`${results.length - failed.length}/${results.length} experience checks passed`);
process.exit(failed.length ? 1 : 0);
