// MERANTI platform Ver 2.3 completion acceptance, AT-01 to AT-30 (client journeys are in journeys.e2e.mjs).
// UI checks click and type. Checks marked (direct call) invoke a domain function on purpose, to prove that the guard is in
// the function and not only in the hidden button. Synthetic data; browser simulation, not server-side security.
// Usage: BASE=http://localhost:8096/ node tests/completion.e2e.mjs     BROWSER=firefox|webkit
import { openUi, BASE, BROWSER } from './lib/ui.mjs';
import * as S from './lib/steps.mjs';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const only = process.argv.slice(2), results = []; let G = '';
const check = (id, ok, got = '') => { results.push({ group: G, name: id, ok: !!ok, got: String(got).slice(0, 400) }); console.log(`${ok ? 'PASS' : 'FAIL'} ${id}${ok ? '' : ' — ' + String(got).slice(0, 400)}`); };
const group = async (id, fn, opts) => { if (only.length && !only.includes(id)) return; G = id; const u = await openUi(opts), out = []; u.page.on('request', (r) => { const x = new URL(r.url()); if (!['data:', 'blob:'].includes(x.protocol) && x.host !== new URL(BASE).host) out.push(r.url()); }); try { await fn(u, u.page); } catch (e) { check(id + ' completed without an interruption', false, e.message.split('\n').slice(0, 3).join(' ')); if (process.env.DEBUG) await u.dump(id); } check(id + ' no page error and no request to another host', !u.errors.length && !out.length, u.errors.concat(out).join(' | ')); await u.browser.close(); };
const samples = ['Previous_Halal_Application.pdf', 'Raw_Material_List.xlsx', 'Product_SKU_List.xlsx', 'BOM_Formulation.xlsx', 'Supplier_List.xlsx', 'Halal_Certificates.pdf'].map((f) => fileURLToPath(new URL('../public/samples/hdi/A/' + f, import.meta.url)));
const overflow = (u) => u.ev(() => document.documentElement.scrollWidth - innerWidth);

await group('ASSISTANT', async (u, p) => {
  await u.signIn('aina'); await S.openApp(u, 'APP-2409', 'Declarations'); await S.appTab(u, 'Overview');
  check('AT-01 the application offers Assistant actions', (await p.locator('[data-cf-assist]').count()) > 0, await p.locator('[data-cf-assist]').count());
  const neg = await u.ev(() => { const n = asStore().sessions.length, a = cfAssist('connector', 'APP-B11', 'apps'), b = cfAssist('renew', 'APP-NOPE', 'apps'), c = cfAssist('renew', 'APP-2409', 'apps'); return { a: !!a, b: !!b, c: !!c, n: asStore().sessions.length - n }; }); check('AT-01 foreign, unknown and not-filed applications are refused without creating a workflow (direct call)', !neg.a && !neg.b && !neg.c && neg.n === 0, JSON.stringify(neg));
  await u.as('nora'); const pr = await u.ev(() => { const n = asStore().sessions.length; cfAssist('sync', '', 'home'); return asStore().sessions.length - n; }); check('AT-01 an ineligible role gets no workflow (direct call)', pr === 0);
  await u.as('hazim'); check('AT-01 suppliers have no Assistant', await u.ev(() => !v06AllowedTab('assistant')));
});

