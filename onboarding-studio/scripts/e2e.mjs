// Browser end-to-end run of the core journey through the real UI (Playwright + Chromium).
// Usage: node onboarding-studio/scripts/e2e.mjs  (serves ./public on a local port)
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.txt': 'text/plain' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const base = `http://127.0.0.1:${server.address().port}/onboarding/`;
const shots = process.env.SHOTS_DIR;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const steps = [];
const step = async (name, fn) => { try { await fn(); steps.push({ name, ok: true }); } catch (e) { steps.push({ name, ok: false, error: String(e.message || e).split('\n')[0] }); } if (shots) await page.screenshot({ path: path.join(shots, `${String(steps.length).padStart(2, '0')}-${name.replace(/\W+/g, '_')}.png`), fullPage: false }); };
const persona = (id) => page.selectOption('#persona', id);
const click = (sel) => page.locator(sel).first().click();
const flashOk = async () => { const err = await page.locator('.flash.err').count(); if (err) throw new Error(await page.locator('.flash.err').innerText()); };

await page.goto(base);
await step('banner visible on load', async () => { const t = await page.locator('.banner').innerText(); if (!t.includes('SYNTHETIC DATA')) throw new Error('banner missing'); });
await step('UI-01 confirm company and facility (Org Admin)', async () => {
  await persona('u_admin');
  await page.selectOption('#o_cat', 'food_manufacturer');
  await page.fill('#o_contact', 'Aida (demo)');
  await click('[data-act="org-confirm"]'); await flashOk();
  await click('[data-act="fac-confirm"]'); await flashOk();
});
await step('UI-02 scope draft and approve', async () => {
  await click('[data-act="nav"][data-s="UI-02"]');
  await page.check('input[name=src][value=local_upload]');
  await page.check('input[name=kind][value=halal_certificates]');
  await page.check('input[name=kind][value=supplier_register]');
  await click('[data-act="scope-save"]'); await flashOk();
  await click('[data-act="scope-approve"]'); await flashOk();
});
await step('UI-03 import sample CSV (Procurement)', async () => {
  await persona('u_proc');
  await click('[data-act="nav"][data-s="UI-03"]');
  await click('[data-act="sample-csv"]'); await flashOk();
});
await step('UI-03 duplicate job is prevented', async () => {
  await click('[data-act="nav"][data-s="UI-03"]');
  await click('[data-act="sample-csv"]');
  const t = await page.locator('.flash.err').innerText();
  if (!t.includes('DUPLICATE_JOB')) throw new Error(t);
});
await step('UI-04 confirm mapping', async () => {
  await click('[data-act="nav"][data-s="UI-04"]');
  await click('[data-act="map-confirm"]'); await flashOk();
});
await step('UI-05 Procurement fixes missing issuer and unknown SKU', async () => {
  await click('[data-act="nav"][data-s="UI-05"]');
  for (const [field, value] of [['issuer', 'IFANCA (sample)'], ['skuCode', 'SKU-SMB-250']]) {
    const card = page.locator('.card.rec', { hasText: field === 'issuer' ? 'DEMO-IF-2202' : 'SKU-XXX-999' }).filter({ has: page.locator('.chip.s-needs_correction') }).first();
    const id = (await card.getAttribute('id')).slice(5);
    await card.locator('[data-act="edit"]').click();
    await page.fill(`#ed_${id}_${field}`, value);
    await page.fill(`#ed_reason_${id}`, 'Checked against supplier copy');
    await page.locator(`[data-act="edit-save"][data-id="${id}"]`).click(); await flashOk();
  }
});
await step('UI-05 QA resolves duplicates/expiry and verifies', async () => {
  await persona('u_qa');
  await click('[data-act="nav"][data-s="UI-05"]');
  for (let i = 0; i < 12; i++) {
    const b = page.locator('[data-act="resolve"]').first();
    if (!(await b.count())) break;
    const d = await b.evaluate((el) => ({ id: el.dataset.id, key: el.dataset.key }));
    await page.locator(`[id="rr_${d.id}_${d.key}"]`).fill('Checked by QA in demo');
    await b.click(); await flashOk();
  }
  for (let i = 0; i < 40; i++) {
    const b = page.locator('[data-act="qa"][data-d="qa_verify"]:not([disabled])').first();
    if (!(await b.count())) break;
    await b.click(); await flashOk();
  }
  const left = await page.locator('.tab.on').innerText();
  if (!/\(0\)/.test(left)) throw new Error(`open records left: ${left}`);
});
await step('UI-06 relationships render with Unknown coverage', async () => {
  await click('[data-act="nav"][data-s="UI-06"]');
  if (!(await page.locator('.chip.s-unknown').count())) throw new Error('no Unknown chip');
});
await step('UI-07 QA cannot publish (button disabled, role check)', async () => {
  await click('[data-act="nav"][data-s="UI-07"]');
  if (!(await page.locator('[data-act="publish"]').isDisabled())) throw new Error('publish enabled for QA');
});
await step('UI-07 HE approves and publishes', async () => {
  await persona('u_he');
  await click('[data-act="nav"][data-s="UI-07"]');
  await click('[data-act="he-all"]'); await flashOk();
  await click('[data-act="publish"]'); await flashOk();
});
await step('UI-07 not activated until task done, then complete first task', async () => {
  const txt = await page.locator('.act-state').innerText();
  if (/Activated|有効化済み/.test(txt) && !/Not|未/.test(txt)) throw new Error('activated too early');
  await page.locator('ul.checks input[type=checkbox]').evaluateAll((els) => els.forEach((e) => { e.checked = true; }));
  await click('[data-act="task-done"]'); await flashOk();
  if (!(await page.locator('.act-state.on').count())) throw new Error('not activated');
});
await step('UI-08 reversal blocked by dependents shows next steps', async () => {
  await persona('u_qa');
  await click('[data-act="nav"][data-s="UI-08"]');
  const sp = page.locator('tr', { hasText: 'supplierProducts' }).first();
  await sp.locator('input').fill('wrong product');
  await sp.locator('[data-act="rev-req"]').click();
  const t = await page.locator('.flash.err').innerText();
  if (!t.includes('REVERSAL_BLOCKED')) throw new Error(t);
});
await step('Opens in English; switch to Japanese and back keeps state', async () => {
  if (!(await page.locator('nav.side').innerText()).includes('Migration Console')) throw new Error('default is not EN');
  await page.selectOption('#lang', 'ja');
  if (!(await page.locator('nav.side').innerText()).includes('移行コンソール')) throw new Error('no JA');
  await page.selectOption('#lang', 'en');
});
await step('Reload resumes on the same screen and data', async () => {
  await page.reload();
  const h1 = await page.locator('h1').innerText();
  if (!h1.includes('UI-08')) throw new Error(h1);
  if (!(await page.locator('.act-state.on').count())) throw new Error('lost activation');
});
await step('Other-company persona sees no Org A data', async () => {
  await persona('u_b_admin');
  await click('[data-act="nav"][data-s="UI-08"]');
  const body = await page.locator('main').innerText();
  if (body.includes('DEMO-JAK-1001')) throw new Error('leak');
});
await step('No page/console errors', async () => { if (errors.length) throw new Error(errors.join(' | ')); });
await browser.close();
server.close();
const out = { at: new Date().toISOString(), steps, pass: steps.filter((s) => s.ok).length, fail: steps.filter((s) => !s.ok).length };
console.log(JSON.stringify(out, null, 2));
if (process.env.E2E_JSON) fs.writeFileSync(process.env.E2E_JSON, JSON.stringify(out, null, 2));
process.exit(out.fail ? 1 : 0);
