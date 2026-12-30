// r15: Onboarding Studio process inside the main onboarding (no separate app, no navigation).
// Usage:  node tests/serve.mjs 8096 &   then   BASE=http://localhost:8096/ node tests/studio-flow.e2e.mjs
import { chromium, devices } from 'playwright';

const BASE = process.env.BASE || 'http://localhost:8096/';
const results = [];
const check = (id, ok, detail = '') => { results.push({ id, ok }); console.log(`${ok ? 'PASS' : 'FAIL'} ${id}${detail ? ' — ' + detail : ''}`); };

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const h1 = async () => (await page.locator('h1').first().innerText()).trim();
const stage = async () => (await page.locator('.mx-stage').innerText()).trim();
const next = async () => {
  const fill = page.locator('button:visible', { hasText: /Fill with sample/ }).first();
  if (await fill.count()) await fill.click();
  await page.locator('button:visible', { hasText: /^Continue →/ }).first().click();
  await page.waitForTimeout(400);
};

await page.goto(BASE);
await page.getByText(/Create a new demo account/).click();
check('ST-00 one five-stage progress model', (await page.locator('.mx-stagebar li').count()) === 5 && (await page.locator('.reg-stepbar').count()) === 0 && (await stage()).includes('Stage 1 of 5'), await stage());
for (let i = 0; i < 3; i++) await next();
check('ST-02 step 4 is Stage 2 · Starting goal (no data cards yet)', (await stage()).includes('Stage 2 of 5') && (await page.locator('.mx-sc').count()) === 0, await stage());
await next();
check('ST-01 Stage 3 shows discovery and classify inside the main app', (await page.locator('.mx-sc', { hasText: 'Where is your data today?' }).count()) === 1 && (await page.locator('.mx-sc', { hasText: 'Classify & map' }).count()) === 1 && !page.url().includes('/onboarding'), await stage());
await page.locator('.mx-chk', { hasText: 'PDF certificates' }).click();
await page.locator('.mx-chk', { hasText: 'Halal certificates' }).click();
const saved = await page.evaluate(() => JSON.stringify(r08().studio));
check('ST-03 discovery choices are saved', saved.includes('pdf') && saved.includes('certs'), saved);
await page.locator('button', { hasText: 'Start with sample data' }).first().click();
await page.waitForTimeout(400);
const rows = await page.locator('.mx-sc-table tbody tr').count();
check('ST-05 imported records listed with type selector', rows >= 2 && (await page.locator('.mx-sc-table select').count()) === rows, `${rows} rows`);
await page.locator('button:visible', { hasText: /^Continue →/ }).first().click();
await page.waitForTimeout(400);
check('ST-06 relationships and controlled publish in Stage 3', (await stage()).includes('Stage 3 of 5') && (await page.locator('.mx-sc', { hasText: 'Relationships' }).count()) === 1 && (await page.locator('.mx-rels li').count()) >= 2 && (await page.locator('.mx-sc', { hasText: 'Controlled publish' }).count()) === 1);
check('ST-08 nothing is published before a person verifies', (await page.locator('button', { hasText: /Publish verified records/ }).count()) === 0);
for (let k = 0; k < 5; k++) {
  const v = page.locator('button:visible:not([disabled])', { hasText: /Verify fields/ }).first();
  if (!(await v.count())) break;
  await v.click();
  await page.waitForTimeout(300);
}
await page.locator('button', { hasText: /Publish verified records/ }).click();
await page.waitForTimeout(400);
check('ST-09 publish moves verified records into the workspace', /^\s*[1-9]/.test(await page.locator('.mx-sc-stats div').first().innerText()));
await page.locator('button:visible', { hasText: /^Continue →/ }).first().click();
await page.waitForTimeout(400);
check('ST-07 Stage 4 first business action shown before the dashboard button', (await stage()).includes('Stage 4 of 5') && await page.evaluate(() => { const c = document.querySelector('.mx-sc'), b = [...document.querySelectorAll('button')].find((x) => /Open my Dashboard/.test(x.innerText)); return !!(c && b && (c.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)); }));
await page.locator('button', { hasText: /Complete first task/ }).click();
await page.waitForTimeout(300);
check('ST-10 first task refuses unchecked certificates', (await page.locator('.reg-error').count()) > 0);
const boxes = page.locator('.mx-sc ul.mx-rels input[type=checkbox]');
for (let k = 0; k < (await boxes.count()); k++) await boxes.nth(k).check();
await page.locator('button', { hasText: /Complete first task/ }).click();
await page.waitForTimeout(300);
const aud = await page.evaluate(() => v02().audit.filter((a) => a.event === 'FIRST_TASK_COMPLETED').map((a) => a.description));
check('ST-11 first task completes and is audited with the certificates checked', (await page.locator('.mx-done').count()) === 1 && aud.length === 1 && /1 certificate/.test(aud[0]), JSON.stringify(aud));
await page.evaluate(() => mxStudioTask());
check('ST-11b repeating the task does not duplicate the audit event', (await page.evaluate(() => v02().audit.filter((a) => a.event === 'FIRST_TASK_COMPLETED').length)) === 1);
check('ST-16 activation states listed for Stage 5', (await page.locator('.mx-actlist li').count()) === 6);
await page.locator('button', { hasText: /Open my Dashboard/ }).click();
await page.waitForTimeout(500);
check('ST-12 ends on the dashboard', (await h1()) === 'My dashboard');