await group('HDI', async (u, p) => {
  await u.signIn('aina'); await u.nav('AI Assistant', 'MERANTI Assistant'); await p.click('#cx-retrieve-start'); await p.click('[data-cx-route="docs"]'); await p.setInputFiles('#hdi-file', samples); await p.waitForFunction(() => asSession(S.as.sid).data.docs.length >= 6); await u.btn('Read the files');
  await p.waitForFunction(() => { const s = asSession(S.as.sid); return s.step === 2 && !S.hdiBusy && !s.data.docs.some((d) => ['Uploaded', 'Reading'].includes(d.status)); });
  for (let i = 0; i < 6 && !(await p.locator('.cf-hdi').count()); i++) { const n = p.locator('main button.primary:visible:not([disabled])').last(); if (!(await n.count())) break; await n.click(); await p.waitForTimeout(150); }
  for (let i = 0; i < 6 && await u.has('Continue to human review'); i++) await u.btn('Continue to human review');
  const info = await u.ev(() => { const s = asSession(S.as.sid); return { sid: s.id, items: s.data.items.length, open: asOpenItems(s).length }; });
  check('AT-02 review workspace shows list and detail side by side', await p.locator('.cf-hdi-list').isVisible() && await p.locator('.cf-hdi-detail').isVisible()); await p.click('[data-cx-hdi="all"]'); check('AT-02 list and count agree', (await p.locator('[data-cf-item]').count()) === info.items, info.items);
  await p.click('[data-cx-hdi="action"]'); check('AT-02 only open decisions are listed', (await p.locator('[data-cf-item]').count()) === info.open, info.open); const src = await p.locator('.cf-hdi-prov').innerText(); check('AT-02 the detail names the source or says that none is recorded', src.length > 12, src);
  await p.locator('input[name="cf-hdi-opt"]').first().check(); await p.locator('[data-cf-item]').nth(1).click(); check('AT-02 an unsaved decision asks before leaving', await p.locator('[data-cf-ask]').isVisible());
  check('AT-02 review cannot be confirmed with an open decision (direct call)', await u.ev((x) => { hdiConfirm(x); return !asSession(x).data.review; }, info.sid)); await p.locator('[data-cf-ask] button').first().click(); const after = await u.ev((x) => asOpenItems(asSession(x)).length, info.sid); check('AT-02 saving decides exactly one record', after === info.open - 1, after);
  const sel = await u.ev((x) => asSession(x).data.uiSel, info.sid); await u.reload(); if (!(await p.locator('.cf-hdi').count())) await u.btn('Resume'); check('AT-02 decisions and the selected record survive a reload', await u.ev((x) => asOpenItems(asSession(x)).length, info.sid) === after && (await p.locator('[data-cf-item][aria-current="true"]').getAttribute('data-cf-item')) === sel);
  for (let i = 0; i < 60 && (await u.ev((x) => asOpenItems(asSession(x)).length, info.sid)) > 0; i++) { await p.locator('input[name="cf-hdi-opt"]').first().check(); await p.click('#cf-hdi-save'); }
  check('AT-02 every record is decided by a person', await u.ev((x) => asOpenItems(asSession(x)).length, info.sid) === 0); const n0 = await u.ev(() => [v02().applications.length, v02().ingredients.length]); await u.btn(/^Confirm/); if (process.env.DEBUG) await u.dump('confirm');
  // AT-23: a failure in the middle of the import leaves nothing behind, and the retry imports once
  const f = await u.ev((x) => { const keep = v02Audit; let hit = 0; v02Audit = function (e, ...r) { if (/IMPORT|APPLICATION|RECORD/.test(String(e)) && !hit++) throw new Error('injected'); return keep(e, ...r); }; try { hdiImport(x); } catch (e) { /* injected */ } v02Audit = keep; return [hit, v02().applications.length, v02().ingredients.length]; }, info.sid);
  check('AT-23 an import that fails in the middle is rolled back (fault injected)', f[0] > 0 && f[1] === n0[0] && f[2] === n0[1], JSON.stringify([f, n0]));
  if (await u.has(/^Import|Create/)) await u.btn(/^Import|Create/); const n1 = await u.ev(() => v02().applications.length); await u.ev((x) => hdiImport(x), info.sid); check('AT-02 the import creates one historical application and a repeat creates none', n1 === n0[0] + 1 && await u.ev(() => v02().applications.length) === n1, JSON.stringify([n0, n1]));
});

await group('READY', async (u, p) => {
  await u.signIn('aina'); await S.openApp(u, 'APP-2409', 'Overview'); const list = await p.locator('[data-cx-ready] button').count(); check('AT-03 each open item has an action', list > 0, list);
  const r0 = await u.ev(() => rsReadiness(rsApp('APP-2409')).map((r) => r.id + r.ok)); await p.click('[data-cx-ready="f:packaging"] button'); await p.waitForFunction(() => document.activeElement?.id === 'rs-f-packaging'); await p.fill('#rs-f-packaging', 'Food grade film'); await u.btn('Save declarations'); const r1 = await u.ev(() => rsReadiness(rsApp('APP-2409')).map((r) => r.id + r.ok)); check('AT-03 only the edited item changes', r0.filter((x, i) => x !== r1[i]).join() === 'f:packagingfalse', JSON.stringify(r0.filter((x, i) => x !== r1[i])));
  await S.appTab(u, 'Evidence'); await S.setBox(u, '[data-ev-key="PRD:SP-101"]'); await p.locator('[data-cf-evreq]').first().click(); await u.btn('Create Buyer Request'); const rq = await S.newestRequest(u), n = await u.ev(() => v02().requests.length); await S.openApp(u, 'APP-2409', 'Evidence'); await p.locator('[data-cf-evreq]').first().click(); check('AT-04 asking again opens the existing request', await u.ev(() => [v02().requests.length, v02().selectedRequest]).then((x) => x[0] === n && x[1] === rq));
  check('AT-04 delivery is not acceptance: readiness stays open until the review', (await S.app(u, 'APP-2409')).open.includes('evidence') || (await S.app(u, 'APP-2409')).open.includes('evidenceReviewed'));
});

