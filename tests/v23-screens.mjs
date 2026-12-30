// Before / after screenshots of the Ver 2.3 screens.
// Usage: BASE=http://localhost:8096/ node tests/v23-screens.mjs <outdir>   (serve the build with tests/serve.mjs first)
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const out = process.argv[2] || '/tmp/v23-screens', BASE = process.env.BASE || 'http://localhost:8096/';
mkdirSync(out, { recursive: true });
const A = ['Previous_Halal_Application.pdf', 'Raw_Material_List.xlsx', 'Product_SKU_List.xlsx', 'BOM_Formulation.xlsx', 'Supplier_List.xlsx', 'Halal_Certificates.pdf'].map((f) => fileURLToPath(new URL('../public/samples/hdi/A/' + f, import.meta.url)));
const VP = [[1440, 900], [768, 1024], [390, 844], [360, 740]];
const b = await chromium.launch(); const errs = [];
for (const [w, h] of VP) {
  const c = await b.newContext({ viewport: { width: w, height: h } }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(w + ': ' + e.message)); p.on('dialog', (d) => d.accept());
  const ev = (f, a) => p.evaluate(f, a), shot = async (n) => { await p.waitForTimeout(60); const over = await ev(() => document.documentElement.scrollWidth - innerWidth); console.log(n, w, 'overflow', over); await p.screenshot({ path: `${out}/${n}-${w}.png` }); };
  await p.goto(BASE); await ev(() => { localStorage.clear(); sessionStorage.clear(); }); await p.goto(BASE); await ev(() => { login('aina'); r071ExploreSample(); });
  await shot('dashboard');
  await ev(() => { v06Navigate('apps'); const a = v02().applications.find((x) => x.buyer === 'BUY-A' && rsReadiness(x).some((r) => !r.ok) && !x.historical); S.rsApp = a.id; S.rsTab = 'overview'; render(); document.getElementById('cx-ready')?.scrollIntoView(); }); await shot('readiness');
  await ev(() => v06Navigate('request')); await shot('connect-request');
  await ev(() => v06Navigate('certificates')); await shot('certificates');
  await ev(() => { v06Navigate('assistant'); hdiStart(); }); await p.setInputFiles('#hdi-file', A);
  await p.waitForFunction(() => asSession(S.as.sid).data.docs.length === 6); await p.click('button:has-text("Read the files")');
  await p.waitForFunction(() => { const s = asSession(S.as.sid); return s.step === 2 && !S.hdiBusy && !s.data.docs.some((d) => ['Uploaded', 'Reading'].includes(d.status)); });
  await ev(() => { const s = asSession(S.as.sid); s.step = 3; hdiRunMatch(s.id); s.step = 5; persist(); render(); (document.querySelector('.cf-hdi') || document.querySelector('.cx-hdi-bar'))?.scrollIntoView(); }); await shot('hdi-review');
  if (await ev(() => !!document.querySelector('[data-cf-item]'))) { await p.click('[data-cf-item]'); await ev(() => document.querySelector('.cf-hdi')?.scrollIntoView()); await shot('hdi-detail'); }
  await c.close();
}
await b.close(); console.log('page errors:', errs.length, errs.slice(0, 3)); process.exit(errs.length ? 1 : 0);