// ACT: zero qualifying certificates are never recorded as verified
{
  const p2 = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  p2.on('pageerror', (e) => errors.push(e.message));
  await p2.goto(BASE);
  await p2.evaluate(() => localStorage.clear());
  await p2.goto(BASE);
  await p2.getByText(/Create a new demo account/).click();
  for (let i = 0; i < 4; i++) { const f = p2.locator('button:visible', { hasText: /Fill with sample/ }).first(); if (await f.count()) await f.click(); await p2.locator('button:visible', { hasText: /^Continue →/ }).first().click(); await p2.waitForTimeout(300); }
  await p2.locator('button:visible', { hasText: /Do this later/ }).first().click();
  await p2.waitForTimeout(300);
  const stageText = await p2.locator('.mx-stage').innerText();
  const warn = await p2.locator('.mx-sc .reg-warning').count();
  const btn = await p2.locator('button', { hasText: /Complete first task/ }).count();
  const before = await p2.evaluate(() => v02().audit.filter((a) => a.event === 'FIRST_TASK_COMPLETED').length);
  await p2.evaluate(() => { r08().studio.checked = ['FAKE']; mxStudioTask(); });
  const after = await p2.evaluate(() => ({ n: v02().audit.filter((a) => a.event === 'FIRST_TASK_COMPLETED').length, task: !!r08().studio.task, value: !!(mxFirstTask && mxFirstTask()?.outcome) }));
  check('ACT-01 zero certificates: truthful message, no complete button', stageText.includes('Stage 4 of 5') && warn === 1 && btn === 0, stageText);
  check('ACT-02 zero certificates: direct call records no verification, task or First Value', after.n === before && !after.task && !after.value, JSON.stringify(after));
  check('ACT-03 alternate first actions offered', (await p2.locator('.mx-sc button', { hasText: /Add or import a certificate|Request evidence|Prepare an application/ }).count()) === 3);
  await p2.close();
}

// Japanese labels and a phone-size screen
const ctx = await browser.newContext({ ...devices['iPhone 13'] });
const m = await ctx.newPage();
m.on('pageerror', (e) => errors.push(e.message));
await m.goto(BASE);
await m.locator('button:visible', { hasText: '日本語' }).first().click();
await m.locator('button:visible', { hasText: /新規アカウントを作成/ }).first().click();
for (let i = 0; i < 4; i++) {
  const f = m.locator('button:visible', { hasText: /サンプル/ }).first();
  if (await f.count()) await f.click();
  await m.locator('button:visible', { hasText: /^次へ →/ }).first().click();
  await m.waitForTimeout(400);
}
check('ST-13 Japanese discovery card', (await m.locator('.mx-sc', { hasText: '今のデータはどこにありますか？' }).count()) === 1);
check('ST-14 no horizontal overflow on phone', await m.evaluate(() => [...document.querySelectorAll('.mx-sc')].every((e) => e.scrollWidth <= e.clientWidth + 1)));
check('ST-15 no page errors', errors.length === 0, errors.join(' | '));

await browser.close();
const passed = results.filter((r) => r.ok).length;
console.log(`RESULT ${passed} / ${results.length}`);
process.exit(passed === results.length ? 0 : 1);