await group('SCOPE', async (u, p) => {
  await u.signIn('aina'); const pre = await u.ev(() => { const d = v02(); const a = JSON.stringify(d); cfMigrate(d); cfMigrate(d); return a === JSON.stringify(d); }); check('AT-08 the migration is idempotent (direct call)', pre);
  const q = await u.ev(() => { const d = v02(), n = d.applications.length; delete d.cfScope; D.tenancy.facilities = (D.tenancy.facilities || []).concat({ id: 'FAC-LOST', name: 'No owner' }); cfMigrate(d); const out = { q: d.cfQuarantine.some((x) => x.id === 'FAC-LOST'), used: rsFacilities('BUY-A').concat(rsFacilities('BUY-B')).some((f) => f.id === 'FAC-LOST'), same: d.applications.length === n }; D.tenancy.facilities.pop(); return out; }); check('AT-08 a facility without an owner is quarantined, never given to the signed-in company (direct call)', q.q && !q.used && q.same, JSON.stringify(q));
  await u.nav('Halal Operations', 'Training'); await u.fill('rs-tr-title', 'Private to Nusantara'); await u.fill('rs-tr-person', 'Team A'); await u.fill('rs-tr-expiry', '2027-12-31'); await u.btn('Add record'); await u.as('hana'); await u.nav('Halal Operations', 'Training'); check('AT-08 a record of one company is not listed in another', !(await u.sees('Private to Nusantara')));
  check('AT-08 another company cannot verify it (direct call)', await u.ev(() => { const t = (D.training || []).find((x) => JSON.stringify(x).includes('Private to Nusantara')) || {}; const k = JSON.stringify(t); if (typeof rsVerifyTraining === 'function') rsVerifyTraining(t.id); if (typeof verifyTraining === 'function') verifyTraining(t.id); return JSON.stringify(t) === k; }));
  await u.nav('Home', 'Notifications & activity'); check('AT-09 the activity view of Harbor shows nothing of Nusantara', !/APP-2409|APP-2410|Private to Nusantara/.test(await u.text()));
  const csv = await u.ev(() => { const got = []; const mk = URL.createObjectURL; URL.createObjectURL = (b) => { got.push(b); return mk.call(URL, b); }; try { exportCsv('auditLog'); } catch { /* refused */ } URL.createObjectURL = mk; return Promise.all(got.map((b) => b.text())).then((t) => t.join('\n')); }); check('AT-09 the activity CSV holds only rows of the active company', !/APP-2409|APP-2410|Private to Nusantara|Nusantara/.test(csv), csv.slice(0, 300));
});

await group('KPI', async (u, p) => {
  for (const who of ['aina', 'hana', 'siti']) {
    if (who === 'aina') await u.signIn(who); else await u.as(who); await u.nav('Home', /siti/.test(who) ? 'My dashboard' : 'My dashboard'); const n = await p.locator('.mx-kpi').count(), bad = [];
    for (let i = 0; i < n; i++) { await u.nav('Home', 'My dashboard'); const k = p.locator('.mx-kpi').nth(i), label = (await k.innerText()).replace(/\n/g, ' '), v = +(await k.locator('.e2-kpi').innerText()); await k.click(); const seen = await u.ev(() => { const c = document.querySelector('[data-cf-reqcount],[data-cf-capacount]'); if (c) return +c.textContent.match(/\d+/)[0]; const rows = [...document.querySelectorAll('main table')][0]?.querySelectorAll('tbody tr'); return rows ? [...rows].filter((r) => r.querySelectorAll('td').length > 1).length : 0; }); if (seen !== v) bad.push(`${label} list=${seen}`); }
    check(`AT-12 ${who}: every dashboard number equals its list (${n} cards)`, n > 0 && !bad.length, bad.join(' ; '));
  }
  await u.as('aina'); await u.nav('Home', 'My dashboard'); const t = await u.ev(() => mxTodayPriority()?.title); check('AT-11 the priority is shown once', !t || (await p.locator('.mx-bucket .mx-itembtn b', { hasText: t }).count()) === 0); await u.nav('Halal Operations', 'Renewals'); check('AT-13 supplier certificates are not presented as renewable applications', !(await p.locator('#cf-renewals table').count()) || !(await p.locator('#cf-renewals [data-cf-renew^="SP-"]').count()));
});

