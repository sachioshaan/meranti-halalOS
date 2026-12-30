// Before/after screenshots for the client-ready stabilization (same fixtures, same identities, same widths).
// Usage: node tests/serve.mjs 8096 &  then  BASE=http://localhost:8096/ node tests/cr-screens.mjs <outdir>
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const BASE = process.env.BASE || 'http://localhost:8096/';
const out = process.argv[2] || 'docs/client-ready-demo/screenshots/after';
mkdirSync(out, { recursive: true });
const widths = [[1440, 900], [768, 1024], [390, 844]];
const shots = [
  ['login', null, null],
  ['dashboard-procurement', 'nora', 'home'],
  ['request-procurement', 'nora', 'request'],
  ['request-rnd', 'irfan', 'request'],
  ['dashboard-operator', 'sachio', 'home'],
  ['dashboard-harbor-he', 'hana', 'home'],
  ['import-standard', 'aina', 'onboarding'],
  ['dashboard-bm', 'aina', 'ms:home'],
];
const browser = await chromium.launch();
for (const [w, h] of widths) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(BASE); await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await page.goto(BASE);
  for (const [name, user, act] of shots) {
    await page.evaluate(([u, a]) => {
      if (S.user) logout(); setLanguage('en');
      if (!u) return; login(u); r071ExploreSample();
      if (a) { const [lang, tab] = a.includes(':') ? a.split(':') : ['en', a]; setLanguage(lang); v06Navigate(tab); }
      window.scrollTo(0, 0);
    }, [user, act]);
    await page.waitForTimeout(150);
    await page.screenshot({ path: `${out}/${name}-${w}.png` });
  }
  await page.close();
}
await browser.close();
console.log('screenshots written to ' + out);
