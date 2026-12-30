// BCP-020 — the real unpacked Manifest V3 extension (extension/meranti-connector) loaded into Chromium and driven end to end:
// MERANTI exports an approved package → side panel validates it → service worker → content script on the mock portal → fill → re-read.
// Usage:  node tests/serve.mjs 8096 &   then   BASE=http://localhost:8096/ node tests/extension.e2e.mjs
import { chromium } from 'playwright';
import { readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const BASE = process.env.BASE || 'http://localhost:8096/';
const EXT = fileURLToPath(new URL('../extension/meranti-connector/', import.meta.url));
const results = [];
const check = (id, ok, detail = '') => { results.push({ id, ok: !!ok }); console.log(`${ok ? 'PASS' : 'FAIL'} ${id}${detail ? ' — ' + detail : ''}`); };
const read = (p) => readFileSync(new URL('../' + p, import.meta.url));
const man = JSON.parse(read('extension/meranti-connector/manifest.json'));
const allScripts = ['sw.js', 'content.js', 'sidepanel.js', 'adapter.js', 'fieldmaps.js'].map((f) => read('extension/meranti-connector/' + f).toString()).join('\n') + read('extension/meranti-connector/sidepanel.html');
check('EXT-01 manifest: MV3, side panel, service worker, content script; host permissions limited to the mock portal path on localhost/127.0.0.1; no all-sites, no government domain, no sensitive permission',
 man.manifest_version === 3 && man.side_panel?.default_path && man.background?.service_worker && man.content_scripts?.length === 1 && JSON.stringify(man.host_permissions) === JSON.stringify(['http://localhost/mock-portal/*', 'http://127.0.0.1/mock-portal/*']) && JSON.stringify(man.content_scripts[0].matches) === JSON.stringify(man.host_permissions) && JSON.stringify(man.permissions) === '["sidePanel"]' && !/<all_urls>|\*:\/\/\*\/|gov\.my|myehalal\./i.test(JSON.stringify(man)) && !man.content_security_policy && !man.externally_connectable, JSON.stringify({ host: man.host_permissions, perms: man.permissions }));
check('EXT-02 no remote code and no storage/cookie/credential access in the extension; shared adapter and field maps are byte-identical to the app copies',
 !/https?:\/\/(?!localhost|127\.0\.0\.1)[a-z]/i.test(allScripts.replace(/http:\/\/(localhost|127\.0\.0\.1)[^'"\s]*/g, '')) && !/eval\(|new Function|document\.cookie|localStorage|sessionStorage|chrome\.cookies|chrome\.storage|password/i.test(allScripts) && read('extension/meranti-connector/adapter.js').equals(read('public/connector/adapter.js')) && read('extension/meranti-connector/fieldmaps.js').equals(read('public/connector/fieldmaps.js')), '');

let ctx, ran = false;
try {
  ctx = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'mx-ext-')), { channel: 'chromium', headless: true, acceptDownloads: true, args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`] });
  let [sw] = ctx.serviceWorkers(); if (!sw) sw = await ctx.waitForEvent('serviceworker', { timeout: 15000 });
  const extId = new URL(sw.url()).host; ran = true;
  const errors = [], ext = []; ctx.on('weberror', (e) => errors.push(String(e.error()))); ctx.on('request', (r) => { const u = new URL(r.url()); if (!['data:', 'blob:', 'chrome-extension:'].includes(u.protocol) && u.host !== new URL(BASE).host) ext.push(r.url()); });
  // 1) MERANTI: approved application → connector demo → approve → download package
  const app = await ctx.newPage(); await app.goto(BASE); await app.evaluate(() => localStorage.clear()); await app.goto(BASE);
  const apId = await app.evaluate(() => { login('aina'); r071ExploreSample(); asStart('apply'); const sid = S.as.sid; render(); document.getElementById('as-ap-name').value = 'Extension demo line'; document.getElementById('as-ap-scheme').value = 'PR'; document.getElementById('as-ap-facility').value = 'FAC-A1'; asApplySetup(sid); asApplyToggle(sid, 'sku', 'SKU-A01', true); asApplyToggle(sid, 'doc', 'PRD:SP-101', true); asApplyCreate(sid); asOpen('apply', sid); return asSession(sid).data.appId; });
  for (const [k, v] of [['f-processAids', 'None (demo)'], ['f-packaging', 'PET bottle (demo)']]) { await app.fill(`#as-map-${k}`, v); await app.click(`tr:has(#as-map-${k}) button:has-text("Save correction")`); }
  for (const k of ['d-noNonHalal', 'd-cleaning']) { await app.selectOption(`#as-map-${k}`, 'true'); await app.click(`tr:has(#as-map-${k}) button:has-text("Save correction")`); }
  await app.evaluate((id) => { v06Navigate('certificates'); mxSelectCert('PRD:SP-101'); for (const [k] of MX_DIMS) { const e = document.getElementById('mx-dim-' + k); if (e) e.value = 'verified'; } mxCertReview('PRD:SP-101', 'verify'); rsSubmitReview(id); v02Role('farah', 'BUY-A'); rsDecide(id, 'Approve'); v02Role('aina', 'BUY-A'); rsDecide(id, 'Approve'); cnStart(id); }, apId);
  await app.evaluate(async () => { await cnPrepare(S.as.sid); cnApprove(S.as.sid); });
  const [dl] = await Promise.all([app.waitForEvent('download'), app.click('button:has-text("Download transfer package")')]);
  const pkgPath = await dl.path(); const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
  check('EXT-03 MERANTI exports a versioned package that contains only the approved fields and the approval', pkg.format === 'meranti-connector-transfer' && pkg.simulated === true && pkg.application.id === apId && pkg.approval?.by === 'aina' && pkg.approval.selected.length > 5 && pkg.fields.every((f) => pkg.approval.selected.includes(f.key)), JSON.stringify({ id: pkg.packageId, sel: pkg.approval?.selected.length, fields: pkg.fields.length }));
  // 2) mock portal tab (content script present) and MERANTI tab (content script absent)
  const portal = await ctx.newPage(); await portal.goto(new URL('/mock-portal/', BASE).href); await portal.evaluate(() => { localStorage.removeItem('mock-mye-draft'); }); await portal.reload();
  await portal.waitForFunction(() => document.documentElement.dataset.merantiConnectorPoc === 'active', null, { timeout: 10000 });
  const onApp = await app.evaluate(() => document.documentElement.dataset.merantiConnectorPoc || null);
  check('EXT-04 the content script runs on the mock portal only (not on the MERANTI app on the same host)', onApp === null, String(onApp));
  // 3) side panel (opened as an extension page) → load package → preview → confirm → fill
  const panel = await ctx.newPage(); await panel.goto(`chrome-extension://${extId}/sidepanel.html`);
  await panel.waitForFunction(() => document.querySelector('#tab option')?.value);
  const bad = join(mkdtempSync(join(tmpdir(), 'mx-pkg-')), 'bad.json'); (await import('node:fs')).writeFileSync(bad, JSON.stringify({ ...pkg, simulated: false, script: 'x' }));
  // the panel reads the file asynchronously: wait for the status to change instead of reading it immediately (raced on CI)
  const status = async (prev) => { await panel.waitForFunction((p) => { const t = document.querySelector('#pkg-status')?.innerText || ''; return t && t !== p; }, prev, { timeout: 10000 }).catch(() => {}); return panel.locator('#pkg-status').innerText(); };
  const s0 = await panel.locator('#pkg-status').innerText();
  await panel.setInputFiles('#pkg', bad); const badMsg = await status(s0);
  await panel.setInputFiles('#pkg', pkgPath); const okMsg = await status(badMsg);
  check('EXT-05 the side panel rejects a malformed package and accepts the approved MERANTI package', /rejected/i.test(badMsg) && /simulated/.test(badMsg) && okMsg.includes(pkg.packageId) && okMsg.includes('approved by aina'), JSON.stringify({ badMsg, okMsg }));
  await panel.click('#read'); await panel.waitForSelector('#preview table');
  const pv = await panel.evaluate(() => ({ rows: document.querySelectorAll('#preview tr').length - 1, ready: document.querySelectorAll('input[data-id]:checked').length, fillDisabled: document.getElementById('fill').disabled }));
  const before = await portal.evaluate(() => document.querySelector('[name="app_ref"]').value);
  await panel.check('#confirm'); await panel.click('#fill'); await panel.waitForSelector('#result p');
  const res = await panel.locator('#result').innerText();
  const after = await portal.evaluate(() => ({ ref: document.querySelector('[name="app_ref"]').value, company: document.querySelector('[name="company"]').value, ing: [...document.querySelectorAll('table[data-section="ingredients"] tbody tr[data-row] input')].map((i) => i.value).filter(Boolean) }));
  check('EXT-06 (BCP-020) the unpacked extension previews, requires the confirmation tick, fills only approved fields through service worker + content script, and verifies by re-reading the mock form',
   pv.rows > 10 && pv.ready > 5 && pv.fillDisabled && before === '' && after.ref === apId && after.company === 'Nusantara Foods' && after.ing.includes('Vanilla Ingredient') && /\d+ verified · 0 failed/.test(res), JSON.stringify({ pv, after, res: res.slice(0, 200) }));
  // 4) refills are idempotent; forged messages are refused
  await panel.click('#read'); await panel.waitForSelector('#preview table'); const again = await panel.evaluate(() => document.querySelectorAll('input[data-id]:checked').length);
  const forged = await panel.evaluate(async (tabId) => chrome.runtime.sendMessage({ type: 'apply', tabId, pkg: { format: 'x' }, approved: [], confirmed: true }), Number(await panel.evaluate(() => document.getElementById('tab').value)));
  const noConfirm = await panel.evaluate(async (args) => chrome.runtime.sendMessage({ type: 'apply', tabId: args.tab, pkg: args.pkg, approved: [{ id: 'app.ref' }] }), { tab: Number(await panel.evaluate(() => document.getElementById('tab').value)), pkg });
  const wrongTab = await panel.evaluate(async (pkg) => chrome.runtime.sendMessage({ type: 'preview', tabId: 999999, pkg }), pkg);
  check('EXT-07 after filling, everything reads as already matched (no rewrite, no duplicate rows); the service worker refuses malformed packages, missing confirmation and non-portal tabs',
   again === 0 && after.ing.filter((x) => x === 'Vanilla Ingredient').length === 1 && !forged.ok && /Package rejected/.test(forged.error) && !noConfirm.ok && /confirmation/.test(noConfirm.error) && !wrongTab.ok && /not the mock portal/.test(wrongTab.error), JSON.stringify({ again, forged: forged.error, noConfirm: noConfirm.error, wrongTab: wrongTab.error }));
  check('EXT-08 no request to any other host and no extension errors', !ext.length && !errors.length, JSON.stringify({ ext, errors }));
} catch (e) {
  check('EXT-RUN the extension could be loaded and driven in this Chromium', false, (ran ? '' : 'extension did not load — PARTIALLY VALIDATED (static checks only): ') + String(e.stack || e).slice(0, 600));
} finally { if (ctx) await ctx.close(); }
const pass = results.filter((r) => r.ok).length;
console.log(`RESULT ${pass} / ${results.length}`);
process.exit(pass === results.length ? 0 : 1);