await group('ROLES', async (u, p) => {
  await u.signIn('aina'); const roster = await u.ev(() => people.filter((x) => mxT().memberships.some((m) => m.userId === x.id && m.status === 'active') || x.id === 'sachio').map((x) => x.id)); check('AT-15 fifteen demo identities', roster.length === 15, roster.join());
  const seen = {}; for (const id of roster) { await u.as(id); seen[id] = await u.ev(() => { const tabs = [...document.querySelectorAll('aside button[onclick*="Navigate"],aside button[data-tab]')].length, cur = v02().activeOrg; const n = JSON.stringify(v02().applications.map((a) => [a.id, a.internalStage, a.version])), dn = v02().deliveries.length, gn = v02().grants.length; const own = v02().applications.some((a) => a.buyer === cur); for (const a of v02().applications.filter((x) => x.buyer !== cur)) { try { rsSubmitReview(a.id); rsDecide(a.id, 'Approve'); rsSimHandoff(a.id); rsLink(a.id, 'sku', 'SKU-A02', true); } catch { /* refused */ } } return { org: cur, h1: document.querySelector('h1')?.innerText || '', same: n === JSON.stringify(v02().applications.map((a) => [a.id, a.internalStage, a.version])) && dn === v02().deliveries.length && gn === v02().grants.length, own, tabs }; }); }
  check('AT-15 each identity opens its own home', roster.every((r) => seen[r].h1), JSON.stringify(seen)); check('AT-21 no identity can submit, approve, hand off or link in an application of another company (direct call)', roster.every((r) => seen[r].same), JSON.stringify(seen));
  await u.as('irfan'); check('AT-21 R&D cannot approve or file (direct call)', await u.ev(() => { const k = JSON.stringify(rsApp('APP-2409').round || null) + rsApp('APP-2409').internalStage; rsDecide('APP-2409', 'Approve'); rsRecordFiling('APP-2409'); return k === JSON.stringify(rsApp('APP-2409').round || null) + rsApp('APP-2409').internalStage; }));
  check('AT-21 unknown actions are denied', await u.ev(() => !mxCan('no.such.action').ok && !mxCan(undefined).ok));
  await u.as('lia'); check('AT-21 Supplier Sales cannot register evidence, renew a certificate or notify a change (direct call)', await u.ev(() => { const k = JSON.stringify([v02().products, v02().changeNotices]); cfAddProduct(); cfRenewCert('SP-101'); cfSendNotice(); return k === JSON.stringify([v02().products, v02().changeNotices]); }));
  await u.as('sachio'); check('AT-15 the platform operator cannot act for a company (direct call)', await u.ev(() => { const k = v02().requests.length + v02().ingredients.length; cfAddMaterial(); cfAddBom(); cfRequest('SP-101'); return k === v02().requests.length + v02().ingredients.length; }));
});

