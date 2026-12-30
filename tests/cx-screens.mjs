// Before/after screenshots for the Ver 2.2 experience pass (PM-201/202/208) at 1440, 768, 390 and 360 px.
// Usage: node tests/serve.mjs 8096 &  then  BASE=http://localhost:8096/ node tests/cx-screens.mjs <outdir>
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const BASE = process.env.BASE || 'http://localhost:8096/';
const out = process.argv[2] || 'docs/client-ready-experience/screenshots/after';
mkdirSync(out, { recursive: true });
const b = await chromium.launch();
for (const w of [1440, 768, 390, 360]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1 });
  await p.goto(BASE); await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await p.goto(BASE);
  await p.evaluate(() => { login('aina'); r071ExploreSample(); v06Navigate('home'); });
  await p.screenshot({ path: `${out}/dashboard-${w}.png`, fullPage: true });
  await p.evaluate(() => { v06Navigate('assistant'); S.as = { view: 'home' }; render(); });
  await p.screenshot({ path: `${out}/assistant-${w}.png`, fullPage: true });
  if (await p.evaluate(() => typeof cxOpenChooser === 'function')) { await p.evaluate(() => cxOpenChooser()); await p.screenshot({ path: `${out}/assistant-chooser-${w}.png` }); await p.evaluate(() => cxCloseChooser()); }
  await p.evaluate(() => { v06Navigate('apps'); S.rsApp = 'APP-2409'; S.rsTab = 'overview'; render(); });
  await p.screenshot({ path: `${out}/app-readiness-${w}.png`, fullPage: true });
  await p.close();
}
await b.close();