await group('LOCALE', async (u, p) => {
  await u.signIn('aina'); await S.openApp(u, 'APP-2409', 'Declarations'); await p.fill('#rs-f-packaging', 'typed before switching'); await u.btn('Save declarations'); const before = await u.ev(() => JSON.stringify([S.rsApp, S.rsTab, v02().applications.map((a) => a.version), v02().audit.length]));
  const miss = {}; for (const lang of ['ja', 'ms', 'en']) { await u.ev((l) => setLanguage(l), lang); if (lang !== 'en') for (const tab of ['home', 'apps', 'request', 'certificates', 'auditboard', 'renewals', 'assistant', 'records']) { const left = await u.ev((t) => { v06Navigate(t); const en = ['Add supplier and ingredient', 'Add product / BOM line', 'Applications you can renew', 'Supplier certificates to renew', 'Open CAPA and impact reviews', 'Supplier change notices', 'Start Retrieve', 'New application', 'Create Buyer Request']; const x = document.querySelector('main').innerText; return en.filter((e) => x.includes(e)); }, tab); if (left.length) miss[lang + ':' + tab] = left; } }
  check('AT-17 the new screens are translated in Japanese and Malay', !Object.keys(miss).length, JSON.stringify(miss)); await u.ev(() => v06Navigate('apps')); check('AT-17 switching languages changes no record and keeps the selected application', await u.ev(() => JSON.stringify([S.rsApp, S.rsTab, v02().applications.map((a) => a.version), v02().audit.length])) === before);
});

const axeSrc = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
await group('A11Y', async (u, p) => {
  await u.signIn('aina'); const bad = {}; for (const lang of ['en', 'ja', 'ms']) for (const tab of ['home', 'request', 'renewals', 'auditboard', 'records', 'certificates', 'evidence-tab']) { await u.ev(([l, t]) => { setLanguage(l); if (t === 'evidence-tab') { S.rsApp = 'APP-2409'; S.rsTab = 'evidence'; v06Navigate('apps'); } else v06Navigate(t); document.querySelectorAll('main details').forEach((d) => { d.open = true; }); }, [lang, tab]); if (!(await u.ev(() => typeof axe !== 'undefined'))) await p.evaluate(axeSrc); const v = await u.ev(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } })).violations.map((x) => x.id + ':' + x.nodes.length + ' ' + x.nodes[0].html.slice(0, 120))); if (v.length) bad[lang + ':' + tab] = v; }
  check('AT-29 axe WCAG 2.2 A/AA: no violation on 7 screens in 3 languages (automated scan, not a certification)', !Object.keys(bad).length, JSON.stringify(bad)); await u.ev(() => setLanguage('en'));
  await u.nav('Home', 'My dashboard'); let reached = false; for (let i = 0; i < 80 && !reached; i++) { await p.keyboard.press('Tab'); reached = await u.ev(() => !!document.activeElement?.closest('.mx-kpi')); } check('AT-29 the dashboard cards are reachable with the keyboard', reached || BROWSER === 'webkit'); if (reached) { await p.keyboard.press('Enter'); check('AT-29 Enter opens the list', await u.ev(() => v02().tab !== 'home')); }
});

for (const [w, h] of [[768, 1024], [390, 844], [360, 740]]) await group('MOBILE' + w, async (u, p) => {
  await u.signIn('aina'); const over = {}; const nav = [['Home', 'My dashboard'], ['Halal Operations', 'Applications'], ['Halal Operations', 'Ingredients & products'], ['Halal Operations', 'Documents & certificates'], ['Halal Operations', 'Renewals'], ['Halal Operations', 'Audit & CAPA'], ['MERANTI Connect', 'Evidence requests'], ['AI Assistant', 'MERANTI Assistant']];
  for (const [g, i] of nav) { await u.nav(g, i); const o = await overflow(u); if (o > 0) over[i] = o; } check(`AT-16 ${w}px: no sideways scrolling on 8 screens`, !Object.keys(over).length, JSON.stringify(over));
  const id = await S.newApplication(u, { name: 'Phone draft ' + w, scheme: 'PR' }); await S.openApp(u, id, 'Declarations'); await p.fill('#rs-f-packaging', 'Entered on a phone'); await u.btn('Save declarations'); check(`AT-16 ${w}px: an application can be created and saved`, await u.ev((x) => rsApp(x).fields.packaging, id) === 'Entered on a phone');
}, { width: w, height: h });

mkdirSync('tests/results', { recursive: true }); const pass = results.filter((r) => r.ok).length;
if (!only.length) writeFileSync(`tests/results/completion-${process.env.CHANNEL || BROWSER}.json`, JSON.stringify({ browser: process.env.CHANNEL || BROWSER, passed: pass, total: results.length, results }, null, 1) + '\n');
console.log(`\n${pass}/${results.length} completion checks passed (${process.env.CHANNEL || BROWSER})`); process.exit(pass === results.length ? 0 : 1);
